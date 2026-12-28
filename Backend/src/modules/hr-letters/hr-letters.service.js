const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../../config/prisma');
const { generateNumber } = require('../../utils/counter');
const { toPaise, serializeBigInt } = require('../../utils/money');

const DEFAULT_EMPLOYEE_PASSWORD = process.env.DEFAULT_EMPLOYEE_PASSWORD || 'Welcome@123';

const buildDefaultDocumentData = ({
  kind = 'OFFER',
  formatType = 'STANDARD',
  refNo = '',
  recipientName = '',
  designation = '',
  companyName = '',
  salaryRupees = 0,
  termsAndConditions = '',
  existingDocData = null,
}) => {
  if (existingDocData && typeof existingDocData === 'object' && Object.keys(existingDocData).length > 0) {
    return existingDocData;
  }

  const isOffer = kind === 'OFFER';
  const annual = Number(salaryRupees || 0);
  const compensationItems = annual > 0
    ? [
        { component: 'Basic Salary (50%)', monthlyAmount: Math.round((annual * 0.5) / 12), annualAmount: Math.round(annual * 0.5) },
        { component: 'House Rent Allowance (25%)', monthlyAmount: Math.round((annual * 0.25) / 12), annualAmount: Math.round(annual * 0.25) },
        { component: 'Special & Performance Allowance (25%)', monthlyAmount: Math.round((annual * 0.25) / 12), annualAmount: annual - Math.round(annual * 0.5) - Math.round(annual * 0.25) },
      ]
    : [{ component: 'Fixed Compensation', monthlyAmount: 0, annualAmount: 0 }];

  const defaultSectionsByKind = isOffer
    ? {
        page1Sections: [
          {
            id: 'p1_role',
            header: formatType === 'INTERNSHIP' ? 'Training & Internship Scope:' : 'Role & Responsibilities:',
            content:
              formatType === 'INTERNSHIP'
                ? 'You will be engaged as an Intern working closely with our core team on live assignments, documentation, and deliverables.'
                : formatType === 'CONTRACT'
                  ? 'You will provide specialized professional services for the agreed engagement period and deliverables.'
                  : 'You will perform duties commensurate with your designation and adhere to company policies and quality standards.',
          },
        ],
        page2Sections: [
          {
            id: 'p2_terms',
            header: 'Probation, Notice Period & Confidentiality:',
            content:
              termsAndConditions ||
              (formatType === 'INTERNSHIP'
                ? '1. Internship duration and evaluation are subject to satisfactory performance.\n2. Maintain strict confidentiality of all company and client data.'
                : formatType === 'CONTRACT'
                  ? '1. Engagement is on a fixed-term contract basis.\n2. Either party may terminate with 30 days written notice.\n3. All intellectual property created during the engagement belongs to the company.'
                  : '1. Initial probation period of 6 months from the date of joining.\n2. Notice period of 60 days post confirmation.\n3. Maintain strict confidentiality of company and client information.'),
          },
        ],
      }
    : {
        page1Sections: [
          {
            id: 'p1_onboarding',
            header: 'Onboarding & Reporting Instructions:',
            content:
              formatType === 'EXECUTIVE'
                ? 'Please report to the Executive Management Office on your date of joining along with identity, address, and prior relieving documents.'
                : formatType === 'CONTRACT'
                  ? 'Please report to the assigned project lead on your start date to complete onboarding and portal credential setup.'
                  : 'Please report at 9:30 AM on your joining date with original identity proof, educational certificates, and bank details for payroll setup.',
          },
        ],
        page2Sections: [
          {
            id: 'p2_policies',
            header: 'Employment Terms & Portal Access:',
            content:
              termsAndConditions ||
              '1. Your employment is governed by company HR policies and code of conduct.\n2. Your FOA ERP portal account is activated with a temporary default password which must be changed on your first login.',
          },
        ],
      };

  return {
    formatType,
    refNo,
    subject: isOffer
      ? `Offer of Employment for the position of ${designation}`
      : `Confirmation of Joining – ${designation}`,
    salutation: `Dear ${recipientName || (isOffer ? 'Candidate' : 'Employee')},`,
    openingText: isOffer
      ? `We are pleased to offer you the position of ${designation} at ${companyName || 'our organization'}. Below are the key terms of your offer and compensation structure.`
      : `Welcome to ${companyName || 'our organization'}! We are delighted to confirm your appointment and joining as ${designation}.`,
    page1Sections: defaultSectionsByKind.page1Sections,
    compensationItems,
    amountInWords: '',
    page2Sections: defaultSectionsByKind.page2Sections,
    closingText: 'We look forward to a rewarding and successful association with you.',
    signatoryCompany: `For ${companyName || 'Company'}`,
    signatoryName: 'Authorized Signatory',
    signatoryDesignation: 'Human Resources',
    signatoryPhone: '',
    additionalPages: [],
  };
};

