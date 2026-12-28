const service = require('./clients.service');
const { createClientSchema, updateClientSchema } = require('./clients.validator');
const { success, created, paginated } = require('../../utils/response');
const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

const listClients = async (req, res, next) => {
  try {
    const { page, limit, skip, take } = getPagination(req.query);
    const { total, data } = await service.listClients(
      req.organization.id,
      req.query.companyId,
      { skip, take, search: req.query.search }
    );
    return paginated(res, data, buildPaginationMeta(page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getClient = async (req, res, next) => {
  try {
    const client = await service.getClientDetails(req.organization.id, req.params.id);
    return success(res, 'Client details retrieved', client);
  } catch (err) {
    next(err);
  }
};

const createClient = async (req, res, next) => {
  try {
    const data = createClientSchema.parse(req.body);
    const client = await service.createClient(req.organization.id, data);
    return created(res, 'Client created successfully', client);
  } catch (err) {
    next(err);
  }
};

const updateClient = async (req, res, next) => {
  try {
    const data = updateClientSchema.parse(req.body);
    const updated = await service.updateClient(
      req.organization.id,
      req.params.id,
      data
    );
    return success(res, 'Client updated successfully', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listClients,
  getClient,
  createClient,
  updateClient,
};

