import { z } from "zod";
import mongoose from "mongoose";

// ADDRESS VALIDATION
const addressSchema = z.object({
  addressLine1: z.string().trim().min(3, "Address line 1 is required"),

  addressLine2: z.string().trim().default(""),

  city: z.string().trim().min(2),

  state: z.string().trim().min(2),

  country: z.string().trim().min(2).default("India"),

  postalCode: z.string().trim().min(4).max(12),

  landmark: z.string().trim().default(""),
});

// EMERGENCY CONTACT VALIDATION
const emergencyContactSchema = z.object({
  name: z.string().trim().min(2),

  relationship: z.string().trim().min(2),

  phone: z.string().trim().min(10).max(15),
});

// CREATE PATIENT
export const createPatientSchema = z.object({
  userId: z
    .string()
    .refine((id) => mongoose.Types.ObjectId.isValid(id), {
      message: "Invalid user ID",
    })
    .nullable()
    .optional(),

  name: z.string().trim().min(2).max(100),

  dateOfBirth: z.coerce
    .date()
    .refine((date) => date <= new Date(), {
      message: "Date of birth cannot be in the future",
    }),

  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]),

  email: z
    .string()
    .trim()
    .email()
    .or(z.literal(""))
    .optional()
    .default("")
    .transform((value) => value.toLowerCase()),

  phone: z.string().trim().min(10).max(15),

  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN"])
    .optional(),

  address: addressSchema,

  emergencyContact: emergencyContactSchema.nullable().optional(),

  knownAllergies: z.array(z.string().trim().min(1)).optional(),

  chronicConditions: z.array(z.string().trim().min(1)).optional(),

  profileImage: z.string().trim().url().or(z.literal("")).optional(),
});

// UPDATE PATIENT
export const updatePatientSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),

    dateOfBirth: z.coerce
      .date()
      .refine((date) => date <= new Date(), {
        message: "Date of birth cannot be in the future",
      })
      .optional(),

    gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),

    email: z
      .string()
      .trim()
      .email()
      .or(z.literal(""))
      .transform((value) => value.toLowerCase())
      .optional(),

    phone: z.string().trim().min(10).max(15).optional(),

    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN"])
      .optional(),

    address: addressSchema.optional(),

    emergencyContact: emergencyContactSchema.nullable().optional(),

    knownAllergies: z.array(z.string().trim().min(1)).optional(),

    chronicConditions: z.array(z.string().trim().min(1)).optional(),

    profileImage: z.string().trim().url().or(z.literal("")).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// PATIENT ID VALIDATION
export const patientIdSchema = z.object({
  id: z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), {
    message: "Invalid patient ID",
  }),
});

// PATIENT CODE VALIDATION
export const patientCodeSchema = z.object({
  patientCode: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .transform((value) => value.toUpperCase()),
});

// PATIENT LIST AND SEARCH VALIDATION
export const patientQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().optional(),

  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),

  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN"])
    .optional(),

  isActive: z.enum(["true", "false"]).optional(),
});
