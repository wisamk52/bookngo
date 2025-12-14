const BusinessOwner = require('../models/BusinessOwner');
const Service = require('../models/Service');
const Appointment = require('../models/Appointment');
const Availability = require('../models/Availability');
const Customer = require('../models/Customer');
const Notification = require('../models/Notification');
const { toInteger, toFloat } = require('../utils/parsers');
const { requireBusinessOwner, getBusinessOwnerProfile } = require('../services/profileService');
const { requireAppointment } = require('../services/resourceService');
const { AppError } = require('../utils/errors');
const BusinessRating = require('../models/BusinessRating');
const { buildStoredImageMeta, deleteImage } = require('../utils/imageStorage');

const BUSINESS_IMAGE_SUBDIR = 'businesses';

const shouldClearImage = (value) => {
  if (value === undefined || value === null) {
    return false;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  const normalized = String(value).toLowerCase().trim();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
};

const sanitizeNullableString = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }
  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : null;
};

const parseLocation = (value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '') {
    return null;
  }

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (_error) {
    return undefined;
  }
};

/**
 * Create or update business owner profile
 */
const updateProfile = async (req, res) => {
  const userId = req.user.user_id;
  const profileData = { ...req.body };

  const existingProfile = await BusinessOwner.findByUserId(userId);
  let pendingUploadMeta = null;
  let previousImagePath = null;

  try {
    const removeLogo = shouldClearImage(profileData.remove_logo);
    delete profileData.remove_logo;

    if (profileData.business_name !== undefined) {
      profileData.business_name = String(profileData.business_name).trim();
    }

    if (profileData.category_id !== undefined) {
      const trimmedCategory = String(profileData.category_id).trim();
      profileData.category_id = trimmedCategory || null;
    }

    const parsedLocation = parseLocation(profileData.location);
    if (parsedLocation !== undefined) {
      profileData.location = parsedLocation;
    } else {
      delete profileData.location;
    }

    if (profileData.contact_info !== undefined) {
      profileData.contact_info = sanitizeNullableString(profileData.contact_info);
    }

    if (profileData.description !== undefined) {
      profileData.description = sanitizeNullableString(profileData.description);
    }

    if (req.file) {
      pendingUploadMeta = buildStoredImageMeta(req, req.file, BUSINESS_IMAGE_SUBDIR);
      profileData.profile_image_url = pendingUploadMeta.image_url;
      profileData.profile_image_storage_path = pendingUploadMeta.image_storage_path;
      if (existingProfile?.profile_image_storage_path) {
        previousImagePath = existingProfile.profile_image_storage_path;
      }
    } else if (removeLogo) {
      profileData.profile_image_url = null;
      profileData.profile_image_storage_path = null;
      if (existingProfile?.profile_image_storage_path) {
        previousImagePath = existingProfile.profile_image_storage_path;
      }
    }

    if (existingProfile) {
      await BusinessOwner.update(existingProfile.business_owner_id, profileData);
    } else {
      await BusinessOwner.create({
        user_id: userId,
        ...profileData,
      });
    }

    if (previousImagePath && previousImagePath !== pendingUploadMeta?.image_storage_path) {
      await deleteImage(previousImagePath);
    }
  } catch (error) {
    if (pendingUploadMeta?.image_storage_path) {
      await deleteImage(pendingUploadMeta.image_storage_path);
    }

    if (error.message === 'No valid fields to update') {
      throw new AppError(error.message, 400);
    }
    throw error;
  }

  const profile = await getBusinessOwnerProfile(userId);

  res.json({
    success: true,
    message: existingProfile ? 'Profile updated successfully' : 'Profile created successfully',
    data: profile,
  });
};

/**
 * Get business owner profile
 */
const getProfile = async (req, res) => {
  const profile = await requireBusinessOwner(req.user.user_id);

  res.json({
    success: true,
    data: profile,
  });
};

/**
 * Get business owner dashboard data
 */
