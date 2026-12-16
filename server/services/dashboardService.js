import mongoose from "mongoose";
import Patient from "../model/Patient.js";
import Doctor from "../model/Doctor.js";
import Appointment from "../model/Appointment.js";
import Invoice from "../model/Invoice.js";
import Payment from "../model/Payment.js";
import Medicine from "../model/Medicine.js";
import InventoryBatch from "../model/InventoryBatch.js";
import {
  getAppointmentStatistics,
  getDateRange,
  getRevenueSummary,
  getTodayRange,
} from "../utils/helper.js";

// Get hospital admin dashboard
export const getAdminDashboardService = async ({ hospitalId, query }) => {
  const dateRange = getDateRange(query);

  const todayRange = getTodayRange();

  const [
    totalPatients,
    totalDoctors,
    todayAppointments,
    appointmentStatistics,
    revenue,
    outstandingInvoices,
    totalInvoices,
  ] = await Promise.all([
    Patient.countDocuments({
      hospitalId,
      isDeleted: false,
    }),

    Doctor.countDocuments({
      hospitalId,
      isDeleted: false,
    }),

    Appointment.countDocuments({
      hospitalId,
      appointmentDate: todayRange,
    }),

    getAppointmentStatistics({
      hospitalId,
      dateRange,
    }),

    getRevenueSummary({
      hospitalId,
      dateRange,
    }),

    Invoice.aggregate([
      {
        $match: {
          hospitalId: new mongoose.Types.ObjectId(hospitalId),

          status: {
            $in: ["ISSUED", "PARTIALLY_PAID"],
          },
        },
      },
      {
        $group: {
          _id: null,

          outstandingPrice: {
            $sum: {
              $subtract: ["$grandTotalPrice", "$amountPaidPrice"],
            },
          },
        },
      },
    ]),

    Invoice.countDocuments({
      hospitalId,
      createdAt: dateRange,
    }),
  ]);

  return {
    overview: {
      totalPatients,
      totalDoctors,
      todayAppointments,
      totalInvoices,
    },

    appointments: appointmentStatistics,

    revenue,

    outstandingAmountPrice: outstandingInvoices[0]?.outstandingPrice || 0,
  };
};

// Get doctor dashboard
export const getDoctorDashboardService = async ({ hospitalId, userId }) => {
  const doctor = await Doctor.findOne({
    hospitalId,
    userId,
    isDeleted: false,
  }).populate("departmentId", "name code");

  if (!doctor) {
    throw new Error("Doctor profile not found");
  }

  const todayRange = getTodayRange();

  const todayAppointments = await Appointment.find({
    hospitalId,
    doctorId: doctor._id,
    appointmentDate: todayRange,
    status: {
      $nin: ["CANCELLED"],
    },
  })
    .populate("patientId", "patientCode")
    .sort({ startTime: 1 });

  const upcomingAppointments = await Appointment.find({
    hospitalId,
    doctorId: doctor._id,
    appointmentDate: {
      $gte: new Date(),
    },
    status: {
      $in: ["BOOKED", "CONFIRMED"],
    },
  })
    .populate("patientId", "patientCode")
    .sort({ appointmentDate: 1, startTime: 1 })
    .limit(10);

  const completedConsultations = await Appointment.countDocuments({
    hospitalId,
    doctorId: doctor._id,
    status: "COMPLETED",
  });

  return {
    doctor,

    overview: {
      todayAppointments: todayAppointments.length,

      upcomingAppointments: upcomingAppointments.length,

      completedConsultations,
    },

    todayAppointments,

    upcomingAppointments,
  };
};

// Get patient dashboard
export const getPatientDashboardService = async ({ hospitalId, userId }) => {
  const patient = await Patient.findOne({
    hospitalId,
    userId,
    isDeleted: false,
  });

  if (!patient) {
    throw new Error("Patient profile not found");
  }

  const now = new Date();

  const [upcomingAppointments, totalAppointments, invoices] = await Promise.all(
    [
      Appointment.find({
        hospitalId,
        patientId: patient._id,
        appointmentDate: {
          $gte: now,
        },
        status: {
          $in: ["BOOKED", "CONFIRMED"],
        },
      })
        .populate("doctorId", "specialization qualification")
        .sort({ appointmentDate: 1, startTime: 1 })
        .limit(10),

      Appointment.countDocuments({
        hospitalId,
        patientId: patient._id,
      }),

      Invoice.find({
        hospitalId,
        patientId: patient._id,
        status: {
          $in: ["ISSUED", "PARTIALLY_PAID", "PAID", "REFUNDED"],
        },
      })
        .select("invoiceNumber grandTotalPrice amountPaidPrice status issuedAt")
        .sort({ createdAt: -1 })
        .limit(10),
    ],
  );

  return {
    patient,

    overview: {
      totalAppointments,

      upcomingAppointments: upcomingAppointments.length,
    },

    upcomingAppointments,

    invoices,
  };
};

