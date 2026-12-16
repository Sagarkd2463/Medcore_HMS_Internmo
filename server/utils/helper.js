import crypto from "crypto";
import Doctor from "../model/Doctor.js";
import Department from "../model/Department.js";
import User from "../model/User.js";
import Patient from "../model/Patient.js";
import Appointment from "../model/Appointment.js";
import MedicalRecord from "../model/MedicalRecord.js";
import Payment from "../model/Payment.js";
import { randomUUID } from "crypto";
import mongoose from "mongoose";

export const generateNumber = (prefix) => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");

  return `${prefix}-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
};

export const generatePatientCode = () => {
  const year = new Date().getFullYear();

  const randomCode = crypto.randomBytes(3).toString("hex").toUpperCase();

  return `PAT-${year}-${randomCode}`;
};

export const verifyDepartmentHead = async ({
  doctorId,
  hospitalId,
  departmentId,
}) => {
  if (!doctorId) {
    return;
  }

  const doctor = await Doctor.findOne({
    _id: doctorId,
    hospitalId,
    departmentId,
    isDeleted: false,
  });

  if (!doctor) {
    throw Error(
      "Selected doctor does not belong to this hospital and department",
    );
  }
};

export const verifyDoctorUser = async (userId, hospitalId) => {
  const user = await User.findOne({
    _id: userId,
    hospitalId,
    role: "DOCTOR",
    isActive: true,
  }).select("_id name email role hospitalId");

  if (!user) {
    throw Error("Active doctor user not found in this hospital");
  }

  return user;
};

export const verifyDepartment = async (departmentId, hospitalId) => {
  const department = await Department.findOne({
    _id: departmentId,
    hospitalId,
    isActive: true,
    isDeleted: false,
  });

  if (!department) {
    throw Error("Active department not found in this hospital");
  }

  return department;
};

export const getDoctorById = async (doctorId, hospitalId) => {
  const doctor = await Doctor.findOne({
    _id: doctorId,
    hospitalId,
    isDeleted: false,
  })
    .populate({
      path: "userId",
      select: "name email phone avatar",
    })
    .populate({
      path: "departmentId",
      select: "name code",
    });

  if (!doctor) {
    throw Error("Doctor not found");
  }

  return doctor;
};

export const parseTime = (time) => {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
};

export const formatTime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return (
    `${String(hours).padStart(2, "0")}:` +
    `${String(remainingMinutes).padStart(2, "0")}`
  );
};

export const getHospitalClock = (timezone = "Asia/Kolkata") => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
};

export const createSlotKeys = (appointmentDate, startMinutes, endMinutes) => {
  const keys = [];

  for (let minute = startMinutes; minute < endMinutes; minute++) {
    keys.push(`${appointmentDate}T${formatTime(minute)}`);
  }

  return keys;
};

export const getBookingPatient = async (patientId, actor, hospitalId) => {
  let patient;

  if (actor.role === "PATIENT") {
    patient = await Patient.findOne({
      hospitalId,
      userId: actor._id,
      isDeleted: false,
    });

    if (!patient) {
      throw Error("Patient profile not found");
    }

    if (patientId && patient._id.toString() !== patientId) {
      throw Error("You cannot book an appointment for another patient");
    }

    return patient;
  }

  if (!patientId) {
    throw Error("Patient ID is required when booking for another patient");
  }

  patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient not found in this hospital");
  }

  return patient;
};

export const getBookingDoctor = async (doctorId, hospitalId) => {
  const doctor = await Doctor.findOne({
    _id: doctorId,
    hospitalId,
    isDeleted: false,
    isAvailable: true,
  });

  if (!doctor) {
    throw Error("Available doctor not found in this hospital");
  }

  const department = await Department.findOne({
    _id: doctor.departmentId,
    hospitalId,
    isActive: true,
    isDeleted: false,
  });

  if (!department) {
    throw Error("Doctor's department is inactive or unavailable");
  }

  return doctor;
};

export const verifyDoctorSchedule = (
  doctor,
  appointmentDate,
  startTime,
  timezone,
) => {
  const hospitalClock = getHospitalClock(timezone);

  if (appointmentDate < hospitalClock.date) {
    throw Error("Cannot book an appointment for a past date");
  }

  if (
    appointmentDate === hospitalClock.date &&
    startTime <= hospitalClock.time
  ) {
    throw Error("Appointment start time must be in the future");
  }

  // The date is interpreted as a hospital-local calendar date.
  const dayOfWeek = new Date(`${appointmentDate}T00:00:00.000Z`).getUTCDay();

  const schedule = doctor.weeklySchedule.find(
    (item) => item.dayOfWeek === dayOfWeek,
  );

  if (!schedule || !schedule.isAvailable) {
    throw Error("Doctor is not available on this day");
  }

  const startMinutes = parseTime(startTime);

  const scheduleStart = parseTime(schedule.startTime);

  const scheduleEnd = parseTime(schedule.endTime);

  const endMinutes = startMinutes + schedule.slotDurationMinutes;

  if (startMinutes < scheduleStart || endMinutes > scheduleEnd) {
    throw Error("Requested appointment is outside doctor's working hours");
  }

  if ((startMinutes - scheduleStart) % schedule.slotDurationMinutes !== 0) {
    throw Error(
      "Requested time does not match the doctor's appointment slot interval",
    );
  }

  return {
    startMinutes,
    endMinutes,
    endTime: formatTime(endMinutes),
    slotDurationMinutes: schedule.slotDurationMinutes,
  };
};

export const getPopulatedAppointment = async (appointmentId, hospitalId) => {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    hospitalId,
  })
    .populate({
      path: "patientId",
      select: "patientCode userId",
      populate: {
        path: "userId",
        select: "name email phone",
      },
    })
    .populate({
      path: "doctorId",
      select: "userId specialization qualification departmentId",
      populate: [
        {
          path: "userId",
          select: "name",
        },
        {
          path: "departmentId",
          select: "name code",
        },
      ],
    })
    .populate({
      path: "departmentId",
      select: "name code",
    })
    .populate({
      path: "createdBy",
      select: "name email",
    });

  if (!appointment) {
    throw Error("Appointment not found");
  }

  return appointment;
};

export const verifyAppointmentAccess = async (
  appointment,
  actor,
  hospitalId,
) => {
  if (actor.role === "PATIENT") {
    const patient = await Patient.findOne({
      hospitalId,
      userId: actor._id,
      isDeleted: false,
    }).select("_id");

    if (
      !patient ||
      patient._id.toString() !== appointment.patientId.toString()
    ) {
      throw Error("You cannot access this appointment");
    }
  }

  if (actor.role === "DOCTOR") {
    const doctor = await Doctor.findOne({
      hospitalId,
      userId: actor._id,
      isDeleted: false,
    }).select("_id");

    if (!doctor || doctor._id.toString() !== appointment.doctorId.toString()) {
      throw Error("You cannot access this appointment");
    }
  }
};

export const getActorDoctor = async (actor, hospitalId) => {
  const doctor = await Doctor.findOne({
    userId: actor._id,
    hospitalId,
    isDeleted: false,
  }).select("_id userId hospitalId");

  if (!doctor) {
    throw Error("Doctor profile not found in this hospital");
  }

  return doctor;
};

export const getActorPatient = async (actor, hospitalId) => {
  const patient = await Patient.findOne({
    userId: actor._id,
    hospitalId,
    isDeleted: false,
  }).select("_id userId hospitalId");

  if (!patient) {
    throw Error("Patient profile not found in this hospital");
  }

  return patient;
};

export const getPopulatedMedicalRecord = async (recordId, hospitalId) => {
  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
  })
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
      select: "userId specialization qualification",
      populate: {
        path: "userId",
        select: "name",
      },
    })
    .populate({
      path: "departmentId",
      select: "name code",
    })
    .populate({
      path: "appointmentId",
      select: "appointmentDate startTime endTime status",
    })
    .populate({
      path: "createdBy",
      select: "name",
    })
    .populate({
      path: "updatedBy",
      select: "name",
    })
    .populate({
      path: "signedBy",
      select: "name",
    });

  if (!record) {
    throw Error("Medical record not found");
  }

  return record;
};

export const verifyMedicalRecordAccess = async (record, actor, hospitalId) => {
  if (actor.role === "PATIENT") {
    const patient = await getActorPatient(actor, hospitalId);

    if (patient._id.toString() !== record.patientId.toString()) {
      throw Error("You cannot access this medical record");
    }

    return;
  }

  if (actor.role === "DOCTOR") {
    const doctor = await getActorDoctor(actor, hospitalId);

    if (doctor._id.toString() !== record.doctorId.toString()) {
      throw Error("You cannot access this medical record");
    }

    return;
  }

  throw Error("You are not allowed to access medical records");
};

export const getDoctor = async (userId, hospitalId) => {
  const doctor = await Doctor.findOne({
    userId,
    hospitalId,
    isDeleted: false,
  });

  if (!doctor) {
    throw Error("Doctor profile not found");
  }

  return doctor;
};

// Get authenticated patient's profile.
export const getPatient = async (userId, hospitalId) => {
  const patient = await Patient.findOne({
    userId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient profile not found");
  }

  return patient;
};

export const verifyPrescriptionAccess = async (
  prescription,
  actor,
  hospitalId,
) => {
  if (!prescription || !prescription.hospitalId.equals(hospitalId)) {
    throw Error("Prescription not found");
  }

  if (actor.role === "DOCTOR") {
    const doctor = await getDoctor(actor._id, hospitalId);

    if (!prescription.doctorId.equals(doctor._id)) {
      throw Error("Prescription not found");
    }

    return prescription;
  }

  if (actor.role === "PATIENT") {
    const patient = await getPatient(actor._id, hospitalId);

    if (
      !prescription.patientId.equals(patient._id) ||
      prescription.status !== "ISSUED"
    ) {
      throw Error("Prescription not found");
    }

    return prescription;
  }

  throw Error("Access denied");
};

export const generatePrescriptionNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");

  return `RX-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
};

