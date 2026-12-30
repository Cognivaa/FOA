import React, { useState, useEffect, useRef } from 'react';
import { API_BASE, apiRequest, getStoredTokens } from '../api/client';
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRightCircle,
  Download,
  Upload,
  HelpCircle,
  RotateCcw,
  X,
  Edit3,
  ArrowLeft,
  Save,
  Building2,
  Calendar,
  Layers,
  Briefcase,
  Award,
  ChevronRight,
  FileSpreadsheet,
  Tag,
  Copy,
  Sparkles,
  AlignLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Indian numbering system converter (Lakhs, Crores)
export const numberToIndianWords = (number) => {
  if (isNaN(number) || number === null || number === undefined) return '';
  const num = Math.round(Math.abs(Number(number)));
  if (num === 0) return '';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n) => {
    if (n === 0) return '';
    if (n < 20) return a[n] + ' ';
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '') + ' ';
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred ' + inWords(n % 100);
    if (n < 100000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + inWords(n % 1000);
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + 'Lakh ' + inWords(n % 100000);
    return inWords(Math.floor(n / 10000000)) + 'Crore ' + inWords(n % 10000000);
  };

  return `${inWords(num).trim()} Rupees Only`;
};

// Decode structured quotation metadata (prefers DB columns, falls back to legacy description tags)
export const decodeQuotationDoc = (q) => {
  const rawDesc = q?.description || '';
  if (q?.documentMeta && typeof q.documentMeta === 'object' && Object.keys(q.documentMeta).length > 0) {
    return {
      hasStructuredDoc: true,
      meta: q.documentMeta,
      notes: rawDesc,
    };
  }
  if (rawDesc.startsWith('[QUOTATION_DOC:')) {
    const match = rawDesc.match(/^\[QUOTATION_DOC:(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        return {
          hasStructuredDoc: true,
          meta,
          notes: match[2] || '',
        };
      } catch (e) { }
    }
  }
  return { hasStructuredDoc: false, meta: null, notes: rawDesc };
};

// Decode tender or commercial type info (prefers DB columns, falls back to legacy description tags)
export const getQuotationTypeInfo = (q) => {
  const rawDesc = q?.description || '';
  const hasStructuredCols =
    q?.quotationType === 'TENDERING' ||
    Boolean(q?.tenderNumber) ||
    Boolean(q?.documentMeta && typeof q.documentMeta === 'object' && Object.keys(q.documentMeta).length > 0);

  if (hasStructuredCols) {
    const meta = q?.documentMeta && typeof q.documentMeta === 'object' ? q.documentMeta : null;
    const isTender = q?.quotationType === 'TENDERING' || Boolean(meta?.isTender);
    return {
      type: isTender ? 'TENDERING' : 'NORMAL',
      tenderNumber: q?.tenderNumber || meta?.tenderNumber || '',
      tenderDepartment: q?.tenderDepartment || meta?.tenderDepartment || '',
      tenderEmdAmount: q?.tenderEmdAmount || meta?.tenderEmdAmount || '',
      tenderSubmissionDeadline: q?.tenderSubmissionDeadline || meta?.tenderSubmissionDeadline || '',
      description: meta?.scopeOfWork || rawDesc,
      docMeta: meta,
    };
  }

  if (rawDesc.startsWith('[QUOTATION_DOC:')) {
    const match = rawDesc.match(/^\[QUOTATION_DOC:(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        return {
          type: meta.isTender ? 'TENDERING' : 'NORMAL',
          tenderNumber: meta.tenderNumber || '',
          tenderDepartment: meta.tenderDepartment || '',
          tenderEmdAmount: meta.tenderEmdAmount || '',
          tenderSubmissionDeadline: meta.tenderSubmissionDeadline || '',
          description: meta.scopeOfWork || match[2] || '',
          docMeta: meta,
        };
      } catch { }
    }
  }
  if (rawDesc.startsWith('[TENDER_META:')) {
    const match = rawDesc.match(/^\[TENDER_META:(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        return {
          type: 'TENDERING',
          tenderNumber: meta.tenderNo || '',
          tenderDepartment: meta.dept || '',
          tenderEmdAmount: meta.emd || '',
          tenderSubmissionDeadline: meta.deadline || '',
          description: match[2] || '',
          docMeta: null,
        };
      } catch { }
    }
  }
  return {
    type: 'NORMAL',
    tenderNumber: '',
    tenderDepartment: '',
    tenderEmdAmount: '',
    tenderSubmissionDeadline: '',
    description: rawDesc,
    docMeta: null,
  };
};

// Demo/Sample Data (Available only when user explicitly clicks "Load Sample Format (Demo)")
export const SAMPLE_SURVEYOR_QUOTATION = {
  refNo: 'Ps-suv /2026-2027/765',
  quotationDate: '2026-10-02',
  validUntil: '2026-11-15',
  toRecipient: `To,\nThe Executive Engineer\nPublic Works Department\nPasighat Division, Pasighat-791102\nEast Siang District, Arunachal pradesh\nEmail- eepwdpasighat@gmail.com;`,
  subject: `Quotation for------ Carrying Sub-soil Investigation of the proposed 70R Loading Capacity Bridge over Sibo Korong under CRIF Setu Bandhan Scheme.”Pasighat, Arunachal Pradesh.`,
  reference: `PDB-84(D)/CRIF/Setu Bandhan/2026-27/2802-05 dated 27.06.2026`,
  salutation: 'Dear Sir,',
  openingText: `With reference to your mail on 27.06.2026 vide your letter no.PDB-84(D)/CRIF/Setu Bandhan/2026-27/2802-05 , we are submitting our offer for carrying Sub-soil Investigation of the proposed 70R Loading Capacity Bridge over Sibo Korong under CRIF Setu Bandhan Scheme.”Pasighat, Arunachal Pradesh.`,
  page1Sections: [
    {
      id: 'p1_scope',
      header: 'Scope of Work:',
      content: `1. Collection and review of all available project data, BPC, RFP, DPR, reports, drawings and specifications.\n2. Site visit and preliminary survey of the complete Transmission Line (TL) route and Substation (S/s) locations.\n3. Coordinate mapping, preliminary route alignment, tower spotting, critical crossing identification and Tower Schedule preparation.\n4. Preparation/review of SLD and preliminary technical configuration for Substations and TL.\n5. Preparation of detailed BOQ separately for TL.\n6. Assessment of ROW, land requirement, compensation, forest/environmental requirements and other statutory costs/charges for TL & S/s.\n7. Review and updating of BOQ, costing, drawings and technical documents based on pre-bid clarifications/amendments.\n8. The preparation of the Project execution plans and timelines.`,
    },
  ],
  items: [
    {
      description: 'Mobilisation of necessary equipment and man-power for carrying out boring work at the project site and demobilisation of the same on completion of field work,',
      quantity: 1,
      unit: 'Job',
      rate: 400000,
      taxRate: 18,
    },
    {
      description: 'Shifting of equipment’s, tools, plants, machineries others materials and erection of bore hole area cutting dismantling, levelling from Bore hole to Bore hole.',
      quantity: 1,
      unit: 'No.',
      rate: 250000,
      taxRate: 18,
    },
    {
      description: 'Boring 150mm dia 02 nos bore holes up to maximum 15 Meter depth in all kinds of soil, gravels, Soft Rock and hard rock including collection of soil and rock samples from bore holes, collection of undisturbed samples, conducting SPT and collecting DS samples etc. transport to laboratory at Kolkata. Boring shall be done upto the specified depth or upto 3m in refusal (i.e. N>100) which ever met earlier.',
      quantity: 2,
      unit: 'No.',
      rate: 550000,
      taxRate: 18,
    },
    {
      description: 'Laboratory Test on Soil Samples :\nConducting following necessary laboratory tests as relevant on selected soil, and rock samples On Soil Samples: Grain Size Analysis, Hydrometer Analysis, Atterberg Analysis, Liquid Limit & Plastic Limit, Shrinkage limit, Natural Moisture Content, Bulk Density, Dry Density, Specific Gravity, Unconfined Compression Test, Direct Shear Test, Consolidation test, Free Swell Index and Swelling Pressure, Chemical analysis.\n\nLaboratory Test on Rock/gravel boulder Samples :\nMoisture content, porosity & density, Specific Gravity, Hardness, Soundness, durability index, Unconfined compression test, point load strength index.',
      quantity: 2,
      unit: 'No.',
      rate: 150000,
      taxRate: 18,
    },
    {
      description: 'Compilation of field and laboratory test results and submission of the complete soil Investigation report which includes the detailed report for the Soil Investigation works for the complete boreholes and other field tests including all field records and Laboratory test results, graphs, etc., all complete report in three copies and final report in 5 hard copies along with CD.',
      quantity: 1,
      unit: 'Job',
      rate: 100000,
      taxRate: 18,
    },
  ],
  amountInWords: 'Twenty Eight lakhs Ninety one thousand only.',
  page2Sections: [],
  page3Sections: [
    {
      id: 'p3_conditions',
      header: 'Conditions:',
      content: `1. The site shall be handed over to us free from any dispute or local disturbances. Necessary permission required from various statutory bodies/owners of land would be made available to us prior to the commencement of work.\n2. Suitable accommodation for our soil labour & engineers deployed on the job would require to be provided at or near the site free of cost.\n3. Necessary payment against hire charges for one complete set of equipment and manpower for each non-working day due to non-availability of clear site or for any other reasons due to no fault to ours would require to be made at mutually agreed rate.\n4. Inspection or checking at site whenever felt necessary by any of your authorized representative or by other executives shall have to be carried out simultaneously with the progress of work to avoid possibility of suspension of work for the purpose. There should not be any hold up of the work for the purpose of inspection.\n5. Water and Camping facility shall be available at site.`,
    },
    {
      id: 'p3_payment',
      header: 'Terms of Payment:-',
      content: `1. Twenty percent (20%) of the estimated value of work would be paid along with the work order.\n2. Progressive Seventy (70%) payment after completion of field soil test prior to submission of report. Payment shall be made within 10 days.\n3. Balance payment shall be made at the time of submission of our soil report.\n4. All payments would require to be made through RTGS/ Internet Banking on submission of our proforma invoice. We will submit our Tax Invoice immediately on receipt of your payment.\n5. GST 18% will be extra and other taxes if applicable shall be extra.`,
    },
  ],
  timeOfCompletion: '40 days',
  closingText: 'Thanking you and assuring you of our best services at all times.',
  signatoryCompany: 'Yours faithfully,\nFor Pioneer Surveyors',
  signatoryName: 'Dr. Bikas Maity',
  signatoryDesignation: 'Chief Executive',
  signatoryPhone: '9831035977 / 9433002750',
  additionalPages: [],
};

export default function Quotations() {
  const { activeCompany } = useAuth();
  const [quotations, setQuotations] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  // View state: 'LIST' or 'DOCUMENT_EDITOR'
  const [viewMode, setViewMode] = useState('LIST');
  const [editingId, setEditingId] = useState(null);
  const [editingQuotationNumber, setEditingQuotationNumber] = useState('');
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
    // Only move to next page if adding a ~165px text box would exceed the A4 page body
    return contentHeight + 165 > el.clientHeight;
  };

  const scrollToPageDomId = (domId) => {
    setTimeout(() => {
      document.getElementById(domId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Quotation Type Modal State & List Filter
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'NORMAL' | 'TENDERING'

  // Template Modal State
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateInfo, setTemplateInfo] = useState({
    hasCustom: false,
    name: '',
    updatedAt: null,
    headerImage: null,
    footerImage: null,
  });
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [templateStatusMsg, setTemplateStatusMsg] = useState('');

  // Clean Initial Form State — Zero predefined dummy text!
  const getCleanFormState = (chosenType = 'NORMAL') => ({
    quotationType: chosenType,
    tenderNumber: '',
    tenderDepartment: '',
    tenderSubmissionDeadline: '',
    tenderEmdAmount: '',
    clientId: '',
    projectName: '',
    description: '',
    quotationDate: new Date().toISOString().split('T')[0],
    validUntil: '',
    termsAndConditions: '',

    // Document Letter Structure (Blank by default)
    refNo: '',
    toRecipient: '',
    subject: '',
    reference: '',
    salutation: '',
    openingText: '',

    // Dynamic Text Box Sections on Page 1 (Customizable & Addable)
    page1Sections: [
      { id: 'p1_1', header: 'Scope of Work:', content: '' },
    ],

    // BOQ Table Items (Blank first row — only column headers shown)
    items: [
      {
        description: '',
        quantity: 1,
        unit: '',
        rate: 0,
        taxRate: 18,
      },
    ],

    amountInWords: '',

    // Dynamic Text Box Sections on Page 2 (under table)
    page2Sections: [],

    // Dynamic Text Box Sections on Page 3 (Customizable & Addable)
    page3Sections: [
      { id: 'p3_1', header: 'Conditions:', content: '' },
      { id: 'p3_2', header: 'Terms of Payment:-', content: '' },
    ],

    timeOfCompletion: '',
    closingText: '',
    signatoryCompany: '',
    signatoryName: '',
    signatoryDesignation: '',
    signatoryPhone: '',

    additionalPages: [],
  });

  const [form, setForm] = useState(getCleanFormState('NORMAL'));

  const loadTemplateInfo = async () => {
    if (!activeCompany?.id) return;
    try {
      const res = await apiRequest(`/companies/${activeCompany.id}/settings`);
      const s = res.data?.settings || {};
      const hasCustom =
        res.data?.hasCustomTemplate === true ||
        !!(s.quotationTemplateKey);

      const headerImg =
        res.data?.templateHeaderImage ||
        res.data?.activeQuotationFormat?.headerImage ||
        s.quotationHeaderImage ||
        null;
      const footerImg =
        res.data?.templateFooterImage ||
        res.data?.activeQuotationFormat?.footerImage ||
        s.quotationFooterImage ||
        null;

      if (hasCustom) {
        setTemplateInfo({
          hasCustom: true,
          name: s.quotationTemplateName || res.data?.activeQuotationFormat?.name || 'Company Template.docx',
          updatedAt: s.quotationTemplateUpdatedAt,
          headerImage: headerImg,
          footerImage: footerImg,
        });
      } else {
        setTemplateInfo({
          hasCustom: false,
          name: 'FOA Default Template',
          updatedAt: null,
          headerImage: null,
          footerImage: null,
        });
      }
    } catch {
      // fallback
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [qRes, cRes] = await Promise.all([
        apiRequest('/quotations'),
        apiRequest('/clients'),
      ]);
      setQuotations(qRes.data || []);
      setClients(cRes.data || []);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadTemplateInfo();
  }, [activeCompany]);

  // Open Document Editor in CREATE mode — Clean blank slate!
  const handleOpenCreate = () => {
    setShowTypeModal(true);
  };

  const handleStartCreateWithType = (chosenType) => {
    setShowTypeModal(false);
    setEditingId(null);
    setEditingQuotationNumber('');
    setForm(getCleanFormState(chosenType));
    setViewMode('DOCUMENT_EDITOR');
  };

  const handleToggleQuotationType = (newType) => {
    if (newType === form.quotationType) return;
    setForm((prev) => ({
      ...prev,
      quotationType: newType,
    }));
  };

  // Open Document Editor in EDIT mode
  const handleOpenEdit = async (q) => {
    try {
      setLoading(true);
      const res = await apiRequest(`/quotations/${q.id}`);
      const full = res.data || q;

      const typeInfo = getQuotationTypeInfo(full);
      const docDecoded = decodeQuotationDoc(full);
      const docMeta = docDecoded.meta || {};

      setEditingId(full.id);
      setEditingQuotationNumber(full.quotationNumber || 'DRAFT');

      // Reconstruct Page 1 sections
      let p1Secs = docMeta.page1Sections;
      if (!p1Secs || p1Secs.length === 0) {
        p1Secs = [
          {
            id: 'p1_1',
            header: 'Scope of Work:',
            content: docMeta.scopeOfWork || full.description || '',
          },
        ];
      }

      // Reconstruct Page 3 sections
      let p3Secs = docMeta.page3Sections;
      if (!p3Secs || p3Secs.length === 0) {
        p3Secs = [];
        if (docMeta.conditions || full.termsAndConditions) {
          p3Secs.push({
            id: 'p3_cond',
            header: 'Conditions:',
            content: docMeta.conditions || full.termsAndConditions || '',
          });
        }
        if (docMeta.paymentTerms) {
          p3Secs.push({
            id: 'p3_pay',
            header: 'Terms of Payment:-',
            content: docMeta.paymentTerms,
          });
        }
        if (p3Secs.length === 0) {
          p3Secs = [
            { id: 'p3_1', header: 'Conditions:', content: '' },
            { id: 'p3_2', header: 'Terms of Payment:-', content: '' },
          ];
        }
      }

      setForm({
        quotationType: typeInfo.type,
        tenderNumber: docMeta.tenderNumber || typeInfo.tenderNumber || '',
        tenderDepartment: docMeta.tenderDepartment || typeInfo.tenderDepartment || '',
        tenderSubmissionDeadline: docMeta.tenderSubmissionDeadline || typeInfo.tenderSubmissionDeadline || '',
        tenderEmdAmount: docMeta.tenderEmdAmount || typeInfo.tenderEmdAmount || '',
        clientId: full.clientId || full.client?.id || '',
        projectName: docMeta.subject || full.projectName || '',
        description: docDecoded.notes || typeInfo.description || '',
        quotationDate: full.quotationDate
          ? full.quotationDate.split('T')[0]
          : new Date().toISOString().split('T')[0],
        validUntil: full.validUntil ? full.validUntil.split('T')[0] : '',
        termsAndConditions: full.termsAndConditions || '',

        refNo: docMeta.refNo || full.quotationNumber || '',
        toRecipient: docMeta.toRecipient || '',
        subject: docMeta.subject || full.projectName || '',
        reference: docMeta.reference || '',
        salutation: docMeta.salutation || '',
        openingText: docMeta.openingText || '',
        page1Sections: p1Secs,
        amountInWords: docMeta.amountInWords || '',
        page2Sections: docMeta.page2Sections || [],
        page3Sections: p3Secs,
        timeOfCompletion: docMeta.timeOfCompletion || '',
        closingText: docMeta.closingText || '',
        signatoryCompany: docMeta.signatoryCompany || '',
        signatoryName: docMeta.signatoryName || '',
        signatoryDesignation: docMeta.signatoryDesignation || '',
        signatoryPhone: docMeta.signatoryPhone || '',
        additionalPages: docMeta.additionalPages || [],

        items: (full.items && full.items.length > 0 ? full.items : [{ description: '', quantity: 1, unit: '', rate: 0, taxRate: 18 }]).map((it) => ({
          description: it.description || '',
          quantity: Number(it.quantity || 1),
          unit: it.unit || '',
          rate: it.rate ? Number(it.rate) / 100 : 0,
          taxRate: it.taxRate ? Number(it.taxRate) : 18,
        })),
      });
      setViewMode('DOCUMENT_EDITOR');
    } catch (e) {
      alert(e.message || 'Error loading quotation for editing');
    } finally {
      setLoading(false);
    }
  };

  // Dynamic Section Management (keeps each A4 page fixed-height; overflows onto next page)
  const getPlacementForPage = (pageKey) => {
    if (pageKey === 'page1') return 'AFTER_PAGE_1';
    if (pageKey === 'page2') return 'AFTER_PAGE_2';
    return 'END';
  };

  const getContinuationTitle = (placement) => {
    if (placement === 'AFTER_PAGE_1') return 'Scope & Proposal Details (Continued)';
    if (placement === 'AFTER_PAGE_2') return 'Schedule Notes & Details (Continued)';
    return 'Additional Terms & Annexure';
  };

  const placeSectionOnNextPage = (placement, newSec, afterPageId = null) => {
    const matchingPages = (form.additionalPages || []).filter(
      (p) => (p.placement || 'END') === placement
    );
    const candidateTarget = afterPageId
      ? null
      : matchingPages[matchingPages.length - 1];

    if (candidateTarget && !isPageNearFull(candidateTarget.id)) {
      setForm((prev) => ({
        ...prev,
        additionalPages: (prev.additionalPages || []).map((p) =>
          p.id === candidateTarget.id
            ? { ...p, sections: [...(p.sections || []), newSec] }
            : p
        ),
      }));
      scrollToPageDomId(`quotation-page-${candidateTarget.id}`);
      showPageNotice('Current page is at A4 capacity — placed new text box on the next page.');
      return;
    }

    const newPageId = `cont_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newPage = {
      id: newPageId,
      title: getContinuationTitle(placement),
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
    scrollToPageDomId(`quotation-page-${newPageId}`);
    showPageNotice('Current page is at A4 capacity — created a new A4 page for the text box.');
  };

  const handleAddSection = (pageKey, { forceNextPage = false } = {}) => {
    const newSec = {
      id: `${pageKey}_${Date.now()}`,
      header: 'New Section Header:',
      content: '',
    };

    if (forceNextPage || isPageNearFull(pageKey)) {
      placeSectionOnNextPage(getPlacementForPage(pageKey), newSec);
      return;
    }

    if (pageKey === 'page1') {
      setForm((prev) => ({ ...prev, page1Sections: [...prev.page1Sections, newSec] }));
    } else if (pageKey === 'page2') {
      setForm((prev) => ({ ...prev, page2Sections: [...prev.page2Sections, newSec] }));
    } else if (pageKey === 'page3') {
      setForm((prev) => ({ ...prev, page3Sections: [...prev.page3Sections, newSec] }));
    }
  };

  const handleMoveSectionToNextPage = (pageKey, secId) => {
    const stateKey =
      pageKey === 'page1'
        ? 'page1Sections'
        : pageKey === 'page2'
          ? 'page2Sections'
          : 'page3Sections';
    const targetSec = (form[stateKey] || []).find((s) => s.id === secId);
    if (!targetSec) return;

    setForm((prev) => ({
      ...prev,
      [stateKey]: prev[stateKey].filter((s) => s.id !== secId),
    }));
    placeSectionOnNextPage(getPlacementForPage(pageKey), targetSec);
  };

  const handleAddSectionToAdditionalPage = (pageId) => {
    const page = (form.additionalPages || []).find((p) => p.id === pageId);
    if (!page) return;
    const newSec = {
      id: `ap_${Date.now()}`,
      header: 'New Section Header:',
      content: '',
    };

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
    const updater = (sections) =>
      sections.map((s) => (s.id === secId ? { ...s, [field]: value } : s));

    if (pageKey === 'page1') {
      setForm((prev) => ({ ...prev, page1Sections: updater(prev.page1Sections) }));
    } else if (pageKey === 'page2') {
      setForm((prev) => ({ ...prev, page2Sections: updater(prev.page2Sections) }));
    } else if (pageKey === 'page3') {
      setForm((prev) => ({ ...prev, page3Sections: updater(prev.page3Sections) }));
    }
  };

  const handleRemoveSection = (pageKey, secId) => {
    const filter = (sections) => sections.filter((s) => s.id !== secId);
    if (pageKey === 'page1') {
      setForm((prev) => ({ ...prev, page1Sections: filter(prev.page1Sections) }));
    } else if (pageKey === 'page2') {
      setForm((prev) => ({ ...prev, page2Sections: filter(prev.page2Sections) }));
    } else if (pageKey === 'page3') {
      setForm((prev) => ({ ...prev, page3Sections: filter(prev.page3Sections) }));
    }
  };

  // Items Management
  const handleAddItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, unit: '', rate: 0, taxRate: 18 }],
    }));
  };

  const handleRemoveItem = (index) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleItemChange = (index, field, value) => {
    setForm((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });
  };

  // Additional Pages Management ("we can add pages also")
  const handleAddPage = (placement = 'END') => {
    const newPageNum = 4 + (form.additionalPages?.length || 0);
    const newPageId = Date.now().toString();
    const newPage = {
      id: newPageId,
      title: `Page ${newPageNum}: Section Header`,
      content: '',
      placement,
      sections: [
        {
          id: `ap_sec_${Date.now()}`,
          header: 'Section Details:',
          content: '',
        },
      ],
    };
    setForm((prev) => ({
      ...prev,
      additionalPages: [...(prev.additionalPages || []), newPage],
    }));
    scrollToPageDomId(`quotation-page-${newPageId}`);
  };

  const handleRemovePage = (pageId) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: (prev.additionalPages || []).filter((p) => p.id !== pageId),
    }));
  };

  const handlePageChange = (pageId, field, value) => {
    setForm((prev) => ({
      ...prev,
      additionalPages: (prev.additionalPages || []).map((p) =>
        p.id === pageId ? { ...p, [field]: value } : p
      ),
    }));
  };

  // Auto-fill Client Recipient details into text box
  const handleAutoFillClient = () => {
    const selected = clients.find((c) => c.id === form.clientId);
    if (!selected) {
      alert('Please select a client from the dropdown first');
      return;
    }
    const lines = [
      'To,',
      selected.clientName,
      selected.addressLine,
      [selected.city, selected.state, selected.postalCode].filter(Boolean).join(', '),
      selected.email ? `Email: ${selected.email}` : '',
      selected.phone ? `Phone: ${selected.phone}` : '',
      selected.gstin ? `GSTIN: ${selected.gstin}` : '',
    ].filter(Boolean);

    setForm((prev) => ({
      ...prev,
      toRecipient: lines.join('\n'),
    }));
  };

  // Optional Demo Sample Loader (Only loaded if user explicitly clicks this button)
  const handleLoadSampleFormat = () => {
    if (!window.confirm('Load sample Sub-soil Investigation format with demo values?')) {
      return;
    }
    setForm({
      quotationType: 'TENDERING',
      tenderNumber: 'PDB-84(D)/CRIF/Setu Bandhan/2026-27/2802-05',
      tenderDepartment: 'Public Works Department, Pasighat Division',
      tenderSubmissionDeadline: '2026-11-15',
      tenderEmdAmount: '₹50,000 (FDR)',
      clientId: clients[0]?.id || '',
      projectName: SAMPLE_SURVEYOR_QUOTATION.subject,
      description: '',
      quotationDate: SAMPLE_SURVEYOR_QUOTATION.quotationDate,
      validUntil: SAMPLE_SURVEYOR_QUOTATION.validUntil,
      termsAndConditions: '',

      refNo: SAMPLE_SURVEYOR_QUOTATION.refNo,
      toRecipient: SAMPLE_SURVEYOR_QUOTATION.toRecipient,
      subject: SAMPLE_SURVEYOR_QUOTATION.subject,
      reference: SAMPLE_SURVEYOR_QUOTATION.reference,
      salutation: SAMPLE_SURVEYOR_QUOTATION.salutation,
      openingText: SAMPLE_SURVEYOR_QUOTATION.openingText,
      page1Sections: SAMPLE_SURVEYOR_QUOTATION.page1Sections,
      items: SAMPLE_SURVEYOR_QUOTATION.items,
      amountInWords: SAMPLE_SURVEYOR_QUOTATION.amountInWords,
      page2Sections: [],
      page3Sections: SAMPLE_SURVEYOR_QUOTATION.page3Sections,
      timeOfCompletion: SAMPLE_SURVEYOR_QUOTATION.timeOfCompletion,
      closingText: SAMPLE_SURVEYOR_QUOTATION.closingText,
      signatoryCompany: SAMPLE_SURVEYOR_QUOTATION.signatoryCompany,
      signatoryName: SAMPLE_SURVEYOR_QUOTATION.signatoryName,
      signatoryDesignation: SAMPLE_SURVEYOR_QUOTATION.signatoryDesignation,
      signatoryPhone: SAMPLE_SURVEYOR_QUOTATION.signatoryPhone,
      additionalPages: [],
    });
  };

  // Live Calculations on Document Canvas
  const calculateDocumentTotals = () => {
    let subtotal = 0;
    let taxTotal = 0;

    form.items.forEach((it) => {
      const qty = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      const taxRate = Number(it.taxRate) || 0;

      const lineNet = qty * rate;
      const lineTax = (lineNet * taxRate) / 100;

      subtotal += lineNet;
      taxTotal += lineTax;
    });

    const grandTotal = subtotal + taxTotal;
    return { subtotal, taxTotal, grandTotal };
  };

  const totals = calculateDocumentTotals();
  const totalPages = 3 + (form.additionalPages?.length || 0);

  // Save Quotation (Create or Update)
  const handleSaveQuotation = async (e) => {
    if (e) e.preventDefault();
    if (!form.clientId) {
      alert('Please select a client for this quotation');
      return;
    }
    if (!form.subject && !form.projectName?.trim()) {
      alert('Please enter a Subject for the quotation');
      return;
    }

    try {
      setSaving(true);

      const synthesizedScope = form.page1Sections?.map((s) => `${s.header ? s.header + '\n' : ''}${s.content}`).join('\n\n') || '';
      const synthesizedConditions = form.page3Sections?.[0]?.content || '';
      const synthesizedPayment = form.page3Sections?.[1]?.content || '';

      const docMeta = {
        refNo: form.refNo || '',
        toRecipient: form.toRecipient || '',
        subject: form.subject || form.projectName || '',
        reference: form.reference || '',
        salutation: form.salutation || '',
        openingText: form.openingText || '',
        page1Sections: form.page1Sections || [],
        scopeOfWork: synthesizedScope,
        amountInWords: form.amountInWords || numberToIndianWords(totals.grandTotal),
        page2Sections: form.page2Sections || [],
        page3Sections: form.page3Sections || [],
        conditions: synthesizedConditions,
        paymentTerms: synthesizedPayment,
        timeOfCompletion: form.timeOfCompletion || '',
        closingText: form.closingText || '',
        signatoryCompany: form.signatoryCompany || '',
        signatoryName: form.signatoryName || '',
        signatoryDesignation: form.signatoryDesignation || '',
        signatoryPhone: form.signatoryPhone || '',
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
        isTender: form.quotationType === 'TENDERING',
        tenderNumber: form.tenderNumber,
        tenderDepartment: form.tenderDepartment,
        tenderSubmissionDeadline: form.tenderSubmissionDeadline,
        tenderEmdAmount: form.tenderEmdAmount,
      };

      const payload = {
        clientId: form.clientId,
        projectName: form.subject || form.projectName || 'Quotation',
        description: form.description || '',
        quotationType: form.quotationType || 'NORMAL',
        tenderNumber: form.tenderNumber || null,
        tenderDepartment: form.tenderDepartment || null,
        tenderSubmissionDeadline: form.tenderSubmissionDeadline || null,
        tenderEmdAmount: form.tenderEmdAmount || null,
        documentMeta: docMeta,
        quotationDate: form.quotationDate,
        validUntil: form.validUntil || form.quotationDate,
        termsAndConditions: synthesizedConditions || form.termsAndConditions,
        items: form.items.map((it) => ({
          description: it.description || 'General Item',
          quantity: Number(it.quantity) || 1,
          unit: it.unit || 'Job',
          rate: Number(it.rate) || 0,
          taxRate: Number(it.taxRate) || 0,
        })),
      };

      if (editingId) {
        await apiRequest(`/quotations/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        alert('Quotation updated successfully!');
      } else {
        const res = await apiRequest('/quotations', {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            companyId: activeCompany?.id,
          }),
        });
        if (res.data?.id) {
          setEditingId(res.data.id);
          setEditingQuotationNumber(res.data.quotationNumber || 'QUO');
        }
        alert('Quotation created successfully!');
      }

      await loadData();
    } catch (err) {
      alert(err.message || 'Error saving quotation');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await apiRequest(`/quotations/${id}/approve`, { method: 'POST' });
      alert('Quotation approved successfully!');
      loadData();
    } catch (err) {
      alert(err.message || 'Error approving quotation');
    }
  };

  const handleConvertToProject = async (id) => {
    if (!window.confirm('Convert this quotation into an active project?')) {
      return;
    }
    try {
      const res = await apiRequest(`/quotations/${id}/convert-to-project`, { method: 'POST' });
      alert(`Successfully converted to Project "${res.data.projectName}"!`);
      loadData();
    } catch (err) {
      alert(err.message || 'Error converting to project');
    }
  };

  // Download PDF
  const handleDownloadPdf = async (id, quotationNumber) => {
    try {
      const { accessToken, activeCompanyId } = getStoredTokens();
      const res = await fetch(`${API_BASE}/quotations/${id}/pdf`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-company-id': activeCompanyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate PDF');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Quotation_${quotationNumber || id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Error downloading PDF');
    }
  };

  // Download Word (.docx)
  const handleDownloadDocx = async (id, quotationNumber) => {
    try {
      const { accessToken, activeCompanyId } = getStoredTokens();
      const res = await fetch(`${API_BASE}/quotations/${id}/docx`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-company-id': activeCompanyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate Word document');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Quotation_${quotationNumber || id}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Error downloading Word document');
    }
  };

  // Download Starter Template (.docx)
  const handleDownloadStarterTemplate = async () => {
    try {
      const { accessToken, activeCompanyId } = getStoredTokens();
      const res = await fetch(`${API_BASE}/companies/quotation-template/sample`, {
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
      a.download = 'starter_quotation_template.docx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message || 'Error downloading sample template');
    }
  };

  // Preview Active Format (Company Uploaded or Default)
  const handlePreviewActiveFormat = async () => {
    if (!activeCompany?.id) return;
    try {
      const { accessToken, activeCompanyId, activeOrganizationId } = getStoredTokens();
      const res = await fetch(`${API_BASE}/companies/${activeCompany.id}/quotation-template/preview`, {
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
      a.download = templateInfo.hasCustom ? 'company_custom_format_preview.docx' : 'default_format_preview.docx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      alert(e.message || 'Error downloading preview');
    }
  };

  // Upload Custom Template (.docx)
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

      const res = await fetch(`${API_BASE}/companies/${activeCompany?.id}/quotation-template`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-company-id': activeCompanyId,
          'x-organization-id': activeOrganizationId,
        },
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to upload template');
      }

      setTemplateStatusMsg(`Custom template "${file.name}" uploaded successfully!`);
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to upload custom template');
    } finally {
      setUploadingTemplate(false);
      e.target.value = '';
    }
  };

  const handleRevertTemplate = async () => {
    if (!confirm('Revert to system default quotation template?')) return;
    try {
      setUploadingTemplate(true);
      await apiRequest(`/companies/${activeCompany?.id}/quotation-template`, {
        method: 'DELETE',
      });
      setTemplateStatusMsg('Reverted to default template');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to revert template');
    } finally {
      setUploadingTemplate(false);
    }
  };

  // Reusable Page Header Renderer (Company letterhead graphic or typography)
  const renderPageHeader = (pageNumber) => (
    <div className="border-b border-slate-200 pb-4 mb-4">
      {templateInfo.hasCustom && templateInfo.headerImage ? (
        <div className="w-full rounded-sm overflow-hidden bg-white">
          <img
            src={templateInfo.headerImage}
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
              <span><strong>GSTIN:</strong> {activeCompany?.gstin || 'Unregistered'}</span>
              <span><strong>PAN:</strong> {activeCompany?.pan || 'N/A'}</span>
              {activeCompany?.phone && <span><strong>Phone:</strong> {activeCompany.phone}</span>}
              {activeCompany?.email && <span><strong>Email:</strong> {activeCompany.email}</span>}
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Commercial Proposal
            </span>
          </div>
        </div>
      )}
    </div>
  );

  // Reusable Page Footer Renderer (Company letterhead footer or typography + Page X of N)
  const renderPageFooter = (pageNumber) => (
    <div className="pt-4 border-t border-slate-200 mt-6 space-y-2">
      {templateInfo.hasCustom && templateInfo.footerImage ? (
        <div className="w-full rounded-sm overflow-hidden bg-white">
          <img
            src={templateInfo.footerImage}
            alt="Company Uploaded Letterhead Footer"
            className="w-full h-auto object-contain block max-h-[100px]"
          />
        </div>
      ) : (
        <div className="flex justify-between items-center text-[10px] text-slate-400">
          <span>{activeCompany?.companyName || 'Company'}</span>
          <span>{activeCompany?.email || ''} {activeCompany?.phone ? `| ${activeCompany.phone}` : ''}</span>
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

  // Reusable Dynamic Section Card (with editable header, move-to-next-page, & textarea)
  const renderSectionCard = (pageKey, sec) => (
    <div key={sec.id} className="space-y-1.5 p-3 rounded-lg border border-slate-200 bg-white/70 hover:border-slate-300 transition-colors">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <div className="flex items-center gap-1.5 flex-1">
          <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={sec.header}
            onChange={(e) => handleUpdateSection(pageKey, sec.id, 'header', e.target.value)}
            placeholder="Edit Section Header (e.g. Scope of Work, Technical Details...)"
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
        rows={sec.rows || 5}
        placeholder="Type section details here..."
        className="w-full text-xs leading-relaxed font-sans text-slate-800 p-2.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
      />
    </div>
  );

  // Reusable Additional / Continuation A4 Page Card (Fixed A4 height)
  const renderAdditionalPageCard = (page, pageNumber) => (
    <div
      key={page.id}
      id={`quotation-page-${page.id}`}
      className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
    >
      <div
        ref={(el) => {
          pageBodyRefs.current[page.id] = el;
        }}
        className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
      >
        {renderPageHeader(pageNumber)}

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
            title="Remove this additional page from the document"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Page</span>
          </button>
        </div>

        {/* Text Box Sections inside this A4 page */}
        {Array.isArray(page.sections) && page.sections.length > 0 && (
          <div className="space-y-3">
            {page.sections.map((sec) => (
              <div key={sec.id} className="space-y-1.5 p-3 rounded-lg border border-slate-200 bg-white/70 hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center gap-1.5 flex-1">
                    <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={sec.header}
                      onChange={(e) => handleUpdateAdditionalPageSection(page.id, sec.id, 'header', e.target.value)}
                      placeholder="Edit Section Header..."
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
                  rows={5}
                  placeholder="Type section details here..."
                  className="w-full text-xs leading-relaxed font-sans text-slate-800 p-2.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-500 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
                />
              </div>
            ))}
          </div>
        )}

        {/* Freeform content textarea (shown if no sections or existing legacy content) */}
        {(page.content || !Array.isArray(page.sections) || page.sections.length === 0) && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
              Page Notes / Content:
            </label>
            <textarea
              value={page.content}
              onChange={(e) => handlePageChange(page.id, 'content', e.target.value)}
              rows={Array.isArray(page.sections) && page.sections.length > 0 ? 5 : 18}
              placeholder="Add technical details, specifications, drawings, equipment list, or terms here..."
              className="w-full text-xs leading-relaxed font-sans text-slate-800 p-3 bg-slate-50/50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {renderPageFooter(pageNumber)}
    </div>
  );

  // =========================================================================
  // VIEW: WORD DOCUMENT TEMPLATE CANVAS EDITOR
  // =========================================================================
  if (viewMode === 'DOCUMENT_EDITOR') {
    const afterPage1 = (form.additionalPages || []).filter((p) => p.placement === 'AFTER_PAGE_1');
    const afterPage2 = (form.additionalPages || []).filter((p) => p.placement === 'AFTER_PAGE_2');
    const endPages = (form.additionalPages || []).filter((p) => !p.placement || p.placement === 'END');
    const page1Num = 1;
    const page2Num = 2 + afterPage1.length;
    const page3Num = 3 + afterPage1.length + afterPage2.length;

    return (
      <div className="space-y-4">
        {/* Floating Top Ribbon / Control Bar (Cleanly outside the canvas) */}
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
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900 text-sm">
                  {editingId ? `Editing ${editingQuotationNumber}` : form.quotationType === 'TENDERING' ? 'New Tender Quotation' : 'New Quotation'}
                </span>

                {/* Quotation Type Switcher */}
                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => handleToggleQuotationType('NORMAL')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${form.quotationType === 'NORMAL'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <FileText className="w-3 h-3" />
                    <span>Normal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleQuotationType('TENDERING')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${form.quotationType === 'TENDERING'
                        ? 'bg-amber-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <Award className="w-3 h-3" />
                    <span>Tendering</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Optional Demo Sample Loader */}
            <button
              type="button"
              onClick={handleLoadSampleFormat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
              title="Optionally populate sample Sub-soil Investigation demo format"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Load Sample (Demo)</span>
            </button>

            {/* Quick action: + Add Page */}
            <button
              type="button"
              onClick={handleAddPage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
              title="Add an additional page"
            >
              <Plus className="w-3.5 h-3.5 text-slate-700" />
              <span>Add Page</span>
              <span className="text-[10px] bg-slate-300 text-slate-800 font-mono px-1.5 py-0.2 rounded-full font-bold">
                {totalPages}
              </span>
            </button>

            {/* Template format indicator */}
            {templateInfo.hasCustom ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTemplateStatusMsg('');
                    setShowTemplateModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
                  title="Active Company Quotation Template (.docx)"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-slate-600 text-[11px] font-normal hidden sm:inline">Format:</span>
                  <span className="font-mono text-emerald-950 max-w-[120px] truncate">{templateInfo.name}</span>
                  <span className="text-[10px] text-blue-600 font-bold ml-1 hover:underline">Change</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTemplateStatusMsg('');
                  setShowTemplateModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 shadow-2xs transition-colors"
                title="Upload a Company Word .docx Template"
              >
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                <span>Format Settings</span>
              </button>
            )}

            {editingId && (
              <>
                <button
                  type="button"
                  onClick={() => handleDownloadDocx(editingId, editingQuotationNumber)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold border border-blue-200 shadow-2xs transition-colors"
                  title="Download populated Word (.docx)"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Word</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(editingId, editingQuotationNumber)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold border border-slate-200 shadow-2xs transition-colors"
                  title="Download PDF"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>PDF</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleSaveQuotation}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Quotation' : 'Save Quotation'}</span>
            </button>
          </div>
        </div>

        {/* Page Jump Bar */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-600 uppercase text-[10px]">Document Sheets:</span>
            <a href="#quotation-page-1" className="px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-blue-50 font-medium text-slate-700">
              Page {page1Num}: Scope & Recipient
            </a>
            {afterPage1.map((p, idx) => (
              <a
                key={p.id}
                href={`#quotation-page-${p.id}`}
                className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded hover:bg-indigo-100 font-medium truncate max-w-[150px]"
              >
                Page {page1Num + 1 + idx}: {p.title || 'Scope Cont.'}
              </a>
            ))}
            <a href="#quotation-page-2" className="px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-blue-50 font-medium text-slate-700">
              Page {page2Num}: Schedule of Rates (BOQ)
            </a>
            {afterPage2.map((p, idx) => (
              <a
                key={p.id}
                href={`#quotation-page-${p.id}`}
                className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded hover:bg-indigo-100 font-medium truncate max-w-[150px]"
              >
                Page {page2Num + 1 + idx}: {p.title || 'BOQ Cont.'}
              </a>
            ))}
            <a href="#quotation-page-3" className="px-2 py-0.5 bg-white border border-slate-300 rounded hover:bg-blue-50 font-medium text-slate-700">
              Page {page3Num}: Terms & Signoff
            </a>
            {endPages.map((p, idx) => (
              <a
                key={p.id}
                href={`#quotation-page-${p.id}`}
                className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded hover:bg-indigo-100 font-medium truncate max-w-[150px]"
              >
                Page {page3Num + 1 + idx}: {p.title || 'Annexure'}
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

        {/* ========================================================================= */}
        {/* MULTI-PAGE STACKED A4 DOCUMENT CANVAS (FIXED A4 HEIGHT PER SHEET)          */}
        {/* ========================================================================= */}
        <div className="bg-slate-300/80 p-4 sm:p-8 rounded-2xl flex flex-col items-center gap-8 overflow-x-auto min-h-[900px]">

          {/* ==================== PAGE 1 OF N: COVER, SCOPE & RECIPIENT ==================== */}
          <div
            id="quotation-page-1"
            className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
          >
            <div
              ref={(el) => {
                pageBodyRefs.current['page1'] = el;
              }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
            >
              {/* Header (Company uploaded letterhead graphic or system header) */}
              {renderPageHeader(page1Num)}

              {/* Reference Number & Date Line */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <label className="text-xs font-bold text-slate-700 uppercase whitespace-nowrap">Ref. No.:</label>
                  <input
                    type="text"
                    value={form.refNo}
                    onChange={(e) => setForm({ ...form, refNo: e.target.value })}
                    placeholder="Enter Reference Number..."
                    className="font-mono font-bold text-slate-900 text-xs px-2 py-1 bg-slate-50 border border-slate-300 rounded w-full sm:w-72 focus:outline-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <label className="text-xs font-bold text-slate-700 uppercase whitespace-nowrap">Date:</label>
                  <input
                    type="date"
                    value={form.quotationDate}
                    onChange={(e) => setForm({ ...form, quotationDate: e.target.value })}
                    className="font-semibold text-slate-900 text-xs px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:outline-blue-500"
                  />
                </div>
              </div>

              {/* Recipient ("To,") Block */}
              <div className="space-y-1.5 bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                    To (Recipient Address & Designation): *
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={form.clientId}
                      onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                      className="text-xs bg-white border border-slate-300 rounded px-2 py-0.5 font-medium text-slate-700"
                    >
                      <option value="">-- Choose Client --</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>{c.clientName}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAutoFillClient}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200"
                      title="Auto-fill recipient textarea from selected client details"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Use Client Address</span>
                    </button>
                  </div>
                </div>
                <textarea
                  value={form.toRecipient}
                  onChange={(e) => setForm({ ...form, toRecipient: e.target.value })}
                  rows={4}
                  placeholder={`To,\n[Recipient Name / Designation],\n[Department / Company],\n[Address Lines]`}
                  className="w-full text-xs font-serif leading-relaxed text-slate-800 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Subject Text Box (Subject Header) */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                  Subject: *
                </label>
                <textarea
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value, projectName: e.target.value })}
                  rows={2}
                  placeholder="Enter Quotation Subject..."
                  className="w-full text-xs font-bold leading-relaxed text-slate-900 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Reference Text Box */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                  Reference:
                </label>
                <input
                  type="text"
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder="Enter Reference (Letter / Email / Tender NIT No.)..."
                  className="w-full text-xs text-slate-800 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Salutation & Opening Paragraph */}
              <div className="space-y-1.5 pt-1">
                <input
                  type="text"
                  value={form.salutation}
                  onChange={(e) => setForm({ ...form, salutation: e.target.value })}
                  className="font-bold text-xs text-slate-900 bg-transparent border-b border-dashed border-slate-300 pb-0.5 w-40 focus:outline-none"
                  placeholder="Salutation (e.g. Dear Sir,)"
                />
                <textarea
                  value={form.openingText}
                  onChange={(e) => setForm({ ...form, openingText: e.target.value })}
                  rows={2}
                  placeholder="Enter opening cover text / introduction paragraph..."
                  className="w-full text-xs leading-relaxed text-slate-700 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Text Box Sections on Page 1 (User can edit headers and add text boxes) */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Page 1 Content Sections & Text Boxes:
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

            {/* Footer */}
            {renderPageFooter(page1Num)}
          </div>

          {/* Continuation Pages after Page 1 */}
          {afterPage1.map((page, idx) => renderAdditionalPageCard(page, page1Num + 1 + idx))}

          {/* ==================== SCHEDULE OF RATES (BOQ TABLE) ==================== */}
          <div
            id="quotation-page-2"
            className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
          >
            <div
              ref={(el) => {
                pageBodyRefs.current['page2'] = el;
              }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
            >
              {/* Header */}
              {renderPageHeader(page2Num)}

              <div className="flex justify-between items-center border-b border-slate-300 pb-2">
                <h3 className="text-sm font-black uppercase tracking-wide text-slate-900">
                  Schedule of Rates (BOQ):
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  {form.items.length} line item{form.items.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* BOQ Table — Clean column headers: Item, Description of Item, Unit, Qty, Rate, Amount */}
              <div className="border border-slate-300 rounded overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold uppercase text-[10px]">
                      <th className="p-2 w-10 text-center border-r border-slate-300">Item</th>
                      <th className="p-2 border-r border-slate-300">Description of Item</th>
                      <th className="p-2 w-16 text-center border-r border-slate-300">Unit</th>
                      <th className="p-2 w-16 text-center border-r border-slate-300">Qty</th>
                      <th className="p-2 w-28 text-right border-r border-slate-300">Rate (₹)</th>
                      <th className="p-2 w-32 text-right border-r border-slate-300">Amount (₹)</th>
                      <th className="p-1 w-8 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {form.items.map((it, idx) => {
                      const qty = Number(it.quantity) || 0;
                      const rate = Number(it.rate) || 0;
                      const lineNet = qty * rate;

                      return (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="p-2 text-center font-bold text-slate-500 border-r border-slate-200 align-top">
                            {idx + 1}
                          </td>
                          <td className="p-1.5 border-r border-slate-200 align-top">
                            <textarea
                              rows={2}
                              value={it.description}
                              onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                              placeholder="Enter item description..."
                              className="w-full p-1.5 text-xs text-slate-800 border border-transparent hover:border-slate-300 focus:border-blue-500 rounded focus:outline-none"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200 align-top">
                            <input
                              type="text"
                              value={it.unit}
                              onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                              placeholder="Unit"
                              className="w-full p-1 text-center font-semibold text-slate-800 border border-slate-200 rounded focus:outline-none"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200 align-top">
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={it.quantity}
                              onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                              className="w-full p-1 text-center font-semibold text-slate-800 border border-slate-200 rounded focus:outline-none"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200 align-top">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={it.rate}
                              onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                              className="w-full p-1 text-right font-mono font-bold text-slate-900 border border-slate-200 rounded focus:outline-none"
                            />
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-900 border-r border-slate-200 align-top">
                            ₹{lineNet.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-1 text-center align-top">
                            {form.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(idx)}
                                className="text-slate-400 hover:text-red-600 transition-colors p-1"
                                title="Remove line item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleAddItem}
                className="w-full py-2 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-lg text-slate-600 hover:text-blue-600 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 bg-slate-50/50"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Item to Schedule of Rates</span>
              </button>

              {/* Totals Summary */}
              <div className="border border-slate-300 rounded overflow-hidden mt-4">
                <table className="w-full text-xs">
                  <tbody>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <td className="p-2.5 font-bold text-slate-700 text-right">Sub Total:</td>
                      <td className="p-2.5 w-44 font-mono font-bold text-slate-900 text-right text-sm">
                        ₹{totals.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200 bg-white">
                      <td className="p-2.5 font-semibold text-slate-600 text-right">Add GST @ 18%:</td>
                      <td className="p-2.5 w-44 font-mono font-semibold text-slate-800 text-right">
                        ₹{totals.taxTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-slate-100 border-b border-slate-300 font-extrabold text-sm">
                      <td className="p-3 text-slate-900 text-right uppercase">Grand Total (Incl. GST):</td>
                      <td className="p-3 w-44 font-mono text-blue-700 text-right text-base">
                        ₹{totals.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Amount in Words Text Box */}
              <div className="bg-slate-50/90 border border-slate-300 rounded-lg p-3 space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                    Amount in Words:
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, amountInWords: numberToIndianWords(totals.grandTotal) })}
                    className="text-[10px] text-blue-700 hover:underline font-semibold"
                  >
                    Auto-Convert Total to Words
                  </button>
                </div>
                <input
                  type="text"
                  value={form.amountInWords || (totals.grandTotal > 0 ? numberToIndianWords(totals.grandTotal) : '')}
                  onChange={(e) => setForm({ ...form, amountInWords: e.target.value })}
                  placeholder="Enter amount in words..."
                  className="w-full text-xs font-serif font-bold text-slate-900 p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Text Boxes on Page 2 (Notes below Table) */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Additional Notes / Text Boxes on Page 2:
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
            </div>

            {/* Footer */}
            {renderPageFooter(page2Num)}
          </div>

          {/* Continuation Pages after Page 2 */}
          {afterPage2.map((page, idx) => renderAdditionalPageCard(page, page2Num + 1 + idx))}

          {/* ==================== CONDITIONS, TERMS & SIGNOFF ==================== */}
          <div
            id="quotation-page-3"
            className="w-full max-w-4xl bg-white shadow-2xl rounded-sm border border-slate-300/90 p-8 sm:p-12 text-slate-900 font-sans relative h-[1240px] flex flex-col justify-between overflow-hidden"
          >
            <div
              ref={(el) => {
                pageBodyRefs.current['page3'] = el;
              }}
              className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1"
            >
              {/* Header */}
              {renderPageHeader(page3Num)}

              {/* Dynamic Text Box Sections on Page 3 (Editable Headers: Conditions, Terms, etc.) */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Page 3 Terms, Conditions & Text Boxes:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddSection('page3')}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded border border-blue-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Text Box</span>
                  </button>
                </div>

                {form.page3Sections.map((sec) => renderSectionCard('page3', sec))}
              </div>

              {/* Time of Completion Text Box */}
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded p-2.5">
                <label className="text-xs font-bold uppercase text-slate-900 whitespace-nowrap">
                  Time of Completion:
                </label>
                <input
                  type="text"
                  value={form.timeOfCompletion}
                  onChange={(e) => setForm({ ...form, timeOfCompletion: e.target.value })}
                  placeholder="Enter completion timeframe (e.g. 40 days)..."
                  className="w-full font-bold text-xs text-slate-900 bg-white border border-slate-300 rounded px-2 py-1 focus:outline-blue-500"
                />
              </div>

              {/* Closing Sign-off Text */}
              <div className="pt-2">
                <input
                  type="text"
                  value={form.closingText}
                  onChange={(e) => setForm({ ...form, closingText: e.target.value })}
                  className="w-full text-xs font-medium italic text-slate-700 bg-transparent border-b border-dashed border-slate-300 pb-1 focus:outline-none"
                  placeholder="Closing sign-off message (e.g. Thanking you and assuring you of our best services at all times.)..."
                />
              </div>

              {/* Signatory Block */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-8 text-xs text-slate-500 self-end">
                  <p>Client Acceptance (Signature & Seal)</p>
                  <div className="border-b border-slate-300 w-48" />
                </div>

                <div className="text-right space-y-2">
                  <input
                    type="text"
                    value={form.signatoryCompany}
                    onChange={(e) => setForm({ ...form, signatoryCompany: e.target.value })}
                    placeholder={`Yours faithfully, For [Company Name]`}
                    className="w-full text-right font-bold text-xs text-slate-900 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                  />

                  <div className="pt-8 space-y-1">
                    <input
                      type="text"
                      value={form.signatoryName}
                      onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                      placeholder="Signatory Name..."
                      className="w-full text-right font-bold text-xs text-slate-900 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.signatoryDesignation}
                      onChange={(e) => setForm({ ...form, signatoryDesignation: e.target.value })}
                      placeholder="Designation..."
                      className="w-full text-right font-medium text-[11px] text-slate-600 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.signatoryPhone}
                      onChange={(e) => setForm({ ...form, signatoryPhone: e.target.value })}
                      placeholder="Contact Number..."
                      className="w-full text-right text-[11px] text-slate-500 bg-transparent border-b border-slate-200 pb-0.5 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            {renderPageFooter(page3Num)}
          </div>

          {/* ==================== ADDITIONAL PAGES (ANNEXURES / END) ==================== */}
          {endPages.map((page, idx) => renderAdditionalPageCard(page, page3Num + 1 + idx))}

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
              <span> Add Page (Page {totalPages + 1})</span>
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
              Grand Total: <strong className="text-blue-700 font-mono font-bold">₹{totals.grandTotal.toLocaleString('en-IN')}</strong> ({totalPages} Pages)
            </span>
            <button
              type="button"
              onClick={handleSaveQuotation}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Quotation...' : editingId ? 'Update Quotation' : 'Save Quotation'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: LIST OF QUOTATIONS
  // =========================================================================
  const quotationsWithType = quotations.map((q) => ({
    ...q,
    _typeInfo: getQuotationTypeInfo(q),
  }));

  const filteredQuotations = quotationsWithType.filter((q) => {
    if (typeFilter === 'ALL') return true;
    return q._typeInfo.type === typeFilter;
  });

  const normalCount = quotationsWithType.filter((q) => q._typeInfo.type === 'NORMAL').length;
  const tenderingCount = quotationsWithType.filter((q) => q._typeInfo.type === 'TENDERING').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Quotations</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create commercial and technical multi-page proposals directly inside your company's Word format
          </p>
        </div>
        <div className="flex items-center gap-2">
          {templateInfo.hasCustom ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setTemplateStatusMsg('');
                  setShowTemplateModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                title="Configure Company Word (.docx) Quotation Format"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-normal text-emerald-700">Template:</span>
                <span className="font-mono text-emerald-950 max-w-[140px] truncate">{templateInfo.name}</span>
                <span className="text-[10px] text-blue-600 font-bold ml-1 hover:underline">Change</span>
              </button>
              <button
                type="button"
                onClick={handlePreviewActiveFormat}
                className="inline-flex items-center gap-1 px-2.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-300 text-xs font-semibold shadow-xs transition-colors"
                title="Download populated sample in your company's uploaded Word format"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preview (.docx)</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setTemplateStatusMsg('');
                setShowTemplateModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 shadow-sm transition-colors"
              title="Configure Company Word (.docx) Quotation Format"
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Word (.docx) Template</span>
            </button>
          )}
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Quotation</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs (All / Normal / Tendering) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => setTypeFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${typeFilter === 'ALL'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          All Quotations ({quotations.length})
        </button>
        <button
          onClick={() => setTypeFilter('NORMAL')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${typeFilter === 'NORMAL'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Normal Commercial ({normalCount})</span>
        </button>
        <button
          onClick={() => setTypeFilter('TENDERING')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${typeFilter === 'TENDERING'
              ? 'bg-amber-600 text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Tendering Quotations ({tenderingCount})</span>
        </button>
      </div>

      {/* Quotations Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 font-medium">
                <th className="p-3">Type</th>
                <th className="p-3">Quotation #</th>
                <th className="p-3">Client</th>
                <th className="p-3">Subject / Project</th>
                <th className="p-3">Tender Ref / NIT</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-slate-400">
                    Loading quotations...
                  </td>
                </tr>
              ) : filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-12 text-center space-y-2">
                    <p className="text-slate-500 font-medium">
                      No {typeFilter === 'ALL' ? '' : typeFilter.toLowerCase()} quotations found.
                    </p>
                    <p className="text-slate-400 text-[11px]">
                      Click "New Quotation" and select Normal or Tendering to open the interactive template.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((q) => {
                  const isTender = q._typeInfo.type === 'TENDERING';

                  return (
                    <tr key={q.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3">
                        {isTender ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Award className="w-3 h-3 text-amber-700" />
                            Tender
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <FileText className="w-3 h-3 text-blue-600" />
                            Normal
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold text-slate-900 font-mono">
                        {q.quotationNumber}
                      </td>
                      <td className="p-3 font-medium text-slate-800">
                        {q.client?.clientName || 'General Client'}
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={q.projectName}>
                        {q.projectName}
                      </td>
                      <td className="p-3 font-mono text-[11px] text-slate-500">
                        {isTender ? (
                          <span className="text-amber-900 font-medium bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            {q._typeInfo.tenderNumber || '-'}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="p-3 text-slate-500">
                        {new Date(q.quotationDate).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right font-semibold text-slate-900 font-mono">
                        ₹{Number(q.grandTotal / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${q.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                              : q.status === 'SENT'
                                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
                                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/10'
                            }`}
                        >
                          {q.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(q)}
                            className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                            title="Edit Quotation in Template Canvas"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDownloadDocx(q.id, q.quotationNumber)}
                            className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                            title="Download Word (.docx)"
                          >
                            <FileText className="w-4 h-4 text-blue-600" />
                          </button>
                          <button
                            onClick={() => handleDownloadPdf(q.id, q.quotationNumber)}
                            className="p-1 text-slate-400 hover:text-slate-700 transition-colors"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          {q.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleApprove(q.id)}
                              className="p-1 text-slate-400 hover:text-emerald-600 transition-colors"
                              title="Approve Quotation"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleConvertToProject(q.id)}
                            className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                            title="Convert into Active Project"
                          >
                            <ArrowRightCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: CHOOSE QUOTATION TYPE (NORMAL VS TENDERING)                         */}
      {/* ========================================================================= */}
      {showTypeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">Select Quotation Type</h3>
              </div>
              <button
                onClick={() => setShowTypeModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Choose the layout format for your proposal. Both formats use your company's uploaded Word letterhead and support adding custom text boxes, headers, and pages.
            </p>

            <div className="grid grid-cols-1 gap-3.5">
              <button
                type="button"
                onClick={() => handleStartCreateWithType('NORMAL')}
                className="p-4 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3.5 group"
              >
                <div className="p-2.5 rounded-lg bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm group-hover:text-blue-900">
                      Normal Commercial Quotation
                    </span>
                    <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      Standard
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-normal">
                    Standard technical proposal with clean blank text boxes, schedule of rates, and addable sections.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStartCreateWithType('TENDERING')}
                className="p-4 rounded-xl border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 transition-all text-left flex items-start gap-3.5 group"
              >
                <div className="p-2.5 rounded-lg bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  <Award className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm group-hover:text-amber-900">
                      Tendering Quotation / Bid Proposal
                    </span>
                    <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Government / PWD
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-normal">
                    Includes tender NIT details, authority name, schedule of rates, and multi-page capability.
                  </p>
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowTypeModal(false)}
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
                <h3 className="font-bold text-slate-900 text-base">Company Quotation Word (.docx) Format</h3>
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

            <div className={`p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${templateInfo.hasCustom ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800 text-xs">Currently Active Format:</span>
                  {templateInfo.hasCustom ? (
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
                  {templateInfo.hasCustom ? templateInfo.name : 'starter_quotation_template.docx'}
                  {templateInfo.updatedAt && (
                    <span className="text-slate-400 font-sans ml-2">
                      (Uploaded: {new Date(templateInfo.updatedAt).toLocaleDateString()})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePreviewActiveFormat}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 rounded border border-slate-300 font-semibold text-xs shadow-2xs"
                  title="Download populated sample in this exact format"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Preview (.docx)</span>
                </button>
                {templateInfo.hasCustom && (
                  <button
                    onClick={handleRevertTemplate}
                    disabled={uploadingTemplate}
                    className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded border border-red-200 font-medium transition-colors text-xs"
                    title="Revert back to FOA System Default template"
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
                  Download a pre-formatted Word document with company letterhead, client address, and multi-page technical schedules configured.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadStarterTemplate}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold text-xs border border-slate-300 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>starter_template.docx</span>
                </button>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-3 bg-white">
                <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Step 2: Upload Company Design</span>
                </div>
                <p className="text-slate-500 text-[11px] leading-normal">
                  Customize the document with your company's official letterhead header, colors, and fonts, then upload your `.docx` file here.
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
    </div>
  );
}
