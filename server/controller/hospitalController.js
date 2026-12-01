import {
  createHospital,
  getAllHospitals,
  getHospitalById,
  getMyHospital,
  updateHospital,
  updateHospitalStatus,
  updateMyHospital,
  updateSubscriptionStatus,
  deleteHospital,
} from "../services/hospitalService.js";

import {
  createHospitalSchema,
  updateHospitalSchema,
  hospitalStatusSchema,
  subscriptionStatusSchema,
  hospitalIdSchema,
  hospitalQuerySchema,
} from "../validations/hospitalValidation.js";

// CREATE HOSPITAL
export const createHospital = async (req, res, next) => {
  try {
    const data = createHospitalSchema.parse(req.body);

    const hospital = await createHospital(data, req.user);

    return res.status(201).json({
      success: true,
      message: "Hospital created successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL HOSPITALS
export const getAllHospitals = async (req, res, next) => {
  try {
    const query = hospitalQuerySchema.parse(req.query);

    const result = await getAllHospitals(query);

    return res.status(200).json({
      success: true,
      message: "Hospitals fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET HOSPITAL BY ID
export const getHospitalById = async (req, res, next) => {
  try {
    const { id } = hospitalIdSchema.parse(req.params);

    const hospital = await getHospitalById(id);

    // Hospital Admin can only access their own hospital.
    if (
      req.user.role === "HOSPITAL_ADMIN" &&
      !req.user.hospitalId?.equals(hospital._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this hospital",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Hospital fetched successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// GET MY HOSPITAL
export const getMyHospital = async (req, res, next) => {
  try {
    const hospital = await getMyHospital(req.user);

    return res.status(200).json({
      success: true,
      message: "Hospital fetched successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE HOSPITAL
export const updateHospital = async (req, res, next) => {
  try {
    const { id } = hospitalIdSchema.parse(req.params);

    const data = updateHospitalSchema.parse(req.body);

    // Hospital Admin can update only their own hospital.
    if (
      req.user.role === "HOSPITAL_ADMIN" &&
      !req.user.hospitalId?.equals(id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this hospital",
      });
    }

    const hospital = await updateHospital(id, data);

    return res.status(200).json({
      success: true,
      message: "Hospital updated successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE MY HOSPITAL
export const updateMyHospital = async (req, res, next) => {
  try {
    const data = updateHospitalSchema.parse(req.body);

    const hospital = await updateMyHospital(req.user, data);

    return res.status(200).json({
      success: true,
      message: "Hospital updated successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE HOSPITAL STATUS
export const updateHospitalStatus = async (req, res, next) => {
  try {
    const { id } = hospitalIdSchema.parse(req.params);

    const { status } = hospitalStatusSchema.parse(req.body);

    const hospital = await updateHospitalStatus(id, status);

    return res.status(200).json({
      success: true,
      message: "Hospital status updated successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE SUBSCRIPTION STATUS
export const updateSubscriptionStatus = async (req, res, next) => {
  try {
    const { id } = hospitalIdSchema.parse(req.params);

    const { subscriptionStatus } = subscriptionStatusSchema.parse(req.body);

    const hospital = await updateSubscriptionStatus(
      id,
      subscriptionStatus,
    );

    return res.status(200).json({
      success: true,
      message: "Subscription status updated successfully",
      data: { hospital },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE HOSPITAL
export const deleteHospital = async (req, res, next) => {
  try {
    const { id } = hospitalIdSchema.parse(req.params);

    await deleteHospital(id);

    return res.status(200).json({
      success: true,
      message: "Hospital deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
