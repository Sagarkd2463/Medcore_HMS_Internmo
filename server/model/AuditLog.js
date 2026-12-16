import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    actorRole: {
      type: String,
      required: true,
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    resourceType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    ipAddress: {
      type: String,
      default: "",
      maxlength: 100,
    },

    userAgent: {
      type: String,
      default: "",
      maxlength: 500,
    },

    requestId: {
      type: String,
      default: "",
      maxlength: 100,
    },
  },
  {
    timestamps: true,
  },
);

auditLogSchema.index({
  hospitalId: 1,
  createdAt: -1,
});

auditLogSchema.index({
  hospitalId: 1,
  actorId: 1,
  createdAt: -1,
});

auditLogSchema.index({
  hospitalId: 1,
  resourceType: 1,
  resourceId: 1,
});

auditLogSchema.index({
  hospitalId: 1,
  action: 1,
  createdAt: -1,
});

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
