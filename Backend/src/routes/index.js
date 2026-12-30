const express = require('express');
const router = express.Router();
const prisma = require('../config/prisma');

// Lightweight liveness check (no DB query) for pre-warm & keep-alive pings
router.get('/health', (req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// Database health check
router.get('/health/database', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({
      status: 'ok',
      database: 'connected',
      provider: 'postgresql',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Database connection failed',
      error: error.message,
    });
  }
});

router.use('/auth', require('../modules/auth/auth.routes'));
router.use('/superadmin', require('../modules/superadmin/superadmin.routes'));
router.use('/organizations', require('../modules/organizations/organizations.routes'));
router.use('/companies', require('../modules/companies/companies.routes'));
router.use('/settings', require('../modules/settings/settings.routes'));
router.use('/employees', require('../modules/employees/employees.routes'));
router.use('/hr-letters', require('../modules/hr-letters/hr-letters.routes'));
router.use('/roles', require('../modules/roles/roles.routes'));
router.use('/permissions', require('../modules/roles/permissions.routes'));
router.use('/departments', require('../modules/departments/departments.routes'));
router.use('/clients', require('../modules/clients/clients.routes'));
router.use('/quotations', require('../modules/quotations/quotations.routes'));
router.use('/tenders', require('../modules/tenders/tenders.routes'));
router.use('/approvals', require('../modules/approvals/approvals.routes'));
router.use('/documents', require('../modules/documents/documents.routes'));
router.use('/projects', require('../modules/projects/projects.routes'));
router.use('/jobs', require('../modules/jobs/jobs.routes'));
router.use('/work-categories', require('../modules/departments/work-categories.routes'));
router.use('/tasks', require('../modules/tasks/tasks.routes'));
router.use('/internal-tasks', require('../modules/tasks/internal-tasks.routes'));
router.use('/tax-configurations', require('../modules/billing/tax-configurations.routes'));
router.use('/bills', require('../modules/billing/bills.routes'));
router.use('/payments', require('../modules/payments/payments.routes'));
router.use('/dashboard', require('../modules/reports/dashboard.routes'));
router.use('/reports', require('../modules/reports/reports.routes'));
router.use('/notifications', require('../modules/notifications/notifications.routes'));
router.use('/audit-logs', require('../modules/reports/audit-logs.routes'));

module.exports = router;

