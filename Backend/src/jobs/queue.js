const EventEmitter = require('events');
const prisma = require('../config/prisma');

class InMemoryJobQueue extends EventEmitter {
  constructor() {
    super();
    this.handlers = new Map();

    // Process jobs asynchronously on next tick
    this.on('job', async ({ jobName, data }) => {
      const handler = this.handlers.get(jobName);
      if (handler) {
        try {
          await handler(data);
        } catch (err) {
          console.error(`[Job Error: ${jobName}]`, err.message);
        }
      } else {
        console.warn(`[Job Warning] No handler registered for ${jobName}`);
      }
    });
  }

  process(jobName, handler) {
    this.handlers.set(jobName, handler);
  }

  async add(jobName, data, options = {}) {
    setImmediate(() => {
      this.emit('job', { jobName, data });
    });
    return { id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, jobName, data };
  }
}

const jobQueue = new InMemoryJobQueue();

// Register Core Background Workers
jobQueue.process('NOTIFY_USER', async (data) => {
  const { organizationId, companyId, recipientId, userId, title, message, link } = data;
  const targetRecipient = recipientId || userId;
  if (!organizationId || !targetRecipient) return;

  await prisma.notification.create({
    data: {
      organizationId,
      companyId: companyId || null,
      recipientId: targetRecipient,
      title: title || 'System Notification',
      message: message || '',
      link: link || null,
      status: 'UNREAD',
    },
  });
});

jobQueue.process('AUDIT_EVENT', async (data) => {
  const { organizationId, companyId, userId, action, entity, entityId, details, ipAddress } = data;
  if (!organizationId || !action) return;

  await prisma.auditLog.create({
    data: {
      organizationId,
      companyId: companyId || null,
      userId: userId || null,
      action,
      entity: entity || 'SYSTEM',
      entityId: entityId || null,
      details: details || {},
      ipAddress: ipAddress || '127.0.0.1',
    },
  });
});

/**
 * Dispatch background job
 */
const dispatchJob = (jobName, data) => {
  return jobQueue.add(jobName, data);
};

module.exports = {
  jobQueue,
  dispatchJob,
};
