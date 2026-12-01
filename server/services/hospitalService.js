import Hospital from "../model/Hospital.js";
import { generateUniqueSlug } from "../utils/slug.js";

// CREATE HOSPITAL
export const createHospital = async (data, currentUser) => {
  const existingHospital = await Hospital.findOne({
    email: data.email,
    isDeleted: false,
  });

  if (existingHospital) {
    throw Error("Hospital email already registered");
  }

  const slug = await generateUniqueSlug(data.name);

  const hospital = await Hospital.create({
    ...data,
    slug,
    createdBy: currentUser._id,
    status: "PENDING",
    subscriptionStatus: "TRIAL",
  });

  return hospital;
};

// GET ALL HOSPITALS
export const getAllHospitals = async (query) => {
  const { page, limit, search, status, subscriptionStatus } = query;

  const filter = {
    isDeleted: false,
  };

  if (status) {
    filter.status = status;
  }

  if (subscriptionStatus) {
    filter.subscriptionStatus = subscriptionStatus;
  }

  if (search) {
    filter.$or = [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        email: {
          $regex: search,
          $options: "i",
        },
      },
      {
        registrationNumber: {
          $regex: search,
          $options: "i",
        },
      },
      {
        slug: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [hospitals, total] = await Promise.all([
    Hospital.find(filter)
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Hospital.countDocuments(filter),
  ]);

  return {
    hospitals,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET HOSPITAL BY ID
export const getHospitalById = async (hospitalId) => {
  const hospital = await Hospital.findOne({
    _id: hospitalId,
    isDeleted: false,
  }).populate("createdBy", "name email role");

  if (!hospital) {
    throw Error("Hospital not found");
  }

  return hospital;
};

// GET LOGGED-IN USER'S HOSPITAL
export const getMyHospital = async (currentUser) => {
  if (!currentUser.hospitalId) {
    throw Error("No hospital is associated with this account");
  }

  const hospital = await Hospital.findOne({
    _id: currentUser.hospitalId,
    isDeleted: false,
  });

  if (!hospital) {
    throw Error("Hospital not found");
  }

  return hospital;
};

// UPDATE HOSPITAL
export const updateHospital = async (hospitalId, data) => {
  const hospital = await Hospital.findOne({
    _id: hospitalId,
    isDeleted: false,
  });

  if (!hospital) {
    throw Error("Hospital not found");
  }

  // Check email uniqueness if email is being changed.
  if (data.email && data.email !== hospital.email) {
    const existingHospital = await Hospital.findOne({
      email: data.email,
      isDeleted: false,
      _id: { $ne: hospitalId },
    });

    if (existingHospital) {
      throw Error("Hospital email already registered");
    }
  }

  // Update only permitted fields.
  Object.assign(hospital, data);

  await hospital.save();

  return hospital;
};

// UPDATE HOSPITAL STATUS
export const updateHospitalStatus = async (hospitalId, status) => {
  const hospital = await Hospital.findOne({
    _id: hospitalId,
    isDeleted: false,
  });

  if (!hospital) {
    throw Error("Hospital not found");
  }

  hospital.status = status;

  await hospital.save();

  return hospital;
};

// UPDATE SUBSCRIPTION STATUS
export const updateSubscriptionStatus = async (
  hospitalId,
  subscriptionStatus,
) => {
  const hospital = await Hospital.findOne({
    _id: hospitalId,
    isDeleted: false,
  });

  if (!hospital) {
    throw Error("Hospital not found");
  }

  hospital.subscriptionStatus = subscriptionStatus;

  await hospital.save();

  return hospital;
};

// SOFT DELETE HOSPITAL
export const deleteHospital = async (hospitalId) => {
  const hospital = await Hospital.findOne({
    _id: hospitalId,
    isDeleted: false,
  });

  if (!hospital) {
    throw Error("Hospital not found");
  }

  hospital.isDeleted = true;
  hospital.status = "SUSPENDED";

  await hospital.save();

  return true;
};

// UPDATE MY HOSPITAL
export const updateMyHospital = async (currentUser, data) => {
  if (!currentUser.hospitalId) {
    throw Error("No hospital is associated with this account");
  }

  return updateHospital(currentUser.hospitalId, data);
};