const validateEmail = (email) => {
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    const err = new Error('Please provide a valid candidate email address');
    err.statusCode = 400;
    err.errorCode = 'VALIDATION_ERROR';
    throw err;
  }
  return email.trim().toLowerCase();
};

const validatePasswordPolicy = (password) => {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    const err = new Error(
      'Default password must be at least 8 characters with 1 uppercase letter and 1 number'
    );
    err.statusCode = 422;
    err.errorCode = 'VALIDATION_ERROR';
    throw err;
  }
};

const parseDateOrThrow = (value, fieldName) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    const err = new Error(`Valid ${fieldName} is required`);
    err.statusCode = 400;
    err.errorCode = 'VALIDATION_ERROR';
    throw err;
  }
  return date;
};

const generateCounterInTx = async (tx, scope, scopeId, prefix, padLength = 4) => {
  const counter = await tx.counter.upsert({
    where: { scope_scopeId: { scope, scopeId } },
    update: { value: { increment: 1 } },
    create: { scope, scopeId, value: 1 },
    select: { value: true },
  });
  return `${prefix}-${String(counter.value).padStart(padLength, '0')}`;
};

// ============================================================
// OFFER LETTERS
// ============================================================

const createOfferLetter = async (organizationId, companyId, userId, data) => {
  if (!data.candidateName || !data.candidateName.trim()) {
    const err = new Error('Candidate name is required');
    err.statusCode = 400;
    throw err;
  }
  if (!data.designation || !data.designation.trim()) {
    const err = new Error('Designation is required');
    err.statusCode = 400;
    throw err;
  }

  const candidateEmail = validateEmail(data.candidateEmail);
  const offerDate = parseDateOrThrow(data.offerDate, 'offerDate');
  const joiningDate = parseDateOrThrow(data.joiningDate, 'joiningDate');
  const expiryDate = data.expiryDate ? parseDateOrThrow(data.expiryDate, 'expiryDate') : null;

  const salaryRupees = Number(data.salaryCtc || 0);
  if (Number.isNaN(salaryRupees) || salaryRupees < 0) {
    const err = new Error('Salary CTC must be a non-negative number');
    err.statusCode = 400;
    throw err;
  }

  if (data.departmentId) {
    const dept = await prisma.department.findFirst({
      where: { id: data.departmentId, organizationId, companyId },
    });
    if (!dept) {
      const err = new Error('Selected department was not found in this company');
      err.statusCode = 404;
      throw err;
    }
  }

  const roleIds = Array.isArray(data.roleIds) ? data.roleIds.filter(Boolean) : [];
  if (roleIds.length > 0) {
    const validRoles = await prisma.role.findMany({
      where: { organizationId, id: { in: roleIds } },
      select: { id: true },
    });
    if (validRoles.length !== roleIds.length) {
      const err = new Error('One or more selected roles are invalid');
      err.statusCode = 400;
      throw err;
    }
  }

  const offerNumber = await generateNumber('offer_letter', companyId, 'OFF');
  const acceptanceToken = crypto.randomBytes(24).toString('hex');
  const status = data.sendImmediately ? 'SENT' : 'DRAFT';
  const formatType = data.formatType || 'STANDARD';
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { companyName: true },
  });
  const documentData = buildDefaultDocumentData({
    kind: 'OFFER',
    formatType,
    refNo: data.documentData?.refNo || offerNumber,
    recipientName: data.candidateName.trim(),
    designation: data.designation.trim(),
    companyName: company?.companyName || '',
    salaryRupees,
    termsAndConditions: data.termsAndConditions?.trim() || '',
    existingDocData: data.documentData,
  });

  const offer = await prisma.offerLetter.create({
    data: {
      organizationId,
      companyId,
      offerNumber,
      candidateName: data.candidateName.trim(),
      candidateEmail,
      candidatePhone: data.candidatePhone?.trim() || null,
      candidateAddress: data.candidateAddress?.trim() || null,
      designation: data.designation.trim(),
      departmentId: data.departmentId || null,
      roleIds,
      employmentType: data.employmentType || 'FULL_TIME',
      workLocation: data.workLocation?.trim() || null,
      employeeCode: data.employeeCode?.trim() || null,
      salaryCtc: toPaise(salaryRupees),
      offerDate,
      joiningDate,
      expiryDate,
      termsAndConditions: data.termsAndConditions?.trim() || null,
      formatType,
      documentData,
      acceptanceToken,
      status,
      sentAt: status === 'SENT' ? new Date() : null,
      createdBy: userId,
    },
    include: {
      company: { select: { id: true, companyName: true, companyCode: true } },
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      joiningLetter: { select: { id: true, letterNumber: true, status: true } },
    },
  });

  return serializeBigInt(offer);
};

