const Customer = require('../models/Customer');
const Appointment = require('../models/Appointment');
const BusinessOwner = require('../models/BusinessOwner');
const Notification = require('../models/Notification');
const CustomerPreference = require('../models/CustomerPreference');
const FavoriteService = require('../models/FavoriteService');
const FavoriteBusiness = require('../models/FavoriteBusiness');
const { toInteger } = require('../utils/parsers');
const { requireCustomer } = require('../services/profileService');
const { requireAppointment, requireService, requireBusinessOwnerById } = require('../services/resourceService');
const { AppError } = require('../utils/errors');
const { buildStoredImageMeta, deleteImage } = require('../utils/imageStorage');

const CUSTOMER_IMAGE_SUBDIR = 'customers';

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

const sanitizeRequiredString = (value, fallback = '') => {
  if (value === undefined || value === null) {
    return fallback;
  }
  return String(value).trim();
};

/**
 * Create or update customer profile
 */
const updateProfile = async (req, res) => {
  const userId = req.user.user_id;
  const profileData = { ...req.body };

  const existingProfile = await Customer.findByUserId(userId);
  let pendingUploadMeta = null;
  let previousImagePath = null;

  try {
    const removeProfileImage = shouldClearImage(profileData.remove_profile_image);
    delete profileData.remove_profile_image;

    if (profileData.first_name !== undefined) {
      profileData.first_name = sanitizeRequiredString(profileData.first_name);
    }

    if (profileData.last_name !== undefined) {
      profileData.last_name = sanitizeRequiredString(profileData.last_name);
    }

    if (req.file) {
      pendingUploadMeta = buildStoredImageMeta(req, req.file, CUSTOMER_IMAGE_SUBDIR);
      profileData.profile_image_url = pendingUploadMeta.image_url;
      profileData.profile_image_storage_path = pendingUploadMeta.image_storage_path;
      if (existingProfile?.profile_image_storage_path) {
        previousImagePath = existingProfile.profile_image_storage_path;
      }
    } else if (removeProfileImage) {
      profileData.profile_image_url = null;
      profileData.profile_image_storage_path = null;
      if (existingProfile?.profile_image_storage_path) {
        previousImagePath = existingProfile.profile_image_storage_path;
      }
    }

    if (existingProfile) {
      await Customer.update(existingProfile.customer_id, profileData);
    } else {
      await Customer.create({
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

  const customer = await requireCustomer(userId);

  res.json({
    success: true,
    message: existingProfile ? 'Profile updated successfully' : 'Profile created successfully',
    data: customer,
  });
};

/**
 * Get customer profile
 */
const getProfile = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);

  res.json({
    success: true,
    data: customer,
  });
};

/**
 * Get customer appointments
 */
const getAppointments = async (req, res) => {
  const {
    status,
    future_only,
    limit = 20,
    offset = 0,
  } = req.query;

  const customer = await requireCustomer(req.user.user_id);

  const statusList = status
    ? status
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
    : undefined;

  const futureOnly = future_only === true || future_only === 'true' || future_only === '1';

  const options = {
    statuses: statusList,
    ...(futureOnly
      ? { from_date: new Date().toISOString(), order: 'asc' }
      : {}),
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  const appointments = await Appointment.findByCustomerId(
    customer.customer_id,
    options
  );

  res.json({
    success: true,
    data: appointments,
  });
};

/**
 * Get customer booking history
 */
const getBookingHistory = async (req, res) => {
  const {
    status,
    from_date,
    to_date,
    limit = 20,
    offset = 0,
  } = req.query;

  const customer = await requireCustomer(req.user.user_id);

  const options = {
    status,
    from_date,
    to_date,
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  const bookingHistory = await Customer.getBookingHistory(
    customer.customer_id,
    options
  );

  res.json({
    success: true,
    data: bookingHistory,
  });
};

/**
 * Cancel appointment
 */
const cancelAppointment = async (req, res) => {
  const { appointmentId } = req.params;

  const appointment = await requireAppointment(appointmentId);
  const customer = await requireCustomer(req.user.user_id);

  if (appointment.customer_id !== customer.customer_id) {
    throw new AppError('Unauthorized to cancel this appointment', 403);
  }

  if (['completed', 'cancelled'].includes(appointment.status)) {
    throw new AppError(`Cannot cancel appointment that is already ${appointment.status}`, 400);
  }

  const cancelled = await Appointment.cancel(appointmentId);
  if (!cancelled) {
    throw new AppError('Failed to cancel appointment', 500);
  }

  const businessOwner = await BusinessOwner.findById(appointment.business_owner_id);
  if (businessOwner?.user_id) {
    await Notification.createBookingUpdate(
      businessOwner.user_id,
      {
        service_name: appointment.service_name,
        start_time: appointment.start_time,
      },
      'cancelled'
    );
  }

  res.json({
    success: true,
    message: 'Appointment cancelled successfully',
  });
};

const listFavoriteServices = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);
  const favorites = await FavoriteService.listByCustomer(customer.customer_id);

  res.json({
    success: true,
    data: favorites,
  });
};

const addFavoriteService = async (req, res) => {
  const { service_id: serviceId } = req.body;
  if (!serviceId) {
    throw new AppError('service_id is required', 400);
  }

  const customer = await requireCustomer(req.user.user_id);
  await requireService(serviceId);

  await FavoriteService.add({ customerId: customer.customer_id, serviceId });
  const favorites = await FavoriteService.listByCustomer(customer.customer_id);

  res.status(201).json({
    success: true,
    message: 'Service added to favorites',
    data: favorites,
  });
};

const removeFavoriteService = async (req, res) => {
  const { serviceId } = req.params;
  if (!serviceId) {
    throw new AppError('serviceId is required', 400);
  }

  const customer = await requireCustomer(req.user.user_id);
  const removed = await FavoriteService.remove({
    customerId: customer.customer_id,
    serviceId,
  });

  if (!removed) {
    throw new AppError('Favorite service not found', 404);
  }

  const favorites = await FavoriteService.listByCustomer(customer.customer_id);

  res.json({
    success: true,
    message: 'Service removed from favorites',
    data: favorites,
  });
};

const listFavoriteBusinesses = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);
  const favorites = await FavoriteBusiness.listByCustomer(customer.customer_id);

  res.json({
    success: true,
    data: favorites,
  });
};