// Get receptionist dashboard
export const getReceptionistDashboardService = async ({ hospitalId }) => {
  const todayRange = getTodayRange();

  const [
    totalPatients,
    todayPatients,
    todayAppointments,
    appointmentStatistics,
  ] = await Promise.all([
    Patient.countDocuments({
      hospitalId,
      isDeleted: false,
    }),

    Patient.countDocuments({
      hospitalId,
      isDeleted: false,
      createdAt: todayRange,
    }),

    Appointment.countDocuments({
      hospitalId,
      appointmentDate: todayRange,
    }),

    getAppointmentStatistics({
      hospitalId,
      dateRange: todayRange,
    }),
  ]);

  return {
    overview: {
      totalPatients,
      todayPatients,
      todayAppointments,
    },

    appointments: appointmentStatistics,
  };
};

// Get accountant dashboard
export const getAccountantDashboardService = async ({ hospitalId, query }) => {
  const dateRange = getDateRange(query);

  const [revenue, invoiceStatistics, outstandingInvoices, recentPayments] =
    await Promise.all([
      getRevenueSummary({
        hospitalId,
        dateRange,
      }),

      Invoice.aggregate([
        {
          $match: {
            hospitalId: new mongoose.Types.ObjectId(hospitalId),
            createdAt: dateRange,
          },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmountPrice: {
              $sum: "$grandTotalPrice",
            },
          },
        },
      ]),

      Invoice.aggregate([
        {
          $match: {
            hospitalId: new mongoose.Types.ObjectId(hospitalId),
            status: {
              $in: ["ISSUED", "PARTIALLY_PAID"],
            },
          },
        },
        {
          $group: {
            _id: null,
            amountPrice: {
              $sum: {
                $subtract: ["$grandTotalPrice", "$amountPaidPrice"],
              },
            },
          },
        },
      ]),

      Payment.find({
        hospitalId,
        status: {
          $in: ["SUCCESS", "PARTIALLY_REFUNDED", "REFUNDED"],
        },
        paidAt: dateRange,
      })
        .populate("patientId", "patientCode")
        .populate("invoiceId", "invoiceNumber")
        .sort({ paidAt: -1 })
        .limit(10),
    ]);

  return {
    revenue,

    invoiceStatistics,

    outstandingAmountPrice: outstandingInvoices[0]?.amountPrice || 0,

    recentPayments,
  };
};

// Get pharmacist dashboard
export const getPharmacistDashboardService = async ({ hospitalId }) => {
  const now = new Date();

  const thirtyDaysLater = new Date(now);

  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30);

  const [totalMedicines, lowStockMedicines, expiredBatches, expiringBatches] =
    await Promise.all([
      Medicine.countDocuments({
        hospitalId,
        isDeleted: false,
        isActive: true,
      }),

      Medicine.aggregate([
        {
          $match: {
            hospitalId: new mongoose.Types.ObjectId(hospitalId),
            isDeleted: false,
            isActive: true,
          },
        },
        {
          $lookup: {
            from: "inventorybatches",
            let: {
              medicineId: "$_id",
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      {
                        $eq: ["$medicineId", "$$medicineId"],
                      },
                      {
                        $eq: [
                          "$hospitalId",
                          new mongoose.Types.ObjectId(hospitalId),
                        ],
                      },
                      {
                        $eq: ["$status", "ACTIVE"],
                      },
                      {
                        $gt: ["$expiryDate", now],
                      },
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: null,
                  availableQuantity: {
                    $sum: "$availableQuantity",
                  },
                },
              },
            ],
            as: "stock",
          },
        },
        {
          $addFields: {
            availableQuantity: {
              $ifNull: [
                {
                  $arrayElemAt: ["$stock.availableQuantity", 0],
                },
                0,
              ],
            },
          },
        },
        {
          $match: {
            $expr: {
              $lte: ["$availableQuantity", "$reorderLevel"],
            },
          },
        },
        {
          $count: "count",
        },
      ]),

      InventoryBatch.countDocuments({
        hospitalId,
        status: {
          $in: ["ACTIVE", "EXPIRED"],
        },
        expiryDate: {
          $lt: now,
        },
      }),

      InventoryBatch.countDocuments({
        hospitalId,
        status: "ACTIVE",
        expiryDate: {
          $gte: now,
          $lte: thirtyDaysLater,
        },
      }),
    ]);

  return {
    overview: {
      totalMedicines,

      lowStockMedicines: lowStockMedicines[0]?.count || 0,

      expiredBatches,

      expiringBatches,
    },
  };
};

// Main dashboard dispatcher
export const getDashboardService = async ({
  hospitalId,
  userId,
  role,
  query,
}) => {
  switch (role) {
    case "SUPER_ADMIN":
    case "HOSPITAL_ADMIN":
      return getAdminDashboardService({
        hospitalId,
        query,
      });

    case "DOCTOR":
      return getDoctorDashboardService({
        hospitalId,
        userId,
      });

    case "PATIENT":
      return getPatientDashboardService({
        hospitalId,
        userId,
      });

    case "RECEPTIONIST":
      return getReceptionistDashboardService({
        hospitalId,
      });

    case "ACCOUNTANT":
      return getAccountantDashboardService({
        hospitalId,
        query,
      });

    case "PHARMACIST":
      return getPharmacistDashboardService({
        hospitalId,
      });

    default:
      throw new Error("Dashboard is not available for this role");
  }
};