const listOfferLetters = async (organizationId, companyId, { skip, take, status, search }) => {
  const where = { organizationId, companyId };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { offerNumber: { contains: search, mode: 'insensitive' } },
      { candidateName: { contains: search, mode: 'insensitive' } },
      { candidateEmail: { contains: search, mode: 'insensitive' } },
      { designation: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.offerLetter.count({ where }),
    prisma.offerLetter.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        department: { select: { id: true, departmentName: true, departmentCode: true } },
        createdEmployeeUser: { select: { id: true, name: true, email: true, status: true } },
        joiningLetter: { select: { id: true, letterNumber: true, status: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getOfferLetterDetails = async (organizationId, companyId, id) => {
  const offer = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
    include: {
      organization: { select: { id: true, name: true, email: true, phone: true } },
      company: {
        select: {
          id: true,
          companyName: true,
          companyCode: true,
          email: true,
          phone: true,
          addressLine: true,
          city: true,
          state: true,
          country: true,
          postalCode: true,
          settings: true,
        },
      },
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      createdEmployeeUser: { select: { id: true, name: true, email: true, status: true } },
      joiningLetter: { select: { id: true, letterNumber: true, status: true } },
    },
  });

  if (!offer) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(offer);
};

const updateOfferLetter = async (organizationId, companyId, id, data) => {
  const existing = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!existing) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['DRAFT', 'SENT'].includes(existing.status)) {
    const err = new Error('Only draft or sent offer letters can be edited');
    err.statusCode = 400;
    throw err;
  }

  const updateData = {};
  if (data.candidateName !== undefined) updateData.candidateName = data.candidateName.trim();
  if (data.candidateEmail !== undefined) updateData.candidateEmail = validateEmail(data.candidateEmail);
  if (data.candidatePhone !== undefined) updateData.candidatePhone = data.candidatePhone?.trim() || null;
  if (data.candidateAddress !== undefined) updateData.candidateAddress = data.candidateAddress?.trim() || null;
  if (data.designation !== undefined) updateData.designation = data.designation.trim();
  if (data.departmentId !== undefined) updateData.departmentId = data.departmentId || null;
  if (data.roleIds !== undefined) updateData.roleIds = data.roleIds;
  if (data.employmentType !== undefined) updateData.employmentType = data.employmentType;
  if (data.workLocation !== undefined) updateData.workLocation = data.workLocation?.trim() || null;
  if (data.employeeCode !== undefined) updateData.employeeCode = data.employeeCode?.trim() || null;
  if (data.salaryCtc !== undefined) updateData.salaryCtc = toPaise(Number(data.salaryCtc || 0));
  if (data.offerDate !== undefined) updateData.offerDate = parseDateOrThrow(data.offerDate, 'offerDate');
  if (data.joiningDate !== undefined) updateData.joiningDate = parseDateOrThrow(data.joiningDate, 'joiningDate');
  if (data.expiryDate !== undefined) {
    updateData.expiryDate = data.expiryDate ? parseDateOrThrow(data.expiryDate, 'expiryDate') : null;
  }
  if (data.termsAndConditions !== undefined) {
    updateData.termsAndConditions = data.termsAndConditions?.trim() || null;
  }
  if (data.formatType !== undefined) updateData.formatType = data.formatType;
  if (data.documentData !== undefined) updateData.documentData = data.documentData;

  const updated = await prisma.offerLetter.update({
    where: { id },
    data: updateData,
    include: {
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      joiningLetter: { select: { id: true, letterNumber: true, status: true } },
    },
  });

  return serializeBigInt(updated);
};

