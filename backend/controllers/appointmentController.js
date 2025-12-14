const Appointment = require('../models/Appointment');
const BusinessOwner = require('../models/BusinessOwner');
const Customer = require('../models/Customer');
const Notification = require('../models/Notification');
const { requireCustomer, requireBusinessOwner } = require('../services/profileService');
const { requireService, requireAppointment } = require('../services/resourceService');
const { AppError } = require('../utils/errors');

/**
 * Create a new appointment (booking)
 */
const createAppointment = async (req, res) => {
  const { service_id, start_time } = req.body;
  if (!service_id || !start_time) {
    throw new AppError('service_id and start_time are required', 400);
  }

  const userId = req.user.user_id;
  const customer = await requireCustomer(userId);
  const service = await requireService(service_id);

  const startDateTime = new Date(start_time);
  const endDateTime = new Date(startDateTime.getTime() + service.duration_minutes * 60000);

  if (Number.isNaN(startDateTime.getTime())) {
    throw new AppError('start_time must be a valid ISO 8601 date string', 400);
  }

  const hasConflict = await Appointment.hasConflict(
    service_id,
    startDateTime.toISOString(),
    endDateTime.toISOString()
  );

  if (hasConflict) {
    throw new AppError('This time slot is not available', 400);
  }

  const appointment = await Appointment.create({
    customer_id: customer.customer_id,
    service_id,
    business_owner_id: service.business_owner_id,
    start_time: startDateTime.toISOString(),
    end_time: endDateTime.toISOString(),
  });

  const businessOwner = await BusinessOwner.findById(service.business_owner_id);

  if (businessOwner) {
    await Notification.createNewBookingNotification(businessOwner.user_id, {
      service_name: service.name,
      start_time: startDateTime.toISOString(),
      customer_name: `${customer.first_name} ${customer.last_name}`,
    });

    await Notification.createBookingConfirmation(userId, {
      service_name: service.name,
      start_time: startDateTime.toISOString(),
    });
  }

  res.status(201).json({
    success: true,
    message: 'Appointment booked successfully',
    data: appointment,
  });
};

/**
 * Get appointment by ID
 */
const getAppointmentById = async (req, res) => {
  const { appointmentId } = req.params;
  const appointment = await requireAppointment(appointmentId);

  const userId = req.user.user_id;
  let hasAccess = false;

  if (req.user.role === 'customer') {
    const customer = await requireCustomer(userId);
    hasAccess = appointment.customer_id === customer.customer_id;
  } else if (req.user.role === 'business_owner') {
    const businessOwner = await requireBusinessOwner(userId, { includeAvailability: false });
    hasAccess = appointment.business_owner_id === businessOwner.business_owner_id;
  }

  if (!hasAccess) {
    throw new AppError('Unauthorized to view this appointment', 403);
  }

  res.json({
    success: true,
    data: appointment,
  });
};

/**
 * Update appointment status
 */
const updateAppointmentStatus = async (req, res) => {
  const { appointmentId } = req.params;
  const { status } = req.body;
  const userId = req.user.user_id;

  const appointment = await requireAppointment(appointmentId);

  let hasPermission = false;
  let notificationUserId = null;

  if (req.user.role === 'business_owner') {
    const businessOwner = await requireBusinessOwner(userId, { includeAvailability: false });
    hasPermission = appointment.business_owner_id === businessOwner.business_owner_id;

    if (hasPermission) {
      const customer = await Customer.findById(appointment.customer_id);
      notificationUserId = customer?.user_id || null;
    }
  } else if (req.user.role === 'customer' && status === 'cancelled') {
    const customer = await requireCustomer(userId);
    hasPermission = appointment.customer_id === customer.customer_id;

    if (hasPermission) {
      const businessOwner = await BusinessOwner.findById(appointment.business_owner_id);
      notificationUserId = businessOwner?.user_id || null;
    }
  }

  if (!hasPermission) {
    throw new AppError('Unauthorized to update this appointment', 403);
  }

  const updatedAppointment = await Appointment.updateStatus(appointmentId, status);
  if (!updatedAppointment) {
    throw new AppError('Failed to update appointment status', 500);
  }

  if (notificationUserId) {
    await Notification.createBookingUpdate(
      notificationUserId,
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
 * Get available time slots for a service
 */
const getAvailableSlots = async (req, res) => {
  const { serviceId } = req.params;
  const { date } = req.query;

  if (!date) {
    throw new AppError('Date parameter is required', 400);
  }

  const service = await requireService(serviceId);

  const availableSlots = await Appointment.getAvailableSlots(
    serviceId,
    date,
    service.duration_minutes
  );

  res.json({
    success: true,
    data: {
      service_id: serviceId,
      date,
      duration_minutes: service.duration_minutes,
      available_slots: availableSlots,
    },
  });
};

/**
 * Cancel appointment
 */
const cancelAppointment = async (req, res) => {
  const { appointmentId } = req.params;
  const userId = req.user.user_id;

  const appointment = await requireAppointment(appointmentId);

  let hasPermission = false;
  let notificationUserId = null;

  if (req.user.role === 'customer') {
    const customer = await requireCustomer(userId);
    hasPermission = appointment.customer_id === customer.customer_id;

    if (hasPermission) {
      const businessOwner = await BusinessOwner.findById(appointment.business_owner_id);
      notificationUserId = businessOwner?.user_id || null;
    }
  } else if (req.user.role === 'business_owner') {
    const businessOwner = await requireBusinessOwner(userId, { includeAvailability: false });
    hasPermission = appointment.business_owner_id === businessOwner.business_owner_id;

    if (hasPermission) {
      const customer = await Customer.findById(appointment.customer_id);
      notificationUserId = customer?.user_id || null;
    }
  }

  if (!hasPermission) {
    throw new AppError('Unauthorized to cancel this appointment', 403);
  }

  const cancelled = await Appointment.cancel(appointmentId);
  if (!cancelled) {
    throw new AppError('Cannot cancel this appointment (may already be completed or cancelled)', 400);
  }

  if (notificationUserId) {
    await Notification.createBookingUpdate(
      notificationUserId,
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

module.exports = {
  createAppointment,
  getAppointmentById,
  updateAppointmentStatus,
  getAvailableSlots,
  cancelAppointment
};
