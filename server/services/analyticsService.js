import mongoose from "mongoose";
import Appointment from "../model/Appointment.js";
import Patient from "../model/Patient.js";
import Payment from "../model/Payment.js";
import { getDateRange } from "../utils/helper.js";

// Revenue analytics
export const getRevenueAnalyticsService = async ({ hospitalId, query }) => {
  const dateRange = getDateRange(query);

  const groupBy = query.groupBy || "month";

  const dateFormat = {
    day: "%Y-%m-%d",
    month: "%Y-%m",
    year: "%Y",
  }[groupBy];

  const analytics = await Payment.aggregate([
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
        _id: {
          $dateToString: {
            format: dateFormat,
            date: "$paidAt",
            timezone: "Asia/Kolkata",
          },
        },

        totalCollectedPrice: {
          $sum: "$amountPrice",
        },

        totalRefundedPrice: {
          $sum: "$refundedAmountPrice",
        },

        totalTransactions: {
          $sum: 1,
        },
      },
    },
    {
      $project: {
        period: "$_id",

        totalCollectedPrice: 1,

        totalRefundedPrice: 1,

        netRevenuePrice: {
          $subtract: ["$totalCollectedPrice", "$totalRefundedPrice"],
        },

        totalTransactions: 1,

        _id: 0,
      },
    },
    {
      $sort: {
        period: 1,
      },
    },
  ]);

  return analytics;
};

// Appointment analytics
export const getAppointmentAnalyticsService = async ({ hospitalId, query }) => {
  const dateRange = getDateRange(query);

  const analytics = await Appointment.aggregate([
    {
      $match: {
        hospitalId: new mongoose.Types.ObjectId(hospitalId),

        appointmentDate: dateRange,
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m",
            date: "$appointmentDate",
            timezone: "Asia/Kolkata",
          },
        },

        totalAppointments: {
          $sum: 1,
        },

        completed: {
          $sum: {
            $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0],
          },
        },

        cancelled: {
          $sum: {
            $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0],
          },
        },

        noShow: {
          $sum: {
            $cond: [{ $eq: ["$status", "NO_SHOW"] }, 1, 0],
          },
        },
      },
    },
    {
      $project: {
        period: "$_id",
        totalAppointments: 1,
        completed: 1,
        cancelled: 1,
        noShow: 1,
        _id: 0,
      },
    },
    {
      $sort: {
        period: 1,
      },
    },
  ]);

  return analytics;
};

// Patient registration analytics
export const getPatientAnalyticsService = async ({ hospitalId, query }) => {
  const dateRange = getDateRange(query);

  const analytics = await Patient.aggregate([
    {
      $match: {
        hospitalId: new mongoose.Types.ObjectId(hospitalId),

        isDeleted: false,

        createdAt: dateRange,
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m",
            date: "$createdAt",
            timezone: "Asia/Kolkata",
          },
        },

        newPatients: {
          $sum: 1,
        },
      },
    },
    {
      $project: {
        period: "$_id",
        newPatients: 1,
        _id: 0,
      },
    },
    {
      $sort: {
        period: 1,
      },
    },
  ]);

  return analytics;
};

// Appointment status distribution
export const getAppointmentStatusAnalyticsService = async ({
  hospitalId,
  query,
}) => {
  const dateRange = getDateRange(query);

  return Appointment.aggregate([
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
    {
      $sort: {
        count: -1,
      },
    },
  ]);
};

// Analytics dispatcher
export const getAnalyticsService = async ({ hospitalId, type, query }) => {
  switch (type) {
    case "revenue":
      return getRevenueAnalyticsService({
        hospitalId,
        query,
      });

    case "appointments":
      return getAppointmentAnalyticsService({
        hospitalId,
        query,
      });

    case "patients":
      return getPatientAnalyticsService({
        hospitalId,
        query,
      });

    case "appointment-status":
      return getAppointmentStatusAnalyticsService({
        hospitalId,
        query,
      });

    default:
      throw new Error("Invalid analytics type");
  }
};
