const User = require('../models/User');
const BusinessOwner = require('../models/BusinessOwner');
const Customer = require('../models/Customer');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');
const { buildProfileForUser } = require('../services/profileService');
const { AppError } = require('../utils/errors');
const { withTransaction } = require('../utils/db');

const sanitizeUser = (user) => ({
  user_id: user.user_id,
  email: user.email,
  role: user.role,
  created_at: user.created_at,
});

const buildAuthPayload = async (user) => {
  const profile = await buildProfileForUser(user);
  const token = generateToken({
    userId: user.user_id,
    email: user.email,
    role: user.role,
  });

  return {
    user: sanitizeUser(user),
    profile,
    token,
  };
};

const ensureProfileData = (role, profileData) => {
  if (!profileData || typeof profileData !== 'object') {
    throw new AppError('Profile data is required for registration', 400);
  }

  const requiredFieldsByRole = {
    business_owner: ['business_name', 'category_id'],
    customer: ['first_name', 'last_name'],
  };

  const requiredFields = requiredFieldsByRole[role] || [];
  const missing = requiredFields.filter(
    (field) => profileData[field] === undefined || profileData[field] === null || profileData[field] === ''
  );

  if (missing.length > 0) {
    throw new AppError(`Missing required profile fields: ${missing.join(', ')}`, 400);
  }
};

/**
 * Register a new user
 */
const register = async (req, res) => {
  const { email, password, role, profile_data } = req.body;
  const allowedRoles = new Set(['business_owner', 'customer']);

  if (!allowedRoles.has(role)) {
    throw new AppError('Unsupported role provided', 400);
  }
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail) {
    throw new AppError('Email is required', 400);
  }

  ensureProfileData(role, profile_data);

  const existingUser = await User.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('User with this email already exists', 400);
  }

  const password_hash = await hashPassword(password);

  const user = await withTransaction(async (client) => {
    const createdUser = await User.create(
      {
        email: normalizedEmail,
        password_hash,
        role,
      },
      client
    );

    if (role === 'business_owner') {
      await BusinessOwner.create(
        {
          user_id: createdUser.user_id,
          ...profile_data,
        },
        client
      );
    } else if (role === 'customer') {
      await Customer.create(
        {
          user_id: createdUser.user_id,
          ...profile_data,
        },
        client
      );
    }

    return createdUser;
  });

  const authPayload = await buildAuthPayload(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: authPayload,
  });
};

/**
 * Login user
 */
const login = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  const user = await User.findByEmail(normalizedEmail);
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await comparePassword(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const authPayload = await buildAuthPayload(user);

  res.json({
    success: true,
    message: 'Login successful',
    data: authPayload,
  });
};

/**
 * Get current user profile
 */
const getProfile = async (req, res) => {
  const user = await User.findById(req.user.user_id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const profile = await buildProfileForUser(user);

  res.json({
    success: true,
    data: {
      user: sanitizeUser(user),
      profile,
    },
  });
};

/**
 * Change password
 */
const changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  const userId = req.user.user_id;

  const user = await User.findByEmail(req.user.email);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const isCurrentPasswordValid = await comparePassword(current_password, user.password_hash);
  if (!isCurrentPasswordValid) {
    throw new AppError('Current password is incorrect', 400);
  }

  const newPasswordHash = await hashPassword(new_password);

  const updated = await User.updatePassword(userId, newPasswordHash);
  if (!updated) {
    throw new AppError('Failed to update password', 500);
  }

  res.json({
    success: true,
    message: 'Password updated successfully',
  });
};

/**
 * Refresh token
 */
const refreshToken = async (req, res) => {
  const token = generateToken({
    userId: req.user.user_id,
    email: req.user.email,
    role: req.user.role,
  });

  res.json({
    success: true,
    message: 'Token refreshed successfully',
    data: { token },
  });
};

module.exports = {
  register,
  login,
  getProfile,
  changePassword,
  refreshToken
};
