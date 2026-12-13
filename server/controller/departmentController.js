import {
  createDepartmentService,
  getDepartmentsService,
  getDepartmentByIdService,
  updateDepartmentService,
  deleteDepartmentService,
} from "../services/departmentService.js";

export const createDepartment = async (req, res) => {
  const department = await createDepartmentService(req.hospitalId, req.body);

  res.status(201).json({
    success: true,
    message: "Department created successfully",
    data: {
      department,
    },
  });
};

export const getDepartments = async (req, res) => {
  const result = await getDepartmentsService(req.hospitalId, req.query);

  res.status(200).json({
    success: true,
    message: "Departments fetched successfully",
    data: result.departments,
    pagination: result.pagination,
  });
};

export const getDepartmentById = async (req, res) => {
  const department = await getDepartmentByIdService(
    req.hospitalId,
    req.params.departmentId,
  );

  res.status(200).json({
    success: true,
    message: "Department fetched successfully",
    data: {
      department,
    },
  });
};

export const updateDepartment = async (req, res) => {
  const department = await updateDepartmentService(
    req.hospitalId,
    req.params.departmentId,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Department updated successfully",
    data: {
      department,
    },
  });
};

export const deleteDepartment = async (req, res) => {
  await deleteDepartmentService(req.hospitalId, req.params.departmentId);

  res.status(200).json({
    success: true,
    message: "Department deleted successfully",
  });
};
