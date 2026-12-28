const service = require('./notifications.service');
const { success, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const listNotifications = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const unreadOnly = req.query.unread === 'true';
    const { total, data } = await service.listNotifications(req.user.id, {
      skip,
      take,
      unreadOnly,
    });
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const updated = await service.markAsRead(req.user.id, req.params.id);
    return success(res, 'Notification marked as read', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listNotifications,
  markAsRead,
};

