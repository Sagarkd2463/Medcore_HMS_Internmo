import {
  createPrescriptionService,
  getPrescriptionsService,
  getPrescriptionByIdService,
  updatePrescriptionService,
  issuePrescriptionService,
  cancelPrescriptionService,
} from "../services/prescriptionService.js";

// Create prescription.
export const createPrescription = async (req, res) => {
  const prescription = await createPrescriptionService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Prescription draft created successfully",
    data: prescription,
  });
};

// Get all prescriptions.
export const getPrescriptions = async (req, res) => {
  const result = await getPrescriptionsService(
    req.validatedQuery,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Prescriptions fetched successfully",
    data: result.prescriptions,
    pagination: result.pagination,
  });
};

// Get prescription by ID.
export const getPrescriptionById = async (req, res) => {
  const prescription = await getPrescriptionByIdService(
    req.validatedParams.prescriptionId,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Prescription fetched successfully",
    data: prescription,
  });
};

// Update draft.
export const updatePrescription = async (req, res) => {
  const prescription = await updatePrescriptionService(
    req.validatedParams.prescriptionId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Prescription updated successfully",
    data: prescription,
  });
};

// Issue prescription.
export const issuePrescription = async (req, res) => {
  const prescription = await issuePrescriptionService(
    req.validatedParams.prescriptionId,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Prescription issued successfully",
    data: prescription,
  });
};

// Cancel prescription.
export const cancelPrescription = async (req, res) => {
  const prescription = await cancelPrescriptionService(
    req.validatedParams.prescriptionId,
    req.validatedBody.cancellationReason,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Prescription cancelled successfully",
    data: prescription,
  });
};
