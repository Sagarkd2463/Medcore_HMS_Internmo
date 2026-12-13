import MedicalRecord from "../model/MedicalRecord.js";
import MedicalRecordAddendum from "../model/MedicalRecordAddendum.js";

import Appointment from "../model/Appointment.js";
import Patient from "../model/Patient.js";
import {
  getActorDoctor,
  getActorPatient,
  getPopulatedMedicalRecord,
  verifyMedicalRecordAccess,
} from "../utils/helper.js";

export const createMedicalRecordService = async (data, hospitalId, actor) => {
  if (actor.role !== "DOCTOR") {
    throw Error("Only the treating doctor can create a medical record");
  }

  const doctor = await getActorDoctor(actor, hospitalId);

  const appointment = await Appointment.findOne({
    _id: data.appointmentId,
    hospitalId,
  });

  if (!appointment) {
    throw Error("Appointment not found in this hospital");
  }

  if (appointment.doctorId.toString() !== doctor._id.toString()) {
    throw Error(
      "You cannot create a medical record for another doctor's appointment",
    );
  }

  if (appointment.status !== "IN_CONSULTATION") {
    throw Error(
      "Medical records can only be created during an active consultation",
    );
  }

  const patient = await Patient.findOne({
    _id: appointment.patientId,
    hospitalId,
    isDeleted: false,
  });

  if (!patient) {
    throw Error("Appointment patient not found");
  }

  const existingRecord = await MedicalRecord.findOne({
    hospitalId,
    appointmentId: appointment._id,
  });

  if (existingRecord) {
    throw Error("A medical record already exists for this appointment");
  }

  let record;

  try {
    record = await MedicalRecord.create({
      ...data,

      hospitalId,

      patientId: appointment.patientId,

      doctorId: appointment.doctorId,

      departmentId: appointment.departmentId,

      appointmentId: appointment._id,

      visitDate: appointment.appointmentDate,

      createdBy: actor._id,

      status: "DRAFT",
    });
  } catch (error) {
    if (error.code === 11000) {
      throw Error("A medical record already exists for this appointment");
    }

    throw error;
  }

  return getPopulatedMedicalRecord(record._id, hospitalId);
};

export const getMedicalRecordsService = async (hospitalId, filters, actor) => {
  const { patientId, fromDate, toDate, status, page, limit, sortOrder } =
    filters;

  const query = {
    hospitalId,
  };

  if (actor.role === "PATIENT") {
    const patient = await getActorPatient(actor, hospitalId);

    query.patientId = patient._id;
  } else if (actor.role === "DOCTOR") {
    const doctor = await getActorDoctor(actor, hospitalId);

    query.doctorId = doctor._id;

    if (patientId) {
      query.patientId = patientId;
    }
  } else {
    throw Error("You are not allowed to access medical records");
  }

  if (fromDate || toDate) {
    query.visitDate = {};

    if (fromDate) {
      query.visitDate.$gte = fromDate;
    }

    if (toDate) {
      query.visitDate.$lte = toDate;
    }
  }

  if (status) {
    query.status = status;
  }

  const skip = (page - 1) * limit;

  const sort = {
    visitDate: sortOrder === "asc" ? 1 : -1,
    createdAt: sortOrder === "asc" ? 1 : -1,
  };

  const [records, total] = await Promise.all([
    MedicalRecord.find(query)
      .populate({
        path: "doctorId",
        select: "userId specialization",
        populate: {
          path: "userId",
          select: "name",
        },
      })
      .populate({
        path: "departmentId",
        select: "name code",
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    MedicalRecord.countDocuments(query),
  ]);

  return {
    records,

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

export const getMedicalRecordService = async (recordId, hospitalId, actor) => {
  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
  });

  if (!record) {
    throw Error("Medical record not found");
  }

  await verifyMedicalRecordAccess(record, actor, hospitalId);

  return getPopulatedMedicalRecord(recordId, hospitalId);
};

export const updateMedicalRecordService = async (
  recordId,
  hospitalId,
  actor,
  data,
) => {
  if (actor.role !== "DOCTOR") {
    throw Error("Only doctors can update medical records");
  }

  const doctor = await getActorDoctor(actor, hospitalId);

  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
    doctorId: doctor._id,
  });

  if (!record) {
    throw Error("Medical record not found");
  }

  if (record.status !== "DRAFT") {
    throw Error(
      "Signed medical records cannot be modified. Create an addendum instead.",
    );
  }

  const updatedRecord = await MedicalRecord.findOneAndUpdate(
    {
      _id: recordId,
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

  if (!updatedRecord) {
    throw Error("Medical record status changed. Refresh and try again");
  }

  return getPopulatedMedicalRecord(recordId, hospitalId);
};

export const signMedicalRecordService = async (recordId, hospitalId, actor) => {
  if (actor.role !== "DOCTOR") {
    throw Error("Only doctors can sign medical records");
  }

  const doctor = await getActorDoctor(actor, hospitalId);

  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
    doctorId: doctor._id,
  });

  if (!record) {
    throw Error("Medical record not found");
  }

  if (record.status !== "DRAFT") {
    throw Error("Only draft medical records can be signed");
  }

  if (!record.diagnoses.length) {
    throw Error("Add at least one diagnosis before signing");
  }

  if (!record.clinicalAssessment.trim()) {
    throw Error("Clinical assessment is required before signing");
  }

  const signedRecord = await MedicalRecord.findOneAndUpdate(
    {
      _id: recordId,
      hospitalId,
      doctorId: doctor._id,
      status: "DRAFT",
    },
    {
      $set: {
        status: "SIGNED",
        signedBy: actor._id,
        signedAt: new Date(),
        updatedBy: actor._id,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!signedRecord) {
    throw Error("Medical record has already been signed or modified");
  }

  return getPopulatedMedicalRecord(recordId, hospitalId);
};

export const createMedicalRecordAddendumService = async (
  recordId,
  hospitalId,
  actor,
  data,
) => {
  if (actor.role !== "DOCTOR") {
    throw Error("Only doctors can add clinical addenda");
  }

  const doctor = await getActorDoctor(actor, hospitalId);

  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
    doctorId: doctor._id,
    status: "SIGNED",
  });

  if (!record) {
    throw Error("Signed medical record not found");
  }

  const addendum = await MedicalRecordAddendum.create({
    hospitalId,
    medicalRecordId: record._id,
    patientId: record.patientId,
    doctorId: doctor._id,
    authorId: actor._id,
    reason: data.reason,
    content: data.content,
  });

  return addendum;
};

export const getMedicalRecordAddendaService = async (
  recordId,
  hospitalId,
  actor,
) => {
  const record = await MedicalRecord.findOne({
    _id: recordId,
    hospitalId,
  });

  if (!record) {
    throw Error("Medical record not found");
  }

  await verifyMedicalRecordAccess(record, actor, hospitalId);

  const addenda = await MedicalRecordAddendum.find({
    hospitalId,
    medicalRecordId: recordId,
  })
    .populate({
      path: "authorId",
      select: "name",
    })
    .sort({ createdAt: 1 })
    .lean();

  return addenda;
};
