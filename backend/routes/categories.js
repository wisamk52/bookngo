const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   GET /api/categories
 * @desc    Get all categories
 * @access  Public
 */
router.get('/', asyncHandler(categoryController.getAllCategories));

/**
 * @route   GET /api/categories/stats
 * @desc    Get categories with business count and statistics
 * @access  Public
 */
router.get('/stats', asyncHandler(categoryController.getCategoriesWithStats));

/**
 * @route   GET /api/categories/:categoryId
 * @desc    Get category by ID
 * @access  Public
 */
router.get('/:categoryId', 
  [
    require('express-validator').param('categoryId')
      .isUUID()
      .withMessage('Invalid category ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(categoryController.getCategoryById)
);

/**
 * @route   POST /api/categories
 * @desc    Create a new category
 * @access  Private (Admin only)
 */
router.post('/', 
  authenticateToken,
  requireRole('admin'),
  [
    require('express-validator').body('name')
      .trim()
      .isLength({ min: 2, max: 255 })
      .withMessage('Category name must be between 2 and 255 characters'),
    require('express-validator').body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(categoryController.createCategory)
);

/**
 * @route   PUT /api/categories/:categoryId
 * @desc    Update category
 * @access  Private (Admin only)
 */
router.put('/:categoryId', 
  authenticateToken,
  requireRole('admin'),
  [
    require('express-validator').param('categoryId')
      .isUUID()
      .withMessage('Invalid category ID'),
    require('express-validator').body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 255 })
      .withMessage('Category name must be between 2 and 255 characters'),
    require('express-validator').body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(categoryController.updateCategory)
);

/**
 * @route   DELETE /api/categories/:categoryId
 * @desc    Delete category
 * @access  Private (Admin only)
 */
router.delete('/:categoryId', 
  authenticateToken,
  requireRole('admin'),
  [
    require('express-validator').param('categoryId')
      .isUUID()
      .withMessage('Invalid category ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(categoryController.deleteCategory)
);

module.exports = router;
