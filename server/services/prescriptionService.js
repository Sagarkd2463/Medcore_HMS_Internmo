import Prescription from "../model/Prescription.js";
import MedicalRecord from "../model/MedicalRecord.js";
import {
  generatePrescriptionNumber,
  getDoctor,
  getPatient,
  verifyPrescriptionAccess,
} from "../utils/helper.js";

// 1. Create prescription draft.
export const createPrescriptionService = async (data, actor, hospitalId) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const medicalRecord = await MedicalRecord.findOne({
    _id: data.medicalRecordId,
    hospitalId,
    doctorId: doctor._id,
    status: "SIGNED",
  });

  if (!medicalRecord) {
    throw Error("Signed medical record not found or access denied");
  }

  if (data.validUntil && data.validUntil <= new Date()) {
    throw Error("Prescription validity date must be in the future");
  }

  const existingPrescription = await Prescription.findOne({
    hospitalId,
    medicalRecordId: medicalRecord._id,
  });

  if (existingPrescription) {
    throw Error("A prescription already exists for this medical record");
  }

  const prescription = await Prescription.create({
    hospitalId,
    medicalRecordId: medicalRecord._id,
    appointmentId: medicalRecord.appointmentId,
    patientId: medicalRecord.patientId,
    doctorId: medicalRecord.doctorId,
    departmentId: medicalRecord.departmentId,
    prescriptionNumber: generatePrescriptionNumber(),
    items: data.items,
    notes: data.notes || "",
    validUntil: data.validUntil || null,
    status: "DRAFT",
    createdBy: actor._id,
  });

  return prescription;
};

// 2. Get prescriptions.
export const getPrescriptionsService = async (query, actor, hospitalId) => {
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

    // Patients must never see drafts or cancelled prescriptions.
    filter.status = "ISSUED";
  } else {
    throw Error("Access denied");
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [prescriptions, total] = await Promise.all([
    Prescription.find(filter)
      .populate("doctorId", "specialization")
      .populate("departmentId", "name")
      .populate("medicalRecordId", "visitDate")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Prescription.countDocuments(filter),
  ]);

  return {
    prescriptions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// 3. Get prescription by ID.
export const getPrescriptionByIdService = async (
  prescriptionId,
  actor,
  hospitalId,
) => {
  const prescription = await Prescription.findOne({
    _id: prescriptionId,
    hospitalId,
  })
    .populate("doctorId", "specialization")
    .populate("patientId", "patientCode")
    .populate("departmentId", "name")
    .populate("medicalRecordId", "visitDate");

  await verifyPrescriptionAccess(prescription, actor, hospitalId);

  return prescription;
};

// 4. Update draft prescription.
export const updatePrescriptionService = async (
  prescriptionId,
  data,
  actor,
  hospitalId,
) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  if (data.validUntil && data.validUntil <= new Date()) {
    throw Error("Prescription validity date must be in the future");
  }

  const prescription = await Prescription.findOneAndUpdate(
    {
      _id: prescriptionId,
      hospitalId,
      doctorId: doctor._id,
      status: "DRAFT",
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

  if (!prescription) {
    throw Error("Draft prescription not found or cannot be modified");
  }

  return prescription;
};

// 5. Issue prescription.
export const issuePrescriptionService = async (
  prescriptionId,
  actor,
  hospitalId,
) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const prescription = await Prescription.findOneAndUpdate(
    {
      _id: prescriptionId,
      hospitalId,
      doctorId: doctor._id,
      status: "DRAFT",
    },
    {
      $set: {
        status: "ISSUED",
        issuedAt: new Date(),
        signedAt: new Date(),
        signedBy: actor._id,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!prescription) {
    throw Error("Draft prescription not found or already issued");
  }

  return prescription;
};

// 6. Cancel prescription.
export const cancelPrescriptionService = async (
  prescriptionId,
  cancellationReason,
  actor,
  hospitalId,
) => {
  const doctor = await getDoctor(actor._id, hospitalId);

  const prescription = await Prescription.findOneAndUpdate(
    {
      _id: prescriptionId,
      hospitalId,
      doctorId: doctor._id,
      status: { $in: ["DRAFT", "ISSUED"] },
    },
    {
      $set: {
        status: "CANCELLED",
        cancellationReason,
        cancelledBy: actor._id,
        cancelledAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!prescription) {
    throw Error("Prescription not found or cannot be cancelled");
  }

  return prescription;
};
