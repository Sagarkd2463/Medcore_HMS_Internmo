import mongoose from "mongoose";
import Medicine from "../model/Medicine.js";
import Supplier from "../model/Supplier.js";
import PurchaseOrder from "../model/PurchaseOrder.js";
import InventoryBatch from "../model/InventoryBatch.js";
import StockTransaction from "../model/StockTransaction.js";
import DispenseRecord from "../model/DispenseRecord.js";
import Prescription from "../model/Prescription.js";
import Patient from "../model/Patient.js";
import { generateNumber, getPatient } from "../utils/helper.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

// 1. Create medicine.
export const createMedicineService = async (data, actor, hospitalId) => {
  const medicine = await Medicine.create({
    ...data,
    hospitalId,
    createdBy: actor._id,
  });

  return medicine;
};

// 2. Get medicines.
export const getMedicinesService = async (query, hospitalId) => {
  const filter = {
    hospitalId,
    isDeleted: false,
  };

  if (query.category) {
    filter.category = query.category;
  }

  if (query.search) {
    const search = escapeRegex(query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { genericName: { $regex: search, $options: "i" } },
      { brandName: { $regex: search, $options: "i" } },
    ];
  }

  if (query.lowStock === "true") {
    filter.$expr = {
      $lte: ["$reorderLevel", 0],
    };
  }

  if (query.lowStock === "false") {
    filter.isActive = true;
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [medicines, total] = await Promise.all([
    Medicine.find(filter).sort({ name: 1 }).skip(skip).limit(limit),

    Medicine.countDocuments(filter),
  ]);

  return {
    medicines,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 3. Update medicine.
export const updateMedicineService = async (
  medicineId,
  data,
  actor,
  hospitalId,
) => {
  const medicine = await Medicine.findOneAndUpdate(
    {
      _id: medicineId,
      hospitalId,
      isDeleted: false,
    },
    {
      $set: {
        ...data,
        updatedBy: actor._id,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!medicine) {
    throw Error("Medicine not found");
  }

  return medicine;
};

// 4. Create supplier.
export const createSupplierService = async (data, actor, hospitalId) => {
  const supplier = await Supplier.create({
    ...data,
    hospitalId,
    createdBy: actor._id,
  });

  return supplier;
};

// 5. Get suppliers.
export const getSuppliersService = async (hospitalId) => {
  return Supplier.find({
    hospitalId,
    isActive: true,
    isDeleted: false,
  }).sort({ name: 1 });
};

// 6. Create purchase order.
export const createPurchaseOrderService = async (data, actor, hospitalId) => {
  const supplier = await Supplier.findOne({
    _id: data.supplierId,
    hospitalId,
    isActive: true,
    isDeleted: false,
  });

  if (!supplier) {
    throw Error("Supplier not found");
  }

  const medicineIds = data.items.map((item) => item.medicineId);

  const medicines = await Medicine.find({
    _id: { $in: medicineIds },
    hospitalId,
    isActive: true,
    isDeleted: false,
  });

  if (medicines.length !== medicineIds.length) {
    throw Error("One or more medicines are invalid or inactive");
  }

  const medicineMap = new Map(
    medicines.map((medicine) => [medicine._id.toString(), medicine]),
  );

  const items = data.items.map((item) => {
    const medicine = medicineMap.get(item.medicineId);

    return {
      medicineId: medicine._id,
      medicineName: medicine.name,
      orderedQuantity: item.orderedQuantity,
      receivedQuantity: 0,
      unitCost: item.unitCost,
    };
  });

  const totalAmount = items.reduce(
    (total, item) => total + item.orderedQuantity * item.unitCost,
    0,
  );

  const purchaseOrder = await PurchaseOrder.create({
    hospitalId,
    purchaseOrderNumber: generateNumber("PO"),
    supplierId: supplier._id,
    items,
    totalAmount,
    status: "ORDERED",
    notes: data.notes || "",
    orderedBy: actor._id,
  });

  return purchaseOrder;
};

// 7. Get purchase orders.
export const getPurchaseOrdersService = async (query, hospitalId) => {
  const filter = { hospitalId };

  if (query.status) {
    filter.status = query.status;
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    PurchaseOrder.find(filter)
      .populate("supplierId", "name phone")
      .populate("orderedBy", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    PurchaseOrder.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 8. Receive purchase order.
export const receivePurchaseOrderService = async (
  purchaseOrderId,
  data,
  actor,
  hospitalId,
) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const order = await PurchaseOrder.findOne({
        _id: purchaseOrderId,
        hospitalId,
        status: { $in: ["ORDERED", "PARTIALLY_RECEIVED"] },
      }).session(session);

      if (!order) {
        throw Error("Open purchase order not found");
      }

      const supplier = await Supplier.findOne({
        _id: order.supplierId,
        hospitalId,
        isActive: true,
      }).session(session);

      if (!supplier) {
        throw Error("Supplier not found");
      }

      const transactions = [];

      for (const receivedItem of data.items) {
        const orderItem = order.items.id(receivedItem.purchaseOrderItemId);

        if (!orderItem) {
          throw Error("Purchase order item not found");
        }

        const remaining =
          orderItem.orderedQuantity - orderItem.receivedQuantity;

        if (receivedItem.receivedQuantity > remaining) {
          throw Error("Received quantity exceeds pending quantity");
        }

        if (receivedItem.expiryDate <= new Date()) {
          throw Error("Expired medicines cannot be received into active stock");
        }

        const batch = await InventoryBatch.create(
          [
            {
              hospitalId,
              medicineId: orderItem.medicineId,
              supplierId: order.supplierId,
              purchaseOrderId: order._id,
              batchNumber: receivedItem.batchNumber,
              receivedQuantity: receivedItem.receivedQuantity,
              availableQuantity: receivedItem.receivedQuantity,
              expiryDate: receivedItem.expiryDate,
              purchasePrice: orderItem.unitCost,
              sellingPrice: receivedItem.sellingPrice,
              status: "ACTIVE",
              receivedBy: actor._id,
            },
          ],
          { session },
        );

        orderItem.receivedQuantity += receivedItem.receivedQuantity;

        transactions.push({
          hospitalId,
          medicineId: orderItem.medicineId,
          batchId: batch[0]._id,
          type: "PURCHASE_RECEIPT",
          quantity: receivedItem.receivedQuantity,
          referenceId: order._id,
          referenceModel: "PurchaseOrder",
          performedBy: actor._id,
        });
      }

      const allReceived = order.items.every(
        (item) => item.receivedQuantity === item.orderedQuantity,
      );

      const someReceived = order.items.some(
        (item) => item.receivedQuantity > 0,
      );

      order.status = allReceived
        ? "RECEIVED"
        : someReceived
          ? "PARTIALLY_RECEIVED"
          : "ORDERED";

      if (allReceived) {
        order.receivedAt = new Date();
      }

      await order.save({ session });

      if (transactions.length) {
        await StockTransaction.insertMany(transactions, { session });
      }

      result = order;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// 9. Get inventory batches.
export const getInventoryBatchesService = async (query, hospitalId) => {
  const filter = { hospitalId };

  if (query.medicineId) {
    filter.medicineId = query.medicineId;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.expiringWithinDays) {
    const now = new Date();

    const expiryLimit = new Date();
    expiryLimit.setDate(expiryLimit.getDate() + query.expiringWithinDays);

    filter.expiryDate = {
      $gt: now,
      $lte: expiryLimit,
    };

    filter.status = "ACTIVE";
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [batches, total] = await Promise.all([
    InventoryBatch.find(filter)
      .populate("medicineId", "name strength dosageForm")
      .populate("supplierId", "name")
      .sort({ expiryDate: 1 })
      .skip(skip)
      .limit(limit),

    InventoryBatch.countDocuments(filter),
  ]);

  return {
    batches,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 10. Inventory dashboard summary.
export const getInventorySummaryService = async (hospitalId) => {
  const now = new Date();

  const expiryLimit = new Date();
  expiryLimit.setDate(expiryLimit.getDate() + 30);

  const [totalBatches, expiredBatches, expiringSoon, lowStockMedicines] =
    await Promise.all([
      InventoryBatch.countDocuments({
        hospitalId,
        status: "ACTIVE",
      }),

      InventoryBatch.countDocuments({
        hospitalId,
        $or: [{ expiryDate: { $lte: now } }, { status: "EXPIRED" }],
      }),

      InventoryBatch.countDocuments({
        hospitalId,
        status: "ACTIVE",
        expiryDate: {
          $gt: now,
          $lte: expiryLimit,
        },
      }),

      Medicine.aggregate([
        {
          $match: {
            hospitalId: new mongoose.Types.ObjectId(hospitalId),
            isActive: true,
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: "inventorybatches",
            let: { medicineId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$medicineId", "$$medicineId"] },
                      {
                        $eq: [
                          "$hospitalId",
                          new mongoose.Types.ObjectId(hospitalId),
                        ],
                      },
                      { $eq: ["$status", "ACTIVE"] },
                      { $gt: ["$expiryDate", now] },
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: null,
                  quantity: { $sum: "$availableQuantity" },
                },
              },
            ],
            as: "stock",
          },
        },
        {
          $addFields: {
            availableStock: {
              $ifNull: [{ $arrayElemAt: ["$stock.quantity", 0] }, 0],
            },
          },
        },
        {
          $match: {
            $expr: {
              $lte: ["$availableStock", "$reorderLevel"],
            },
          },
        },
        {
          $project: {
            name: 1,
            strength: 1,
            availableStock: 1,
            reorderLevel: 1,
          },
        },
      ]),
    ]);

  return {
    totalBatches,
    expiredBatches,
    expiringSoon,
    lowStockCount: lowStockMedicines.length,
    lowStockMedicines,
  };
};

// 11. Adjust inventory.
export const adjustInventoryService = async (
  batchId,
  data,
  actor,
  hospitalId,
) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const batch = await InventoryBatch.findOne({
        _id: batchId,
        hospitalId,
        status: "ACTIVE",
        expiryDate: { $gt: new Date() },
      }).session(session);

      if (!batch) {
        throw Error("Active inventory batch not found");
      }

      const increase = data.direction === "INCREASE";
      const change = increase ? data.quantity : -data.quantity;

      const filter = {
        _id: batchId,
        hospitalId,
        status: "ACTIVE",
      };

      if (!increase) {
        filter.availableQuantity = {
          $gte: data.quantity,
        };
      }

      const updatedBatch = await InventoryBatch.findOneAndUpdate(
        filter,
        {
          $inc: {
            availableQuantity: change,
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!updatedBatch) {
        throw Error("Insufficient stock or batch changed");
      }

      const transaction = await StockTransaction.create(
        [
          {
            hospitalId,
            medicineId: batch.medicineId,
            batchId: batch._id,
            type: increase ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
            quantity: data.quantity,
            referenceId: batch._id,
            referenceModel: "InventoryBatch",
            reason: data.reason,
            performedBy: actor._id,
          },
        ],
        { session },
      );

      result = {
        batch: updatedBatch,
        transaction: transaction[0],
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// 12. Dispense prescription.
export const dispensePrescriptionService = async (
  prescriptionId,
  data,
  actor,
  hospitalId,
) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const prescription = await Prescription.findOne({
        _id: prescriptionId,
        hospitalId,
        status: "ISSUED",
      }).session(session);

      if (!prescription) {
        throw Error("Issued prescription not found");
      }

      if (prescription.validUntil && prescription.validUntil <= new Date()) {
        throw Error("Prescription has expired");
      }

      const patient = await Patient.findOne({
        _id: prescription.patientId,
        hospitalId,
        isDeleted: false,
      }).session(session);

      if (!patient) {
        throw Error("Patient not found");
      }

      // Get previously dispensed quantities.
      const previousDispensations = await DispenseRecord.find({
        hospitalId,
        prescriptionId: prescription._id,
        status: "DISPENSED",
      }).session(session);

      const alreadyDispensed = new Map();

      for (const record of previousDispensations) {
        for (const item of record.items) {
          const key = item.prescriptionItemId.toString();

          alreadyDispensed.set(
            key,
            (alreadyDispensed.get(key) || 0) + item.quantity,
          );
        }
      }

      const dispenseItems = [];
      const transactions = [];

      let totalAmount = 0;

      for (const requestedItem of data.items) {
        const prescribedItem = prescription.items.id(
          requestedItem.prescriptionItemId,
        );

        if (!prescribedItem) {
          throw Error("Prescription item not found");
        }

        const medicine = await Medicine.findOne({
          _id: requestedItem.medicineId,
          hospitalId,
          isActive: true,
          isDeleted: false,
        }).session(session);

        if (!medicine) {
          throw Error("Medicine not found or inactive");
        }

        // Verify medicine identity and formulation.
        const nameMatches =
          normalize(medicine.name) === normalize(prescribedItem.medicineName) ||
          (prescribedItem.genericName &&
            normalize(medicine.genericName) ===
              normalize(prescribedItem.genericName)) ||
          (prescribedItem.genericName &&
            normalize(medicine.name) ===
              normalize(prescribedItem.genericName)) ||
          (medicine.brandName &&
            normalize(medicine.brandName) ===
              normalize(prescribedItem.medicineName));

        if (
          !nameMatches ||
          normalize(medicine.strength) !== normalize(prescribedItem.strength) ||
          medicine.dosageForm !== prescribedItem.dosageForm
        ) {
          throw Error("Medicine does not match the prescription");
        }

        const previousQuantity =
          alreadyDispensed.get(prescribedItem._id.toString()) || 0;

        const remainingQuantity = prescribedItem.quantity - previousQuantity;

        if (requestedItem.quantity > remainingQuantity) {
          throw Error(
            "Dispensed quantity exceeds remaining prescribed quantity",
          );
        }

        // FEFO: earliest expiry first.
        const batches = await InventoryBatch.find({
          hospitalId,
          medicineId: medicine._id,
          status: "ACTIVE",
          expiryDate: { $gt: new Date() },
          availableQuantity: { $gt: 0 },
        })
          .sort({ expiryDate: 1, createdAt: 1 })
          .session(session);

        let remaining = requestedItem.quantity;

        const allocations = [];

        for (const batch of batches) {
          if (remaining <= 0) break;

          const quantityToTake = Math.min(batch.availableQuantity, remaining);

          const updatedBatch = await InventoryBatch.findOneAndUpdate(
            {
              _id: batch._id,
              hospitalId,
              status: "ACTIVE",
              expiryDate: { $gt: new Date() },
              availableQuantity: {
                $gte: quantityToTake,
              },
            },
            {
              $inc: {
                availableQuantity: -quantityToTake,
              },
            },
            {
              new: true,
              session,
            },
          );

          if (!updatedBatch) {
            continue;
          }

          if (updatedBatch.availableQuantity === 0) {
            updatedBatch.status = "DEPLETED";
            await updatedBatch.save({ session });
          }

          allocations.push({
            batchId: batch._id,
            batchNumber: batch.batchNumber,
            quantity: quantityToTake,
            sellingPrice: batch.sellingPrice,
          });

          transactions.push({
            hospitalId,
            medicineId: medicine._id,
            batchId: batch._id,
            type: "DISPENSE",
            quantity: quantityToTake,
            reason: `Prescription ${prescription._id}`,
            performedBy: actor._id,
          });

          remaining -= quantityToTake;
        }

        if (remaining > 0) {
          throw Error(`Insufficient stock for ${medicine.name}`);
        }

        const itemTotal = allocations.reduce(
          (sum, allocation) =>
            sum + allocation.quantity * allocation.sellingPrice,
          0,
        );

        totalAmount += itemTotal;

        dispenseItems.push({
          prescriptionItemId: prescribedItem._id,
          medicineId: medicine._id,
          medicineName: medicine.name,
          quantity: requestedItem.quantity,
          allocations,
          totalPrice: itemTotal,
        });
      }

      const dispenseRecords = await DispenseRecord.create(
        [
          {
            hospitalId,
            dispenseNumber: generateNumber("DSP"),
            prescriptionId: prescription._id,
            patientId: prescription.patientId,
            doctorId: prescription.doctorId,
            pharmacistId: actor._id,
            items: dispenseItems,
            totalAmount,
            status: "DISPENSED",
          },
        ],
        { session },
      );

      const dispenseRecord = dispenseRecords[0];

      // Link each stock movement to the dispense record.
      for (const transaction of transactions) {
        transaction.referenceId = dispenseRecord._id;
        transaction.referenceModel = "DispenseRecord";
      }

      await StockTransaction.insertMany(transactions, { session });

      result = dispenseRecord;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// 13. Get dispense records.
export const getDispenseRecordsService = async (actor, hospitalId) => {
  const filter = { hospitalId };

  if (actor.role === "PATIENT") {
    const patient = await getPatient(actor._id, hospitalId);
    filter.patientId = patient._id;
  } else if (
    !["PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"].includes(actor.role)
  ) {
    throw Error("Access denied");
  }

  return DispenseRecord.find(filter)
    .populate("patientId", "patientCode")
    .populate("doctorId", "specialization")
    .populate("pharmacistId", "name")
    .populate("prescriptionId", "prescriptionNumber")
    .sort({ createdAt: -1 });
};
