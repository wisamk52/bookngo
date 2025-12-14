const path = require('path');
const fs = require('fs/promises');

const uploadsRoot = path.join(__dirname, '..', 'uploads');

const normalizeRelativePath = (relativePath) => {
  if (!relativePath) {
    return null;
  }

  return relativePath.replace(/\\/g, '/');
};

const buildPublicImageUrl = (req, relativePath) => {
  const normalized = normalizeRelativePath(relativePath);
  if (!normalized) {
    return null;
  }

  const host = req.get('x-forwarded-host') || req.get('host');
  const protocolHeader = req.get('x-forwarded-proto');
  const protocol = protocolHeader || req.protocol || 'http';

  return `${protocol}://${host}/uploads/${normalized}`;
};

const buildStoredImageMeta = (req, file, subdirectory) => {
  if (!file) {
    return {
      image_url: null,
      image_storage_path: null,
    };
  }

  const normalizedDir = subdirectory.replace(/\\/g, '/');
  const relativePath = path.posix.join(normalizedDir, file.filename);

  return {
    image_url: buildPublicImageUrl(req, relativePath),
    image_storage_path: relativePath,
  };
};

const deleteImage = async (relativePath) => {
  if (!relativePath) {
    return;
  }

  const absolutePath = path.join(uploadsRoot, relativePath);

  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(`Failed to delete stored image (${absolutePath}):`, error);
    }
  }
};

module.exports = {
  uploadsRoot,
  buildPublicImageUrl,
  buildStoredImageMeta,
  deleteImage,
};
