import Doctor from "../model/Doctor.js";
import User from "../model/User.js";
import {
  getDoctorById,
  verifyDepartment,
  verifyDoctorUser,
} from "../utils/helper.js";

// CREATE DOCTOR
export const createDoctorService = async (data, hospitalId) => {
  const { userId, departmentId, ...doctorData } = data;

  await verifyDoctorUser(userId, hospitalId);

  await verifyDepartment(departmentId, hospitalId);

  const existingDoctor = await Doctor.findOne({
    hospitalId,
    userId,
  });

  if (existingDoctor) {
    throw Error(
      "A doctor profile already exists for this user in this hospital",
    );
  }

  const existingLicense = await Doctor.findOne({
    hospitalId,
    licenseNumber: doctorData.licenseNumber,
  });

  if (existingLicense) {
    throw Error("License number already exists in this hospital");
  }

  const doctor = await Doctor.create({
    ...doctorData,
    userId,
    departmentId,
    hospitalId,
  });

  return getDoctorById(doctor._id, hospitalId);
};

// GET ALL DOCTORS
export const getDoctorsService = async (hospitalId, filters) => {
  const {
    search,
    departmentId,
    specialization,
    isAvailable,
    isVerified,
    page,
    limit,
    sortBy,
    sortOrder,
  } = filters;

  const query = {
    hospitalId,
    isDeleted: false,
  };

  if (departmentId) {
    await verifyDepartment(departmentId, hospitalId);
    query.departmentId = departmentId;
  }

  if (specialization) {
    query.specialization = {
      $regex: specialization.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }

  if (isAvailable !== undefined) {
    query.isAvailable = isAvailable === "true";
  }

  if (isVerified !== undefined) {
    query.isVerified = isVerified === "true";
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const matchingUsers = await User.find({
      hospitalId,
      role: "DOCTOR",
      isActive: true,
      $or: [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ],
    }).select("_id");

    const userIds = matchingUsers.map((user) => user._id);

    query.$or = [
      {
        specialization: {
          $regex: escapedSearch,
          $options: "i",
        },
      },
      {
        licenseNumber: {
          $regex: escapedSearch,
          $options: "i",
        },
      },
      {
        userId: { $in: userIds },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };

  const [doctors, total] = await Promise.all([
    Doctor.find(query)
      .populate({
        path: "userId",
        select: "name email phone avatar",
      })
      .populate({
        path: "departmentId",
        select: "name code",
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Doctor.countDocuments(query),
  ]);

  return {
    doctors,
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

// GET SINGLE DOCTOR
export const getDoctorService = async (doctorId, hospitalId) => {
  return getDoctorById(doctorId, hospitalId);
};

// UPDATE DOCTOR
export const updateDoctorService = async (doctorId, hospitalId, data) => {
  const doctor = await Doctor.findOne({
    _id: doctorId,
    hospitalId,
    isDeleted: false,
  });

  if (!doctor) {
    throw Error("Doctor not found");
  }

  if (data.departmentId) {
    await verifyDepartment(data.departmentId, hospitalId);
  }

  if (data.licenseNumber) {
    const existingLicense = await Doctor.findOne({
      _id: { $ne: doctorId },
      hospitalId,
      licenseNumber: data.licenseNumber,
    });

    if (existingLicense) {
      throw Error("License number already exists in this hospital");
    }
  }

  Object.assign(doctor, data);

  await doctor.save();

  return getDoctorById(doctorId, hospitalId);
};

// SOFT DELETE DOCTOR
export const deleteDoctorService = async (doctorId, hospitalId) => {
  const doctor = await Doctor.findOne({
    _id: doctorId,
    hospitalId,
    isDeleted: false,
  });

  if (!doctor) {
    throw Error("Doctor not found");
  }

  doctor.isDeleted = true;
  doctor.isAvailable = false;

  await doctor.save();

  return {
    doctorId: doctor._id,
    isDeleted: true,
  };
};