const sendOfferLetter = async (organizationId, companyId, id) => {
  const offer = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!offer) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['DRAFT', 'SENT'].includes(offer.status)) {
    const err = new Error(`Cannot send offer letter with status ${offer.status}`);
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.offerLetter.update({
    where: { id },
    data: {
      status: 'SENT',
      sentAt: offer.sentAt || new Date(),
    },
  });

  return serializeBigInt(updated);
};

const cancelOfferLetter = async (organizationId, companyId, id) => {
  const offer = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!offer) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  if (offer.status === 'ACCEPTED') {
    const err = new Error('Accepted offer letters cannot be cancelled');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.offerLetter.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });

  return serializeBigInt(updated);
};

/**
 * Shared transactional acceptance workflow:
 * 1. Validates offer status and expiry
 * 2. Creates User (if new) with default login password and mustChangePassword = true
 * 3. Creates Membership + UserCompanyAssignment
 * 4. Marks OfferLetter ACCEPTED
 * 5. Automatically issues a JoiningLetter linked to the offer and new employee
 */
const acceptOfferInternal = async (offer, { defaultPassword, acceptedByUserId = null } = {}) => {
  if (offer.status === 'ACCEPTED') {
    const err = new Error('This offer letter has already been accepted');
    err.statusCode = 409;
    err.errorCode = 'ALREADY_ACCEPTED';
    throw err;
  }

  if (!['DRAFT', 'SENT'].includes(offer.status)) {
    const err = new Error(`This offer letter is ${offer.status.toLowerCase()} and cannot be accepted`);
    err.statusCode = 400;
    throw err;
  }

  if (offer.expiryDate) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (new Date(offer.expiryDate) < startOfToday) {
      await prisma.offerLetter.update({
        where: { id: offer.id },
        data: { status: 'EXPIRED' },
      });
      const err = new Error('This offer letter has expired');
      err.statusCode = 400;
      err.errorCode = 'OFFER_EXPIRED';
      throw err;
    }
  }

  const rawDefaultPassword =
    typeof defaultPassword === 'string' && defaultPassword.trim()
      ? defaultPassword.trim()
      : DEFAULT_EMPLOYEE_PASSWORD;

  validatePasswordPolicy(rawDefaultPassword);
  const passwordHash = await bcrypt.hash(rawDefaultPassword, 12);
  const normalizedEmail = offer.candidateEmail.trim().toLowerCase();

  // Check subscription employee limit and multi-company setting before mutating
  const [sub, orgSettings] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: offer.organizationId },
      include: { plan: true },
    }),
    prisma.organizationSettings.findUnique({
      where: { organizationId: offer.organizationId },
    }),
  ]);

  const multiCompanyEnabled = orgSettings ? orgSettings.multiCompanyAssignmentEnabled : true;

  const result = await prisma.$transaction(async (tx) => {
    let user = await tx.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    });

    let accountCreated = false;
    if (!user) {
      user = await tx.user.create({
        data: {
          name: offer.candidateName,
          email: normalizedEmail,
          phone: offer.candidatePhone || null,
          passwordHash,
          mustChangePassword: true,
          status: 'ACTIVE',
        },
      });
      accountCreated = true;
    }

    let membership = await tx.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: offer.organizationId,
          userId: user.id,
        },
      },
    });

    if (!membership) {
      if (sub?.plan?.maxEmployees) {
        const currentEmployees = await tx.membership.count({
          where: { organizationId: offer.organizationId, status: 'ACTIVE' },
        });
        if (currentEmployees >= sub.plan.maxEmployees) {
          const err = new Error(
            `Subscription limit of ${sub.plan.maxEmployees} employees has been reached`
          );
          err.statusCode = 403;
          err.errorCode = 'EMPLOYEE_LIMIT_REACHED';
          throw err;
        }
      }

      const employeeCode =
        offer.employeeCode ||
        (await generateCounterInTx(tx, 'employee', offer.organizationId, 'EMP'));

      membership = await tx.membership.create({
        data: {
          organizationId: offer.organizationId,
          userId: user.id,
          employeeCode,
          designation: offer.designation,
          status: 'ACTIVE',
        },
      });
    } else if (membership.status !== 'ACTIVE') {
      membership = await tx.membership.update({
        where: { id: membership.id },
        data: {
          status: 'ACTIVE',
          designation: offer.designation || membership.designation,
        },
      });
    }

    const finalEmployeeCode =
      membership.employeeCode ||
      offer.employeeCode ||
      (await generateCounterInTx(tx, 'employee', offer.organizationId, 'EMP'));

    // Check multi-company assignment rule if user already belongs to another company in this org
    const activeAssignments = await tx.userCompanyAssignment.findMany({
      where: {
        organizationId: offer.organizationId,
        userId: user.id,
        status: 'ACTIVE',
      },
    });

    const alreadyAssignedToThisCompany = activeAssignments.some(
      (a) => a.companyId === offer.companyId
    );

    if (!multiCompanyEnabled && !alreadyAssignedToThisCompany && activeAssignments.length >= 1) {
      const err = new Error('Multi-company assignment is disabled for this organization');
      err.statusCode = 400;
      err.errorCode = 'MULTI_COMPANY_DISABLED';
      throw err;
    }

    await tx.userCompanyAssignment.upsert({
      where: {
        organizationId_companyId_userId: {
          organizationId: offer.organizationId,
          companyId: offer.companyId,
          userId: user.id,
        },
      },
      update: {
        status: 'ACTIVE',
        roleIds: offer.roleIds || [],
        departmentId: offer.departmentId || null,
      },
      create: {
        organizationId: offer.organizationId,
        companyId: offer.companyId,
        userId: user.id,
        roleIds: offer.roleIds || [],
        departmentId: offer.departmentId || null,
        isDefaultCompany: activeAssignments.length === 0,
        status: 'ACTIVE',
      },
    });

    const updatedOffer = await tx.offerLetter.update({
      where: { id: offer.id },
      data: {
        status: 'ACCEPTED',
        acceptedAt: new Date(),
        createdEmployeeUserId: user.id,
        employeeCode: finalEmployeeCode,
      },
      include: {
        company: { select: { id: true, companyName: true, companyCode: true } },
        department: { select: { id: true, departmentName: true, departmentCode: true } },
      },
    });

    const letterNumber = await generateCounterInTx(
      tx,
      'joining_letter',
      offer.companyId,
      'JNL'
    );

    const company = await tx.company.findUnique({
      where: { id: offer.companyId },
      select: { companyName: true },
    });
    const offerDoc = offer.documentData && typeof offer.documentData === 'object' ? offer.documentData : {};
    const joiningFormat = offer.formatType === 'CONTRACT' ? 'CONTRACT' : 'STANDARD';
    const joiningDocData = buildDefaultDocumentData({
      kind: 'JOINING',
      formatType: joiningFormat,
      refNo: letterNumber,
      recipientName: offer.candidateName,
      designation: offer.designation,
      companyName: company?.companyName || '',
      salaryRupees: Number(offer.salaryCtc || 0) / 100,
      termsAndConditions: offer.termsAndConditions || '',
    });
    if (Array.isArray(offerDoc.compensationItems) && offerDoc.compensationItems.length > 0) {
      joiningDocData.compensationItems = offerDoc.compensationItems;
      joiningDocData.amountInWords = offerDoc.amountInWords || '';
    }
    if (offerDoc.signatoryName) joiningDocData.signatoryName = offerDoc.signatoryName;
    if (offerDoc.signatoryDesignation) joiningDocData.signatoryDesignation = offerDoc.signatoryDesignation;

    const joiningLetter = await tx.joiningLetter.create({
      data: {
        organizationId: offer.organizationId,
        companyId: offer.companyId,
        offerLetterId: offer.id,
        employeeUserId: user.id,
        letterNumber,
        employeeName: offer.candidateName,
        employeeEmail: normalizedEmail,
        employeeCode: finalEmployeeCode,
        designation: offer.designation,
        departmentId: offer.departmentId || null,
        joiningDate: offer.joiningDate,
        workLocation: offer.workLocation || null,
        salaryCtc: offer.salaryCtc,
        probationMonths: 6,
        termsAndConditions: offer.termsAndConditions || null,
        formatType: joiningFormat,
        documentData: joiningDocData,
        status: 'ISSUED',
        issuedAt: new Date(),
        createdBy: acceptedByUserId || offer.createdBy || null,
      },
      include: {
        department: { select: { id: true, departmentName: true, departmentCode: true } },
        company: { select: { id: true, companyName: true, companyCode: true } },
      },
    });

    if (offer.createdBy) {
      await tx.notification.create({
        data: {
          organizationId: offer.organizationId,
          companyId: offer.companyId,
          recipientId: offer.createdBy,
          senderId: acceptedByUserId || user.id,
          title: `Offer Accepted: ${offer.offerNumber}`,
          message: `${offer.candidateName} accepted the offer for ${offer.designation}. Employee ${finalEmployeeCode} and Joining Letter ${letterNumber} were created automatically.`,
          link: '/hr-letters',
        },
      });
    }

    return {
      offer: updatedOffer,
      joiningLetter,
      employee: {
        userId: user.id,
        name: user.name,
        email: user.email,
        employeeCode: finalEmployeeCode,
        designation: offer.designation,
      },
      accountCreated,
      defaultLoginPassword: accountCreated ? rawDefaultPassword : null,
      mustChangePassword: accountCreated,
    };
  });

  return serializeBigInt(result);
};

