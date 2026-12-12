import Category from '../models/Category.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

export async function listCategories({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
}

export async function createCategory(data) {
  const existing = await Category.findOne({ name: { $regex: `^${data.name}$`, $options: 'i' } });
  if (existing) {
    throw new ApiError(409, 'Category with this name already exists', ERROR_CODES.CONFLICT);
  }
  const category = await Category.create(data);
  return category;
}

export async function updateCategory(categoryId, updates) {
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new ApiError(404, 'Category not found', ERROR_CODES.NOT_FOUND);
  }
  Object.assign(category, updates);
  await category.save();
  return category;
}

export async function deleteCategory(categoryId) {
  const category = await Category.findByIdAndDelete(categoryId);
  if (!category) {
    throw new ApiError(404, 'Category not found', ERROR_CODES.NOT_FOUND);
  }
  return category;
}
