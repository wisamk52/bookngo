const BusinessRating = require('../models/BusinessRating');
const { requireCustomer, getCustomerProfile } = require('../services/profileService');
const { requireBusinessOwnerById } = require('../services/resourceService');
const { AppError } = require('../utils/errors');

const parseRatingValue = (input) => {
  const value = typeof input === 'string' ? parseFloat(input) : input;
  if (Number.isNaN(value)) {
    return null;
  }
  return value;
};

const submitRating = async (req, res) => {
  const { businessOwnerId } = req.params;
  const { rating, comment } = req.body;

  const numericRating = parseRatingValue(rating);
  if (numericRating === null) {
    throw new AppError('Rating must be a valid number', 400);
  }

  if (numericRating < 1 || numericRating > 5) {
    throw new AppError('Rating must be between 1 and 5', 400);
  }

  await requireBusinessOwnerById(businessOwnerId);
  const customer = await requireCustomer(req.user.user_id);

  const summary = await BusinessRating.upsert({
    businessOwnerId,
    customerId: customer.customer_id,
    rating: numericRating,
    comment: comment?.trim() || null,
  });

  res.status(201).json({
    success: true,
    message: 'Rating saved successfully',
    data: summary,
  });
};

const getRatingsForBusiness = async (req, res) => {
  const { businessOwnerId } = req.params;

  await requireBusinessOwnerById(businessOwnerId);

  let customerId = null;
  if (req.user?.role === 'customer') {
    const customer = await getCustomerProfile(req.user.user_id, { require: false });
    customerId = customer?.customer_id || null;
  }

  const summary = await BusinessRating.getSummary({
    businessOwnerId,
    customerId,
  });

  const ratings = await BusinessRating.listByBusiness(businessOwnerId);

  res.json({
    success: true,
    data: {
      summary,
      ratings,
    },
  });
};

module.exports = {
  submitRating,
  getRatingsForBusiness,
};
