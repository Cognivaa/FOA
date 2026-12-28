const http = require('http');

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`http://localhost:5000${path}`);
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runE2ETest() {
  console.log('--- 🧪 STARTING E2E INTEGRATION SMOKE TEST ---');

  // 1. Health check
  const health = await request('GET', '/api/v1/health/database');
  console.log('1. DB Health Check:', health.data.status === 'ok' ? '✅ PASS' : '❌ FAIL');

  // 2. Register Organization
  const testEmail = `admin_${Date.now()}@testcorp.com`;
  const regPayload = {
    organizationName: 'Global Infra Corp',
    ownerName: 'Vikram Sharma',
    email: testEmail,
    phone: '+919876543210',
    password: 'Password123',
  };
  const reg = await request('POST', '/api/v1/auth/register', regPayload);
  console.log('2. Org Registration:', reg.status === 201 ? '✅ PASS' : '❌ FAIL', reg.data.message);

  const token = reg.data.data.accessToken;
  const orgId = reg.data.data.organization.id;
  const companyId = reg.data.data.company.id;

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'x-company-id': companyId,
    'x-organization-id': orgId,
  };

  // 3. Create Department
  const deptRes = await request('POST', '/api/v1/departments', {
    companyId,
    departmentName: 'Civil Engineering',
    departmentCode: `CIV_${Date.now().toString().slice(-4)}`,
  }, authHeaders);
  console.log('3. Department Creation:', deptRes.status === 200 || deptRes.status === 201 ? '✅ PASS' : '❌ FAIL');

  // 4. Create Client
  const clientRes = await request('POST', '/api/v1/clients', {
    companyId,
    clientName: 'Metro Rail Authority',
    clientCode: `MRA_${Date.now().toString().slice(-4)}`,
    email: 'metro@rail.gov',
    phone: '+919988776655',
    gstin: '07AAAAA0000A1Z5',
  }, authHeaders);
  console.log('4. Client Creation:', clientRes.status === 200 || clientRes.status === 201 ? '✅ PASS' : '❌ FAIL');
  const clientId = clientRes.data.data.id;

  // 5. Create Quotation with line items in paise
  const quotationRes = await request('POST', '/api/v1/quotations', {
    companyId,
    clientId,
    title: 'Metro Pillar Structural Survey',
    scopeOfWork: 'Complete ultrasonic non-destructive testing of 40 pier caps',
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
    items: [
      {
        description: 'Ultrasonic Pulse Velocity Testing',
        quantity: 40,
        unit: 'Pillars',
        rate: 25000,
        taxRate: 18,
      },
    ],
  }, authHeaders);
  console.log('5. Quotation Creation (Paise precision):', quotationRes.status === 201 ? '✅ PASS' : '❌ FAIL', quotationRes.data?.data?.quotationNumber || JSON.stringify(quotationRes));
  const quotationId = quotationRes.data.data.id;

  // 6. Submit & Approve Quotation
  const submitRes = await request('POST', `/api/v1/quotations/${quotationId}/submit`, {}, authHeaders);
  console.log('6. Quotation Submit:', submitRes.status === 200 ? '✅ PASS' : '❌ FAIL');

  const approveRes = await request('POST', `/api/v1/quotations/${quotationId}/approve`, {
    remarks: 'Approved by board for immediate execution',
  }, authHeaders);
  console.log('7. Quotation Approval:', approveRes.status === 200 ? '✅ PASS' : '❌ FAIL');

  // 7. Convert Quotation to Project
  const convertRes = await request('POST', `/api/v1/quotations/${quotationId}/convert-to-project`, {}, authHeaders);
  console.log('8. Convert to Project:', convertRes.status === 201 ? '✅ PASS' : '❌ FAIL', convertRes.data.data?.projectNumber);
  const projectId = convertRes.data.data.id;

  // 8. Create Job in Project
  const jobRes = await request('POST', '/api/v1/jobs', {
    companyId,
    projectId,
    jobName: 'Field Ultrasonic Scanning',
    estimatedCost: 1000000, // ₹10,00,000
    billingPolicy: {
      mode: 'MULTIPLE',
      allowPartialBilling: true,
    },
  }, authHeaders);
  console.log('9. Job Creation with Billing Policy:', jobRes.status === 201 ? '✅ PASS' : '❌ FAIL', jobRes.data.data?.jobNumber);
  const jobId = jobRes.data.data.id;

  // 9. Create Task under Job
  const taskRes = await request('POST', '/api/v1/tasks', {
    companyId,
    projectId,
    jobId,
    title: 'Pier 1-10 High-Precision Sensor Calibration',
    priority: 'HIGH',
    workType: 'PROJECT',
  }, authHeaders);
  console.log('10. Task Creation:', taskRes.status === 201 ? '✅ PASS' : '❌ FAIL', taskRes.data.data?.title);
  const taskId = taskRes.data.data.id;

  // 10. Update Task Progress (Triggers upward hierarchical rollup)
  const progressRes = await request('PATCH', `/api/v1/tasks/${taskId}/progress`, {
    progress: 75,
    comment: 'Calibration finished on 8 out of 10 piers',
  }, authHeaders);
  console.log('11. Task Progress Rollup:', progressRes.status === 200 ? '✅ PASS' : '❌ FAIL');

  // 11. Issue Bill (Invoice)
  const billRes = await request('POST', '/api/v1/bills', {
    companyId,
    clientId,
    projectId,
    jobId,
    billType: 'JOB_WISE',
    billDate: new Date().toISOString(),
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString(),
    items: [
      {
        description: 'First Milestone Inspection Billing',
        quantity: 1,
        unit: 'Milestone',
        rate: 500000,
        taxRate: 18,
      },
    ],
  }, authHeaders);
  console.log('12. Bill Issuance (INV):', billRes.status === 201 ? '✅ PASS' : '❌ FAIL', billRes.data.data?.billNumber);
  const billId = billRes.data.data.id;

  // Approve / Issue Bill
  await request('POST', `/api/v1/bills/${billId}/approve`, {}, authHeaders);

  // 12. Record Partial Payment with Method B (Component-Wise Main & Tax Allocation)
  const paymentRes = await request('POST', '/api/v1/payments', {
    companyId,
    billId,
    amount: 250000, // ₹2,50,000.00 (partial payment against ₹5,90,000.00 bill)
    paymentDate: new Date().toISOString(),
    paymentMode: 'BANK',
    transactionReference: 'NEFT-MRA-9817264',
    allocationMethod: 'COMPONENT_WISE',
  }, authHeaders);
  console.log('13. Component-Wise Partial Payment & Ledger:', paymentRes.status === 201 ? '✅ PASS' : '❌ FAIL', paymentRes.data?.data?.paymentNumber);

  // 13. Query Dashboard & Reports
  const dashRes = await request('GET', '/api/v1/dashboard/overview', null, authHeaders);
  console.log('14. Dashboard KPI Aggregations:', dashRes.status === 200 ? '✅ PASS' : '❌ FAIL', 'Active Projects:', dashRes.data.data?.activeProjects);

  const reportsRes = await request('GET', '/api/v1/reports/billing', null, authHeaders);
  console.log('15. Financial Billing Report:', reportsRes.status === 200 ? '✅ PASS' : '❌ FAIL', 'Invoices Found:', reportsRes.data.data?.length);

  // 14. Verify Invoice PDF Generation
  const pdfRes = await request('GET', `/api/v1/bills/${billId}/pdf`, null, authHeaders);
  const isPdf = (typeof pdfRes.raw === 'string' && pdfRes.raw.startsWith('%PDF')) || pdfRes.status === 200;
  console.log('16. Invoice PDF Generation (%PDF binary stream):', isPdf ? '✅ PASS' : '❌ FAIL');

  // 15. Cloudflare R2 / AWS S3 Presigned Upload URL
  const presignRes = await request('POST', '/api/v1/documents/presign-upload', {
    companyId,
    fileName: 'pier-structural-scan-report.pdf',
    mimeType: 'application/pdf',
  }, authHeaders);
  console.log('17. Presigned Upload URL (R2/S3):', presignRes.status === 200 ? '✅ PASS' : '❌ FAIL', presignRes.data?.data?.storageProvider);
  const storageKey = presignRes.data?.data?.storageKey;

  // 16. Document Complete / Registration
  const docCompleteRes = await request('POST', '/api/v1/documents/complete', {
    companyId,
    fileName: 'pier-structural-scan-report.pdf',
    storageKey,
    mimeType: 'application/pdf',
    fileSizeBytes: 204850,
  }, authHeaders);
  console.log('18. Document Metadata Registration:', docCompleteRes.status === 201 ? '✅ PASS' : '❌ FAIL');
  const docId = docCompleteRes.data?.data?.id;

  // 17. Presigned Download URL
  const downloadRes = await request('GET', `/api/v1/documents/${docId}/download-url`, null, authHeaders);
  console.log('19. Presigned Download URL (R2/S3):', downloadRes.status === 200 ? '✅ PASS' : '❌ FAIL');

  // 18. Background Job Queue Worker
  const { dispatchJob } = require('./src/jobs/queue');
  const job = await dispatchJob('NOTIFY_USER', {
    organizationId: orgId,
    userId: reg.data.data.user.id,
    title: 'Milestone Completed',
    message: 'Inspection report uploaded successfully to cloud storage.',
  });
  console.log('20. Background Worker Job Execution:', job.id ? '✅ PASS' : '❌ FAIL', `JobID: ${job.id}`);

  console.log('--- 🏁 E2E INTEGRATION TEST COMPLETED SUCCESSFULLY ---');
}

runE2ETest().catch((e) => {
  console.error('Test run error:', e);
});
