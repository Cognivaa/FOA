const prisma = require('../../config/prisma');

const listClients = async (organizationId, companyId, { skip, take, search }) => {
  const where = { organizationId };
  if (companyId) where.companyId = companyId;

  if (search) {
    where.OR = [
      { clientName: { contains: search, mode: 'insensitive' } },
      { clientCode: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    }),
  ]);

  return { total, data };
};

const getClientDetails = async (organizationId, clientId) => {
  const client = await prisma.client.findFirst({
    where: { id: clientId, organizationId },
    include: {
      quotations: { take: 5, orderBy: { createdAt: 'desc' } },
      projects: { take: 5, orderBy: { createdAt: 'desc' } },
      bills: { take: 5, orderBy: { createdAt: 'desc' } },
    },
  });

  if (!client) {
    const err = new Error('Client not found');
    err.statusCode = 404;
    throw err;
  }

  return client;
};

const createClient = async (organizationId, data) => {
  // Check unique client code per company
  const existingCode = await prisma.client.findUnique({
    where: {
      organizationId_companyId_clientCode: {
        organizationId,
        companyId: data.companyId,
        clientCode: data.clientCode,
      },
    },
  });

  if (existingCode) {
    const err = new Error(
      `Client code '${data.clientCode}' already exists in this company`
    );
    err.statusCode = 409;
    throw err;
  }

  const sanitized = { ...data };
  if (sanitized.email === '') sanitized.email = null;
  if (sanitized.phone === '') sanitized.phone = null;
  if (sanitized.contactPerson === '') sanitized.contactPerson = null;
  if (sanitized.gstin === '') sanitized.gstin = null;

  return prisma.client.create({
    data: {
      ...sanitized,
      organizationId,
    },
  });
};

const updateClient = async (organizationId, clientId, data) => {
  const client = await prisma.client.findFirst({
    where: { id: clientId, organizationId },
  });

  if (!client) {
    const err = new Error('Client not found');
    err.statusCode = 404;
    throw err;
  }

  // Check unique client code if updated
  if (data.clientCode && data.clientCode !== client.clientCode) {
    const existingCode = await prisma.client.findUnique({
      where: {
        organizationId_companyId_clientCode: {
          organizationId,
          companyId: client.companyId,
          clientCode: data.clientCode,
        },
      },
    });

    if (existingCode) {
      const err = new Error(
        `Client code '${data.clientCode}' already exists in this company`
      );
      err.statusCode = 409;
      throw err;
    }
  }

  const sanitized = { ...data };
  if (sanitized.email === '') sanitized.email = null;
  if (sanitized.phone === '') sanitized.phone = null;
  if (sanitized.contactPerson === '') sanitized.contactPerson = null;
  if (sanitized.gstin === '') sanitized.gstin = null;

  return prisma.client.update({
    where: { id: clientId },
    data: sanitized,
  });
};

module.exports = {
  listClients,
  getClientDetails,
  createClient,
  updateClient,
};

