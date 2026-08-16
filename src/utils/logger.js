import { prisma } from '../lib/prisma.js';

export const logAudit = async (userId, action, details) => {
  try {
    return await prisma.auditLog.create({
      data: {
        userId,
        action,
        details: typeof details === 'object' ? JSON.stringify(details) : String(details),
      },
    });
  } catch (error) {
    console.error('Failed to persist audit log entry:', error);
    return null;
  }
};