const getDashboard = async (req, res) => {
  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const businessOwnerId = businessOwner.business_owner_id;

  const now = new Date();
  const upcomingAppointments = await Appointment.findByBusinessOwnerId(businessOwnerId, {
    statuses: ['pending', 'confirmed'],
    from_date: now.toISOString(),
    limit: 10,
  });

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const todayAppointments = await Appointment.findByBusinessOwnerId(businessOwnerId, {
    from_date: todayStart.toISOString(),
    to_date: todayEnd.toISOString(),
  });

  const services = await Service.findByBusinessOwnerId(businessOwnerId);
  const ratingSummary = await BusinessRating.getSummary({
    businessOwnerId,
    customerId: null,
  });
  const ownerWithLatestRating = {
    ...businessOwner,
    rating: ratingSummary.average_rating,
    rating_count: ratingSummary.rating_count,
  };
  const statsSummary = await Appointment.getBusinessOwnerStats(businessOwnerId, now);

  const stats = {
    total_services: services.length,
    total_bookings: statsSummary.total_bookings,
    completed_bookings: statsSummary.completed_bookings,
    pending_bookings: statsSummary.pending_bookings,
    confirmed_bookings: statsSummary.confirmed_bookings,
    cancelled_bookings: statsSummary.cancelled_bookings,
    upcoming_appointments: statsSummary.upcoming_appointments,
    today_appointments: statsSummary.today_appointments,
    total_revenue: statsSummary.total_revenue,
    today_revenue: statsSummary.today_revenue,
  };

  res.json({
    success: true,
    data: {
      business_owner: ownerWithLatestRating,
      rating_summary: ratingSummary,
      stats,
      upcoming_appointments: upcomingAppointments,
      today_appointments: todayAppointments,
      services,
    },
  });
};

/**
 * Get business owner appointments
 */
const getAppointments = async (req, res) => {
  const { status, from_date, to_date, limit = 20, offset = 0 } = req.query;

  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const options = {
    status,
    from_date,
    to_date,
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  const appointments = await Appointment.findByBusinessOwnerId(
    businessOwner.business_owner_id,
    options
  );

  res.json({
    success: true,
    data: appointments,
  });
};

/**
 * Update appointment status
 */
const updateAppointmentStatus = async (req, res) => {
  const { appointmentId } = req.params;
  const { status } = req.body;
  const businessOwner = await requireBusinessOwner(req.user.user_id, {
    includeAvailability: false,
  });

  const appointment = await requireAppointment(appointmentId);
  if (appointment.business_owner_id !== businessOwner.business_owner_id) {
    throw new AppError('Unauthorized to update this appointment', 403);
  }

  const updatedAppointment = await Appointment.updateStatus(appointmentId, status);
  if (!updatedAppointment) {
    throw new AppError('Failed to update appointment status', 500);
  }

  const customer = await Customer.findById(appointment.customer_id);
  if (customer?.user_id) {
    await Notification.createBookingUpdate(
      customer.user_id,
      {
        service_name: appointment.service_name,
        start_time: appointment.start_time,
      },
      status
    );
  }

  res.json({
    success: true,
    message: 'Appointment status updated successfully',
    data: updatedAppointment,
  });
};

/**
 * Search business owners (public endpoint)
 */
const searchBusinessOwners = async (req, res) => {
  const {
    category_id,
    business_name,
    search,
    min_rating,
    limit = 20,
    offset = 0,
  } = req.query;

  const filters = {
    category_id,
    business_name: business_name || search,
    min_rating: toFloat(min_rating),
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  const businessOwners = await BusinessOwner.search(filters);

  res.json({
    success: true,
    data: businessOwners,
  });
};

/**
 * Get public business owner profile
 */
const getPublicProfile = async (req, res) => {
  const { businessOwnerId } = req.params;

  const businessOwner = await BusinessOwner.findById(businessOwnerId);
  if (!businessOwner) {
    throw new AppError('Business owner not found', 404);
  }

  const services = await Service.findByBusinessOwnerId(businessOwnerId);
  const availability = await Availability.findByBusinessOwnerId(businessOwnerId);
  const ratingSummary = await BusinessRating.getSummary({
    businessOwnerId,
    customerId: null,
  });
  const ownerWithRating = {
    ...businessOwner,
    rating: ratingSummary.average_rating,
    rating_count: ratingSummary.rating_count,
  };

  res.json({
    success: true,
    data: {
      business_owner: ownerWithRating,
      services,
      availability,
      rating_summary: ratingSummary,
    },
  });
};

module.exports = {
  updateProfile,
  getProfile,
  getDashboard,
  getAppointments,
  updateAppointmentStatus,
  searchBusinessOwners,
  getPublicProfile
};