const acceptOfferLetterById = async (organizationId, companyId, id, acceptedByUserId, options = {}) => {
  const offer = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!offer) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  return acceptOfferInternal(offer, {
    defaultPassword: options.defaultPassword,
    acceptedByUserId,
  });
};

const rejectOfferLetterById = async (organizationId, companyId, id, reason) => {
  const offer = await prisma.offerLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!offer) {
    const err = new Error('Offer letter not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['DRAFT', 'SENT'].includes(offer.status)) {
    const err = new Error(`Cannot reject offer letter with status ${offer.status}`);
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.offerLetter.update({
    where: { id },
    data: {
      status: 'REJECTED',
      rejectedAt: new Date(),
      rejectionReason: reason?.trim() || null,
    },
  });

  return serializeBigInt(updated);
};

// ============================================================
// PUBLIC CANDIDATE OFFER ACCEPTANCE FLOW
// ============================================================

const getPublicOfferByToken = async (token) => {
  const offer = await prisma.offerLetter.findUnique({
    where: { acceptanceToken: token },
    include: {
      organization: { select: { id: true, name: true } },
      company: {
        select: {
          id: true,
          companyName: true,
          companyCode: true,
          email: true,
          phone: true,
          city: true,
          state: true,
          country: true,
        },
      },
      department: { select: { id: true, departmentName: true } },
      joiningLetter: {
        select: { id: true, letterNumber: true, status: true, issuedAt: true },
      },
    },
  });

  if (!offer) {
    const err = new Error('Offer letter link is invalid or does not exist');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(offer);
};

const acceptPublicOfferByToken = async (token) => {
  const offer = await prisma.offerLetter.findUnique({
    where: { acceptanceToken: token },
  });

  if (!offer) {
    const err = new Error('Offer letter link is invalid or does not exist');
    err.statusCode = 404;
    throw err;
  }

  return acceptOfferInternal(offer, {});
};

const rejectPublicOfferByToken = async (token, reason) => {
  const offer = await prisma.offerLetter.findUnique({
    where: { acceptanceToken: token },
  });

  if (!offer) {
    const err = new Error('Offer letter link is invalid or does not exist');
    err.statusCode = 404;
    throw err;
  }

  if (!['DRAFT', 'SENT'].includes(offer.status)) {
    const err = new Error(`Offer letter is already ${offer.status.toLowerCase()}`);
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.offerLetter.update({
    where: { id: offer.id },
    data: {
      status: 'REJECTED',
      rejectedAt: new Date(),
      rejectionReason: reason?.trim() || null,
    },
  });

  return serializeBigInt(updated);
};

// ============================================================
// JOINING LETTERS
// ============================================================

const createJoiningLetter = async (organizationId, companyId, createdByUserId, data) => {
  if (!data.employeeUserId) {
    const err = new Error('Employee is required');
    err.statusCode = 400;
    throw err;
  }

  const joiningDate = parseDateOrThrow(data.joiningDate, 'joiningDate');
  const membership = await prisma.membership.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId: data.employeeUserId,
      },
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  if (!membership) {
    const err = new Error('Selected employee does not belong to this organization');
    err.statusCode = 404;
    throw err;
  }

  const assignment = await prisma.userCompanyAssignment.findUnique({
    where: {
      organizationId_companyId_userId: {
        organizationId,
        companyId,
        userId: data.employeeUserId,
      },
    },
  });

  if (!assignment || assignment.status !== 'ACTIVE') {
    const err = new Error('Selected employee is not assigned to the active company');
    err.statusCode = 400;
    throw err;
  }

  const salaryRupees = Number(data.salaryCtc || 0);
  if (Number.isNaN(salaryRupees) || salaryRupees < 0) {
    const err = new Error('Salary CTC must be a non-negative number');
    err.statusCode = 400;
    throw err;
  }

  const letterNumber = await generateNumber('joining_letter', companyId, 'JNL');
  const status = data.issueImmediately === false ? 'DRAFT' : 'ISSUED';
  const formatType = data.formatType || 'STANDARD';
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { companyName: true },
  });
  const designation = data.designation?.trim() || membership.designation || 'Employee';
  const documentData = buildDefaultDocumentData({
    kind: 'JOINING',
    formatType,
    refNo: data.documentData?.refNo || letterNumber,
    recipientName: membership.user.name,
    designation,
    companyName: company?.companyName || '',
    salaryRupees,
    termsAndConditions: data.termsAndConditions?.trim() || '',
    existingDocData: data.documentData,
  });

  const joiningLetter = await prisma.joiningLetter.create({
    data: {
      organizationId,
      companyId,
      employeeUserId: membership.user.id,
      letterNumber,
      employeeName: membership.user.name,
      employeeEmail: membership.user.email,
      employeeCode: membership.employeeCode || 'EMP',
      designation,
      departmentId: data.departmentId || assignment.departmentId || null,
      joiningDate,
      reportingManager: data.reportingManager?.trim() || null,
      workLocation: data.workLocation?.trim() || null,
      salaryCtc: toPaise(salaryRupees),
      probationMonths: Number(data.probationMonths ?? 6),
      termsAndConditions: data.termsAndConditions?.trim() || null,
      formatType,
      documentData,
      status,
      issuedAt: status === 'ISSUED' ? new Date() : null,
      createdBy: createdByUserId,
    },
    include: {
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      company: { select: { id: true, companyName: true, companyCode: true } },
      offerLetter: { select: { id: true, offerNumber: true } },
    },
  });

  return serializeBigInt(joiningLetter);
};

