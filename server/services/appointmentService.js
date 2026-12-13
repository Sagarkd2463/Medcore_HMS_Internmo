import mongoose from "mongoose";
import Appointment from "../model/Appointment.js";
import AppointmentSlotLock from "../model/AppointmentSlotLock.js";
import Doctor from "../model/Doctor.js";
import Patient from "../model/Patient.js";
import {
  createSlotKeys,
  getBookingDoctor,
  getBookingPatient,
  getPopulatedAppointment,
  verifyAppointmentAccess,
  verifyDoctorSchedule,
} from "../utils/helper.js";

export const createAppointmentService = async (
  data,
  hospitalId,
  actor,
  timezone = "Asia/Kolkata",
) => {
  const patient = await getBookingPatient(data.patientId, actor, hospitalId);

  const doctor = await getBookingDoctor(data.doctorId, hospitalId);

  const departmentId = doctor.departmentId;

  const scheduleInfo = verifyDoctorSchedule(
    doctor,
    data.appointmentDate,
    data.startTime,
    timezone,
  );

  const { startMinutes, endMinutes, endTime, slotDurationMinutes } =
    scheduleInfo;

  const slotKeys = createSlotKeys(
    data.appointmentDate,
    startMinutes,
    endMinutes,
  );

  const session = await mongoose.startSession();

  let appointmentId;

  try {
    await session.withTransaction(async () => {
      const [appointment] = await Appointment.create(
        [
          {
            hospitalId,
            patientId: patient._id,
            doctorId: doctor._id,
            departmentId,
            appointmentDate: data.appointmentDate,
            startTime: data.startTime,
            endTime,
            slotDurationMinutes,
            appointmentType: data.appointmentType,
            reason: data.reason,
            status: "BOOKED",
            createdBy: actor._id,
          },
        ],
        { session },
      );

      const locks = slotKeys.map((slotKey) => ({
        hospitalId,
        appointmentId: appointment._id,
        doctorId: doctor._id,
        patientId: patient._id,
        slotKey,
      }));

      await AppointmentSlotLock.insertMany(locks, {
        session,
        ordered: true,
      });

      appointmentId = appointment._id;
    });
  } catch (error) {
    if (error.code === 11000) {
      throw Error(
        "Doctor or patient already has an appointment during this time",
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return getPopulatedAppointment(appointmentId, hospitalId);
};

export const getAppointmentsService = async (hospitalId, filters, actor) => {
  const {
    doctorId,
    patientId,
    status,
    fromDate,
    toDate,
    page,
    limit,
    sortOrder,
  } = filters;

  const query = {
    hospitalId,
  };

  // Patients can only view their own appointments.
  if (actor.role === "PATIENT") {
    const patient = await Patient.findOne({
      hospitalId,
      userId: actor._id,
      isDeleted: false,
    }).select("_id");

    if (!patient) {
      throw Error("Patient profile not found");
    }

    query.patientId = patient._id;
  }

  // Doctors can only view their own appointments.
  else if (actor.role === "DOCTOR") {
    const doctor = await Doctor.findOne({
      hospitalId,
      userId: actor._id,
      isDeleted: false,
    }).select("_id");

    if (!doctor) {
      throw Error("Doctor profile not found");
    }

    query.doctorId = doctor._id;
  }

  // Hospital staff can filter appointments.
  else {
    if (doctorId) {
      query.doctorId = doctorId;
    }

    if (patientId) {
      query.patientId = patientId;
    }
  }

  if (status) {
    query.status = status;
  }

  if (fromDate || toDate) {
    query.appointmentDate = {};

    if (fromDate) {
      query.appointmentDate.$gte = fromDate;
    }

    if (toDate) {
      query.appointmentDate.$lte = toDate;
    }
  }

  const skip = (page - 1) * limit;

  const sort = {
    appointmentDate: sortOrder === "asc" ? 1 : -1,
    startTime: sortOrder === "asc" ? 1 : -1,
  };

  const [appointments, total] = await Promise.all([
    Appointment.find(query)
      .populate({
        path: "patientId",
        select: "patientCode userId",
        populate: {
          path: "userId",
          select: "name",
        },
      })
      .populate({
        path: "doctorId",
        select: "userId specialization",
        populate: {
          path: "userId",
          select: "name",
        },
      })
      .populate({
        path: "departmentId",
        select: "name code",
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Appointment.countDocuments(query),
  ]);

  return {
    appointments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

export const getAppointmentService = async (
  appointmentId,
  hospitalId,
  actor,
) => {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    hospitalId,
  });

  if (!appointment) {
    throw Error("Appointment not found");
  }

  await verifyAppointmentAccess(appointment, actor, hospitalId);

  return getPopulatedAppointment(appointmentId, hospitalId);
};

export const cancelAppointmentService = async (
  appointmentId,
  hospitalId,
  actor,
  cancellationReason,
) => {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    hospitalId,
  });

  if (!appointment) {
    throw Error("Appointment not found");
  }

  await verifyAppointmentAccess(appointment, actor, hospitalId);

  if (
    !["PATIENT", "RECEPTIONIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"].includes(
      actor.role,
    )
  ) {
    throw Error("You are not allowed to cancel appointments");
  }

  if (!["BOOKED", "CONFIRMED"].includes(appointment.status)) {
    throw Error("This appointment cannot be cancelled");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const updatedAppointment = await Appointment.findOneAndUpdate(
        {
          _id: appointmentId,
          hospitalId,
          status: {
            $in: ["BOOKED", "CONFIRMED"],
          },
        },
        {
          $set: {
            status: "CANCELLED",
            cancellationReason,
            cancelledBy: actor._id,
          },
        },
        {
          returnDocument: "after",
          session,
        },
      );

      if (!updatedAppointment) {
        throw Error("Appointment status changed. Please refresh and try again");
      }

      await AppointmentSlotLock.deleteMany(
        {
          appointmentId,
          hospitalId,
        },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  return getPopulatedAppointment(appointmentId, hospitalId);
};

const allowedTransitions = {
  BOOKED: ["CONFIRMED", "CHECKED_IN", "NO_SHOW"],

  CONFIRMED: ["CHECKED_IN", "NO_SHOW"],

  CHECKED_IN: ["IN_CONSULTATION", "NO_SHOW"],

  IN_CONSULTATION: ["COMPLETED"],

  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const updateAppointmentStatusService = async (
  appointmentId,
  hospitalId,
  actor,
  newStatus,
) => {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    hospitalId,
  });

  if (!appointment) {
    throw Error("Appointment not found");
  }

  let allowedStatuses = [];

  if (["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST"].includes(actor.role)) {
    allowedStatuses = ["CONFIRMED", "CHECKED_IN", "NO_SHOW"];
  } else if (actor.role === "DOCTOR") {
    await verifyAppointmentAccess(appointment, actor, hospitalId);

    allowedStatuses = ["IN_CONSULTATION", "COMPLETED", "NO_SHOW"];
  } else {
    throw Error("You are not allowed to update appointment status");
  }

  if (!allowedStatuses.includes(newStatus)) {
    throw Error("You cannot set this appointment status");
  }

  if (!allowedTransitions[appointment.status]?.includes(newStatus)) {
    throw Error(
      `Cannot change appointment from ${appointment.status} to ${newStatus}`,
    );
  }

  const updatedAppointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      hospitalId,
      status: appointment.status,
    },
    {
      $set: {
        status: newStatus,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedAppointment) {
    throw Error("Appointment was updated by another request. Please refresh");
  }

  return getPopulatedAppointment(appointmentId, hospitalId);
};
