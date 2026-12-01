
import * as patientService from "../services/patient.service.js";

import {
  createPatientSchema,
  updatePatientSchema,
  patientIdSchema,
  patientCodeSchema,
  patientQuerySchema,
} from "../validations/patient.validation.js";

// CREATE PATIENT
export const createPatient = async (req, res, next) => {
  try {
    const data = createPatientSchema.parse(req.body);

    const patient = await createPatientt
    (
      data,
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Patient registered successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL PATIENTS
export const getAllPatients = async (req, res, next) => {
  try {
    const query = patientQuerySchema.parse(req.query);

    const result = await getAllPatients(
      req.user,
      query
    );

    return res.status(200).json({
      success: true,
      message: "Patients fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET PATIENT BY ID
export const getPatientById = async (req, res, next) => {
  try {
    const { id } = patientIdSchema.parse(req.params);

    const patient = await getPatientById(
      id,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Patient fetched successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// GET PATIENT BY CODE
export const getPatientByCode = async (req, res, next) => {
  try {
    const { patientCode } = patientCodeSchema.parse(
      req.params
    );

    const patient = await patientService.getPatientByCode(
      patientCode,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Patient fetched successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE PATIENT
export const updatePatient = async (req, res, next) => {
  try {
    const { id } = patientIdSchema.parse(req.params);

    const data = updatePatientSchema.parse(req.body);

    const patient = await patientService.updatePatient(
      id,
      data,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Patient updated successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// ACTIVATE PATIENT
export const activatePatient = async (req, res, next) => {
  try {
    const { id } = patientIdSchema.parse(req.params);

    const patient = await patientService.updatePatientStatus(
      id,
      true,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Patient activated successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// DEACTIVATE PATIENT
export const deactivatePatient = async (req, res, next) => {
  try {
    const { id } = patientIdSchema.parse(req.params);

    const patient = await patientService.updatePatientStatus(
      id,
      false,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Patient deactivated successfully",
      data: { patient },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE PATIENT
export const deletePatient = async (req, res, next) => {
  try {
    const { id } = patientIdSchema.parse(req.params);

    await patientService.deletePatient(id, req.user);

    return res.status(200).json({
      success: true,
      message: "Patient deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
