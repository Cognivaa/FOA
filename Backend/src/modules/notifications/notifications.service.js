const prisma = require('../../config/prisma');

const listNotifications = async (userId, { skip, take, unreadOnly }) => {
  const where = { recipientId: userId };
  if (unreadOnly) where.status = 'UNREAD';

  const [total, data] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { total, data };
};

const markAsRead = async (userId, notificationId) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, recipientId: userId },
  });

  if (!notification) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { status: 'READ' },
  });
};

const createNotification = async ({ organizationId, companyId, recipientId, senderId, title, message, link }) => {
  return prisma.notification.create({
    data: {
      organizationId,
      companyId: companyId || null,
      recipientId,
      senderId: senderId || null,
      title,
      message,
      link: link || null,
      status: 'UNREAD',
    },
  });
};

module.exports = {
  listNotifications,
  markAsRead,
  createNotification,
};

