import {
  createMedicalRecordService,
  getMedicalRecordsService,
  getMedicalRecordService,
  updateMedicalRecordService,
  signMedicalRecordService,
  createMedicalRecordAddendumService,
  getMedicalRecordAddendaService,
} from "../services/medicalRecordService.js";

// CREATE MEDICAL RECORD
export const createMedicalRecord = async (req, res) => {
  const record = await createMedicalRecordService(
    req.validatedBody,
    req.hospitalId,
    req.user,
  );

  res.status(201).json({
    success: true,
    message: "Medical record created successfully",
    data: record,
  });
};

// GET ALL MEDICAL RECORDS
export const getMedicalRecords = async (req, res) => {
  const result = await getMedicalRecordsService(
    req.hospitalId,
    req.validatedQuery,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Medical records fetched successfully",
    data: result.records,
    pagination: result.pagination,
  });
};

// GET SINGLE MEDICAL RECORD
export const getMedicalRecord = async (req, res) => {
  const record = await getMedicalRecordService(
    req.validatedParams.recordId,
    req.hospitalId,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Medical record fetched successfully",
    data: record,
  });
};

// UPDATE DRAFT MEDICAL RECORD
export const updateMedicalRecord = async (req, res) => {
  const record = await updateMedicalRecordService(
    req.validatedParams.recordId,
    req.hospitalId,
    req.user,
    req.validatedBody,
  );

  res.status(200).json({
    success: true,
    message: "Medical record updated successfully",
    data: record,
  });
};

// SIGN MEDICAL RECORD
export const signMedicalRecord = async (req, res) => {
  const record = await signMedicalRecordService(
    req.validatedParams.recordId,
    req.hospitalId,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Medical record signed successfully",
    data: record,
  });
};

// CREATE ADDENDUM
export const createMedicalRecordAddendum = async (req, res) => {
  const addendum = await createMedicalRecordAddendumService(
    req.validatedParams.recordId,
    req.hospitalId,
    req.user,
    req.validatedBody,
  );

  res.status(201).json({
    success: true,
    message: "Medical record addendum created successfully",
    data: addendum,
  });
};

// GET ADDENDA
export const getMedicalRecordAddenda = async (req, res) => {
  const addenda = await getMedicalRecordAddendaService(
    req.validatedParams.recordId,
    req.hospitalId,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Medical record addenda fetched successfully",
    data: addenda,
  });
};
