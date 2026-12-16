import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({
  actorId = null,
  actorRole = 'system',
  action,
  resourceType,
  resourceId = '',
  details = {},
  ipAddress = '',
}) {
  try {
    await ActivityLog.create({
      actorId,
      actorRole,
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('[ActivityLog Error]', err.message);
  }
}

