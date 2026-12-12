import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(50).optional(),
  color: z.string().trim().max(20).optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.number().int().min(0).optional()
});

export const updateCategorySchema = createCategorySchema.partial();
