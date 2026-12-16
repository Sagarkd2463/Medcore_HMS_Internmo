import AuditLog from "../model/AuditLog.js";

// Create audit log
export const createAuditLogService = async ({
  hospitalId,
  actorId,
  actorRole,
  action,
  resourceType,
  resourceId = null,
  description,
  metadata = {},
  ipAddress = "",
  userAgent = "",
  requestId = "",
}) => {
  const auditLog = await AuditLog.create({
    hospitalId,
    actorId,
    actorRole,
    action,
    resourceType,
    resourceId,
    description,
    metadata,
    ipAddress,
    userAgent,
    requestId,
  });

  return auditLog;
};

// Get audit logs
export const getAuditLogsService = async ({ hospitalId, query }) => {
  const { page, limit, actorId, action, resourceType, from, to } = query;

  const filter = {
    hospitalId,
  };

  if (actorId) {
    filter.actorId = actorId;
  }

  if (action) {
    filter.action = action;
  }

  if (resourceType) {
    filter.resourceType = resourceType;
  }

  if (from || to) {
    filter.createdAt = {};

    if (from) {
      filter.createdAt.$gte = from;
    }

    if (to) {
      filter.createdAt.$lte = to;
    }
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actorId", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get audit log by ID
export const getAuditLogByIdService = async ({ hospitalId, logId }) => {
  const log = await AuditLog.findOne({
    _id: logId,
    hospitalId,
  }).populate("actorId", "name email role");

  if (!log) {
    throw new Error("Audit log not found");
  }

  return log;
};
