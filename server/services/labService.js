import LabTest from "../model/LabTest.js";
import LabOrder from "../model/LabOrder.js";
import Appointment from "../model/Appointment.js";
import MedicalRecord from "../model/MedicalRecord.js";
import Patient from "../model/Patient.js";
import {
  generateOrderNumber,
  generateSampleCode,
  getDoctor,
  getPatient,
  recalculateOrderStatus,
  verifyOrderAccess,
} from "../utils/helper.js";

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// 1. Create lab test.
export const createLabTestService = async (data, actor, hospitalId) => {
  const existing = await LabTest.findOne({
    hospitalId,
    code: data.code.toUpperCase(),
  });

  if (existing) {
    throw Error("Lab test code already exists");
  }

  try {
    return await LabTest.create({
      ...data,
      code: data.code.toUpperCase(),
      hospitalId,
      createdBy: actor._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw Error("Lab test code already exists");
    }

    throw error;
  }
};

// 2. Get lab tests.
export const getLabTestsService = async (query, hospitalId) => {
  const filter = {
    hospitalId,
    isDeleted: false,
    isActive: true,
  };

  if (query.category) {
    filter.category = query.category;
  }

  if (query.search) {
    const search = escapeRegex(query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { code: { $regex: search, $options: "i" } },
    ];
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [tests, total] = await Promise.all([
    LabTest.find(filter).sort({ name: 1 }).skip(skip).limit(limit),

    LabTest.countDocuments(filter),
  ]);

  return {
    tests,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 3. Update lab test.
export const updateLabTestService = async (testId, data, actor, hospitalId) => {
  if (data.code) {
    data.code = data.code.toUpperCase();
  }

  const test = await LabTest.findOneAndUpdate(
    {
      _id: testId,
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

  if (!test) {
    throw Error("Laboratory test not found");
  }

  return test;
};

// 4. Activate or deactivate lab test.
export const updateLabTestStatusService = async (
  testId,
  isActive,
  hospitalId,
) => {
  const test = await LabTest.findOneAndUpdate(
    {
      _id: testId,
      hospitalId,
      isDeleted: false,
    },
    {
      $set: { isActive },
    },
    {
      returnDocument: "after",
    },
  );

  if (!test) {
    throw Error("Laboratory test not found");
  }

  return test;
};

// 5. Create laboratory order.
export const createLabOrderService = async (data, actor, hospitalId) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const appointment = await Appointment.findOne({
    _id: data.appointmentId,
    hospitalId,
    doctorId: doctor._id,
    status: {
      $in: ["IN_CONSULTATION", "COMPLETED"],
    },
  });

  if (!appointment) {
    throw Error("Eligible appointment not found");
  }

  const patient = await Patient.findOne({
    _id: appointment.patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Patient not found");
  }

  let medicalRecord = null;

  if (data.medicalRecordId) {
    medicalRecord = await MedicalRecord.findOne({
      _id: data.medicalRecordId,
      hospitalId,
      appointmentId: appointment._id,
      patientId: patient._id,
      doctorId: doctor._id,
      status: "SIGNED",
    });

    if (!medicalRecord) {
      throw Error("Matching signed medical record not found");
    }
  }

  const labTests = await LabTest.find({
    _id: { $in: data.testIds },
    hospitalId,
    isActive: true,
    isDeleted: false,
  });

  if (labTests.length !== data.testIds.length) {
    throw Error("One or more laboratory tests are invalid or inactive");
  }

  const items = labTests.map((test) => ({
    labTestId: test._id,
    testCode: test.code,
    testName: test.name,
    category: test.category,
    specimenType: test.specimenType,
    price: test.price,
    status: "PENDING",
  }));

  const totalAmount = items.reduce((total, item) => total + item.price, 0);

  const order = await LabOrder.create({
    hospitalId,
    orderNumber: generateOrderNumber(),

    appointmentId: appointment._id,
    medicalRecordId: medicalRecord?._id || null,

    patientId: patient._id,
    doctorId: doctor._id,
    departmentId: appointment.departmentId,

    orderedBy: actor._id,

    priority: data.priority,
    clinicalNotes: data.clinicalNotes || "",

    items,
    totalAmount,

    status: "ORDERED",
  });

  return order;
};

// 6. Get laboratory orders.
export const getLabOrdersService = async (query, actor, hospitalId) => {
  const filter = { hospitalId };

  if (actor.role === "DOCTOR") {
    const doctor = await getDoctor(actor._id, hospitalId);

    filter.doctorId = doctor._id;

    if (query.patientId) {
      filter.patientId = query.patientId;
    }

    if (query.status) {
      filter.status = query.status;
    }
  } else if (actor.role === "PATIENT") {
    const patient = await getPatient(actor._id, hospitalId);

    filter.patientId = patient._id;

    // Patients only see fully verified reports.
    filter.status = "VERIFIED";
  } else if (
    !["LAB_TECHNICIAN", "HOSPITAL_ADMIN", "SUPER_ADMIN"].includes(actor.role)
  ) {
    throw Error("Access denied");
  } else if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    filter.orderNumber = {
      $regex: escapeRegex(query.search),
      $options: "i",
    };
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    LabOrder.find(filter)
      .populate("patientId", "patientCode")
      .populate("doctorId", "specialization")
      .populate("departmentId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    LabOrder.countDocuments(filter),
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

// 7. Get order by ID.
export const getLabOrderByIdService = async (orderId, actor, hospitalId) => {
  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
  })
    .populate("patientId", "patientCode")
    .populate("doctorId", "specialization")
    .populate("departmentId", "name")
    .populate("orderedBy", "name");

  await verifyOrderAccess(order, actor, hospitalId);

  return order;
};

// 8. Collect sample.
export const collectLabSampleService = async (
  orderId,
  itemId,
  data,
  actor,
  hospitalId,
) => {
  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
  });

  if (!order) {
    throw Error("Laboratory order not found");
  }

  if (order.status === "CANCELLED") {
    throw Error("Order is cancelled");
  }

  const item = order.items.id(itemId);

  if (!item) {
    throw Error("Laboratory order item not found");
  }

  if (item.status !== "PENDING") {
    throw Error("Sample can only be collected for pending tests");
  }

  item.sample = {
    sampleCode: generateSampleCode(),
    collectedAt: new Date(),
    collectedBy: actor._id,
    notes: data.notes || "",
  };

  item.status = "SAMPLE_COLLECTED";

  recalculateOrderStatus(order);

  await order.save();

  return order;
};

// 9. Start processing.
export const startLabProcessingService = async (
  orderId,
  itemId,
  hospitalId,
) => {
  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
  });

  if (!order) {
    throw Error("Laboratory order not found");
  }

  const item = order.items.id(itemId);

  if (!item) {
    throw Error("Laboratory order item not found");
  }

  if (item.status !== "SAMPLE_COLLECTED") {
    throw Error("Sample must be collected before processing");
  }

  item.status = "PROCESSING";

  recalculateOrderStatus(order);

  await order.save();

  return order;
};

// 10. Enter laboratory result.
export const enterLabResultService = async (
  orderId,
  itemId,
  data,
  actor,
  hospitalId,
) => {
  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
  });

  if (!order) {
    throw Error("Laboratory order not found");
  }

  const item = order.items.id(itemId);

  if (!item) {
    throw Error("Laboratory order item not found");
  }

  if (item.status !== "PROCESSING") {
    throw Error("Test must be processing before result entry");
  }

  item.result = {
    resultValue: data.resultValue,
    unit: data.unit || "",
    referenceRange: data.referenceRange || "",
    interpretation: data.interpretation,
    remarks: data.remarks || "",
    reportText: data.reportText || "",
    enteredBy: actor._id,
    enteredAt: new Date(),
    verifiedBy: null,
    verifiedAt: null,
  };

  item.status = "COMPLETED";

  recalculateOrderStatus(order);

  await order.save();

  return order;
};

