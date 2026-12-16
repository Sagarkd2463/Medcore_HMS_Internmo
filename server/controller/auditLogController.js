import {
  getAuditLogsService,
  getAuditLogByIdService,
} from "../services/auditLogService.js";

// Get all audit logs
export const getAuditLogs = async (req, res) => {
  const result = await getAuditLogsService({
    hospitalId: req.hospitalId,

    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Audit logs fetched successfully",
    data: result.logs,
    pagination: result.pagination,
  });
};

// Get audit log by ID
export const getAuditLogById = async (req, res) => {
  const log = await getAuditLogByIdService({
    hospitalId: req.hospitalId,

    logId: req.validatedParams.logId,
  });

  res.status(200).json({
    success: true,
    message: "Audit log fetched successfully",
    data: log,
  });
};
