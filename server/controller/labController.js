import {
  createLabTestService,
  getLabTestsService,
  updateLabTestService,
  updateLabTestStatusService,
  createLabOrderService,
  getLabOrdersService,
  getLabOrderByIdService,
  collectLabSampleService,
  startLabProcessingService,
  enterLabResultService,
  verifyLabResultService,
  cancelLabOrderService,
} from "../services/labService.js";

export const createLabTest = async (req, res) => {
  const test = await createLabTestService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Laboratory test created successfully",
    data: test,
  });
};

export const getLabTests = async (req, res) => {
  const result = await getLabTestsService(req.validatedQuery, req.hospitalId);

  res.status(200).json({
    success: true,
    message: "Laboratory tests fetched successfully",
    data: result.tests,
    pagination: result.pagination,
  });
};

export const updateLabTest = async (req, res) => {
  const test = await updateLabTestService(
    req.validatedParams.testId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory test updated successfully",
    data: test,
  });
};

export const updateLabTestStatus = async (req, res) => {
  const test = await updateLabTestStatusService(
    req.validatedParams.testId,
    req.validatedBody.isActive,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory test status updated successfully",
    data: test,
  });
};

export const createLabOrder = async (req, res) => {
  const order = await createLabOrderService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Laboratory order created successfully",
    data: order,
  });
};

export const getLabOrders = async (req, res) => {
  const result = await getLabOrdersService(
    req.validatedQuery,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory orders fetched successfully",
    data: result.orders,
    pagination: result.pagination,
  });
};

export const getLabOrderById = async (req, res) => {
  const order = await getLabOrderByIdService(
    req.validatedParams.orderId,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory order fetched successfully",
    data: order,
  });
};

export const collectLabSample = async (req, res) => {
  const order = await collectLabSampleService(
    req.validatedParams.orderId,
    req.validatedParams.itemId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Sample collected successfully",
    data: order,
  });
};

export const startLabProcessing = async (req, res) => {
  const order = await startLabProcessingService(
    req.validatedParams.orderId,
    req.validatedParams.itemId,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory processing started",
    data: order,
  });
};

export const enterLabResult = async (req, res) => {
  const order = await enterLabResultService(
    req.validatedParams.orderId,
    req.validatedParams.itemId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory result entered successfully",
    data: order,
  });
};

export const verifyLabResult = async (req, res) => {
  const order = await verifyLabResultService(
    req.validatedParams.orderId,
    req.validatedParams.itemId,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory result verified successfully",
    data: order,
  });
};

export const cancelLabOrder = async (req, res) => {
  const order = await cancelLabOrderService(
    req.validatedParams.orderId,
    req.validatedBody.cancellationReason,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Laboratory order cancelled successfully",
    data: order,
  });
};
