import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileText,
  FileCheck2,
  Plus,
  Search,
  Send,
  CheckCircle2,
  XCircle,
  ArrowRightCircle,
  Download,
  Upload,
  RotateCcw,
  X,
  Edit3,
  ArrowLeft,
  Save,
  Copy,
  Check,
  UserCheck,
  KeyRound,
  ExternalLink,
  Ban,
  Sparkles,
  AlignLeft,
  Trash2,
  Award,
  Briefcase,
  FileSignature,
} from 'lucide-react';
import { API_BASE, apiRequest, getStoredTokens } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { numberToIndianWords } from './Quotations';

const formatRupees = (paise) => {
  const num = Number(paise || 0) / 100;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const toDateInput = (d) => {
  if (!d) return '';
  return new Date(d).toISOString().split('T')[0];
};

const OFFER_STATUS_STYLES = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  SENT: 'bg-blue-50 text-blue-700 border-blue-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXPIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
};

const JOINING_STATUS_STYLES = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  ISSUED: 'bg-blue-50 text-blue-700 border-blue-200',
  ACKNOWLEDGED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const OFFER_FORMATS = [
  {
    key: 'STANDARD',
    title: 'Standard Full-Time Offer',
    badge: 'Standard',
    badgeClass: 'text-blue-600 bg-blue-50 border-blue-200',
    borderHover: 'hover:border-blue-500 hover:bg-blue-50/40',
    iconBg: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
    description:
      'Complete multi-page employment offer with CTC breakup table, probation & confidentiality clauses, and electronic acceptance.',
    employmentType: 'FULL_TIME',
    defaultPage1Header: 'Role & Responsibilities:',
    defaultPage1Content:
      '1. Perform duties aligned with your designation and department objectives.\n2. Collaborate with cross-functional teams and uphold company quality standards.',
    defaultPage2Header: 'Probation, Notice Period & Confidentiality:',
    defaultPage2Content:
      '1. Initial probation period of 6 months from your date of joining.\n2. Notice period of 60 days post confirmation.\n3. All proprietary company and client information must be kept strictly confidential.',
  },
  {
    key: 'INTERNSHIP',
    title: 'Internship / Trainee Offer',
    badge: 'Internship',
    badgeClass: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    borderHover: 'hover:border-indigo-500 hover:bg-indigo-50/40',
    iconBg: 'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
    description:
      'Tailored for interns and trainees with stipend breakdown, mentorship scope, evaluation criteria, and certificate terms.',
    employmentType: 'INTERN',
    defaultPage1Header: 'Training & Internship Scope:',
    defaultPage1Content:
      '1. Hands-on project work under assigned mentor guidance.\n2. Periodic performance reviews with eligibility for full-time conversion.',
    defaultPage2Header: 'Internship Guidelines & Confidentiality:',
    defaultPage2Content:
      '1. Standard working hours and attendance guidelines apply.\n2. Internship completion certificate is issued upon successful completion.\n3. Strict NDA applies to all company code and documents.',
  },
  {
    key: 'CONTRACT',
    title: 'Contract / Consultant Offer',
    badge: 'Contract',
    badgeClass: 'text-amber-700 bg-amber-50 border-amber-200',
    borderHover: 'hover:border-amber-500 hover:bg-amber-50/40',
    iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    description:
      'Fixed-term consultant engagement format with retainer breakdown, deliverables, IP ownership, and termination terms.',
    employmentType: 'CONTRACT',
    defaultPage1Header: 'Engagement Scope & Deliverables:',
    defaultPage1Content:
      '1. Deliver agreed milestones and project artifacts on schedule.\n2. Coordinate weekly progress updates with the reporting manager.',
    defaultPage2Header: 'Contract Terms & Intellectual Property:',
    defaultPage2Content:
      '1. Fixed-term contract engagement subject to renewal.\n2. Either party may terminate with 30 days written notice.\n3. All work products and IP created belong exclusively to the company.',
  },
];

const JOINING_FORMATS = [
  {
    key: 'STANDARD',
    title: 'Standard Appointment & Joining Letter',
    badge: 'Standard',
    badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    borderHover: 'hover:border-emerald-500 hover:bg-emerald-50/40',
    iconBg: 'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    description:
      'Standard appointment letter with onboarding checklist, CTC schedule, probation details, and portal login instructions.',
    probationMonths: 6,
    defaultPage1Header: 'Onboarding & Document Checklist:',
    defaultPage1Content:
      'Please report at 9:30 AM on your joining date with original identity proof, educational certificates, relieving letter, and bank details.',
    defaultPage2Header: 'Appointment Terms & Portal Access:',
    defaultPage2Content:
      '1. Employment is governed by company HR policies and code of conduct.\n2. Your FOA ERP portal account uses a default initial password that must be changed on your first login.',
  },
  {
    key: 'EXECUTIVE',
    title: 'Executive / Leadership Joining Letter',
    badge: 'Executive',
    badgeClass: 'text-purple-700 bg-purple-50 border-purple-200',
    borderHover: 'hover:border-purple-500 hover:bg-purple-50/40',
    iconBg: 'bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white',
    description:
      'Senior management appointment format with leadership charter, variable compensation schedule, and executive non-compete terms.',
    probationMonths: 3,
    defaultPage1Header: 'Leadership Charter & Reporting:',
    defaultPage1Content:
      'You will lead strategic planning, team growth, and departmental KPIs reporting directly to executive leadership.',
    defaultPage2Header: 'Executive Covenants & Confidentiality:',
    defaultPage2Content:
      '1. Executive confidentiality and conflict-of-interest policies apply.\n2. Performance incentives are governed by annual leadership review.',
  },
  {
    key: 'CONTRACT',
    title: 'Contract / Fixed-Term Joining Letter',
    badge: 'Contract',
    badgeClass: 'text-amber-700 bg-amber-50 border-amber-200',
    borderHover: 'hover:border-amber-500 hover:bg-amber-50/40',
    iconBg: 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    description:
      'Confirmation of fixed-term / consultant onboarding with project assignment, retainer schedule, and ERP portal access.',
    probationMonths: 0,
    defaultPage1Header: 'Assignment & Project Onboarding:',
    defaultPage1Content:
      'Your fixed-term onboarding is effective from the joining date above. Report to your project lead for workspace and ERP access.',
    defaultPage2Header: 'Fixed-Term Guidelines:',
    defaultPage2Content:
      '1. Term extension is subject to project requirements and mutual agreement.\n2. Adhere to information security and client confidentiality standards.',
  },
];

