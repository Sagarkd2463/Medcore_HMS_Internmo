import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const createDepartmentSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Department name must contain at least 2 characters")
      .max(100, "Department name cannot exceed 100 characters"),

    code: z
      .string()
      .trim()
      .min(2, "Department code must contain at least 2 characters")
      .max(20, "Department code cannot exceed 20 characters")
      .regex(
        /^[A-Za-z0-9_-]+$/,
        "Department code can contain only letters, numbers, hyphens and underscores",
      ),

    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters")
      .optional(),

    headDoctor: objectIdSchema.nullable().optional(),

    location: z
      .string()
      .trim()
      .max(200, "Location cannot exceed 200 characters")
      .optional(),

    isActive: z.boolean().optional(),
  })
  .strict();

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),

    code: z
      .string()
      .trim()
      .min(2)
      .max(20)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),

    description: z.string().trim().max(1000).optional(),

    headDoctor: objectIdSchema.nullable().optional(),

    location: z.string().trim().max(200).optional(),

    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const departmentIdParamSchema = z
  .object({
    departmentId: objectIdSchema,
  })
  .strict();

export const departmentQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    isActive: z.enum(["true", "false"]).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    sortBy: z
      .enum(["name", "code", "createdAt", "updatedAt"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
