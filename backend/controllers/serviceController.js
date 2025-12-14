const Service = require('../models/Service');
const BusinessOwner = require('../models/BusinessOwner');
const { toInteger, toFloat } = require('../utils/parsers');
const { requireBusinessOwner } = require('../services/profileService');
const { requireService } = require('../services/resourceService');
const { AppError } = require('../utils/errors');
const { buildStoredImageMeta, deleteImage } = require('../utils/imageStorage');

/**
 * Create a new service
 */
const SERVICE_UPLOAD_SUBDIR = 'services';

const createService = async (req, res) => {
  const serviceData = req.body;
  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const imageMeta = req.file
    ? buildStoredImageMeta(req, req.file, SERVICE_UPLOAD_SUBDIR)
    : {
        image_url: serviceData.image_url || null,
        image_storage_path: null,
      };

  try {
    const service = await Service.create({
      business_owner_id: businessOwner.business_owner_id,
      name: serviceData.name?.trim(),
      description: serviceData.description?.trim() || null,
      price: parseFloat(serviceData.price),
      duration_minutes: parseInt(serviceData.duration_minutes, 10),
      image_url: imageMeta.image_url,
      image_storage_path: imageMeta.image_storage_path,
    });

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: service,
    });
  } catch (error) {
    if (imageMeta.image_storage_path) {
      await deleteImage(imageMeta.image_storage_path);
    }
    throw error;
  }
};

/**
 * Get services for the authenticated business owner
 */
const getMyServices = async (req, res) => {
  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const services = await Service.findByBusinessOwnerId(businessOwner.business_owner_id);

  res.json({
    success: true,
    data: services,
  });
};

/**
 * Get service by ID
 */
const getServiceById = async (req, res) => {
  const { serviceId } = req.params;

  const service = await requireService(serviceId);

  res.json({
    success: true,
    data: service,
  });
};

/**
 * Update service
 */
const updateService = async (req, res) => {
  const { serviceId } = req.params;
  const updateData = req.body;

  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const existingService = await requireService(serviceId);

  if (existingService.business_owner_id !== businessOwner.business_owner_id) {
    throw new AppError('Unauthorized to update this service', 403);
  }

  const payload = {};
  let previousImagePathToDelete = null;
  let newlyUploadedImageMeta = null;

  if (updateData.name !== undefined) {
    payload.name = updateData.name.trim();
  }

  if (updateData.description !== undefined) {
    const trimmed = updateData.description.trim();
    payload.description = trimmed ? trimmed : null;
  }

  if (updateData.price !== undefined && updateData.price !== null) {
    payload.price = parseFloat(updateData.price);
  }

  if (updateData.duration_minutes !== undefined && updateData.duration_minutes !== null) {
    payload.duration_minutes = parseInt(updateData.duration_minutes, 10);
  }

  if (req.file) {
    newlyUploadedImageMeta = buildStoredImageMeta(req, req.file, SERVICE_UPLOAD_SUBDIR);
    payload.image_url = newlyUploadedImageMeta.image_url;
    payload.image_storage_path = newlyUploadedImageMeta.image_storage_path;

    if (existingService.image_storage_path) {
      previousImagePathToDelete = existingService.image_storage_path;
    }
  } else if (updateData.image_url !== undefined) {
    const trimmedUrl = updateData.image_url?.trim();
    payload.image_url = trimmedUrl || null;
    payload.image_storage_path = null;

    if (existingService.image_storage_path) {
      previousImagePathToDelete = existingService.image_storage_path;
    }
  }

  try {
    const updatedService = await Service.update(serviceId, payload);
    if (!updatedService) {
      throw new AppError('Service not found or no changes made', 404);
    }

    if (previousImagePathToDelete) {
      await deleteImage(previousImagePathToDelete);
    }

    res.json({
      success: true,
      message: 'Service updated successfully',
      data: updatedService,
    });
  } catch (error) {
    if (newlyUploadedImageMeta?.image_storage_path) {
      await deleteImage(newlyUploadedImageMeta.image_storage_path);
    }

    if (error.message === 'No valid fields to update') {
      throw new AppError(error.message, 400);
    }
    throw error;
  }
};

/**
 * Delete service
 */
const deleteService = async (req, res) => {
  const { serviceId } = req.params;

  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const service = await requireService(serviceId);

  if (service.business_owner_id !== businessOwner.business_owner_id) {
    throw new AppError('Unauthorized to delete this service', 403);
  }

  const deleted = await Service.delete(serviceId);
  if (!deleted) {
    throw new AppError('Service not found', 404);
  }

  await deleteImage(service.image_storage_path);

  res.json({
    success: true,
    message: 'Service deleted successfully',
  });
};

/**
 * Search services (public endpoint)
 */
const searchServices = async (req, res) => {
  const {
    category_id,
    business_owner_id,
    service_name,
    business_name,
    search,
    min_price,
    max_price,
    min_rating,
    limit = 20,
    offset = 0,
  } = req.query;

  const trimmedSearch = (search || '').trim();

  const filters = {
    category_id,
    business_owner_id,
    service_name: service_name || undefined,
    business_name: business_name || undefined,
    min_price: toFloat(min_price),
    max_price: toFloat(max_price),
    min_rating: toFloat(min_rating),
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  if (business_owner_id) {
    // When scoped to a single business, keep business_name filter off and
    // allow generic "search" to narrow down service names only.
    filters.business_name = undefined;
    if (!filters.service_name && trimmedSearch) {
      filters.service_name = trimmedSearch;
    }
  } else if (!filters.service_name && trimmedSearch) {
    // Global searches target service titles only.
    filters.service_name = trimmedSearch;
  }

  const services = await Service.search(filters);

  res.json({
    success: true,
    data: services,
  });
};

/**
 * Get services by business owner ID (public endpoint)
 */
const getServicesByBusinessOwner = async (req, res) => {
  const { businessOwnerId } = req.params;

  const business = await BusinessOwner.findById(businessOwnerId);

  if (!business) {
    throw new AppError('Business owner not found', 404);
  }

  const services = await Service.findByBusinessOwnerId(businessOwnerId);

  res.json({
    success: true,
    data: {
      business,
      services,
      service_count: services.length,
    },
  });
};

module.exports = {
  createService,
  getMyServices,
  getServiceById,
  updateService,
  deleteService,
  searchServices,
  getServicesByBusinessOwner
};
