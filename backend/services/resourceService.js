const Appointment = require('../models/Appointment');
const Service = require('../models/Service');
const Category = require('../models/Category');
const BusinessOwner = require('../models/BusinessOwner');
const { AppError } = require('../utils/errors');

const requireService = async (serviceId) => {
  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  return service;
};

const requireAppointment = async (appointmentId) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new AppError('Appointment not found', 404);
  }
  return appointment;
};

const requireCategory = async (categoryId) => {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Category not found', 404);
  }
  return category;
};

const requireBusinessOwnerById = async (businessOwnerId) => {
  const businessOwner = await BusinessOwner.findById(businessOwnerId);
  if (!businessOwner) {
    throw new AppError('Business owner not found', 404);
  }
  return businessOwner;
};

module.exports = {
  requireService,
  requireAppointment,
  requireCategory,
  requireBusinessOwnerById,
};
