import { z } from "zod";
import mongoose from "mongoose";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),

  phone: z.string().trim().nullable().optional(),

  avatar: z.string().trim().url().or(z.literal("")).optional(),
});

export const userIdSchema = z.object({
  id: z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), {
    message: "Invalid user ID",
  }),
});

export const userQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  role: z
    .enum([
      "SUPER_ADMIN",
      "HOSPITAL_ADMIN",
      "DOCTOR",
      "NURSE",
      "RECEPTIONIST",
      "LAB_TECHNICIAN",
      "PHARMACIST",
      "ACCOUNTANT",
      "PATIENT",
    ])
    .optional(),

  search: z.string().trim().optional(),

  isActive: z.enum(["true", "false"]).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum([
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
    "LAB_TECHNICIAN",
    "PHARMACIST",
    "ACCOUNTANT",
    "PATIENT",
  ]),
});