export default function HrLetters() {
  const { activeCompany } = useAuth();
  const [activeTab, setActiveTab] = useState('offers'); // 'offers' | 'joining'
  const [offers, setOffers] = useState([]);
  const [joiningLetters, setJoiningLetters] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState(null);

  // Quotation-style View & Modal States
  const [viewMode, setViewMode] = useState('LIST'); // 'LIST' | 'DOCUMENT_EDITOR'
  const [editorKind, setEditorKind] = useState('OFFER'); // 'OFFER' | 'JOINING'
  const [editingId, setEditingId] = useState(null);
  const [editingRefNumber, setEditingRefNumber] = useState('');
  const [editingStatus, setEditingStatus] = useState('DRAFT');
  const [saving, setSaving] = useState(false);
  const [pageNotice, setPageNotice] = useState('');
  const pageBodyRefs = useRef({});
  const noticeTimerRef = useRef(null);

  const showPageNotice = (msg) => {
    setPageNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setPageNotice(''), 4000);
  };

  const isPageNearFull = (bodyKey) => {
    const el = pageBodyRefs.current[bodyKey];
    if (!el) return false;
    const first = el.firstElementChild;
    const last = el.lastElementChild;
    const contentHeight =
      first && last
        ? last.getBoundingClientRect().bottom - first.getBoundingClientRect().top
        : 0;
    return contentHeight + 150 > el.clientHeight;
  };

  const scrollToPageDomId = (domId) => {
    setTimeout(() => {
      document.getElementById(domId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Format Picker Modal (just like Quotations.jsx "Select Quotation Type" modal!)
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [formatModalKind, setFormatModalKind] = useState('OFFER'); // 'OFFER' | 'JOINING'

  // Word (.docx) Template Format Settings Modal (separate for Offer & Joining)
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateModalKind, setTemplateModalKind] = useState('offer'); // 'offer' | 'joining'
  const [offerTemplateInfo, setOfferTemplateInfo] = useState({
    hasCustom: false,
    name: 'FOA Default Offer Format',
    updatedAt: null,
    headerImage: null,
    footerImage: null,
  });
  const [joiningTemplateInfo, setJoiningTemplateInfo] = useState({
    hasCustom: false,
    name: 'FOA Default Joining Format',
    updatedAt: null,
    headerImage: null,
    footerImage: null,
  });
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [templateStatusMsg, setTemplateStatusMsg] = useState('');

  // Accept Offer Modal + Credentials Result Modal
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [customDefaultPassword, setCustomDefaultPassword] = useState('Welcome@123');
  const [accepting, setAccepting] = useState(false);
  const [acceptedResult, setAcceptedResult] = useState(null);

  // Build Default Document Form State for Offer or Joining Letter
  const getDefaultFormState = (kind = 'OFFER', chosenFormat = 'STANDARD') => {
    const isOffer = kind === 'OFFER';
    const formats = isOffer ? OFFER_FORMATS : JOINING_FORMATS;
    const fmt = formats.find((f) => f.key === chosenFormat) || formats[0];
    const companyName = activeCompany?.companyName || 'Company';

    return {
      formatType: fmt.key,
      // Offer specific fields
      candidateName: '',
      candidateEmail: '',
      candidatePhone: '',
      candidateAddress: '',
      employmentType: fmt.employmentType || 'FULL_TIME',
      employeeCode: '',
      roleIds: [],
      offerDate: new Date().toISOString().split('T')[0],
      expiryDate: '',
      sendImmediately: true,

      // Joining specific fields
      employeeUserId: '',
      reportingManager: '',
      probationMonths: fmt.probationMonths ?? 6,
      issueImmediately: true,

      // Shared fields
      designation: '',
      departmentId: '',
      workLocation: activeCompany?.city || '',
      joiningDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      termsAndConditions: fmt.defaultPage2Content,

      // Document Canvas fields (like Quotations.jsx)
      refNo: '',
      subject: isOffer
        ? `Offer of Employment – ${fmt.title}`
        : `Confirmation of Joining – ${fmt.title}`,
      salutation: 'Dear Candidate,',
      openingText: isOffer
        ? `We are pleased to extend an offer of employment with ${companyName}. Please review the key employment terms and compensation breakup below.`
        : `Welcome to ${companyName}! We are delighted to confirm your appointment and joining details below.`,

      page1Sections: [
        {
          id: 'p1_1',
          header: fmt.defaultPage1Header,
          content: fmt.defaultPage1Content,
        },
      ],

      compensationItems: [
        { component: 'Basic Salary', monthlyAmount: 0, annualAmount: 0 },
        { component: 'House Rent Allowance (HRA)', monthlyAmount: 0, annualAmount: 0 },
        { component: 'Special & Performance Allowance', monthlyAmount: 0, annualAmount: 0 },
      ],

      amountInWords: '',

      page2Sections: [
        {
          id: 'p2_1',
          header: fmt.defaultPage2Header,
          content: fmt.defaultPage2Content,
        },
      ],

      closingText: 'We look forward to a long and mutually rewarding association.',
      signatoryCompany: `Yours faithfully,\nFor ${companyName}`,
      signatoryName: 'Authorized Signatory',
      signatoryDesignation: 'Human Resources',
      signatoryPhone: activeCompany?.phone || '',

      additionalPages: [],
    };
  };

  const [form, setForm] = useState(() => getDefaultFormState('OFFER', 'STANDARD'));

  const loadTemplateInfo = useCallback(async () => {
    if (!activeCompany?.id) return;
    try {
      const res = await apiRequest(`/companies/${activeCompany.id}/settings`);
      const s = res.data?.settings || {};

      if (res.data?.hasCustomOfferTemplate || s.offerTemplateKey) {
        setOfferTemplateInfo({
          hasCustom: true,
          name: s.offerTemplateName || res.data?.activeOfferFormat?.name || 'Custom Offer Template.docx',
          updatedAt: s.offerTemplateUpdatedAt,
          headerImage: res.data?.offerTemplateHeaderImage || s.offerHeaderImage || null,
          footerImage: res.data?.offerTemplateFooterImage || s.offerFooterImage || null,
        });
      } else {
        setOfferTemplateInfo({
          hasCustom: false,
          name: 'FOA Default Offer Format',
          updatedAt: null,
          headerImage: null,
          footerImage: null,
        });
      }

      if (res.data?.hasCustomJoiningTemplate || s.joiningTemplateKey) {
        setJoiningTemplateInfo({
          hasCustom: true,
          name:
            s.joiningTemplateName ||
            res.data?.activeJoiningFormat?.name ||
            'Custom Joining Template.docx',
          updatedAt: s.joiningTemplateUpdatedAt,
          headerImage: res.data?.joiningTemplateHeaderImage || s.joiningHeaderImage || null,
          footerImage: res.data?.joiningTemplateFooterImage || s.joiningFooterImage || null,
        });
      } else {
        setJoiningTemplateInfo({
          hasCustom: false,
          name: 'FOA Default Joining Format',
          updatedAt: null,
          headerImage: null,
          footerImage: null,
        });
      }
    } catch {
      // fallback
    }
  }, [activeCompany?.id]);

  const loadData = useCallback(async () => {
    if (!activeCompany?.id) return;
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (search.trim()) query.append('search', search.trim());
      if (statusFilter) query.append('status', statusFilter);
      const qs = query.toString() ? `?${query.toString()}` : '';

      const [offersRes, joiningRes, deptRes, rolesRes, empRes] = await Promise.all([
        apiRequest(`/hr-letters/offers${activeTab === 'offers' ? qs : ''}`),
        apiRequest(`/hr-letters/joining-letters${activeTab === 'joining' ? qs : ''}`),
        apiRequest('/departments').catch(() => ({ data: [] })),
        apiRequest('/roles').catch(() => ({ data: [] })),
        apiRequest(`/employees?companyId=${activeCompany.id}`).catch(() => ({ data: [] })),
      ]);

      setOffers(offersRes.data || []);
      setJoiningLetters(joiningRes.data || []);
      setDepartments(deptRes.data || []);
      setRoles(rolesRes.data || []);
      setEmployees(empRes.data || []);
    } catch (err) {
      console.error('Failed to load HR letters:', err);
    } finally {
      setLoading(false);
    }
  }, [activeCompany?.id, activeTab, search, statusFilter]);

  useEffect(() => {
    loadData();
    loadTemplateInfo();
  }, [loadData, loadTemplateInfo]);

  // Open Format Picker Modal
  const handleOpenCreateModal = (kind) => {
    setFormatModalKind(kind);
    setShowFormatModal(true);
  };

  // Start Document Canvas with selected Format
  const handleStartWithFormat = (kind, formatKey) => {
    setShowFormatModal(false);
    setEditorKind(kind);
    setEditingId(null);
    setEditingRefNumber('');
    setEditingStatus('DRAFT');
    setForm(getDefaultFormState(kind, formatKey));
    setViewMode('DOCUMENT_EDITOR');
  };

  // Open existing Offer or Joining Letter in Document Canvas
  const handleOpenEdit = async (kind, record) => {
    try {
      const endpoint =
        kind === 'OFFER'
          ? `/hr-letters/offers/${record.id}`
          : `/hr-letters/joining-letters/${record.id}`;
      const res = await apiRequest(endpoint);
      const full = res.data || record;
      const docData = full.documentData && typeof full.documentData === 'object' ? full.documentData : {};
      const defaults = getDefaultFormState(kind, full.formatType || 'STANDARD');

      const totalAnnualRupees = Number(full.salaryCtc || 0) / 100;
      const compItems =
        Array.isArray(docData.compensationItems) && docData.compensationItems.length > 0
          ? docData.compensationItems
          : totalAnnualRupees > 0
            ? [
                {
                  component: 'Basic Salary (50%)',
                  monthlyAmount: Math.round((totalAnnualRupees * 0.5) / 12),
                  annualAmount: Math.round(totalAnnualRupees * 0.5),
                },
                {
                  component: 'House Rent Allowance (25%)',
                  monthlyAmount: Math.round((totalAnnualRupees * 0.25) / 12),
                  annualAmount: Math.round(totalAnnualRupees * 0.25),
                },
                {
                  component: 'Special Allowance (25%)',
                  monthlyAmount: Math.round((totalAnnualRupees * 0.25) / 12),
                  annualAmount:
                    totalAnnualRupees -
                    Math.round(totalAnnualRupees * 0.5) -
                    Math.round(totalAnnualRupees * 0.25),
                },
              ]
            : defaults.compensationItems;

      setEditorKind(kind);
      setEditingId(full.id);
      setEditingRefNumber(kind === 'OFFER' ? full.offerNumber : full.letterNumber);
      setEditingStatus(full.status);
      setForm({
        ...defaults,
        formatType: full.formatType || 'STANDARD',
        candidateName: full.candidateName || full.employeeName || '',
        candidateEmail: full.candidateEmail || full.employeeEmail || '',
        candidatePhone: full.candidatePhone || '',
        candidateAddress: full.candidateAddress || '',
        employmentType: full.employmentType || 'FULL_TIME',
        employeeCode: full.employeeCode || '',
        roleIds: full.roleIds || [],
        offerDate: toDateInput(full.offerDate) || defaults.offerDate,
        expiryDate: toDateInput(full.expiryDate),
        employeeUserId: full.employeeUserId || '',
        reportingManager: full.reportingManager || '',
        probationMonths: full.probationMonths ?? 6,
        designation: full.designation || '',
        departmentId: full.departmentId || '',
        workLocation: full.workLocation || '',
        joiningDate: toDateInput(full.joiningDate) || defaults.joiningDate,
        termsAndConditions: full.termsAndConditions || '',
        refNo: docData.refNo || (kind === 'OFFER' ? full.offerNumber : full.letterNumber) || '',
        subject: docData.subject || defaults.subject,
        salutation: docData.salutation || `Dear ${full.candidateName || full.employeeName || ''},`,
        openingText: docData.openingText || defaults.openingText,
        page1Sections:
          Array.isArray(docData.page1Sections) && docData.page1Sections.length > 0
            ? docData.page1Sections
            : defaults.page1Sections,
        compensationItems: compItems,
        amountInWords: docData.amountInWords || numberToIndianWords(totalAnnualRupees),
        page2Sections:
          Array.isArray(docData.page2Sections) && docData.page2Sections.length > 0
            ? docData.page2Sections
            : defaults.page2Sections,
        closingText: docData.closingText || defaults.closingText,
        signatoryCompany: docData.signatoryCompany || defaults.signatoryCompany,
        signatoryName: docData.signatoryName || defaults.signatoryName,
        signatoryDesignation: docData.signatoryDesignation || defaults.signatoryDesignation,
        signatoryPhone: docData.signatoryPhone || defaults.signatoryPhone,
        additionalPages: Array.isArray(docData.additionalPages) ? docData.additionalPages : [],
      });
      setViewMode('DOCUMENT_EDITOR');
    } catch (err) {
      alert(err.message || 'Failed to open letter');
    }
  };

  // Switch Format inside Editor
  const handleSwitchFormatInEditor = (newFormatKey) => {
    const formats = editorKind === 'OFFER' ? OFFER_FORMATS : JOINING_FORMATS;
    const fmt = formats.find((f) => f.key === newFormatKey);
    if (!fmt) return;
    setForm((prev) => ({
      ...prev,
      formatType: fmt.key,
      employmentType: fmt.employmentType || prev.employmentType,
      probationMonths: fmt.probationMonths ?? prev.probationMonths,
      page1Sections:
        prev.page1Sections.length === 1 && !prev.page1Sections[0].content
          ? [{ ...prev.page1Sections[0], header: fmt.defaultPage1Header, content: fmt.defaultPage1Content }]
          : prev.page1Sections,
    }));
  };

  // Load Demo Sample into Canvas
  const handleLoadSampleFormat = () => {
    const companyName = activeCompany?.companyName || 'Acme Tech Pvt Ltd';
    if (editorKind === 'OFFER') {
      setForm((prev) => ({
        ...prev,
        candidateName: 'Aarav Sharma',
        candidateEmail: `aarav.${Date.now().toString().slice(-4)}@example.com`,
        candidatePhone: '+91 98765 43210',
        candidateAddress: '42 MG Road, Indiranagar, Bengaluru - 560038',
        designation: 'Senior Full-Stack Engineer',
        workLocation: 'Bengaluru (Hybrid)',
        salaryCtc: 1200000,
        refNo: 'HR/OFF/2026-27/042',
        subject: 'Offer of Employment for Senior Full-Stack Engineer',
        salutation: 'Dear Aarav Sharma,',
        openingText: `Following our recent discussions, we are delighted to extend an offer of employment for the position of Senior Full-Stack Engineer at ${companyName}.`,
        compensationItems: [
          { component: 'Basic Salary', monthlyAmount: 50000, annualAmount: 600000 },
          { component: 'House Rent Allowance (HRA)', monthlyAmount: 25000, annualAmount: 300000 },
          { component: 'Special & Performance Allowance', monthlyAmount: 25000, annualAmount: 300000 },
        ],
        amountInWords: numberToIndianWords(1200000),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        designation: prev.designation || 'Senior Full-Stack Engineer',
        reportingManager: 'VP of Engineering',
        workLocation: 'Bengaluru Head Office',
        probationMonths: 6,
        refNo: 'HR/JNL/2026-27/019',
        subject: 'Confirmation of Joining – Senior Full-Stack Engineer',
        openingText: `Welcome to ${companyName}! Further to your acceptance of our offer, we are pleased to confirm your joining with us.`,
        compensationItems: [
          { component: 'Basic Salary', monthlyAmount: 50000, annualAmount: 600000 },
          { component: 'House Rent Allowance (HRA)', monthlyAmount: 25000, annualAmount: 300000 },
          { component: 'Special & Performance Allowance', monthlyAmount: 25000, annualAmount: 300000 },
        ],
        amountInWords: numberToIndianWords(1200000),
      }));
    }
  };

  // Compensation table handlers
  const handleCompChange = (idx, field, val) => {
    setForm((prev) => {
      const updated = prev.compensationItems.map((item, i) => {
        if (i !== idx) return item;
        if (field === 'monthlyAmount') {
          const m = Number(val) || 0;
          return { ...item, monthlyAmount: val, annualAmount: Math.round(m * 12) };
        }
        if (field === 'annualAmount') {
          const a = Number(val) || 0;
          return { ...item, annualAmount: val, monthlyAmount: Math.round(a / 12) };
        }
        return { ...item, [field]: val };
      });
      return { ...prev, compensationItems: updated };
    });
  };

  const handleAddCompRow = () => {
    setForm((prev) => ({
      ...prev,
      compensationItems: [
        ...prev.compensationItems,
        { component: '', monthlyAmount: 0, annualAmount: 0 },
      ],
    }));
  };

  const handleRemoveCompRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      compensationItems: prev.compensationItems.filter((_, i) => i !== idx),
    }));
  };

  // Dynamic text box section handlers (keeps A4 pages fixed height; overflows onto next page)
  const placeSectionOnNextPage = (placement, newSec, afterPageId = null) => {
    const matchingPages = (form.additionalPages || []).filter(
      (p) => (p.placement || 'END') === placement
    );
    const candidateTarget = afterPageId ? null : matchingPages[matchingPages.length - 1];

    if (candidateTarget && !isPageNearFull(candidateTarget.id)) {
      setForm((prev) => ({
        ...prev,
        additionalPages: (prev.additionalPages || []).map((p) =>
          p.id === candidateTarget.id
            ? { ...p, sections: [...(p.sections || []), newSec] }
            : p
        ),
      }));
      scrollToPageDomId(`hr-page-${candidateTarget.id}`);
      showPageNotice('Current page is at A4 capacity — placed new text box on the next page.');
      return;
    }

    const newPageId = `cont_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newPage = {
      id: newPageId,
      title:
        placement === 'AFTER_PAGE_1'
          ? 'Offer / Joining Terms (Continued)'
          : 'Additional Terms & Annexure',
      content: '',
      placement,
      sections: [newSec],
    };

    setForm((prev) => {
      const list = [...(prev.additionalPages || [])];
      if (afterPageId) {
        const idx = list.findIndex((p) => p.id === afterPageId);
        if (idx !== -1) {
          list.splice(idx + 1, 0, newPage);
          return { ...prev, additionalPages: list };
        }
      }
      return { ...prev, additionalPages: [...list, newPage] };
    });
    scrollToPageDomId(`hr-page-${newPageId}`);
    showPageNotice('Current page is at A4 capacity — created a new A4 page for the text box.');
  };

  const handleAddSection = (pageKey, { forceNextPage = false } = {}) => {
    const targetKey = pageKey === 'page1' ? 'page1Sections' : 'page2Sections';
    const placement = pageKey === 'page1' ? 'AFTER_PAGE_1' : 'END';
    const newSec = { id: `${pageKey}_${Date.now()}`, header: 'Custom Section:', content: '' };

    if (forceNextPage || isPageNearFull(pageKey)) {
      placeSectionOnNextPage(placement, newSec);
      return;
    }

    setForm((prev) => ({
      ...prev,
      [targetKey]: [...prev[targetKey], newSec],
    }));
  };

  const handleMoveSectionToNextPage = (pageKey, secId) => {
    const targetKey = pageKey === 'page1' ? 'page1Sections' : 'page2Sections';
    const placement = pageKey === 'page1' ? 'AFTER_PAGE_1' : 'END';
    const targetSec = (form[targetKey] || []).find((s) => s.id === secId);
    if (!targetSec) return;

    setForm((prev) => ({
      ...prev,
      [targetKey]: prev[targetKey].filter((s) => s.id !== secId),
    }));
    placeSectionOnNextPage(placement, targetSec);
  };

  const handleAddSectionToAdditionalPage = (pageId) => {
    const page = (form.additionalPages || []).find((p) => p.id === pageId);
    if (!page) return;
    const newSec = { id: `hr_ap_${Date.now()}`, header: 'Custom Section:', content: '' };

    if (isPageNearFull(pageId)) {
      placeSectionOnNextPage(page.placement || 'END', newSec, pageId);
      return;
    }

    setForm((prev) => ({
      ...prev,
      additionalPages: (prev.additionalPages || []).map((p) =>
        p.id === pageId ? { ...p, sections: [...(p.sections || []), newSec] } : p
      ),
    }));
  };

  const handleUpdateAdditionalPageSection = (pageId, secId, field, value) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: (prev.additionalPages || []).map((p) =>
        p.id === pageId
          ? {
              ...p,
              sections: (p.sections || []).map((s) =>
                s.id === secId ? { ...s, [field]: value } : s
              ),
            }
          : p
      ),
    }));
  };

  const handleRemoveAdditionalPageSection = (pageId, secId) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: (prev.additionalPages || []).map((p) =>
        p.id === pageId
          ? { ...p, sections: (p.sections || []).filter((s) => s.id !== secId) }
          : p
      ),
    }));
  };

  const handleUpdateSection = (pageKey, secId, field, value) => {
    const targetKey = pageKey === 'page1' ? 'page1Sections' : 'page2Sections';
    setForm((prev) => ({
      ...prev,
      [targetKey]: prev[targetKey].map((s) => (s.id === secId ? { ...s, [field]: value } : s)),
    }));
  };

  const handleRemoveSection = (pageKey, secId) => {
    const targetKey = pageKey === 'page1' ? 'page1Sections' : 'page2Sections';
    setForm((prev) => ({
      ...prev,
      [targetKey]: prev[targetKey].filter((s) => s.id !== secId),
    }));
  };

  // Multi-page handlers
  const handleAddPage = (placement = 'END') => {
    const nextNum = 3 + (form.additionalPages?.length || 0);
    const newPageId = `page_${Date.now()}`;
    setForm((prev) => ({
      ...prev,
      additionalPages: [
        ...(prev.additionalPages || []),
        {
          id: newPageId,
          title: `Annexure ${nextNum - 2}: Additional Terms`,
          content: '',
          placement,
          sections: [{ id: `hr_sec_${Date.now()}`, header: 'Section Details:', content: '' }],
        },
      ],
    }));
    scrollToPageDomId(`hr-page-${newPageId}`);
  };

  const handlePageChange = (pageId, field, val) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: prev.additionalPages.map((p) => (p.id === pageId ? { ...p, [field]: val } : p)),
    }));
  };

  const handleRemovePage = (pageId) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: prev.additionalPages.filter((p) => p.id !== pageId),
    }));
  };

  const computedAnnualCtc = form.compensationItems.reduce(
    (sum, item) => sum + (Number(item.annualAmount) || 0),
    0
  );
  const computedMonthlyCtc = form.compensationItems.reduce(
    (sum, item) => sum + (Number(item.monthlyAmount) || 0),
    0
  );
  const totalPages = 2 + (form.additionalPages?.length || 0);

  // Save Offer or Joining Letter from Document Canvas
  const handleSaveDocument = async () => {
    try {
      setSaving(true);
      const documentData = {
        formatType: form.formatType,
        refNo: form.refNo,
        subject: form.subject,
        salutation: form.salutation,
        openingText: form.openingText,
        page1Sections: form.page1Sections,
        compensationItems: form.compensationItems.map((c) => ({
          component: c.component || 'Component',
          monthlyAmount: Number(c.monthlyAmount) || 0,
          annualAmount: Number(c.annualAmount) || 0,
        })),
        amountInWords:
          form.amountInWords || (computedAnnualCtc > 0 ? numberToIndianWords(computedAnnualCtc) : ''),
        page2Sections: form.page2Sections,
        closingText: form.closingText,
        signatoryCompany: form.signatoryCompany,
        signatoryName: form.signatoryName,
        signatoryDesignation: form.signatoryDesignation,
        signatoryPhone: form.signatoryPhone,
        additionalPages: (form.additionalPages || []).map((p) => {
          const sectionText = Array.isArray(p.sections) && p.sections.length > 0
            ? p.sections
                .filter((s) => s.header || s.content)
                .map((s) => `${s.header ? s.header + '\n' : ''}${s.content || ''}`)
                .join('\n\n')
            : '';
          return {
            ...p,
            placement: p.placement || 'END',
            content: p.content || sectionText,
          };
        }),
      };

      const termsText =
        form.page2Sections.map((s) => `${s.header}\n${s.content}`).join('\n\n') ||
        form.termsAndConditions ||
        '';

      if (editorKind === 'OFFER') {
        if (!form.candidateName.trim() || !form.candidateEmail.trim() || !form.designation.trim()) {
          alert('Candidate Name, Candidate Email, and Designation are required.');
          return;
        }
        const payload = {
          candidateName: form.candidateName.trim(),
          candidateEmail: form.candidateEmail.trim(),
          candidatePhone: form.candidatePhone.trim() || undefined,
          candidateAddress: form.candidateAddress.trim() || undefined,
          designation: form.designation.trim(),
          departmentId: form.departmentId || undefined,
          roleIds: form.roleIds || [],
          employmentType: form.employmentType,
          workLocation: form.workLocation.trim() || undefined,
          employeeCode: form.employeeCode.trim() || undefined,
          salaryCtc: computedAnnualCtc,
          offerDate: form.offerDate,
          joiningDate: form.joiningDate,
          expiryDate: form.expiryDate || undefined,
          termsAndConditions: termsText,
          formatType: form.formatType,
          documentData,
          sendImmediately: form.sendImmediately,
        };

        if (editingId) {
          await apiRequest(`/hr-letters/offers/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
        } else {
          const res = await apiRequest('/hr-letters/offers', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setEditingId(res.data.id);
          setEditingRefNumber(res.data.offerNumber);
          setEditingStatus(res.data.status);
        }
      } else {
        if (!editingId && !form.employeeUserId) {
          alert('Please select an employee for this Joining Letter.');
          return;
        }
        if (!form.designation.trim()) {
          alert('Designation is required.');
          return;
        }
        const payload = {
          employeeUserId: form.employeeUserId || undefined,
          designation: form.designation.trim(),
          departmentId: form.departmentId || undefined,
          joiningDate: form.joiningDate,
          reportingManager: form.reportingManager.trim() || undefined,
          workLocation: form.workLocation.trim() || undefined,
          salaryCtc: computedAnnualCtc,
          probationMonths: Number(form.probationMonths ?? 6),
          termsAndConditions: termsText,
          formatType: form.formatType,
          documentData,
          issueImmediately: form.issueImmediately,
        };

        if (editingId) {
          await apiRequest(`/hr-letters/joining-letters/${editingId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
        } else {
          const res = await apiRequest('/hr-letters/joining-letters', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setEditingId(res.data.id);
          setEditingRefNumber(res.data.letterNumber);
          setEditingStatus(res.data.status);
        }
      }

      alert(
        `${editorKind === 'OFFER' ? 'Offer Letter' : 'Joining Letter'} saved successfully!`
      );
      setActiveTab(editorKind === 'OFFER' ? 'offers' : 'joining');
      setViewMode('LIST');
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to save letter');
    } finally {
      setSaving(false);
    }
  };

  // Word Template Modal Actions
  const activeTemplateInfo = templateModalKind === 'offer' ? offerTemplateInfo : joiningTemplateInfo;

  const openTemplateModal = (kind) => {
    setTemplateModalKind(kind);
    setTemplateStatusMsg('');
    setShowTemplateModal(true);
  };

  const handleDownloadStarterTemplate = async () => {
    try {
      const { accessToken, activeCompanyId } = getStoredTokens();
      const ep =
        templateModalKind === 'offer'
          ? `${API_BASE}/companies/offer-template/sample`
          : `${API_BASE}/companies/joining-template/sample`;
      const res = await fetch(ep, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-company-id': activeCompanyId,
        },
      });
      if (!res.ok) throw new Error('Failed to download starter template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `starter_${templateModalKind}_template.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message || 'Error downloading sample template');
    }
  };

  const handlePreviewActiveFormat = async (kindOverride = null) => {
    if (!activeCompany?.id) return;
    const kind = kindOverride || templateModalKind;
    try {
      const { accessToken, activeCompanyId, activeOrganizationId } = getStoredTokens();
      const res = await fetch(`${API_BASE}/companies/${activeCompany.id}/${kind}-template/preview`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-company-id': activeCompanyId,
          'x-organization-id': activeOrganizationId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate template preview');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}_format_preview.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message || 'Error downloading preview');
    }
  };

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      alert('Please upload a valid Microsoft Word (.docx) file');
      return;
    }

    try {
      setUploadingTemplate(true);
      setTemplateStatusMsg('');
      const { accessToken, activeCompanyId, activeOrganizationId } = getStoredTokens();
      const formData = new FormData();
      formData.append('template', file);

      const res = await fetch(
        `${API_BASE}/companies/${activeCompany?.id}/${templateModalKind}-template`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'x-company-id': activeCompanyId,
            'x-organization-id': activeOrganizationId,
          },
          body: formData,
        }
      );

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to upload template');

      setTemplateStatusMsg(`Custom template "${file.name}" uploaded successfully!`);
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to upload template');
    } finally {
      setUploadingTemplate(false);
      e.target.value = '';
    }
  };

  const handleRevertTemplate = async () => {
    if (!window.confirm('Revert to system default Word template?')) return;
    try {
      setUploadingTemplate(true);
      await apiRequest(`/companies/${activeCompany?.id}/${templateModalKind}-template`, {
        method: 'DELETE',
      });
      setTemplateStatusMsg('Reverted to system default format');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to revert template');
    } finally {
      setUploadingTemplate(false);
    }
  };

  // Document Downloads (PDF & Word)
  const handleDownloadFile = async (kind, id, filename, fileExt) => {
    try {
      const { accessToken, activeCompanyId, activeOrganizationId } = getStoredTokens();
      const endpoint =
        kind === 'offer'
          ? `${API_BASE}/hr-letters/offers/${id}/${fileExt}`
          : `${API_BASE}/hr-letters/joining-letters/${id}/${fileExt}`;
      const res = await fetch(endpoint, {
        headers: {
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...(activeCompanyId ? { 'x-company-id': activeCompanyId } : {}),
          ...(activeOrganizationId ? { 'x-organization-id': activeOrganizationId } : {}),
        },
      });
      if (!res.ok) throw new Error(`Failed to download ${fileExt.toUpperCase()}`);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.${fileExt}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  };

  // Offer lifecycle actions
  const handleSendOffer = async (id) => {
    try {
      await apiRequest(`/hr-letters/offers/${id}/send`, { method: 'POST' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectOffer = async (id) => {
    const reason = window.prompt('Optional rejection reason:');
    if (reason === null) return;
    try {
      await apiRequest(`/hr-letters/offers/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancelOffer = async (id) => {
    if (!window.confirm('Cancel this offer letter?')) return;
    try {
      await apiRequest(`/hr-letters/offers/${id}/cancel`, { method: 'POST' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAcceptOfferSubmit = async (e) => {
    e.preventDefault();
    if (!acceptTarget) return;
    try {
      setAccepting(true);
      const res = await apiRequest(`/hr-letters/offers/${acceptTarget.id}/accept`, {
        method: 'POST',
        body: JSON.stringify({
          defaultPassword: customDefaultPassword.trim() || undefined,
        }),
      });
      setAcceptTarget(null);
      setAcceptedResult(res.data);
      setViewMode('LIST');
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setAccepting(false);
    }
  };

  const handleCopyAcceptanceLink = async (offer) => {
    const url = `${window.location.origin}/offer-acceptance/${offer.acceptanceToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(offer.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt('Copy this candidate acceptance link:', url);
    }
  };

  const handleJoiningAction = async (id, action) => {
    try {
      await apiRequest(`/hr-letters/joining-letters/${id}/${action}`, { method: 'POST' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Canvas Page Header & Footer (uses active uploaded Word letterhead if available!)
  const currentEditorTemplate = editorKind === 'OFFER' ? offerTemplateInfo : joiningTemplateInfo;

  const renderPageHeader = () => (
    <div className="border-b border-slate-200 pb-4 mb-4">
      {currentEditorTemplate.hasCustom && currentEditorTemplate.headerImage ? (
        <div className="w-full rounded-sm overflow-hidden bg-white">
          <img
            src={currentEditorTemplate.headerImage}
            alt="Company Uploaded Letterhead Header"
            className="w-full h-auto object-contain block max-h-[140px]"
          />
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {activeCompany?.companyName || 'Company Name'}
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
              {[
                activeCompany?.addressLine,
                activeCompany?.city,
                activeCompany?.state,
                activeCompany?.postalCode,
              ]
                .filter(Boolean)
                .join(', ') || 'Company Address'}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-slate-600 font-medium pt-0.5">
              {activeCompany?.phone && <span><strong>Phone:</strong> {activeCompany.phone}</span>}
              {activeCompany?.email && <span><strong>Email:</strong> {activeCompany.email}</span>}
            </div>
          </div>
          <div className="text-right">
            <span
              className={`text-xs font-bold uppercase tracking-widest ${
                editorKind === 'OFFER' ? 'text-blue-700' : 'text-emerald-700'
              }`}
            >
              {editorKind === 'OFFER' ? 'Offer of Employment' : 'Appointment & Joining Letter'}
            </span>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
              Format: {form.formatType}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  const renderPageFooter = (pageNumber) => (
    <div className="pt-4 border-t border-slate-200 mt-6 space-y-2">
      {currentEditorTemplate.hasCustom && currentEditorTemplate.footerImage ? (
        <div className="w-full rounded-sm overflow-hidden bg-white">
          <img
            src={currentEditorTemplate.footerImage}
            alt="Company Uploaded Letterhead Footer"
            className="w-full h-auto object-contain block max-h-[100px]"
          />
        </div>
      ) : (
        <div className="flex justify-between items-center text-[10px] text-slate-400">
          <span>{activeCompany?.companyName || 'Company'}</span>
          <span>
            {activeCompany?.email || ''} {activeCompany?.phone ? `| ${activeCompany.phone}` : ''}
          </span>
        </div>
      )}
      <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1">
        <span>{form.refNo ? `Ref: ${form.refNo}` : ''}</span>
        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 ml-auto">
          Page {pageNumber} of {totalPages}
        </span>
      </div>
    </div>
  );

  const renderSectionCard = (pageKey, sec) => (
    <div
      key={sec.id}
      className="space-y-1.5 p-3 rounded-lg border border-slate-200 bg-white/70 hover:border-slate-300 transition-colors"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <div className="flex items-center gap-1.5 flex-1">
          <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={sec.header}
            onChange={(e) => handleUpdateSection(pageKey, sec.id, 'header', e.target.value)}
            placeholder="Section Header..."
            className="font-bold text-xs text-slate-900 bg-transparent hover:bg-slate-50 focus:bg-white border-b border-dashed border-slate-300 hover:border-blue-400 focus:border-blue-600 px-1.5 py-0.5 w-full max-w-md focus:outline-none transition-colors"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleMoveSectionToNextPage(pageKey, sec.id)}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 px-1.5 py-0.5 rounded hover:bg-indigo-50 transition-colors"
            title="Move this text box to the next A4 page"
          >
            <ArrowRightCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Next Page</span>
          </button>
          <button
            type="button"
            onClick={() => handleRemoveSection(pageKey, sec.id)}
            className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors"
            title="Remove this text box section"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <textarea
        value={sec.content}
        onChange={(e) => handleUpdateSection(pageKey, sec.id, 'content', e.target.value)}
        rows={4}
        placeholder="Type section details here..."
        className="w-full text-xs leading-relaxed font-sans text-slate-800 p-2.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
      />
    </div>
  );

  const renderAdditionalPageCard = (page, pageNumber) => (
    <div
      key={page.id}
      id={`hr-page-${page.id}`}
      className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
    >
      <div
        ref={(el) => {
          pageBodyRefs.current[page.id] = el;
        }}
        className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
      >
        {renderPageHeader()}

        <div className="flex justify-between items-center border-b border-slate-300 pb-2 gap-2">
          <div className="w-full mr-2">
            <label className="text-[10px] font-bold uppercase text-indigo-700 block mb-0.5">
              Page {pageNumber} Title / Header:
            </label>
            <input
              type="text"
              value={page.title}
              onChange={(e) => handlePageChange(page.id, 'title', e.target.value)}
              placeholder="Enter page header or title..."
              className="w-full font-bold text-sm text-slate-900 border border-slate-300 rounded px-2.5 py-1 focus:outline-blue-500 bg-indigo-50/30"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAddSectionToAdditionalPage(page.id)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded border border-blue-200 flex-shrink-0 transition-colors"
            title="Add text box (creates next page automatically if A4 page is full)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Text Box</span>
          </button>
          <button
            type="button"
            onClick={() => handleRemovePage(page.id)}
            className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded border border-red-200 text-xs font-semibold flex-shrink-0 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Page</span>
          </button>
        </div>

        {Array.isArray(page.sections) && page.sections.length > 0 && (
          <div className="space-y-3">
            {page.sections.map((sec) => (
              <div
                key={sec.id}
                className="space-y-1.5 p-3 rounded-lg border border-slate-200 bg-white/70 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center gap-1.5 flex-1">
                    <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={sec.header}
                      onChange={(e) => handleUpdateAdditionalPageSection(page.id, sec.id, 'header', e.target.value)}
                      placeholder="Section Header..."
                      className="font-bold text-xs text-slate-900 bg-transparent hover:bg-slate-50 focus:bg-white border-b border-dashed border-slate-300 hover:border-blue-400 focus:border-blue-600 px-1.5 py-0.5 w-full max-w-md focus:outline-none transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAdditionalPageSection(page.id, sec.id)}
                    className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors"
                    title="Remove this text box"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  value={sec.content}
                  onChange={(e) => handleUpdateAdditionalPageSection(page.id, sec.id, 'content', e.target.value)}
                  rows={4}
                  placeholder="Type section details here..."
                  className="w-full text-xs leading-relaxed font-sans text-slate-800 p-2.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
              </div>
            ))}
          </div>
        )}

        {(page.content || !Array.isArray(page.sections) || page.sections.length === 0) && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
              Page Notes / Content:
            </label>
            <textarea
              value={page.content}
              onChange={(e) => handlePageChange(page.id, 'content', e.target.value)}
              rows={Array.isArray(page.sections) && page.sections.length > 0 ? 5 : 18}
              placeholder="Add annexure details, NDA, equipment policy, or job description here..."
              className="w-full text-xs leading-relaxed font-sans text-slate-800 p-3 bg-slate-50/50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {renderPageFooter(pageNumber)}
    </div>
  );

  // =========================================================================
  // VIEW: INTERACTIVE A4 DOCUMENT CANVAS EDITOR (LIKE QUOTATIONS.JSX)
  // =========================================================================
  if (viewMode === 'DOCUMENT_EDITOR') {
    const editorFormats = editorKind === 'OFFER' ? OFFER_FORMATS : JOINING_FORMATS;
    const isOfferEditor = editorKind === 'OFFER';
    const afterPage1 = (form.additionalPages || []).filter((p) => p.placement === 'AFTER_PAGE_1');
    const endPages = (form.additionalPages || []).filter((p) => !p.placement || p.placement === 'END');
    const page1Num = 1;
    const page2Num = 2 + afterPage1.length;

    return (
      <div className="space-y-4">
        {/* Sticky Floating Top Ribbon */}
        <div className="sticky top-2 z-40 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setViewMode('LIST');
                loadData();
              }}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium text-xs px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">
                {editingId
                  ? `Editing ${editingRefNumber}`
                  : isOfferEditor
                    ? 'New Offer Letter'
                    : 'New Joining Letter'}
              </span>

              {/* Multi-Format Switcher */}
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                {editorFormats.map((fmt) => (
                  <button
                    key={fmt.key}
                    type="button"
                    onClick={() => handleSwitchFormatInEditor(fmt.key)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                      form.formatType === fmt.key
                        ? isOfferEditor
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fmt.badge}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleFormat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Load Sample (Demo)</span>
            </button>

            <button
              type="button"
              onClick={handleAddPage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-slate-700" />
              <span>Add Page</span>
              <span className="text-[10px] bg-slate-300 text-slate-800 font-mono px-1.5 py-0.2 rounded-full font-bold">
                {totalPages}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openTemplateModal(isOfferEditor ? 'offer' : 'joining')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border shadow-2xs transition-colors ${
                currentEditorTemplate.hasCustom
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              {currentEditorTemplate.hasCustom ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono max-w-[120px] truncate">{currentEditorTemplate.name}</span>
                  <span className="text-[10px] text-blue-600 font-bold">Change</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-blue-600" />
                  <span>Format Settings</span>
                </>
              )}
            </button>

            {editingId && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadFile(
                      isOfferEditor ? 'offer' : 'joining',
                      editingId,
                      editingRefNumber || 'Letter',
                      'docx'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold border border-blue-200 shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Word</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadFile(
                      isOfferEditor ? 'offer' : 'joining',
                      editingId,
                      editingRefNumber || 'Letter',
                      'pdf'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold border border-slate-200 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
              </>
            )}

            {editingId && isOfferEditor && ['DRAFT', 'SENT'].includes(editingStatus) && (
              <button
                type="button"
                onClick={() => {
                  setAcceptTarget({
                    id: editingId,
                    offerNumber: editingRefNumber,
                    candidateName: form.candidateName,
                    candidateEmail: form.candidateEmail,
                  });
                  setCustomDefaultPassword('Welcome@123');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Accept &amp; Create Employee</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveDocument}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Letter' : 'Save Letter'}</span>
            </button>
          </div>
        </div>

        {/* Page Jump Bar */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-600 uppercase text-[10px]">Document Sheets:</span>
            <a
              href="#hr-page-1"
              className="px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-blue-50 font-medium text-slate-700"
            >
              Page {page1Num}: Letter &amp; Terms
            </a>
            {afterPage1.map((p, idx) => (
              <a
                key={p.id}
                href={`#hr-page-${p.id}`}
                className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded hover:bg-indigo-100 font-medium truncate max-w-[150px]"
              >
                Page {page1Num + 1 + idx}: {p.title || 'Letter Cont.'}
              </a>
            ))}
            <a
              href="#hr-page-2"
              className="px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-blue-50 font-medium text-slate-700"
            >
              Page {page2Num}: Compensation &amp; Signoff
            </a>
            {endPages.map((p, idx) => (
              <a
                key={p.id}
                href={`#hr-page-${p.id}`}
                className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded hover:bg-indigo-100 font-medium truncate max-w-[150px]"
              >
                Page {page2Num + 1 + idx}: {p.title || 'Annexure'}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleAddPage('END')}
            className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1 flex-shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>Add More Pages</span>
          </button>
        </div>

        {pageNotice && (
          <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 px-3.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between">
            <span>{pageNotice}</span>
            <button type="button" onClick={() => setPageNotice('')} className="text-indigo-500 hover:text-indigo-800">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* STACKED A4 DOCUMENT CANVAS (FIXED A4 HEIGHT PER SHEET) */}
        <div className="bg-slate-300/80 p-4 sm:p-8 rounded-2xl flex flex-col items-center gap-8 overflow-x-auto min-h-[900px]">
          {/* ==================== PAGE 1 ==================== */}
          <div
            id="hr-page-1"
            className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
          >
            <div
              ref={(el) => {
                pageBodyRefs.current['page1'] = el;
              }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
            >
              {renderPageHeader()}

              {/* Ref No & Date */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <label className="text-xs font-bold text-slate-700 uppercase whitespace-nowrap">
                    Ref. No.:
                  </label>
                  <input
                    type="text"
                    value={form.refNo}
                    onChange={(e) => setForm({ ...form, refNo: e.target.value })}
                    placeholder={editingRefNumber || 'Auto-assigned (OFF-0001 / JNL-0001)'}
                    className="font-mono font-bold text-slate-900 text-xs px-2 py-1 bg-slate-50 border border-slate-300 rounded w-full sm:w-72 focus:outline-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <label className="text-xs font-bold text-slate-700 uppercase whitespace-nowrap">
                    Date:
                  </label>
                  <input
                    type="date"
                    value={isOfferEditor ? form.offerDate : form.joiningDate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [isOfferEditor ? 'offerDate' : 'joiningDate']: e.target.value,
                      })
                    }
                    className="font-semibold text-slate-900 text-xs px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:outline-blue-500"
                  />
                </div>
              </div>

              {/* Candidate / Employee Details Block */}
              <div className="space-y-2.5 bg-slate-50/70 p-3.5 rounded-lg border border-slate-200">
                {isOfferEditor ? (
                  <>
                    <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                      To (Candidate Details):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={form.candidateName}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            candidateName: e.target.value,
                            salutation: `Dear ${e.target.value || 'Candidate'},`,
                          })
                        }
                        placeholder="Candidate Full Name *"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded font-semibold"
                      />
                      <input
                        type="email"
                        value={form.candidateEmail}
                        onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })}
                        placeholder="Candidate Email *"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                      />
                      <input
                        type="tel"
                        value={form.candidatePhone}
                        onChange={(e) => setForm({ ...form, candidatePhone: e.target.value })}
                        placeholder="Phone Number"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <input
                      type="text"
                      value={form.candidateAddress}
                      onChange={(e) => setForm({ ...form, candidateAddress: e.target.value })}
                      placeholder="Candidate Residential Address"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    />
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                        Employee Details:
                      </span>
                      {!editingId && (
                        <select
                          value={form.employeeUserId}
                          onChange={(e) => {
                            const emp = employees.find((m) => m.userId === e.target.value);
                            setForm({
                              ...form,
                              employeeUserId: e.target.value,
                              candidateName: emp?.user?.name || '',
                              candidateEmail: emp?.user?.email || '',
                              employeeCode: emp?.employeeCode || '',
                              designation: emp?.designation || form.designation,
                              salutation: `Dear ${emp?.user?.name || 'Employee'},`,
                            });
                          }}
                          className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1 font-medium text-slate-700"
                        >
                          <option value="">-- Choose Existing Employee * --</option>
                          {employees.map((m) => (
                            <option key={m.userId} value={m.userId}>
                              {m.user?.name} ({m.employeeCode || m.user?.email})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="px-2.5 py-1.5 bg-white border border-slate-200 rounded">
                        <span className="text-slate-400">Name: </span>
                        <span className="font-semibold">{form.candidateName || 'Select employee'}</span>
                      </div>
                      <div className="px-2.5 py-1.5 bg-white border border-slate-200 rounded">
                        <span className="text-slate-400">Email: </span>
                        <span>{form.candidateEmail || '—'}</span>
                      </div>
                      <div className="px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono">
                        <span className="text-slate-400 font-sans">Code: </span>
                        <span className="font-semibold">{form.employeeCode || '—'}</span>
                      </div>
                    </div>
                  </>
                )}

                {/* Structured Employment Metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                      Designation *
                    </label>
                    <input
                      type="text"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                      placeholder="e.g. Software Engineer"
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                      Department
                    </label>
                    <select
                      value={form.departmentId}
                      onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    >
                      <option value="">General</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.departmentName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                      Joining Date *
                    </label>
                    <input
                      type="date"
                      value={form.joiningDate}
                      onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                      Work Location
                    </label>
                    <input
                      type="text"
                      value={form.workLocation}
                      onChange={(e) => setForm({ ...form, workLocation: e.target.value })}
                      placeholder="Head Office"
                      className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    />
                  </div>
                </div>

                {isOfferEditor ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Employment Type
                      </label>
                      <select
                        value={form.employmentType}
                        onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value="FULL_TIME">Full Time</option>
                        <option value="PART_TIME">Part Time</option>
                        <option value="CONTRACT">Contract</option>
                        <option value="INTERN">Intern</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Employee Code
                      </label>
                      <input
                        type="text"
                        value={form.employeeCode}
                        onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                        placeholder="Auto EMP-0001"
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Offer Expiry Date
                      </label>
                      <input
                        type="date"
                        value={form.expiryDate}
                        onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Role on Acceptance
                      </label>
                      <select
                        value={form.roleIds[0] || ''}
                        onChange={(e) =>
                          setForm({ ...form, roleIds: e.target.value ? [e.target.value] : [] })
                        }
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value="">Default (No Role)</option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Reporting Manager
                      </label>
                      <input
                        type="text"
                        value={form.reportingManager}
                        onChange={(e) => setForm({ ...form, reportingManager: e.target.value })}
                        placeholder="Assigned Manager"
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">
                        Probation Period (Months)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="36"
                        value={form.probationMonths}
                        onChange={(e) => setForm({ ...form, probationMonths: e.target.value })}
                        className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                  Subject: *
                </label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full text-xs font-bold text-slate-900 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Salutation & Opening */}
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={form.salutation}
                  onChange={(e) => setForm({ ...form, salutation: e.target.value })}
                  className="font-bold text-xs text-slate-900 bg-transparent border-b border-dashed border-slate-300 pb-0.5 w-56 focus:outline-none"
                />
                <textarea
                  value={form.openingText}
                  onChange={(e) => setForm({ ...form, openingText: e.target.value })}
                  rows={3}
                  className="w-full text-xs leading-relaxed text-slate-700 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Text Box Sections on Page 1 */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Page 1 Content Sections &amp; Text Boxes:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddSection('page1')}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded border border-blue-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Text Box</span>
                  </button>
                </div>
                {form.page1Sections.map((sec) => renderSectionCard('page1', sec))}
              </div>
            </div>

            {renderPageFooter(page1Num)}
          </div>

          {/* Continuation Pages after Page 1 */}
          {afterPage1.map((page, idx) => renderAdditionalPageCard(page, page1Num + 1 + idx))}

          {/* ==================== COMPENSATION BREAKUP & SIGNOFF ==================== */}
          <div
            id="hr-page-2"
            className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
          >
            <div
              ref={(el) => {
                pageBodyRefs.current['page2'] = el;
              }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
            >
              {renderPageHeader()}

              <div className="flex justify-between items-center border-b border-slate-300 pb-2">
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-900">
                  Compensation Structure (CTC Breakup):
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  {form.compensationItems.length} component{form.compensationItems.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="border border-slate-300 rounded overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold uppercase text-[10px]">
                      <th className="p-2 w-10 text-center border-r border-slate-300">#</th>
                      <th className="p-2 border-r border-slate-300">Salary / Benefit Component</th>
                      <th className="p-2 w-32 text-right border-r border-slate-300">Monthly (₹)</th>
                      <th className="p-2 w-36 text-right border-r border-slate-300">Annual (₹)</th>
                      <th className="p-1 w-8 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {form.compensationItems.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="p-2 text-center font-bold text-slate-500 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={it.component}
                            onChange={(e) => handleCompChange(idx, 'component', e.target.value)}
                            placeholder="Component name (e.g. Basic Salary)"
                            className="w-full p-1 text-xs text-slate-800 border border-transparent hover:border-slate-300 focus:border-blue-500 rounded focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={it.monthlyAmount}
                            onChange={(e) => handleCompChange(idx, 'monthlyAmount', e.target.value)}
                            className="w-full p-1 text-right font-mono font-semibold text-slate-900 border border-slate-200 rounded focus:outline-none"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={it.annualAmount}
                            onChange={(e) => handleCompChange(idx, 'annualAmount', e.target.value)}
                            className="w-full p-1 text-right font-mono font-bold text-slate-900 border border-slate-200 rounded focus:outline-none"
                          />
                        </td>
                        <td className="p-1 text-center">
                          {form.compensationItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCompRow(idx)}
                              className="text-slate-400 hover:text-red-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleAddCompRow}
                className="w-full py-2 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg text-slate-600 hover:text-blue-600 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 bg-slate-50/50"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Compensation Component</span>
              </button>

              {/* CTC Summary */}
              <div className="border border-slate-300 rounded overflow-hidden">
                <table className="w-full text-xs">
                  <tbody>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <td className="p-2.5 font-bold text-slate-700 text-right">Total Monthly Gross:</td>
                      <td className="p-2.5 w-44 font-mono font-bold text-slate-900 text-right">
                        ₹{computedMonthlyCtc.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-slate-100 font-extrabold text-sm">
                      <td className="p-3 text-slate-900 text-right uppercase">Total Annual CTC:</td>
                      <td className="p-3 w-44 font-mono text-blue-700 text-right text-base">
                        ₹{computedAnnualCtc.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-50/90 border border-slate-300 rounded-lg p-3 space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                    Annual CTC in Words:
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, amountInWords: numberToIndianWords(computedAnnualCtc) })
                    }
                    className="text-[10px] text-blue-700 hover:underline font-semibold"
                  >
                    Auto-Convert CTC to Words
                  </button>
                </div>
                <input
                  type="text"
                  value={
                    form.amountInWords ||
                    (computedAnnualCtc > 0 ? numberToIndianWords(computedAnnualCtc) : '')
                  }
                  onChange={(e) => setForm({ ...form, amountInWords: e.target.value })}
                  placeholder="Enter annual CTC in words..."
                  className="w-full text-xs font-serif font-bold text-slate-900 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Text Box Sections on Page 2 */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Page 2 Terms &amp; Policy Text Boxes:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddSection('page2')}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded border border-blue-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Text Box</span>
                  </button>
                </div>
                {form.page2Sections.map((sec) => renderSectionCard('page2', sec))}
              </div>

              {/* Closing & Signatory */}
              <div className="pt-2">
                <input
                  type="text"
                  value={form.closingText}
                  onChange={(e) => setForm({ ...form, closingText: e.target.value })}
                  className="w-full text-xs font-medium italic text-slate-700 bg-transparent border-b border-dashed border-slate-300 pb-1 focus:outline-none"
                />
              </div>

              <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <input
                    type="text"
                    value={form.signatoryCompany}
                    onChange={(e) => setForm({ ...form, signatoryCompany: e.target.value })}
                    className="w-full font-bold text-xs text-slate-900 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                  />
                  <div className="pt-8 space-y-1">
                    <input
                      type="text"
                      value={form.signatoryName}
                      onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                      placeholder="Signatory Name..."
                      className="w-full font-bold text-xs text-slate-900 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.signatoryDesignation}
                      onChange={(e) => setForm({ ...form, signatoryDesignation: e.target.value })}
                      placeholder="Designation..."
                      className="w-full font-medium text-[11px] text-slate-600 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-8 text-xs text-slate-500 text-right self-end">
                  <p>
                    {isOfferEditor
                      ? 'Candidate Acceptance (Signature & Date)'
                      : 'Employee Acknowledgement (Signature & Date)'}
                  </p>
                  <div className="border-b border-slate-300 w-48 ml-auto" />
                </div>
              </div>
            </div>

            {renderPageFooter(page2Num)}
          </div>

          {/* ==================== ADDITIONAL PAGES (ANNEXURES / END) ==================== */}
          {endPages.map((page, idx) => renderAdditionalPageCard(page, page2Num + 1 + idx))}

          {/* Add Another Page Bottom Action Card */}
          <div className="w-full max-w-4xl bg-white/90 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 text-center space-y-2 transition-all">
            <h4 className="text-sm font-bold text-slate-800">Need to add another page?</h4>
            <p className="text-xs text-slate-500">
              Add unlimited pages. Each page keeps a fixed A4 size with your letterhead header, editable text boxes, and dynamic page numbering.
            </p>
            <button
              type="button"
              onClick={() => handleAddPage('END')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Page (Page {totalPages + 1})</span>
            </button>
          </div>
        </div>

        {/* Floating Bottom Action Bar */}
        <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <button
            type="button"
            onClick={() => {
              setViewMode('LIST');
              loadData();
            }}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold"
          >
            Cancel / Back to List
          </button>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-medium">
              Annual CTC:{' '}
              <strong className="text-blue-700 font-mono font-bold">
                ₹{computedAnnualCtc.toLocaleString('en-IN')}
              </strong>{' '}
              ({totalPages} Pages)
            </span>
            <button
              type="button"
              onClick={handleSaveDocument}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Letter' : 'Save Letter'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: LIST OF OFFER & JOINING LETTERS
  // =========================================================================
  const currentTemplateInfo = activeTab === 'offers' ? offerTemplateInfo : joiningTemplateInfo;
  const currentTemplateKind = activeTab === 'offers' ? 'offer' : 'joining';

  const filteredOffers = offers.filter((o) => {
    if (formatFilter === 'ALL') return true;
    return (o.formatType || 'STANDARD') === formatFilter;
  });

  const filteredJoining = joiningLetters.filter((j) => {
    if (formatFilter === 'ALL') return true;
    return (j.formatType || 'STANDARD') === formatFilter;
  });

  const pendingOffersCount = offers.filter((o) => ['DRAFT', 'SENT'].includes(o.status)).length;
  const acceptedOffersCount = offers.filter((o) => o.status === 'ACCEPTED').length;
  const issuedJoiningCount = joiningLetters.filter((j) =>
    ['ISSUED', 'ACKNOWLEDGED'].includes(j.status)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header (mirrors Quotations.jsx header with Template pill + Preview + New button) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Offer &amp; Joining Letters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create multi-format Offer &amp; Joining Letters in your company&apos;s Word format, and auto-create employees with a default login password when accepted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentTemplateInfo.hasCustom ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => openTemplateModal(currentTemplateKind)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold shadow-xs transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-normal text-emerald-700">Template:</span>
                <span className="font-mono text-emerald-950 max-w-[140px] truncate">
                  {currentTemplateInfo.name}
                </span>
                <span className="text-[10px] text-blue-600 font-bold ml-1 hover:underline">
                  Change
                </span>
              </button>
              <button
                type="button"
                onClick={() => handlePreviewActiveFormat(currentTemplateKind)}
                className="inline-flex items-center gap-1 px-2.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-300 text-xs font-semibold shadow-xs transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preview (.docx)</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => openTemplateModal(currentTemplateKind)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 shadow-sm transition-colors"
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Word (.docx) Template</span>
            </button>
          )}

          {activeTab === 'offers' ? (
            <button
              onClick={() => handleOpenCreateModal('OFFER')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Offer Letter</span>
            </button>
          ) : (
            <button
              onClick={() => handleOpenCreateModal('JOINING')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Joining Letter</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Offers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{offers.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-blue-600 uppercase">Awaiting Acceptance</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{pendingOffersCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase">Accepted &amp; Onboarded</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{acceptedOffersCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-indigo-600 uppercase">Joining Letters Issued</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{issuedJoiningCount}</p>
        </div>
      </div>

      {/* Tabs, Format Filters & Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setActiveTab('offers');
                setStatusFilter('');
                setFormatFilter('ALL');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'offers'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Offer Letters ({offers.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('joining');
                setStatusFilter('');
                setFormatFilter('ALL');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'joining'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Joining Letters ({joiningLetters.length})</span>
            </button>

            <div className="h-4 w-px bg-slate-300 mx-1 hidden sm:block" />

            {/* Format filter pills */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFormatFilter('ALL')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                  formatFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                All Formats
              </button>
              {(activeTab === 'offers' ? OFFER_FORMATS : JOINING_FORMATS).map((fmt) => (
                <button
                  key={fmt.key}
                  onClick={() => setFormatFilter(fmt.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                    formatFilter === fmt.key
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {fmt.badge}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, ref..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-44 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">All Statuses</option>
              {activeTab === 'offers' ? (
                <>
                  <option value="DRAFT">Draft</option>
                  <option value="SENT">Sent</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="CANCELLED">Cancelled</option>
                </>
              ) : (
                <>
                  <option value="DRAFT">Draft</option>
                  <option value="ISSUED">Issued</option>
                  <option value="ACKNOWLEDGED">Acknowledged</option>
                </>
              )}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading letters...</div>
        ) : activeTab === 'offers' ? (
          filteredOffers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No offer letters found. Click &quot;New Offer Letter&quot; to choose a format and open the document editor.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Offer #</th>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Role &amp; Dept</th>
                    <th className="px-4 py-3">Annual CTC</th>
                    <th className="px-4 py-3">Joining Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOffers.map((offer) => {
                    const isOpen = ['DRAFT', 'SENT'].includes(offer.status);
                    const fmtObj =
                      OFFER_FORMATS.find((f) => f.key === (offer.formatType || 'STANDARD')) ||
                      OFFER_FORMATS[0];
                    return (
                      <tr key={offer.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${fmtObj.badgeClass}`}
                          >
                            {fmtObj.badge}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                          <div>{offer.offerNumber}</div>
                          {offer.employeeCode && (
                            <span className="text-[10px] font-normal text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                              {offer.employeeCode}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{offer.candidateName}</p>
                          <p className="text-[11px] text-slate-500">{offer.candidateEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800">{offer.designation}</p>
                          <p className="text-[11px] text-slate-500">
                            {offer.department?.departmentName || 'General'}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-semibold font-mono text-slate-800">
                          {formatRupees(offer.salaryCtc)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(offer.joiningDate)}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              OFFER_STATUS_STYLES[offer.status] || OFFER_STATUS_STYLES.DRAFT
                            }`}
                          >
                            {offer.status}
                          </span>
                          {offer.joiningLetter && (
                            <div className="text-[10px] text-indigo-600 font-medium mt-1">
                              Joining: {offer.joiningLetter.letterNumber}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1 flex-wrap">
                            {isOpen && (
                              <>
                                <button
                                  onClick={() => handleCopyAcceptanceLink(offer)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200"
                                  title="Copy candidate acceptance link"
                                >
                                  {copiedId === offer.id ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Link</span>
                                    </>
                                  )}
                                </button>
                                <a
                                  href={`/offer-acceptance/${offer.acceptanceToken}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded border border-slate-200"
                                  title="Open public offer acceptance page"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </>
                            )}
                            {offer.status === 'DRAFT' && (
                              <button
                                onClick={() => handleSendOffer(offer.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                              >
                                <Send className="w-3 h-3" />
                                <span>Send</span>
                              </button>
                            )}
                            {isOpen && (
                              <>
                                <button
                                  onClick={() => {
                                    setAcceptTarget(offer);
                                    setCustomDefaultPassword('Welcome@123');
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  onClick={() => handleOpenEdit('OFFER', offer)}
                                  className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-200"
                                  title="Edit in Document Canvas"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleRejectOffer(offer.id)}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded border border-rose-200"
                                  title="Reject"
                                >
                                  <XCircle className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleCancelOffer(offer.id)}
                                  className="p-1.5 text-slate-500 hover:bg-slate-100 rounded border border-slate-200"
                                  title="Cancel"
                                >
                                  <Ban className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() =>
                                handleDownloadFile(
                                  'offer',
                                  offer.id,
                                  offer.offerNumber || 'OfferLetter',
                                  'docx'
                                )
                              }
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded border border-blue-200"
                              title="Download Word (.docx)"
                            >
                              <FileText className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() =>
                                handleDownloadFile(
                                  'offer',
                                  offer.id,
                                  offer.offerNumber || 'OfferLetter',
                                  'pdf'
                                )
                              }
                              className="p-1.5 text-indigo-700 hover:bg-indigo-50 rounded border border-indigo-200"
                              title="Download PDF"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredJoining.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No joining letters found. Accept an offer letter or click &quot;New Joining Letter&quot;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Letter #</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Role &amp; Dept</th>
                  <th className="px-4 py-3">Joining Date</th>
                  <th className="px-4 py-3">Annual CTC</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJoining.map((letter) => {
                  const fmtObj =
                    JOINING_FORMATS.find((f) => f.key === (letter.formatType || 'STANDARD')) ||
                    JOINING_FORMATS[0];
                  return (
                    <tr key={letter.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${fmtObj.badgeClass}`}
                        >
                          {fmtObj.badge}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                        <div>{letter.letterNumber}</div>
                        {letter.offerLetter?.offerNumber && (
                          <span className="text-[10px] font-normal text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                            From {letter.offerLetter.offerNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {letter.employeeName}{' '}
                          <span className="text-[10px] font-mono text-slate-500">
                            ({letter.employeeCode})
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">{letter.employeeEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{letter.designation}</p>
                        <p className="text-[11px] text-slate-500">
                          {letter.department?.departmentName || 'General'} • Probation:{' '}
                          {letter.probationMonths}m
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(letter.joiningDate)}</td>
                      <td className="px-4 py-3 font-semibold font-mono text-slate-800">
                        {formatRupees(letter.salaryCtc)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            JOINING_STATUS_STYLES[letter.status] || JOINING_STATUS_STYLES.DRAFT
                          }`}
                        >
                          {letter.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {letter.status === 'DRAFT' && (
                            <button
                              onClick={() => handleJoiningAction(letter.id, 'issue')}
                              className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                            >
                              Issue
                            </button>
                          )}
                          {letter.status === 'ISSUED' && (
                            <button
                              onClick={() => handleJoiningAction(letter.id, 'acknowledge')}
                              className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200"
                            >
                              Acknowledge
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenEdit('JOINING', letter)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded border border-slate-200"
                            title="Edit in Document Canvas"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() =>
                              handleDownloadFile(
                                'joining',
                                letter.id,
                                letter.letterNumber || 'JoiningLetter',
                                'docx'
                              )
                            }
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded border border-blue-200"
                            title="Download Word (.docx)"
                          >
                            <FileText className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() =>
                              handleDownloadFile(
                                'joining',
                                letter.id,
                                letter.letterNumber || 'JoiningLetter',
                                'pdf'
                              )
                            }
                            className="p-1.5 text-indigo-700 hover:bg-indigo-50 rounded border border-indigo-200"
                            title="Download PDF"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: CHOOSE LETTER FORMAT (MIRRORS QUOTATIONS.JSX TYPE MODAL)           */}
      {/* ========================================================================= */}
      {showFormatModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileSignature className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  {formatModalKind === 'OFFER'
                    ? 'Select Offer Letter Format'
                    : 'Select Joining Letter Format'}
                </h3>
              </div>
              <button
                onClick={() => setShowFormatModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Choose a default format to open the interactive multi-page document canvas. Every format uses your company&apos;s uploaded Word letterhead and supports custom text boxes, compensation tables, and additional pages.
            </p>

            <div className="grid grid-cols-1 gap-3">
              {(formatModalKind === 'OFFER' ? OFFER_FORMATS : JOINING_FORMATS).map((fmt) => (
                <button
                  key={fmt.key}
                  type="button"
                  onClick={() => handleStartWithFormat(formatModalKind, fmt.key)}
                  className={`p-4 rounded-xl border-2 border-slate-200 ${fmt.borderHover} transition-all text-left flex items-start gap-3.5 group`}
                >
                  <div className={`p-2.5 rounded-lg transition-colors ${fmt.iconBg}`}>
                    {fmt.key === 'CONTRACT' ? (
                      <Award className="w-5 h-5" />
                    ) : fmt.key === 'INTERNSHIP' || fmt.key === 'EXECUTIVE' ? (
                      <Briefcase className="w-5 h-5" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{fmt.title}</span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${fmt.badgeClass}`}
                      >
                        {fmt.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-normal">{fmt.description}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowFormatModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: COMPANY WORD (.DOCX) TEMPLATE FORMAT SETTINGS                       */}
      {/* ========================================================================= */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  Company {templateModalKind === 'offer' ? 'Offer Letter' : 'Joining Letter'} Word (.docx) Format
                </h3>
              </div>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {templateStatusMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{templateStatusMsg}</span>
              </div>
            )}

            <div
              className={`p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                activeTemplateInfo.hasCustom
                  ? 'bg-emerald-50/70 border-emerald-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800 text-xs">
                    Currently Active Format:
                  </span>
                  {activeTemplateInfo.hasCustom ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold rounded text-[10px]">
                      Company Uploaded Format
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 border border-blue-200 font-bold rounded text-[10px]">
                      System Default Format
                    </span>
                  )}
                </div>
                <p className="text-slate-600 mt-1 font-mono text-[11px]">
                  {activeTemplateInfo.hasCustom
                    ? activeTemplateInfo.name
                    : `starter_${templateModalKind}_template.docx`}
                  {activeTemplateInfo.updatedAt && (
                    <span className="text-slate-400 font-sans ml-2">
                      (Uploaded: {new Date(activeTemplateInfo.updatedAt).toLocaleDateString()})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePreviewActiveFormat()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded border border-slate-300 font-semibold text-xs shadow-2xs"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Preview (.docx)</span>
                </button>
                {activeTemplateInfo.hasCustom && (
                  <button
                    onClick={handleRevertTemplate}
                    disabled={uploadingTemplate}
                    className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded border border-red-200 font-medium transition-colors text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revert</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-lg space-y-3 bg-white">
                <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs">
                  <Download className="w-4 h-4 text-blue-600" />
                  <span>Step 1: Download Starter Template</span>
                </div>
                <p className="text-slate-500 text-[11px] leading-normal">
                  Download the pre-formatted Word template with company letterhead, recipient details, compensation schedule, and signature blocks.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadStarterTemplate}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold text-xs border border-slate-300 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>starter_{templateModalKind}_template.docx</span>
                </button>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-3 bg-white">
                <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Step 2: Upload Company Design</span>
                </div>
                <p className="text-slate-500 text-[11px] leading-normal">
                  Customize with your company&apos;s official letterhead header/footer, colors, and fonts, then upload your `.docx` file here.
                </p>
                <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs transition-colors cursor-pointer shadow-sm">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingTemplate ? 'Uploading...' : 'Choose .docx to Upload'}</span>
                  <input
                    type="file"
                    accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleUploadTemplate}
                    disabled={uploadingTemplate}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ACCEPT OFFER & CREATE EMPLOYEE                                     */}
      {/* ========================================================================= */}
      {acceptTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Accept Offer &amp; Create Employee
                </h3>
                <p className="text-[11px] text-slate-500">
                  {acceptTarget.offerNumber} — {acceptTarget.candidateName}
                </p>
              </div>
            </div>

            <form onSubmit={handleAcceptOfferSubmit} className="space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Accepting this offer will automatically create the employee record for{' '}
                <span className="font-semibold text-slate-900">{acceptTarget.candidateEmail}</span>,
                assign a default first-login password, and issue their Joining Letter.
              </p>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Default First-Login Password
                </label>
                <input
                  type="text"
                  required
                  value={customDefaultPassword}
                  onChange={(e) => setCustomDefaultPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Must be at least 8 characters with 1 uppercase letter and 1 number. The employee will be prompted to change it on first login.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAcceptTarget(null)}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={accepting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50"
                >
                  {accepting ? 'Creating Employee...' : 'Confirm & Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ACCEPTED CREDENTIALS RESULT                                        */}
      {/* ========================================================================= */}
      {acceptedResult && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Employee &amp; Joining Letter Created
                </h3>
                <p className="text-[11px] text-slate-500">
                  Offer {acceptedResult.offer?.offerNumber} accepted
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Employee Name:</span>
                <span className="font-semibold text-slate-900">{acceptedResult.employee?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Employee Code:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {acceptedResult.employee?.employeeCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Joining Letter:</span>
                <span className="font-mono font-semibold text-indigo-700">
                  {acceptedResult.joiningLetter?.letterNumber}
                </span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Login Credentials (First Login)</span>
              </div>
              <p className="text-amber-800">
                Email:{' '}
                <span className="font-mono font-semibold">{acceptedResult.employee?.email}</span>
              </p>
              {acceptedResult.defaultLoginPassword ? (
                <p className="text-amber-800">
                  Default Password:{' '}
                  <span className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">
                    {acceptedResult.defaultLoginPassword}
                  </span>
                </p>
              ) : (
                <p className="text-amber-800">
                  User already had an active account and can sign in with their existing password.
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setAcceptedResult(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
