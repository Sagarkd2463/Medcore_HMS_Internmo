import {
  createMedicineService,
  getMedicinesService,
  updateMedicineService,
  createSupplierService,
  getSuppliersService,
  createPurchaseOrderService,
  getPurchaseOrdersService,
  receivePurchaseOrderService,
  getInventoryBatchesService,
  getInventorySummaryService,
  adjustInventoryService,
  dispensePrescriptionService,
  getDispenseRecordsService,
} from "../services/pharmacyService.js";

export const createMedicine = async (req, res) => {
  const medicine = await createMedicineService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Medicine created successfully",
    data: medicine,
  });
};

export const getMedicines = async (req, res) => {
  const result = await getMedicinesService(req.validatedQuery, req.hospitalId);

  res.status(200).json({
    success: true,
    message: "Medicines fetched successfully",
    data: result.medicines,
    pagination: result.pagination,
  });
};

export const updateMedicine = async (req, res) => {
  const medicine = await updateMedicineService(
    req.validatedParams.medicineId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Medicine updated successfully",
    data: medicine,
  });
};

export const createSupplier = async (req, res) => {
  const supplier = await createSupplierService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Supplier created successfully",
    data: supplier,
  });
};

export const getSuppliers = async (req, res) => {
  const suppliers = await getSuppliersService(req.hospitalId);

  res.status(200).json({
    success: true,
    message: "Suppliers fetched successfully",
    data: suppliers,
  });
};

export const createPurchaseOrder = async (req, res) => {
  const order = await createPurchaseOrderService(
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Purchase order created successfully",
    data: order,
  });
};

export const getPurchaseOrders = async (req, res) => {
  const result = await getPurchaseOrdersService(
    req.validatedQuery,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Purchase orders fetched successfully",
    data: result.orders,
    pagination: result.pagination,
  });
};

export const receivePurchaseOrder = async (req, res) => {
  const order = await receivePurchaseOrderService(
    req.validatedParams.purchaseOrderId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Purchase order stock received successfully",
    data: order,
  });
};

export const getInventoryBatches = async (req, res) => {
  const result = await getInventoryBatchesService(
    req.validatedQuery,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Inventory fetched successfully",
    data: result.batches,
    pagination: result.pagination,
  });
};

export const getInventorySummary = async (req, res) => {
  const summary = await getInventorySummaryService(req.hospitalId);

  res.status(200).json({
    success: true,
    message: "Inventory summary fetched successfully",
    data: summary,
  });
};

export const adjustInventory = async (req, res) => {
  const result = await adjustInventoryService(
    req.validatedParams.batchId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(200).json({
    success: true,
    message: "Inventory adjusted successfully",
    data: result,
  });
};

export const dispensePrescription = async (req, res) => {
  const record = await dispensePrescriptionService(
    req.validatedParams.prescriptionId,
    req.validatedBody,
    req.user,
    req.hospitalId,
  );

  res.status(201).json({
    success: true,
    message: "Prescription dispensed successfully",
    data: record,
  });
};

export const getDispenseRecords = async (req, res) => {
  const records = await getDispenseRecordsService(req.user, req.hospitalId);

  res.status(200).json({
    success: true,
    message: "Dispense records fetched successfully",
    data: records,
  });
};
