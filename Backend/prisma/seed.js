const prisma = require('../src/config/prisma');

// ============================================================
// Permission catalog seed
// All permission codes that exist in the system.
// Organizations configure which roles get which permissions.
// ============================================================

const PERMISSIONS = [
  // Quotations
  { code: 'quotation.view',    module: 'quotation', action: 'view',    description: 'View quotations' },
  { code: 'quotation.create',  module: 'quotation', action: 'create',  description: 'Create quotations' },
  { code: 'quotation.edit',    module: 'quotation', action: 'edit',    description: 'Edit draft quotations' },
  { code: 'quotation.delete',  module: 'quotation', action: 'delete',  description: 'Delete draft quotations' },
  { code: 'quotation.approve', module: 'quotation', action: 'approve', description: 'Approve quotations' },
  { code: 'quotation.send',    module: 'quotation', action: 'send',    description: 'Send quotation to client' },
  { code: 'quotation.convert', module: 'quotation', action: 'convert', description: 'Convert quotation to project' },
  { code: 'quotation.export',  module: 'quotation', action: 'export',  description: 'Download quotation PDF' },

  // Tenders
  { code: 'tender.view',    module: 'tender', action: 'view',    description: 'View tenders' },
  { code: 'tender.create',  module: 'tender', action: 'create',  description: 'Create tenders' },
  { code: 'tender.edit',    module: 'tender', action: 'edit',    description: 'Edit tenders' },
  { code: 'tender.submit',  module: 'tender', action: 'submit',  description: 'Submit tender' },
  { code: 'tender.approve', module: 'tender', action: 'approve', description: 'Approve tenders' },
  { code: 'tender.convert', module: 'tender', action: 'convert', description: 'Convert won tender to project' },

  // Projects
  { code: 'project.view',   module: 'project', action: 'view',   description: 'View projects' },
  { code: 'project.create', module: 'project', action: 'create', description: 'Create projects' },
  { code: 'project.edit',   module: 'project', action: 'edit',   description: 'Edit projects' },
  { code: 'project.assign', module: 'project', action: 'assign', description: 'Assign employees to projects' },
  { code: 'project.close',  module: 'project', action: 'close',  description: 'Close/complete a project' },

  // Tasks
  { code: 'task.view',   module: 'task', action: 'view',   description: 'View tasks' },
  { code: 'task.create', module: 'task', action: 'create', description: 'Create tasks and subtasks' },
  { code: 'task.update', module: 'task', action: 'update', description: 'Update task details' },
  { code: 'task.assign', module: 'task', action: 'assign', description: 'Assign employees to tasks' },
  { code: 'task.progress', module: 'task', action: 'progress', description: 'Update task progress' },
  { code: 'task.delete', module: 'task', action: 'delete', description: 'Delete eligible tasks' },

  // Billing
  { code: 'billing.view',    module: 'billing', action: 'view',    description: 'View bills' },
  { code: 'billing.create',  module: 'billing', action: 'create',  description: 'Create bills' },
  { code: 'billing.edit',    module: 'billing', action: 'edit',    description: 'Edit draft bills' },
  { code: 'billing.approve', module: 'billing', action: 'approve', description: 'Approve bills' },
  { code: 'billing.cancel',  module: 'billing', action: 'cancel',  description: 'Cancel bills' },
  { code: 'billing.export',  module: 'billing', action: 'export',  description: 'Download invoice PDF' },

  // Payments
  { code: 'payment.view',    module: 'payment', action: 'view',    description: 'View payments' },
  { code: 'payment.receive', module: 'payment', action: 'receive', description: 'Record payment receipt' },
  { code: 'payment.approve', module: 'payment', action: 'approve', description: 'Approve payment' },
  { code: 'payment.reverse', module: 'payment', action: 'reverse', description: 'Reverse a payment' },
  { code: 'payment.export',  module: 'payment', action: 'export',  description: 'Download payment receipt' },

  // Employees
  { code: 'employee.view',   module: 'employee', action: 'view',   description: 'View employee list' },
  { code: 'employee.create', module: 'employee', action: 'create', description: 'Create new employees' },
  { code: 'employee.edit',   module: 'employee', action: 'edit',   description: 'Edit employee details' },
  { code: 'employee.assign', module: 'employee', action: 'assign', description: 'Assign employees to companies' },

  // Roles & Permissions
  { code: 'role.view',   module: 'role', action: 'view',   description: 'View roles' },
  { code: 'role.create', module: 'role', action: 'create', description: 'Create custom roles' },
  { code: 'role.edit',   module: 'role', action: 'edit',   description: 'Edit roles and permissions' },
  { code: 'role.delete', module: 'role', action: 'delete', description: 'Delete custom roles' },

  // Clients
  { code: 'client.view',   module: 'client', action: 'view',   description: 'View clients' },
  { code: 'client.create', module: 'client', action: 'create', description: 'Create clients' },
  { code: 'client.edit',   module: 'client', action: 'edit',   description: 'Edit client details' },

  // Departments (Internal)
  { code: 'department.view',   module: 'department', action: 'view',   description: 'View departments' },
  { code: 'department.create', module: 'department', action: 'create', description: 'Create departments' },
  { code: 'department.edit',   module: 'department', action: 'edit',   description: 'Edit departments' },

  // Reports
  { code: 'reports.view',   module: 'reports', action: 'view',   description: 'View reports' },
  { code: 'reports.export', module: 'reports', action: 'export', description: 'Export reports' },

  // Settings
  { code: 'settings.view', module: 'settings', action: 'view', description: 'View organization settings' },
  { code: 'settings.edit', module: 'settings', action: 'edit', description: 'Edit organization settings' },

  // Audit
  { code: 'audit.view', module: 'audit', action: 'view', description: 'View audit logs' },

  // Company management
  { code: 'company.view',   module: 'company', action: 'view',   description: 'View company details' },
  { code: 'company.create', module: 'company', action: 'create', description: 'Create companies' },
  { code: 'company.edit',   module: 'company', action: 'edit',   description: 'Edit company settings' },

  // HR Letters (Offer & Joining Letters)
  { code: 'hr_letter.view',   module: 'hr_letter', action: 'view',   description: 'View offer and joining letters' },
  { code: 'hr_letter.create', module: 'hr_letter', action: 'create', description: 'Create offer and joining letters' },
  { code: 'hr_letter.edit',   module: 'hr_letter', action: 'edit',   description: 'Edit and accept offer/joining letters' },
  { code: 'hr_letter.send',   module: 'hr_letter', action: 'send',   description: 'Send offer and joining letters' },
  { code: 'hr_letter.export', module: 'hr_letter', action: 'export', description: 'Download offer and joining letter PDFs' },
];

async function main() {
  console.log('🌱 Seeding permissions...');

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }

  console.log(`✅ ${PERMISSIONS.length} permissions seeded`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

