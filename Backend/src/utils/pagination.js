/**
 * Pagination helper.
 * Parses ?page and ?limit from query params and returns
 * the skip/take values for Prisma queries.
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  return { page, limit, skip, take: limit };
};

/**
 * Build the pagination metadata for responses.
 */
const buildPaginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

module.exports = { getPagination, buildPaginationMeta };