const addFavoriteBusiness = async (req, res) => {
  const { business_owner_id: businessOwnerId } = req.body;
  if (!businessOwnerId) {
    throw new AppError('business_owner_id is required', 400);
  }

  const customer = await requireCustomer(req.user.user_id);
  await requireBusinessOwnerById(businessOwnerId);

  await FavoriteBusiness.add({
    customerId: customer.customer_id,
    businessOwnerId,
  });

  const favorites = await FavoriteBusiness.listByCustomer(customer.customer_id);

  res.status(201).json({
    success: true,
    message: 'Business added to favorites',
    data: favorites,
  });
};

const removeFavoriteBusiness = async (req, res) => {
  const { businessOwnerId } = req.params;
  if (!businessOwnerId) {
    throw new AppError('businessOwnerId is required', 400);
  }

  const customer = await requireCustomer(req.user.user_id);
  const removed = await FavoriteBusiness.remove({
    customerId: customer.customer_id,
    businessOwnerId,
  });

  if (!removed) {
    throw new AppError('Favorite business not found', 404);
  }

  const favorites = await FavoriteBusiness.listByCustomer(customer.customer_id);

  res.json({
    success: true,
    message: 'Business removed from favorites',
    data: favorites,
  });
};

/**
 * Get customer dashboard data
 */
const getDashboard = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);
  const customerId = customer.customer_id;

  const upcomingAppointments = await Appointment.findByCustomerId(customerId, {
    statuses: ['pending', 'confirmed'],
    from_date: new Date().toISOString(),
    limit: 5,
    order: 'asc',
  });

  const recentBookings = await Customer.getBookingHistory(customerId, {
    limit: 5,
  });

  const statsSummary = await Appointment.getCustomerStats(customerId);
  const stats = {
    total_bookings: statsSummary.total_bookings,
    upcoming_appointments: statsSummary.upcoming_appointments,
    completed_bookings: statsSummary.completed_bookings,
    cancelled_bookings: statsSummary.cancelled_bookings,
    pending_bookings: statsSummary.pending_bookings,
    confirmed_bookings: statsSummary.confirmed_bookings,
    active_bookings: statsSummary.pending_bookings + statsSummary.confirmed_bookings,
    total_spent: statsSummary.total_spent,
  };

  res.json({
    success: true,
    data: {
      customer,
      stats,
      upcoming_appointments: upcomingAppointments,
      recent_bookings: recentBookings,
    },
  });
};

const getPreferences = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);
  const preferences = await CustomerPreference.getByCustomerId(customer.customer_id);

  res.json({
    success: true,
    data: preferences,
  });
};

const updatePreferences = async (req, res) => {
  const customer = await requireCustomer(req.user.user_id);
  const preferences = await CustomerPreference.upsert(customer.customer_id, req.body || {});

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    data: preferences,
  });
};

module.exports = {
  updateProfile,
  getProfile,
  getAppointments,
  getBookingHistory,
  cancelAppointment,
  listFavoriteServices,
  addFavoriteService,
  removeFavoriteService,
  listFavoriteBusinesses,
  addFavoriteBusiness,
  removeFavoriteBusiness,
  getDashboard,
  getPreferences,
  updatePreferences,
};
