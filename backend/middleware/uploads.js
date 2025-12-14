const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { AppError } = require('../utils/errors');

const uploadsRoot = path.join(__dirname, '..', 'uploads');

const subdirectories = {
  services: path.join(uploadsRoot, 'services'),
  businesses: path.join(uploadsRoot, 'businesses'),
  customers: path.join(uploadsRoot, 'customers'),
};

Object.values(subdirectories).forEach((dirPath) => {
  fs.mkdirSync(dirPath, { recursive: true });
});

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const generateFilename = (originalName = '') => {
  const timestamp = Date.now();
  const random = Math.round(Math.random() * 1e9);
  const ext = path.extname(originalName).toLowerCase();
  const sanitizedExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
  return `${timestamp}-${random}${sanitizedExt}`;
};

const createStorage = (targetDir) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      cb(null, generateFilename(file.originalname || ''));
    },
  });

const fileFilter = (_req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Unsupported image type. Please upload JPEG, PNG, WEBP, or GIF files.', 400));
  }
};

const createUploader = (targetDir, fieldName) =>
  multer({
    storage: createStorage(targetDir),
    fileFilter,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
  }).single(fieldName);

module.exports = {
  serviceImageUpload: createUploader(subdirectories.services, 'image'),
  businessLogoUpload: createUploader(subdirectories.businesses, 'logo'),
  customerProfileUpload: createUploader(subdirectories.customers, 'profile_image'),
  uploadsRoot,
  subdirectories,
  allowedMimeTypes,
};
