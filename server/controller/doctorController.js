import {
  createDoctorService,
  getDoctorsService,
  getDoctorService,
  updateDoctorService,
  deleteDoctorService,
} from "../services/doctorService.js";

// CREATE DOCTOR
export const createDoctor = async (req, res) => {
  const doctor = await createDoctorService(req.validatedBody, req.hospitalId);

  res.status(201).json({
    success: true,
    message: "Doctor created successfully",
    data: doctor,
  });
};

// GET ALL DOCTORS
export const getDoctors = async (req, res) => {
  const result = await getDoctorsService(req.hospitalId, req.validatedQuery);

  res.status(200).json({
    success: true,
    message: "Doctors fetched successfully",
    data: result.doctors,
    pagination: result.pagination,
  });
};

// GET SINGLE DOCTOR
export const getDoctor = async (req, res) => {
  const doctor = await getDoctorService(
    req.validatedParams.doctorId,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Doctor fetched successfully",
    data: doctor,
  });
};

// UPDATE DOCTOR
export const updateDoctor = async (req, res) => {
  const doctor = await updateDoctorService(
    req.validatedParams.doctorId,
    req.hospitalId,
    req.validatedBody,
  );

  res.status(200).json({
    success: true,
    message: "Doctor updated successfully",
    data: doctor,
  });
};

// DELETE DOCTOR
export const deleteDoctor = async (req, res) => {
  const result = await deleteDoctorService(
    req.validatedParams.doctorId,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Doctor deleted successfully",
    data: result,
  });
};
