const Category = require('../models/Category');
const { requireCategory } = require('../services/resourceService');
const { AppError } = require('../utils/errors');

/**
 * Get all categories
 */
const getAllCategories = async (req, res) => {
  const categories = await Category.findAll();

  res.json({
    success: true,
    data: categories,
  });
};

/**
 * Get category by ID
 */
const getCategoryById = async (req, res) => {
  const { categoryId } = req.params;

  const category = await requireCategory(categoryId);

  res.json({
    success: true,
    data: category,
  });
};

/**
 * Create a new category (admin only - for now, any authenticated user can create)
 */
const createCategory = async (req, res) => {
  const { name, description } = req.body;

  const existingCategory = await Category.findByName(name);
  if (existingCategory) {
    throw new AppError('Category with this name already exists', 400);
  }

  const category = await Category.create({ name, description });

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: category,
  });
};

/**
 * Update category (admin only - for now, any authenticated user can update)
 */
const updateCategory = async (req, res) => {
  const { categoryId } = req.params;
  const updateData = req.body;

  const existingCategory = await requireCategory(categoryId);

  if (updateData.name && updateData.name !== existingCategory.name) {
    const duplicateCategory = await Category.findByName(updateData.name);
    if (duplicateCategory) {
      throw new AppError('Category with this name already exists', 400);
    }
  }

  try {
    const updatedCategory = await Category.update(categoryId, updateData);
    if (!updatedCategory) {
      throw new AppError('Failed to update category', 500);
    }

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory,
    });
  } catch (error) {
    if (error.message === 'No valid fields to update') {
      throw new AppError(error.message, 400);
    }
    throw error;
  }
};

/**
 * Delete category (admin only - for now, any authenticated user can delete)
 */
const deleteCategory = async (req, res) => {
  const { categoryId } = req.params;

  try {
    const deleted = await Category.delete(categoryId);
    if (!deleted) {
      throw new AppError('Category not found', 404);
    }
  } catch (error) {
    if (error.message.includes('Cannot delete category with associated business owners')) {
      throw new AppError('Cannot delete category that has associated business owners', 400);
    }
    throw error;
  }

  res.json({
    success: true,
    message: 'Category deleted successfully',
  });
};

/**
 * Get categories with business count and statistics
 */
const getCategoriesWithStats = async (req, res) => {
  const categories = await Category.getCategoriesWithBusinessCount();

  res.json({
    success: true,
    data: categories,
  });
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoriesWithStats
};
