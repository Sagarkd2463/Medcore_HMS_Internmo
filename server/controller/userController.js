import {
  getAllUsers,
  getMyProfile,
  getUserById,
  updateMyProfile,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from "../services/userService.js";

import {
  updateProfileSchema,
  userIdSchema,
  userQuerySchema,
  updateUserRoleSchema,
} from "../validations/userValidation.js";

// GET MY PROFILE
export const getMyProfile = async (req, res, next) => {
  try {
    const user = await getMyProfile(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE MY PROFILE
export const updateMyProfile = async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);

    const user = await updateMyProfile(req.user._id, data);

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL USERS
export const getAllUsers = async (req, res, next) => {
  try {
    const query = userQuerySchema.parse(req.query);

    const result = await getAllUsers(req.user, query);

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET USER BY ID
export const getUserById = async (req, res, next) => {
  try {
    const { id } = userIdSchema.parse(req.params);

    const user = await getUserById(id, req.user);

    return res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE USER ROLE
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = userIdSchema.parse(req.params);

    const { role } = updateUserRoleSchema.parse(req.body);

    const user = await updateUserRole(id, role, req.user);

    return res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// ACTIVATE USER
export const activateUser = async (req, res, next) => {
  try {
    const { id } = userIdSchema.parse(req.params);

    const user = await updateUserStatus(id, true, req.user);

    return res.status(200).json({
      success: true,
      message: "User activated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// DEACTIVATE USER
export const deactivateUser = async (req, res, next) => {
  try {
    const { id } = userIdSchema.parse(req.params);

    const user = await updateUserStatus(id, false, req.user);

    return res.status(200).json({
      success: true,
      message: "User deactivated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE USER
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = userIdSchema.parse(req.params);

    await deleteUser(id, req.user);

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
