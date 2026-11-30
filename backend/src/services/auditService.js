import AuditLog from "../models/AuditLog.js";

export async function writeAuditLog(req, { action, entityType, entityId = null, metadata = {} }) {
  await AuditLog.create({
    hospitalId: req.user.hospitalId._id,
    actorId: req.user._id,
    action,
    entityType,
    entityId,
    requestId: req.requestId,
    ipAddress: req.ip,
    metadata
  });
}
