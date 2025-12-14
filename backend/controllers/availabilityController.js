const Availability = require('../models/Availability');
const { requireBusinessOwner } = require('../services/profileService');
const { timeStringToMinutes, minutesToTimeString } = require('../utils/time');
const { AppError, assertCondition } = require('../utils/errors');

const parseSlotPayload = ({ day_of_week, start_time, end_time }) => {
  const dayOfWeek = Number(day_of_week);
  assertCondition(Number.isInteger(dayOfWeek) && dayOfWeek >= 0 && dayOfWeek <= 6, 'day_of_week must be an integer between 0 (Sunday) and 6 (Saturday)');

  const startMinutes = timeStringToMinutes(start_time);
  const endMinutes = timeStringToMinutes(end_time);

  if (Number.isNaN(startMinutes) || Number.isNaN(endMinutes)) {
    throw new AppError('start_time and end_time must be in HH:MM format', 400);
  }

  assertCondition(startMinutes < endMinutes, 'Start time must be earlier than end time');

  return { dayOfWeek, startMinutes, endMinutes };
};

const getMyAvailability = async (req, res) => {
  const businessOwner = await requireBusinessOwner(req.user.user_id);
  const availability = await Availability.findByBusinessOwnerId(businessOwner.business_owner_id);

  res.json({
    success: true,
    data: availability,
  });
};

const createAvailabilitySlot = async (req, res) => {
  const businessOwner = await requireBusinessOwner(req.user.user_id);

  const { dayOfWeek, startMinutes, endMinutes } = parseSlotPayload(req.body);

  const hasOverlap = await Availability.hasOverlap({
    businessOwnerId: businessOwner.business_owner_id,
    dayOfWeek,
    startMinutes,
    endMinutes,
  });

  if (hasOverlap) {
    throw new AppError('This time range overlaps with an existing availability slot', 400);
  }

  const created = await Availability.createSlot({
    businessOwnerId: businessOwner.business_owner_id,
    dayOfWeek,
    startMinutes,
    endMinutes,
  });

  const availability = await Availability.findByBusinessOwnerId(businessOwner.business_owner_id);

  res.status(201).json({
    success: true,
    message: 'Availability slot created',
    data: {
      availability_id: created.availability_id,
      day_of_week: dayOfWeek,
      start_time: minutesToTimeString(startMinutes),
      end_time: minutesToTimeString(endMinutes),
      availability,
    },
  });
};

const updateAvailabilitySlot = async (req, res) => {
  const userId = req.user.user_id;
  const { availabilityId } = req.params;
  const businessOwner = await requireBusinessOwner(userId);

  const existing = await Availability.findById(availabilityId);
  if (!existing || existing.business_owner_id !== businessOwner.business_owner_id) {
    throw new AppError('Availability slot not found', 404);
  }

  const { dayOfWeek, startMinutes, endMinutes } = parseSlotPayload(req.body);

  const hasOverlap = await Availability.hasOverlap({
    businessOwnerId: businessOwner.business_owner_id,
    dayOfWeek,
    startMinutes,
    endMinutes,
    excludeAvailabilityId: availabilityId,
  });

  if (hasOverlap) {
    throw new AppError('This time range overlaps with an existing availability slot', 400);
  }

  const updated = await Availability.updateSlot({
    availabilityId,
    businessOwnerId: businessOwner.business_owner_id,
    dayOfWeek,
    startMinutes,
    endMinutes,
  });

  assertCondition(updated, 'Failed to update availability slot', 500);

  const availability = await Availability.findByBusinessOwnerId(businessOwner.business_owner_id);

  res.json({
    success: true,
    message: 'Availability slot updated',
    data: availability,
  });
};

const deleteAvailabilitySlot = async (req, res) => {
  const userId = req.user.user_id;
  const { availabilityId } = req.params;
  const businessOwner = await requireBusinessOwner(userId);

  const deleted = await Availability.deleteSlot({
    availabilityId,
    businessOwnerId: businessOwner.business_owner_id,
  });

  if (!deleted) {
    throw new AppError('Availability slot not found', 404);
  }

  const availability = await Availability.findByBusinessOwnerId(businessOwner.business_owner_id);

  res.json({
    success: true,
    message: 'Availability slot deleted',
    data: availability,
  });
};

const getAvailabilityForPublic = async (req, res) => {
  const { businessOwnerId } = req.params;
  const availability = await Availability.findByBusinessOwnerId(businessOwnerId);

  res.json({
    success: true,
    data: availability,
  });
};

module.exports = {
  getMyAvailability,
  createAvailabilitySlot,
  updateAvailabilitySlot,
  deleteAvailabilitySlot,
  getAvailabilityForPublic,
};
