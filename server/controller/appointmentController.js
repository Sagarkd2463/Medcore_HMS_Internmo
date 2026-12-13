import {
  createAppointmentService,
  getAppointmentsService,
  getAppointmentService,
  cancelAppointmentService,
  updateAppointmentStatusService,
} from "../services/appointmentService.js";

// CREATE APPOINTMENT
export const createAppointment = async (req, res) => {
  const appointment = await createAppointmentService(
    req.validatedBody,
    req.hospitalId,
    req.user,
    req.hospital?.timezone || "Asia/Kolkata",
  );

  res.status(201).json({
    success: true,
    message: "Appointment booked successfully",
    data: appointment,
  });
};

// GET ALL APPOINTMENTS
export const getAppointments = async (req, res) => {
  const result = await getAppointmentsService(
    req.hospitalId,
    req.validatedQuery,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Appointments fetched successfully",
    data: result.appointments,
    pagination: result.pagination,
  });
};

// GET SINGLE APPOINTMENT
export const getAppointment = async (req, res) => {
  const appointment = await getAppointmentService(
    req.validatedParams.appointmentId,
    req.hospitalId,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Appointment fetched successfully",
    data: appointment,
  });
};

// CANCEL APPOINTMENT
export const cancelAppointment = async (req, res) => {
  const appointment = await cancelAppointmentService(
    req.validatedParams.appointmentId,
    req.hospitalId,
    req.user,
    req.validatedBody.cancellationReason,
  );

  res.status(200).json({
    success: true,
    message: "Appointment cancelled successfully",
    data: appointment,
  });
};

// UPDATE APPOINTMENT STATUS
export const updateAppointmentStatus = async (req, res) => {
  const appointment = await updateAppointmentStatusService(
    req.validatedParams.appointmentId,
    req.hospitalId,
    req.user,
    req.validatedBody.status,
  );

  res.status(200).json({
    success: true,
    message: "Appointment status updated successfully",
    data: appointment,
  });
};