const listJoiningLetters = async (organizationId, companyId, { skip, take, status, search }) => {
  const where = { organizationId, companyId };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { letterNumber: { contains: search, mode: 'insensitive' } },
      { employeeName: { contains: search, mode: 'insensitive' } },
      { employeeEmail: { contains: search, mode: 'insensitive' } },
      { employeeCode: { contains: search, mode: 'insensitive' } },
      { designation: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.joiningLetter.count({ where }),
    prisma.joiningLetter.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        department: { select: { id: true, departmentName: true, departmentCode: true } },
        offerLetter: { select: { id: true, offerNumber: true, acceptedAt: true } },
      },
    }),
  ]);

  return { total, data: serializeBigInt(data) };
};

const getJoiningLetterDetails = async (organizationId, companyId, id) => {
  const letter = await prisma.joiningLetter.findFirst({
    where: { id, organizationId, companyId },
    include: {
      organization: { select: { id: true, name: true, email: true, phone: true } },
      company: {
        select: {
          id: true,
          companyName: true,
          companyCode: true,
          email: true,
          phone: true,
          addressLine: true,
          city: true,
          state: true,
          country: true,
          postalCode: true,
          settings: true,
        },
      },
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      offerLetter: { select: { id: true, offerNumber: true, offerDate: true, acceptedAt: true } },
      employeeUser: { select: { id: true, name: true, email: true, mustChangePassword: true } },
    },
  });

  if (!letter) {
    const err = new Error('Joining letter not found');
    err.statusCode = 404;
    throw err;
  }

  return serializeBigInt(letter);
};

