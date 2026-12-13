import Department from "../model/Department.js";
import Doctor from "../model/Doctor.js";
import { verifyDepartmentHead } from "../utils/helper.js";

export const createDepartmentService = async (hospitalId, data) => {
  const existingDepartment = await Department.findOne({
    hospitalId,
    code: data.code.toUpperCase(),
    isDeleted: false,
  });

  if (existingDepartment) {
    throw Error("Department code already exists in this hospital");
  }

  let doctor = null;

  if (data.headDoctor) {
    doctor = await Doctor.findOne({
      _id: data.headDoctor,
      hospitalId,
      isDeleted: false,
    });

    if (!doctor) {
      throw Error("Selected doctor does not belong to this hospital");
    }
  }

  const department = await Department.create({
    hospitalId,
    name: data.name,
    code: data.code.toUpperCase(),
    description: data.description || "",
    location: data.location || "",
    isActive: data.isActive ?? true,
    headDoctor: doctor?._id || null,
  });

  return department;
};

export const getDepartmentsService = async (hospitalId, query) => {
  const { search, isActive, page, limit, sortBy, sortOrder } = query;

  const filter = {
    hospitalId,
    isDeleted: false,
  };

  if (typeof isActive !== "undefined") {
    filter.isActive = isActive === "true";
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.$or = [
      {
        name: {
          $regex: escapedSearch,
          $options: "i",
        },
      },
      {
        code: {
          $regex: escapedSearch,
          $options: "i",
        },
      },
    ];
  }

  const sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };

  const skip = (page - 1) * limit;

  const [departments, total] = await Promise.all([
    Department.find(filter)
      .populate({
        path: "headDoctor",
        select: "specialization qualification userId",
        populate: {
          path: "userId",
          select: "name email phone avatar",
        },
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Department.countDocuments(filter),
  ]);

  return {
    departments,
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

export const getDepartmentByIdService = async (hospitalId, departmentId) => {
  const department = await Department.findOne({
    _id: departmentId,
    hospitalId,
    isDeleted: false,
  }).populate({
    path: "headDoctor",
    select: "specialization qualification experienceYears userId",
    populate: {
      path: "userId",
      select: "name email phone avatar",
    },
  });

  if (!department) {
    throw Error("Department not found");
  }

  return department;
};

export const updateDepartmentService = async (
  hospitalId,
  departmentId,
  data,
) => {
  const department = await Department.findOne({
    _id: departmentId,
    hospitalId,
    isDeleted: false,
  });

  if (!department) {
    throw Error("Department not found");
  }

  if (data.code) {
    const existingDepartment = await Department.findOne({
      hospitalId,
      code: data.code.toUpperCase(),
      _id: { $ne: departmentId },
      isDeleted: false,
    });

    if (existingDepartment) {
      throw Error("Department code already exists in this hospital");
    }
  }

  const nextDepartmentId = department._id;

  if (Object.prototype.hasOwnProperty.call(data, "headDoctor")) {
    if (data.headDoctor) {
      await verifyDepartmentHead({
        doctorId: data.headDoctor,
        hospitalId,
        departmentId: nextDepartmentId,
      });
    }

    department.headDoctor = data.headDoctor;
  }

  if (data.name !== undefined) {
    department.name = data.name;
  }

  if (data.code !== undefined) {
    department.code = data.code.toUpperCase();
  }

  if (data.description !== undefined) {
    department.description = data.description;
  }

  if (data.location !== undefined) {
    department.location = data.location;
  }

  if (data.isActive !== undefined) {
    department.isActive = data.isActive;
  }

  await department.save();

  return department;
};

export const deleteDepartmentService = async (hospitalId, departmentId) => {
  const department = await Department.findOne({
    _id: departmentId,
    hospitalId,
    isDeleted: false,
  });

  if (!department) {
    throw Error("Department not found");
  }

  // Prevent deletion if active doctors are assigned.
  const assignedDoctors = await Doctor.countDocuments({
    hospitalId,
    departmentId,
    isDeleted: false,
  });

  if (assignedDoctors > 0) {
    throw Error("Cannot delete department while doctors are assigned to it");
  }

  department.isDeleted = true;
  department.isActive = false;
  department.headDoctor = null;

  await department.save();

  return department;
};
