const BusinessOwner = require('../models/BusinessOwner');
const Customer = require('../models/Customer');
const Availability = require('../models/Availability');
const { AppError } = require('../utils/errors');

const withAvailability = async (businessOwner, includeAvailability) => {
  if (!businessOwner) {
    return null;
  }

  if (!includeAvailability) {
    return businessOwner;
  }

  const availability = await Availability.findByBusinessOwnerId(
    businessOwner.business_owner_id
  );

  return {
    ...businessOwner,
    availability,
  };
};

const getBusinessOwnerProfile = async (
  userId,
  { require = false, includeAvailability = true } = {}
) => {
  const businessOwner = await BusinessOwner.findByUserId(userId);

  if (!businessOwner) {
    if (require) {
      throw new AppError('Business owner profile not found', 404);
    }
    return null;
  }

  return withAvailability(businessOwner, includeAvailability);
};

const requireBusinessOwner = async (userId, options = {}) => {
  return getBusinessOwnerProfile(userId, { require: true, ...options });
};

const getCustomerProfile = async (userId, { require = false } = {}) => {
  const customer = await Customer.findByUserId(userId);

  if (!customer && require) {
    throw new AppError('Customer profile not found', 404);
  }

  return customer || null;
};

const requireCustomer = async (userId) => {
  return getCustomerProfile(userId, { require: true });
};

const buildProfileForUser = async (user, options = {}) => {
  const userId = user.user_id || user.userId;

  switch (user.role) {
    case 'business_owner':
      return getBusinessOwnerProfile(userId, {
        includeAvailability: true,
        ...options.businessOwner,
      });
    case 'customer':
      return getCustomerProfile(userId, options.customer);
    default:
      return null;
  }
};

module.exports = {
  getBusinessOwnerProfile,
  requireBusinessOwner,
  getCustomerProfile,
  requireCustomer,
  buildProfileForUser,
};
