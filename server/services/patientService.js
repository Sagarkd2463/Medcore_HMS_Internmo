import crypto from "crypto";

import Patient from "../model/Patient.js";
import User from "../model/User.js";
import { generatePatientCode } from "../utils/helper.js";

// ESCAPE REGULAR EXPRESSION INPUT
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// CHECK HOSPITAL
const validateHospital = (currentUser) => {
  if (!currentUser.hospitalId) {
    throw Error("No hospital is associated with this account", 403);
  }

  return currentUser.hospitalId;
};

// CHECK LINKED PATIENT USER
const validatePatientUser = async (userId, hospitalId) => {
  if (!userId) return;

  const user = await User.findOne({
    _id: userId,
    role: "PATIENT",
    isActive: true,
  });

  if (!user) {
    throw Error("Valid active patient user account not found");
  }

  const existingPatient = await Patient.findOne({
    userId,
    hospitalId,
    isDeleted: false,
  });

  if (existingPatient) {
    Error("This user is already registered as a patient in this hospital");
  }
};

// CREATE PATIENT
export const createPatient = async (data, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  if (data.userId) {
    await validatePatientUser(data.userId, hospitalId);
  }

  const patient = await Patient.create({
    ...data,
    patientCode: generatePatientCode(),
    hospitalId,
  });

  return patient;
};

// GET ALL PATIENTS
export const getAllPatients = async (currentUser, query) => {
  const hospitalId = validateHospital(currentUser);

  const { page, limit, search, gender, bloodGroup, isActive } = query;

  const filter = {
    hospitalId,
    isDeleted: false,
  };

  if (gender) {
    filter.gender = gender;
  }

  if (bloodGroup) {
    filter.bloodGroup = bloodGroup;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive === "true";
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { patientCode: searchRegex },
    ];
  }

  const skip = (page - 1) * limit;

  const [patients, total] = await Promise.all([
    Patient.find(filter)
      .populate("userId", "name email phone role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Patient.countDocuments(filter),
  ]);

  return {
    patients,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET PATIENT BY ID
export const getPatientById = async (patientId, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  const patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  }).populate("userId", "name email phone role");

  if (!patient) {
    throw Error("Patient not found", 404);
  }

  return patient;
};

// GET PATIENT BY CODE
export const getPatientByCode = async (patientCode, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  const patient = await Patient.findOne({
    patientCode,
    hospitalId,
    isDeleted: false,
  }).populate("userId", "name email phone role");

  if (!patient) {
    throw Error("Patient not found");
  }

  return patient;
};

// UPDATE PATIENT
export const updatePatient = async (patientId, data, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  const patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient not found");
  }

  Object.assign(patient, data);

  await patient.save();

  return patient;
};

// ACTIVATE / DEACTIVATE PATIENT
export const updatePatientStatus = async (patientId, isActive, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  const patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient not found");
  }

  patient.isActive = isActive;

  await patient.save();

  return patient;
};

// SOFT DELETE PATIENT
export const deletePatient = async (patientId, currentUser) => {
  const hospitalId = validateHospital(currentUser);

  const patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient not found");
  }

  patient.isDeleted = true;
  patient.isActive = false;

  await patient.save();

  return true;
};
