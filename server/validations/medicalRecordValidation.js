import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

// ALLERGIES
export const allergySchema = z
  .object({
    name: z.string().trim().min(2).max(150),

    reaction: z.string().trim().max(500).default(""),

    severity: z
      .enum(["MILD", "MODERATE", "SEVERE", "UNKNOWN"])
      .default("UNKNOWN"),
  })
  .strict();

// PATIENT MEDICAL HISTORY
export const medicalHistorySchema = z
  .object({
    pastMedicalConditions: z
      .array(z.string().trim().min(2).max(300))
      .max(100)
      .default([]),

    surgicalHistory: z
      .array(z.string().trim().min(2).max(300))
      .max(100)
      .default([]),

    familyHistory: z.string().trim().max(2000).default(""),

    socialHistory: z.string().trim().max(2000).default(""),

    allergies: z.array(allergySchema).max(100).default([]),
  })
  .strict();

// VITAL SIGNS
export const bloodPressureSchema = z
  .object({
    systolic: z.number().int().min(1).max(300).nullable().optional(),

    diastolic: z.number().int().min(1).max(200).nullable().optional(),
  })
  .strict()
  .refine(
    (value) =>
      !(
        value.systolic != null &&
        value.diastolic != null &&
        value.systolic <= value.diastolic
      ),
    {
      message: "Systolic pressure must be greater than diastolic pressure",
    },
  );

export const vitalsSchema = z
  .object({
    heightCm: z.number().positive().max(300).nullable().optional(),

    weightKg: z.number().positive().max(500).nullable().optional(),

    temperatureC: z.number().min(25).max(45).nullable().optional(),

    bloodPressure: bloodPressureSchema.optional(),

    pulseBpm: z.number().int().min(1).max(300).nullable().optional(),

    respiratoryRate: z.number().int().min(1).max(100).nullable().optional(),

    oxygenSaturation: z.number().min(0).max(100).nullable().optional(),
  })
  .strict();

// DIAGNOSIS
export const diagnosisSchema = z
  .object({
    name: z.string().trim().min(2).max(200),

    code: z.string().trim().max(50).default(""),

    type: z.enum(["PRIMARY", "SECONDARY"]).default("SECONDARY"),

    notes: z.string().trim().max(1000).default(""),
  })
  .strict();

export const diagnosesSchema = z.array(diagnosisSchema).max(50).default([]);

// CLINICAL FIELDS
export const clinicalFieldsSchema = z
  .object({
    chiefComplaint: z.string().trim().min(2).max(1000),

    historyOfPresentIllness: z.string().trim().max(3000).default(""),

    medicalHistory: medicalHistorySchema.default({}),

    vitals: vitalsSchema.default({}),

    physicalExamination: z.string().trim().max(5000).default(""),

    diagnoses: diagnosesSchema,

    clinicalAssessment: z.string().trim().max(5000).default(""),

    treatmentPlan: z.string().trim().max(5000).default(""),

    followUpDate: dateSchema.nullable().optional(),
  })
  .strict();

// CREATE MEDICAL RECORD
export const createMedicalRecordSchema = clinicalFieldsSchema
  .extend({
    appointmentId: objectIdSchema,
  })
  .strict();

// UPDATE DRAFT MEDICAL RECORD
export const updateMedicalRecordSchema = clinicalFieldsSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// RECORD ID PARAM
export const medicalRecordIdParamSchema = z
  .object({
    recordId: objectIdSchema,
  })
  .strict();

// LIST MEDICAL RECORDS
export const medicalRecordQuerySchema = z
  .object({
    patientId: objectIdSchema.optional(),

    fromDate: dateSchema.optional(),

    toDate: dateSchema.optional(),

    status: z.enum(["DRAFT", "SIGNED"]).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

// CREATE ADDENDUM
export const createMedicalRecordAddendumSchema = z
  .object({
    reason: z.string().trim().min(5).max(1000),

    content: z.string().trim().min(5).max(5000),
  })
  .strict();