// 11. Doctor verifies laboratory result.
export const verifyLabResultService = async (
  orderId,
  itemId,
  actor,
  hospitalId,
) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
    doctorId: doctor._id,
  });

  if (!order) {
    throw Error("Laboratory order not found");
  }

  const item = order.items.id(itemId);

  if (!item) {
    throw Error("Laboratory order item not found");
  }

  if (item.status !== "COMPLETED") {
    throw Error("Only completed results can be verified");
  }

  item.status = "VERIFIED";

  item.result.verifiedBy = actor._id;
  item.result.verifiedAt = new Date();

  recalculateOrderStatus(order);

  await order.save();

  return order;
};

// 12. Cancel laboratory order.
export const cancelLabOrderService = async (
  orderId,
  cancellationReason,
  actor,
  hospitalId,
) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const order = await LabOrder.findOne({
    _id: orderId,
    hospitalId,
    doctorId: doctor._id,
  });

  if (!order) {
    throw Error("Laboratory order not found");
  }

  if (order.status === "CANCELLED") {
    throw Error("Order is already cancelled");
  }

  // Do not cancel after sample collection has started.
  const hasStarted = order.items.some((item) => item.status !== "PENDING");

  if (hasStarted) {
    throw Error("Order cannot be cancelled after sample collection starts");
  }

  order.items.forEach((item) => {
    item.status = "CANCELLED";
  });

  order.status = "CANCELLED";
  order.cancelledBy = actor._id;
  order.cancelledAt = new Date();
  order.cancellationReason = cancellationReason;

  await order.save();

  return order;
};
