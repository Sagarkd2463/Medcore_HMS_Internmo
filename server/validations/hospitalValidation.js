import { z } from "zod";
import mongoose from "mongoose";

// ADDRESS VALIDATION
export const addressSchema = z.object({
  addressLine1: z.string().trim().min(3, "Address line 1 is required"),

  addressLine2: z.string().trim().default(""),

  city: z.string().trim().min(2),

  state: z.string().trim().min(2),

  country: z.string().trim().min(2).default("India"),

  postalCode: z.string().trim().min(4).max(12),

  landmark: z.string().trim().default(""),
});

// CREATE HOSPITAL
export const createHospitalSchema = z.object({
  name: z.string().trim().min(2).max(150),

  registrationNumber: z.string().trim().optional().default(""),

  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),

  phone: z.string().trim().min(10).max(15),

  website: z.string().trim().url().or(z.literal("")).optional().default(""),

  address: addressSchema,

  logo: z.string().trim().url().or(z.literal("")).optional().default(""),

  timezone: z.string().trim().min(1).default("Asia/Kolkata"),
});

// UPDATE HOSPITAL
export const updateHospitalSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),

    registrationNumber: z.string().trim().optional(),

    email: z
      .string()
      .trim()
      .email()
      .transform((value) => value.toLowerCase())
      .optional(),

    phone: z.string().trim().min(10).max(15).optional(),

    website: z.string().trim().url().or(z.literal("")).optional(),

    address: addressSchema.optional(),

    logo: z.string().trim().url().or(z.literal("")).optional(),

    timezone: z.string().trim().min(1).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// HOSPITAL STATUS
export const hospitalStatusSchema = z.object({
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]),
});

// SUBSCRIPTION STATUS
export const subscriptionStatusSchema = z.object({
  subscriptionStatus: z.enum(["TRIAL", "ACTIVE", "EXPIRED", "CANCELLED"]),
});

// HOSPITAL ID
export const hospitalIdSchema = z.object({
  id: z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), {
    message: "Invalid hospital ID",
  }),
});

// HOSPITAL LIST FILTERS
export const hospitalQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().optional(),

  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"]).optional(),

  subscriptionStatus: z
    .enum(["TRIAL", "ACTIVE", "EXPIRED", "CANCELLED"])
    .optional(),
});