export const generateOrderNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");

  return `LAB-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
};

export const generateSampleCode = () => {
  return `SMP-${randomUUID().slice(0, 12).toUpperCase()}`;
};

export const recalculateOrderStatus = (order) => {
  const items = order.items;

  const activeItems = items.filter((item) => item.status !== "CANCELLED");

  if (activeItems.length === 0) {
    order.status = "CANCELLED";
    return;
  }

  if (activeItems.every((item) => item.status === "VERIFIED")) {
    order.status = "VERIFIED";
    return;
  }

  const completedItems = activeItems.filter((item) =>
    ["COMPLETED", "VERIFIED"].includes(item.status),
  );

  if (completedItems.length === activeItems.length) {
    order.status = "COMPLETED";
    return;
  }

  if (completedItems.length > 0) {
    order.status = "PARTIALLY_COMPLETED";
    return;
  }

  if (activeItems.some((item) => item.status === "PROCESSING")) {
    order.status = "PROCESSING";
    return;
  }

  if (activeItems.some((item) => item.status === "SAMPLE_COLLECTED")) {
    order.status = "SAMPLE_COLLECTED";
    return;
  }

  order.status = "ORDERED";
};

export const verifyOrderAccess = async (order, actor, hospitalId) => {
  if (!order || !order.hospitalId.equals(hospitalId)) {
    throw Error("Laboratory order not found");
  }

  if (actor.role === "DOCTOR") {
    const doctor = await getDoctor(actor._id, hospitalId);

    if (!order.doctorId.equals(doctor._id)) {
      throw Error("Laboratory order not found");
    }

    return;
  }

  if (actor.role === "PATIENT") {
    const patient = await getPatient(actor._id, hospitalId);

    if (!order.patientId.equals(patient._id) || order.status !== "VERIFIED") {
      throw Error("Laboratory order not found");
    }

    return;
  }

  if (
    ["LAB_TECHNICIAN", "HOSPITAL_ADMIN", "SUPER_ADMIN"].includes(actor.role)
  ) {
    return;
  }

  throw Error("Access denied");
};

export const calculateItem = (item) => {
  const subtotalPrice = item.quantity * item.unitPricePrice;

  if (!Number.isSafeInteger(subtotalPrice)) {
    throw new Error("Invoice amount exceeds supported range");
  }

  const discountPrice = item.discountPrice || 0;

  if (discountPrice > subtotalPrice) {
    throw new Error("Discount cannot exceed subtotal");
  }

  const taxableAmountPrice = subtotalPrice - discountPrice;

  // Tax rate is expressed in basis points.
  // 1800 basis points = 18%.
  const taxRateBps = item.taxRateBps || 0;

  const taxAmountPrice = Math.round((taxableAmountPrice * taxRateBps) / 10000);

  const totalPrice = taxableAmountPrice + taxAmountPrice;

  if (!Number.isSafeInteger(totalPrice)) {
    throw new Error("Invoice total exceeds supported range");
  }

  return {
    ...item,
    subtotalPrice,
    discountPrice,
    taxableAmountPrice,
    taxAmountPrice,
    totalPrice,
  };
};

export const getPatientForUser = async (userId, hospitalId) => {
  const patient = await Patient.findOne({
    userId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw new Error("Patient profile not found");
  }

  return patient;
};

export const validateInvoiceReferences = async ({
  hospitalId,
  patientId,
  appointmentId,
}) => {
  const patient = await Patient.findOne({
    _id: patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  if (appointmentId) {
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      hospitalId,
      patientId,
    });

    if (!appointment) {
      throw new Error("Appointment not found for this patient");
    }
  }

  return patient;
};

export const calculateInvoiceTotals = (items) => {
  const subtotalPrice = items.reduce(
    (sum, item) => sum + item.subtotalPrice,
    0,
  );

  const discountTotalPrice = items.reduce(
    (sum, item) => sum + item.discountPrice,
    0,
  );

  const taxTotalPrice = items.reduce(
    (sum, item) => sum + item.taxAmountPrice,
    0,
  );

  const grandTotalPrice = items.reduce((sum, item) => sum + item.totalPrice, 0);

  const totals = [
    subtotalPrice,
    discountTotalPrice,
    taxTotalPrice,
    grandTotalPrice,
  ];

  if (!totals.every(Number.isSafeInteger)) {
    throw new Error("Invoice total exceeds supported range");
  }

  return {
    subtotalPrice,
    discountTotalPrice,
    taxTotalPrice,
    grandTotalPrice,
  };
};

// Date range helper
export const getDateRange = ({ from, to } = {}) => {
  const now = new Date();

  const start = from
    ? new Date(from)
    : new Date(now.getFullYear(), now.getMonth(), 1);

  const end = to ? new Date(to) : now;

  return {
    $gte: start,
    $lte: end,
  };
};

// Get today's date range
export const getTodayRange = () => {
  const start = new Date();

  start.setHours(0, 0, 0, 0);

  const end = new Date(start);

  end.setDate(end.getDate() + 1);

  return {
    $gte: start,
    $lt: end,
  };
};

// Get revenue statistics
export const getRevenueSummary = async ({ hospitalId, dateRange }) => {
  const [result] = await Payment.aggregate([
    {
      $match: {
        hospitalId: new mongoose.Types.ObjectId(hospitalId),

        status: {
          $in: ["SUCCESS", "PARTIALLY_REFUNDED", "REFUNDED"],
        },

        paidAt: dateRange,
      },
    },
    {
      $group: {
        _id: null,

        totalCollectedPrice: {
          $sum: "$amountPrice",
        },

        totalRefundedPrice: {
          $sum: "$refundedAmountPrice",
        },

        totalPayments: {
          $sum: 1,
        },
      },
    },
    {
      $project: {
        _id: 0,

        totalCollectedPrice: 1,

        totalRefundedPrice: 1,

        netRevenuePaise: {
          $subtract: ["$totalCollectedPrice", "$totalRefundedPrice"],
        },

        totalPayments: 1,
      },
    },
  ]);

  return (
    result || {
      totalCollectedPrice: 0,
      totalRefundedPrice: 0,
      netRevenuePrice: 0,
      totalPayments: 0,
    }
  );
};

// Get appointment statistics
export const getAppointmentStatistics = async ({ hospitalId, dateRange }) => {
  const result = await Appointment.aggregate([
    {
      $match: {
        hospitalId: new mongoose.Types.ObjectId(hospitalId),

        appointmentDate: dateRange,
      },
    },
    {
      $group: {
        _id: "$status",

        count: {
          $sum: 1,
        },
      },
    },
  ]);

  const statistics = {
    total: 0,
    BOOKED: 0,
    CONFIRMED: 0,
    CHECKED_IN: 0,
    IN_CONSULTATION: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
  };

  result.forEach((item) => {
    statistics[item._id] = item.count;

    statistics.total += item.count;
  });

  return statistics;
};