const updateJoiningLetter = async (organizationId, companyId, id, data) => {
  const existing = await prisma.joiningLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!existing) {
    const err = new Error('Joining letter not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = {};
  if (data.designation !== undefined) updateData.designation = data.designation.trim();
  if (data.departmentId !== undefined) updateData.departmentId = data.departmentId || null;
  if (data.joiningDate !== undefined) updateData.joiningDate = parseDateOrThrow(data.joiningDate, 'joiningDate');
  if (data.reportingManager !== undefined) updateData.reportingManager = data.reportingManager?.trim() || null;
  if (data.workLocation !== undefined) updateData.workLocation = data.workLocation?.trim() || null;
  if (data.salaryCtc !== undefined) updateData.salaryCtc = toPaise(Number(data.salaryCtc || 0));
  if (data.probationMonths !== undefined) updateData.probationMonths = Number(data.probationMonths);
  if (data.termsAndConditions !== undefined) {
    updateData.termsAndConditions = data.termsAndConditions?.trim() || null;
  }
  if (data.formatType !== undefined) updateData.formatType = data.formatType;
  if (data.documentData !== undefined) updateData.documentData = data.documentData;

  const updated = await prisma.joiningLetter.update({
    where: { id },
    data: updateData,
    include: {
      department: { select: { id: true, departmentName: true, departmentCode: true } },
      offerLetter: { select: { id: true, offerNumber: true } },
    },
  });

  return serializeBigInt(updated);
};

const issueJoiningLetter = async (organizationId, companyId, id) => {
  const existing = await prisma.joiningLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!existing) {
    const err = new Error('Joining letter not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.joiningLetter.update({
    where: { id },
    data: {
      status: 'ISSUED',
      issuedAt: existing.issuedAt || new Date(),
    },
  });

  return serializeBigInt(updated);
};

const acknowledgeJoiningLetter = async (organizationId, companyId, id) => {
  const existing = await prisma.joiningLetter.findFirst({
    where: { id, organizationId, companyId },
  });

  if (!existing) {
    const err = new Error('Joining letter not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.joiningLetter.update({
    where: { id },
    data: {
      status: 'ACKNOWLEDGED',
      issuedAt: existing.issuedAt || new Date(),
      acknowledgedAt: new Date(),
    },
  });

  return serializeBigInt(updated);
};

module.exports = {
  DEFAULT_EMPLOYEE_PASSWORD,
  createOfferLetter,
  listOfferLetters,
  getOfferLetterDetails,
  updateOfferLetter,
  sendOfferLetter,
  cancelOfferLetter,
  acceptOfferLetterById,
  rejectOfferLetterById,
  getPublicOfferByToken,
  acceptPublicOfferByToken,
  rejectPublicOfferByToken,
  createJoiningLetter,
  listJoiningLetters,
  getJoiningLetterDetails,
  updateJoiningLetter,
  issueJoiningLetter,
  acknowledgeJoiningLetter,
};
