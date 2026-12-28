const prisma = require('../../config/prisma');
const { paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const listAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const where = { organizationId: req.organization.id };

    if (req.query.companyId) where.companyId = req.query.companyId;
    if (req.query.module) where.module = req.query.module;

    const [total, data] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          company: { select: { id: true, companyName: true, companyCode: true } },
        },
      }),
    ]);

    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listAuditLogs,
};

