import React, { useState, useEffect, useMemo } from 'react';
import { API_BASE, apiRequest } from '../api/client';
import {
  Receipt,
  Plus,
  CreditCard,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Eye,
  X,
  Briefcase,
  Layers,
  Calendar,
  Wallet,
  ArrowRight,
  FileText,
  Upload,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Bills() {
  const { activeCompany } = useAuth();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL, JOB_WISE, DIRECT_CASH
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, PENDING, PARTIALLY_PAID, PAID

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingBill, setViewingBill] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [payingBill, setPayingBill] = useState(null);

  // Dedicated Bill & Invoice Template State (Separate from Quotations)
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateInfo, setTemplateInfo] = useState({
    hasCustom: false,
    name: '',
    updatedAt: null,
    headerImage: null,
    footerImage: null,
    headerParagraphs: [],
    footerParagraphs: [],
  });
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [templateStatusMsg, setTemplateStatusMsg] = useState('');

  // Aux state for Create Bill modal
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [availableJobs, setAvailableJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [submittingBill, setSubmittingBill] = useState(false);

  // Create Bill Form State
  const initialBillForm = {
    billType: 'JOB_WISE', // 'JOB_WISE' | 'DIRECT_CASH'
    clientId: '',
    projectId: '',
    jobId: '',
    billDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    items: [
      {
        description: '',
        quantity: 1,
        rate: '',
        taxRate: 18,
      },
    ],
  };
  const [billForm, setBillForm] = useState(initialBillForm);

  // Payment Form State
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    paymentMode: 'BANK',
    transactionReference: '',
    remarks: '',
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const loadBills = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/bills');
      setBills(res.data || []);
    } catch (e) {
      console.error('Error loading bills:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadAuxData = async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        apiRequest('/clients').catch(() => ({ data: [] })),
        apiRequest('/projects?status=ACTIVE').catch(() => ({ data: [] })),
      ]);
      setClients(clientsRes.data || []);
      setProjects(projectsRes.data || []);
    } catch (e) {
      console.error('Error loading aux data:', e);
    }
  };

  // Load dedicated Bill Template info (Separate from quotation)
  const loadTemplateInfo = async () => {
    if (!activeCompany?.id) return;
    try {
      const res = await apiRequest(`/companies/${activeCompany.id}/settings`);
      const s = res.data?.settings || {};
      const billFmt = res.data?.activeBillFormat || {};
      const hasCustom =
        res.data?.hasCustomBillTemplate === true ||
        Boolean(s.billTemplateKey);

      const headerImg =
        res.data?.billTemplateHeaderImage ||
        billFmt.headerImage ||
        s.billHeaderImage ||
        null;
      const footerImg =
        res.data?.billTemplateFooterImage ||
        billFmt.footerImage ||
        s.billFooterImage ||
        null;
      const headerParas =
        res.data?.billTemplateHeaderParagraphs ||
        billFmt.headerParagraphs ||
        s.billHeaderParagraphs ||
        [];
      const footerParas =
        res.data?.billTemplateFooterParagraphs ||
        billFmt.footerParagraphs ||
        s.billFooterParagraphs ||
        [];

      if (hasCustom) {
        setTemplateInfo({
          hasCustom: true,
          name: s.billTemplateName || billFmt.name || 'Custom Invoice Template.docx',
          updatedAt: s.billTemplateUpdatedAt || billFmt.updatedAt,
          headerImage: headerImg,
          footerImage: footerImg,
          headerParagraphs: headerParas,
          footerParagraphs: footerParas,
        });
      } else {
        setTemplateInfo({
          hasCustom: false,
          name: 'FOA System Default Invoice Format',
          updatedAt: null,
          headerImage: null,
          footerImage: null,
          headerParagraphs: [],
          footerParagraphs: [],
        });
      }
    } catch (err) {
      console.warn('Error loading bill template settings:', err);
    }
  };

  useEffect(() => {
    loadBills();
    loadAuxData();
    loadTemplateInfo();
  }, [activeCompany]);

  // Handle dedicated invoice template upload
  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      alert('Only Word (.docx) documents are supported for bill templates.');
      return;
    }
    try {
      setUploadingTemplate(true);
      const token = localStorage.getItem('foa_access_token');
      const formData = new FormData();
      formData.append('template', file);
      const res = await fetch(`${API_BASE}/companies/${activeCompany?.id}/bill-template`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': activeCompany?.id,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to upload bill template');
      setTemplateStatusMsg('Invoice Word template successfully uploaded and activated for this company!');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to upload bill template');
    } finally {
      setUploadingTemplate(false);
    }
  };

  // Revert bill template to system default
  const handleRevertTemplate = async () => {
    if (!confirm('Revert back to FOA System Default Invoice format?')) return;
    try {
      await apiRequest(`/companies/${activeCompany?.id}/bill-template`, {
        method: 'DELETE',
      });
      setTemplateStatusMsg('Reverted to system default invoice format.');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to revert bill template');
    }
  };

  // Download starter sample bill template
  const handleDownloadSampleTemplate = async () => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const res = await fetch(`${API_BASE}/companies/bill-template/sample`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to download starter invoice template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'starter_invoice_template.docx';
      a.click();
    } catch (e) {
      alert(e.message || 'Error downloading sample invoice template');
    }
  };

  // Download preview of populated invoice template
  const handlePreviewInvoiceTemplate = async () => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const res = await fetch(`${API_BASE}/companies/${activeCompany?.id}/bill-template/preview`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': activeCompany?.id,
        },
      });
      if (!res.ok) throw new Error('Failed to generate template preview');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = templateInfo.hasCustom ? 'company_invoice_custom_preview.docx' : 'default_invoice_preview.docx';
      a.click();
    } catch (e) {
      alert(e.message || 'Error previewing template');
    }
  };

  // When project changes in Create Bill modal, load jobs under that project
  const handleProjectChange = async (projectId) => {
    const selectedProj = projects.find((p) => p.id === projectId);
    setBillForm((prev) => ({
      ...prev,
      projectId,
      jobId: '',
      clientId: selectedProj?.clientId || prev.clientId,
    }));

    if (!projectId) {
      setAvailableJobs([]);
      return;
    }

    try {
      setLoadingJobs(true);
      const jobsRes = await apiRequest(`/jobs?projectId=${projectId}`);
      setAvailableJobs(jobsRes.data || []);
    } catch (err) {
      console.error('Error loading project jobs:', err);
      setAvailableJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  };

  // Line item manipulation
  const handleItemChange = (index, field, value) => {
    const newItems = [...billForm.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setBillForm((prev) => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    setBillForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, rate: '', taxRate: 18 }],
    }));
  };

  const handleRemoveItem = (index) => {
    if (billForm.items.length <= 1) return;
    setBillForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Computed totals for the Create Bill modal
  const formCalculations = useMemo(() => {
    let mainAmount = 0;
    let taxAmount = 0;

    billForm.items.forEach((item) => {
      const qty = parseFloat(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      const taxRate = parseFloat(item.taxRate) || 0;
      const itemMain = qty * rate;
      const itemTax = (itemMain * taxRate) / 100;

      mainAmount += itemMain;
      taxAmount += itemTax;
    });

    const totalAmount = mainAmount + taxAmount;
    return { mainAmount, taxAmount, totalAmount };
  }, [billForm.items]);

  // Overall KPI statistics
  const metrics = useMemo(() => {
    let totalBilled = 0;
    let totalMain = 0;
    let totalTax = 0;
    let totalReceived = 0;
    let totalOutstanding = 0;

    bills.forEach((b) => {
      totalBilled += Number(b.totalAmount || 0) / 100;
      totalMain += Number(b.mainAmount || 0) / 100;
      totalTax += Number(b.taxAmount || 0) / 100;
      totalReceived += Number(b.totalReceived || 0) / 100;
      totalOutstanding += Number(b.outstandingAmount || 0) / 100;
    });

    return { totalBilled, totalMain, totalTax, totalReceived, totalOutstanding };
  }, [bills]);

  // Filtered bills
  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      if (typeFilter !== 'ALL' && b.billType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && b.paymentStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const numMatch = b.billNumber?.toLowerCase().includes(q);
        const clientMatch = b.client?.clientName?.toLowerCase().includes(q);
        const projMatch = b.project?.projectName?.toLowerCase().includes(q);
        const jobMatch = b.job?.jobName?.toLowerCase().includes(q);
        if (!numMatch && !clientMatch && !projMatch && !jobMatch) return false;
      }
      return true;
    });
  }, [bills, typeFilter, statusFilter, search]);

  // Handle Create Bill Submit
  const handleCreateBill = async (e) => {
    e.preventDefault();
    if (!activeCompany?.id) {
      alert('Please select an active company first.');
      return;
    }

    if (billForm.billType === 'JOB_WISE') {
      if (!billForm.projectId) {
        alert('Please select a project for Job-Wise billing.');
        return;
      }
      if (!billForm.jobId) {
        alert('Please select a job for Job-Wise billing.');
        return;
      }
    }

    // Validate items
    for (let i = 0; i < billForm.items.length; i++) {
      const it = billForm.items[i];
      if (!it.description?.trim()) {
        alert(`Please enter a description for item #${i + 1}`);
        return;
      }
      if (!it.rate || Number(it.rate) <= 0) {
        alert(`Please enter a valid rate for item #${i + 1}`);
        return;
      }
    }

    try {
      setSubmittingBill(true);
      const payload = {
        companyId: activeCompany.id,
        billType: billForm.billType,
        clientId: billForm.clientId || undefined,
        projectId: billForm.billType === 'JOB_WISE' ? billForm.projectId : undefined,
        jobId: billForm.billType === 'JOB_WISE' ? billForm.jobId : undefined,
        billDate: billForm.billDate,
        dueDate: billForm.dueDate || undefined,
        items: billForm.items.map((it) => ({
          description: it.description.trim(),
          quantity: Number(it.quantity) || 1,
          rate: Number(it.rate),
          taxRate: Number(it.taxRate) || 0,
        })),
      };

      await apiRequest('/bills', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      alert('Bill generated successfully!');
      setShowCreateModal(false);
      setBillForm(initialBillForm);
      setAvailableJobs([]);
      loadBills();
    } catch (err) {
      alert(err.message || 'Failed to create bill');
    } finally {
      setSubmittingBill(false);
    }
  };

  // Open Bill Details Modal
  const handleOpenDetails = async (bill) => {
    try {
      setLoadingDetails(true);
      setViewingBill(bill);
      const res = await apiRequest(`/bills/${bill.id}`);
      setViewingBill(res.data);
    } catch (err) {
      console.error('Error fetching bill details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Handle Record Payment (Part or Full)
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payingBill) return;

    const amt = Number(paymentForm.amount);
    const maxOutstanding = Number(payingBill.outstandingAmount || 0) / 100;

    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid positive payment amount.');
      return;
    }

    if (amt > maxOutstanding + 0.01) {
      alert(`Payment amount (₹${amt}) cannot exceed outstanding balance of ₹${maxOutstanding.toLocaleString('en-IN')}`);
      return;
    }

    try {
      setSubmittingPayment(true);
      await apiRequest('/payments', {
        method: 'POST',
        body: JSON.stringify({
          billId: payingBill.id,
          amount: amt,
          paymentDate: new Date().toISOString().split('T')[0],
          paymentMode: paymentForm.paymentMode,
          transactionReference: paymentForm.transactionReference,
          remarks: paymentForm.remarks,
        }),
      });

      alert(`Payment of ₹${amt.toLocaleString('en-IN')} recorded successfully!`);
      setPayingBill(null);
      setPaymentForm({ amount: '', paymentMode: 'BANK', transactionReference: '', remarks: '' });
      loadBills();
      if (viewingBill && viewingBill.id === payingBill.id) {
        handleOpenDetails(payingBill);
      }
    } catch (err) {
      alert(err.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Download Invoice PDF
  const handleDownloadPdf = async (bill) => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const companyId = localStorage.getItem('foa_active_company_id');
      const res = await fetch(`${API_BASE}/bills/${bill.id}/pdf`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': companyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate PDF');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bill.billNumber || 'invoice'}.pdf`;
      a.click();
    } catch (e) {
      alert('Error downloading PDF invoice: ' + e.message);
    }
  };

  // Download Invoice DOCX
  const handleDownloadDocx = async (bill) => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const companyId = localStorage.getItem('foa_active_company_id');
      const res = await fetch(`${API_BASE}/bills/${bill.id}/docx`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': companyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate Word document');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bill.billNumber || 'invoice'}.docx`;
      a.click();
    } catch (e) {
      alert('Error downloading Word invoice: ' + e.message);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 text-white flex items-center justify-center shadow-soft-sm">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Billing & Invoices</h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  {bills.length} Invoices
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage Job-Wise and Direct Cash bills, track Main + TAX, and log partial payments
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Format Indicator Pill (Dedicated Bill Template vs System Default) */}
          <button
            onClick={() => {
              setTemplateStatusMsg('');
              setShowTemplateModal(true);
            }}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
              templateInfo.hasCustom
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-2xs'
            }`}
            title="Configure Separate Invoice & Bill Format"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                templateInfo.hasCustom ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
              }`}
            />
            <span>
              {templateInfo.hasCustom ? 'Company Invoice Format' : 'Default Invoice Format'}
            </span>
            <FileText className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
          </button>

          <button
            onClick={() => {
              setBillForm(initialBillForm);
              setAvailableJobs([]);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold rounded-lg shadow-soft-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Bill</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Total = Main + Tax, Received, Outstanding */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-soft-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-slate-300 group-hover:bg-slate-500 transition-colors" />
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Billed
          </span>
          <span className="text-xl font-extrabold text-slate-900 mt-1 block tabular-nums">
            ₹{metrics.totalBilled.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block font-medium">{bills.length} Total Bills</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-soft-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500 group-hover:bg-indigo-600 transition-colors" />
          <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">
            Main (Taxable)
          </span>
          <span className="text-xl font-extrabold text-indigo-950 mt-1 block tabular-nums">
            ₹{metrics.totalMain.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-indigo-500 mt-0.5 block font-medium">Base Revenue</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-soft-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-purple-500 group-hover:bg-purple-600 transition-colors" />
          <span className="text-[11px] font-bold text-purple-600 uppercase tracking-wider block">
            Total TAX
          </span>
          <span className="text-xl font-extrabold text-purple-950 mt-1 block tabular-nums">
            ₹{metrics.totalTax.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-purple-500 mt-0.5 block font-medium">GST / Tax Component</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/20 shadow-soft-sm relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500 group-hover:bg-emerald-600 transition-colors" />
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
            Total Received
          </span>
          <span className="text-xl font-extrabold text-emerald-800 mt-1 block tabular-nums">
            ₹{metrics.totalReceived.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
            {metrics.totalBilled > 0
              ? `${Math.round((metrics.totalReceived / metrics.totalBilled) * 100)}% Collected`
              : '0% Collected'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200/80 bg-rose-50/20 shadow-soft-sm col-span-2 md:col-span-1 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500 group-hover:bg-rose-600 transition-colors" />
          <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider block">
            Outstanding Due
          </span>
          <span className="text-xl font-extrabold text-rose-800 mt-1 block tabular-nums">
            ₹{metrics.totalOutstanding.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-rose-600 font-semibold mt-0.5 block">Pending Receivables</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-soft-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-84">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Bill #, Client, Project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Bill Type Filter */}
          <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-lg text-xs font-semibold text-slate-600 border border-slate-200/60">
            <button
              onClick={() => setTypeFilter('ALL')}
              className={`px-3 py-1 rounded-md transition-all ${
                typeFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setTypeFilter('JOB_WISE')}
              className={`px-3 py-1 rounded-md transition-all ${
                typeFilter === 'JOB_WISE' ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Job-Wise
            </button>
            <button
              onClick={() => setTypeFilter('DIRECT_CASH')}
              className={`px-3 py-1 rounded-md transition-all ${
                typeFilter === 'DIRECT_CASH' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Direct Cash
            </button>
          </div>

          {/* Payment Status Filter */}
          <div className="flex items-center gap-1.5 ml-auto md:ml-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer shadow-2xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bills Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-soft-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading bills...</div>
        ) : filteredBills.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">No bills found</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Create a Job-Wise or Direct Cash bill to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Bill Details</th>
                  <th className="px-4 py-3">Type & Context</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3 text-right">Main (Base)</th>
                  <th className="px-4 py-3 text-right">TAX</th>
                  <th className="px-4 py-3 text-right">Total Bill</th>
                  <th className="px-4 py-3 text-right">Received</th>
                  <th className="px-4 py-3 text-right">Outstanding Due</th>
                  <th className="px-4 py-3 text-center">Payment Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBills.map((b) => {
                  const main = Number(b.mainAmount || 0) / 100;
                  const tax = Number(b.taxAmount || 0) / 100;
                  const total = Number(b.totalAmount || 0) / 100;
                  const received = Number(b.totalReceived || 0) / 100;
                  const outstanding = Number(b.outstandingAmount || 0) / 100;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Bill # & Date */}
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleOpenDetails(b)}
                          className="font-mono font-bold text-blue-600 hover:text-blue-800 hover:underline text-left block"
                        >
                          {b.billNumber}
                        </button>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {b.billDate ? new Date(b.billDate).toLocaleDateString() : 'N/A'}
                        </span>
                      </td>

                      {/* Type & Context */}
                      <td className="px-4 py-3">
                        {b.billType === 'JOB_WISE' ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <Briefcase className="w-3 h-3" />
                              Job Wise
                            </span>
                            {b.project && (
                              <div className="text-[11px] text-slate-700 font-medium truncate max-w-[150px]">
                                {b.project.projectName}
                              </div>
                            )}
                            {b.job && (
                              <div className="text-[10px] text-slate-500 font-mono truncate max-w-[150px]">
                                {b.job.jobName}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Wallet className="w-3 h-3" />
                              Direct Cash
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">Over the counter</div>
                          </div>
                        )}
                      </td>

                      {/* Client */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">
                          {b.client?.clientName || 'Counter Sale / Walk-in'}
                        </div>
                        {b.client?.clientCode && (
                          <div className="text-[10px] text-slate-400 font-mono">{b.client.clientCode}</div>
                        )}
                      </td>

                      {/* Main */}
                      <td className="px-4 py-3 text-right font-medium text-slate-700 tabular-nums">
                        ₹{main.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>

                      {/* Tax */}
                      <td className="px-4 py-3 text-right font-medium text-purple-700 tabular-nums">
                        ₹{tax.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>

                      {/* Total = Main + Tax */}
                      <td className="px-4 py-3 text-right font-bold text-slate-900 bg-slate-50/50 tabular-nums">
                        ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>

                      {/* Received */}
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                        ₹{received.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>

                      {/* Outstanding Due */}
                      <td className="px-4 py-3 text-right font-bold text-rose-700 tabular-nums">
                        ₹{outstanding.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>

                      {/* Payment Status */}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            b.paymentStatus === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : b.paymentStatus === 'PARTIALLY_PAID'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {b.paymentStatus === 'PAID' && <CheckCircle2 className="w-3 h-3" />}
                          {b.paymentStatus === 'PARTIALLY_PAID' && <Clock className="w-3 h-3" />}
                          {b.paymentStatus === 'PENDING' && <AlertCircle className="w-3 h-3" />}
                          {b.paymentStatus}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View details */}
                          <button
                            onClick={() => handleOpenDetails(b)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                            title="View Invoice Document"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* PDF */}
                          <button
                            onClick={() => handleDownloadPdf(b)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Download Invoice PDF (uses company invoice format)"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Pay / Part-payment button */}
                          {b.paymentStatus !== 'PAID' && (
                            <button
                              onClick={() => {
                                setPayingBill(b);
                                setPaymentForm({
                                  amount: outstanding,
                                  paymentMode: 'BANK',
                                  transactionReference: '',
                                  remarks: '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold shadow-2xs transition-colors"
                              title="Record Partial or Full Payment"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Pay</span>
                            </button>
                          )}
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

      {/* ======================================================== */}
      {/* BILL DETAILS MODAL (Dedicated Invoice Canvas) */}
      {/* ======================================================== */}
      {viewingBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
          <div className="bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 w-full max-w-4xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
            {/* Modal Control Header */}
            <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Invoice Viewer: {viewingBill.billNumber}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      Issued: {viewingBill.billDate ? new Date(viewingBill.billDate).toLocaleDateString() : 'N/A'}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-blue-700">
                      {viewingBill.billType === 'JOB_WISE' ? 'Job Wise Billing' : 'Direct Cash Billing'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Format Settings button */}
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                    templateInfo.hasCustom
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                  title="Configure Invoice & Bill Letterhead Format"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      templateInfo.hasCustom ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
                    }`}
                  />
                  <span>{templateInfo.hasCustom ? 'Company Format' : 'Default Format'}</span>
                </button>

                {/* Download PDF button */}
                <button
                  onClick={() => handleDownloadPdf(viewingBill)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                  title="Download invoice as PDF"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                {/* Download DOCX button */}
                <button
                  onClick={() => handleDownloadDocx(viewingBill)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold"
                  title="Download invoice in Word (.docx) format"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Word (.docx)</span>
                </button>

                <button
                  onClick={() => setViewingBill(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: A4 Paper Representation */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
              {/* A4 Paper Canvas */}
              <div className="bg-white rounded-xl shadow-md border border-slate-300/80 p-6 sm:p-10 space-y-6 max-w-3xl mx-auto">
                {/* 1. Header: Uploaded Invoice Letterhead (Image or Formatted Text) OR Standard System Header */}
                {templateInfo.hasCustom && (templateInfo.headerImage || (templateInfo.headerParagraphs && templateInfo.headerParagraphs.length > 0)) ? (
                  <div className="space-y-3">
                    {templateInfo.headerImage ? (
                      <div className="w-full rounded-lg overflow-hidden border border-slate-200 shadow-2xs bg-white">
                        <img
                          src={templateInfo.headerImage}
                          alt="Company Uploaded Invoice Header"
                          className="w-full h-auto object-contain block max-h-[150px]"
                        />
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-1">
                        {(templateInfo.headerParagraphs || []).map((p, pIdx) => (
                          <div
                            key={pIdx}
                            className={`${
                              p.align === 'center'
                                ? 'text-center'
                                : p.align === 'right'
                                ? 'text-right'
                                : 'text-left'
                            }`}
                          >
                            {(p.runs || []).map((r, rIdx) => (
                              <span
                                key={rIdx}
                                style={{
                                  color: r.color || undefined,
                                  fontSize: r.sz ? `${Math.min(24, Math.max(12, r.sz))}px` : undefined,
                                }}
                                className={`${r.isBold ? 'font-bold' : 'font-medium'}`}
                              >
                                {r.text}
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Metadata Strip below custom letterhead */}
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-4 py-2">
                      <span className="text-sm font-extrabold text-slate-900 tracking-wide">
                        TAX INVOICE
                      </span>
                      <div className="flex items-center gap-4 text-xs font-medium text-slate-700">
                        <span>
                          Invoice #: <strong className="text-slate-900 font-mono">{viewingBill.billNumber}</strong>
                        </span>
                        <span>
                          Date: <strong>{viewingBill.billDate ? new Date(viewingBill.billDate).toLocaleDateString() : 'N/A'}</strong>
                        </span>
                        <span>
                          Due: <strong>{viewingBill.dueDate ? new Date(viewingBill.dueDate).toLocaleDateString() : 'Immediate'}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-b-2 border-blue-600 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-black text-blue-950 tracking-tight">
                        TAX INVOICE
                      </h1>
                      <p className="text-xs text-slate-500 font-medium">Original for Recipient</p>
                      <div className="mt-3 text-xs text-slate-600 space-y-0.5">
                        <div className="font-bold text-slate-800 text-sm">
                          {viewingBill.company?.companyName || activeCompany?.companyName || 'FOA Tenant Company'}
                        </div>
                        {activeCompany?.addressLine && <div>{activeCompany.addressLine}</div>}
                        <div>
                          GSTIN: <span className="font-mono font-medium">{activeCompany?.gstin || 'Unregistered'}</span>
                          {activeCompany?.pan && <span className="ml-2 font-mono">PAN: {activeCompany.pan}</span>}
                        </div>
                        <div>Email: {activeCompany?.email || '-'} | Phone: {activeCompany?.phone || '-'}</div>
                      </div>
                    </div>

                    <div className="text-right text-xs space-y-1">
                      <div className="inline-block bg-blue-50 text-blue-900 border border-blue-200 px-3 py-1 rounded font-mono font-bold text-sm">
                        {viewingBill.billNumber}
                      </div>
                      <div className="text-slate-500">
                        Invoice Date:{' '}
                        <strong className="text-slate-800">
                          {viewingBill.billDate ? new Date(viewingBill.billDate).toLocaleDateString() : 'N/A'}
                        </strong>
                      </div>
                      <div className="text-slate-500">
                        Due Date:{' '}
                        <strong className="text-slate-800">
                          {viewingBill.dueDate ? new Date(viewingBill.dueDate).toLocaleDateString() : 'Immediate'}
                        </strong>
                      </div>
                      <div className="text-slate-500">
                        Billing Mode:{' '}
                        <strong className="text-slate-800">
                          {viewingBill.billType === 'JOB_WISE' ? 'Job Wise' : 'Direct Cash'}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Billed To & Context Boxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                      BILLED TO (CLIENT)
                    </span>
                    <div className="font-bold text-slate-900 text-sm">
                      {viewingBill.client?.clientName || 'Counter Customer / Walk-In'}
                    </div>
                    {viewingBill.client?.gstin && (
                      <div className="text-[11px] text-slate-600">
                        GSTIN: <span className="font-mono font-semibold">{viewingBill.client.gstin}</span>
                      </div>
                    )}
                    {viewingBill.client?.phone && (
                      <div className="text-[11px] text-slate-500">Phone: {viewingBill.client.phone}</div>
                    )}
                    {viewingBill.client?.email && (
                      <div className="text-[11px] text-slate-500">Email: {viewingBill.client.email}</div>
                    )}
                  </div>

                  <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                      {viewingBill.billType === 'JOB_WISE' ? 'PROJECT & JOB CONTEXT' : 'BILLING CLASSIFICATION'}
                    </span>
                    {viewingBill.billType === 'JOB_WISE' ? (
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900">
                          Project: {viewingBill.project?.projectName || 'Linked Project'}
                        </div>
                        <div className="text-xs text-slate-600 font-mono">
                          Job: {viewingBill.job?.jobName || 'Linked Job'} ({viewingBill.job?.jobNumber || '-'})
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1">
                          Progressive Milestone / Contract billing
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="font-semibold text-emerald-800">Direct Cash Counter Sale</div>
                        <div className="text-xs text-slate-500">
                          Over the counter point-of-sale invoice
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Items Table */}
                <div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead
                        className={`${
                          templateInfo.hasCustom ? 'bg-emerald-700' : 'bg-blue-700'
                        } text-white font-semibold text-[10px] uppercase`}
                      >
                        <tr>
                          <th className="px-3 py-2.5">#</th>
                          <th className="px-3 py-2.5">Item Description</th>
                          <th className="px-3 py-2.5 text-right">Qty</th>
                          <th className="px-3 py-2.5 text-right">Rate</th>
                          <th className="px-3 py-2.5 text-right">Main (Base)</th>
                          <th className="px-3 py-2.5 text-right">TAX %</th>
                          <th className="px-3 py-2.5 text-right">TAX Amount</th>
                          <th className="px-3 py-2.5 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {viewingBill.billItems?.map((it, idx) => {
                          const itMain = Number(it.taxableAmount || 0) / 100;
                          const itTax = Number(it.taxAmount || 0) / 100;
                          const itTotal = Number(it.totalAmount || 0) / 100;
                          const itRate = Number(it.rate || 0) / 100;

                          return (
                            <tr key={it.id || idx} className="hover:bg-slate-50/60">
                              <td className="px-3 py-2.5 text-slate-400 font-mono">{idx + 1}</td>
                              <td className="px-3 py-2.5 font-medium text-slate-800">
                                {it.description}
                              </td>
                              <td className="px-3 py-2.5 text-right text-slate-600">{it.quantity}</td>
                              <td className="px-3 py-2.5 text-right text-slate-600">
                                ₹{itRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2.5 text-right font-medium text-indigo-700">
                                ₹{itMain.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2.5 text-right text-slate-500 font-mono">
                                {it.taxRate}%
                              </td>
                              <td className="px-3 py-2.5 text-right font-medium text-purple-700">
                                ₹{itTax.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2.5 text-right font-bold text-slate-900 bg-slate-50/50">
                                ₹{itTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. Financial Calculation Summary: Total = Main + TAX */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
                  <div className="text-xs text-slate-500 space-y-1 max-w-xs">
                    <span className="font-semibold text-slate-700 block">Terms & Remarks:</span>
                    <p className="text-[11px] leading-relaxed">
                      1. Invoices are subject to applicable taxes under statutory regulations.
                      <br />
                      2. Payment is due as per agreed milestone terms.
                    </p>
                  </div>

                  <div className="w-full sm:w-72 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Main (Taxable Amount):</span>
                      <span className="font-semibold text-indigo-900">
                        ₹{(Number(viewingBill.mainAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">TAX (GST Component):</span>
                      <span className="font-semibold text-purple-900">
                        + ₹{(Number(viewingBill.taxAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200">
                      <span className="font-bold text-slate-900 text-sm">Grand Total (Main + TAX):</span>
                      <span className="font-extrabold text-blue-900 text-sm">
                        ₹{(Number(viewingBill.totalAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-emerald-700 font-semibold">Total Received:</span>
                      <span className="font-semibold text-emerald-700">
                        ₹{(Number(viewingBill.totalReceived || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200">
                      <span className="text-rose-700 font-bold">Outstanding Balance Due:</span>
                      <span className="font-bold text-rose-700">
                        ₹{(Number(viewingBill.outstandingAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5. Footer: Uploaded Invoice Letterhead Footer (Image or Formatted Text) OR Default System Footer */}
                {templateInfo.hasCustom && (templateInfo.footerImage || (templateInfo.footerParagraphs && templateInfo.footerParagraphs.length > 0)) ? (
                  <div className="pt-4 border-t border-slate-200">
                    {templateInfo.footerImage ? (
                      <img
                        src={templateInfo.footerImage}
                        alt="Company Uploaded Invoice Footer"
                        className="w-full h-auto object-contain block max-h-[90px] rounded"
                      />
                    ) : (
                      <div className="space-y-1">
                        {(templateInfo.footerParagraphs || []).map((p, pIdx) => (
                          <div
                            key={pIdx}
                            className={`text-xs ${
                              p.align === 'center'
                                ? 'text-center'
                                : p.align === 'right'
                                ? 'text-right'
                                : 'text-left'
                            }`}
                          >
                            {(p.runs || []).map((r, rIdx) => (
                              <span
                                key={rIdx}
                                style={{ color: r.color || undefined }}
                                className={`${r.isBold ? 'font-bold' : 'font-normal'} text-slate-600`}
                              >
                                {r.text}
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 gap-2">
                    <span>This is a computer-generated tax invoice issued via Front Office Automation.</span>
                    <span className="font-medium text-slate-600">Authorized Signatory</span>
                  </div>
                )}
              </div>

              {/* 6. Payment Tracking & History Section */}
              <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-xs border border-slate-200 p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <h4 className="font-bold text-slate-800">
                      Payment Tracking & Part-Payment History
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                      viewingBill.paymentStatus === 'PAID'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : viewingBill.paymentStatus === 'PARTIALLY_PAID'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {viewingBill.paymentStatus}
                  </span>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-emerald-700 font-semibold">
                      Received: ₹{(Number(viewingBill.totalReceived || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-rose-700 font-bold">
                      Outstanding: ₹{(Number(viewingBill.outstandingAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          viewingBill.totalAmount > 0
                            ? Math.round(
                                (Number(viewingBill.totalReceived || 0) / Number(viewingBill.totalAmount)) * 100
                              )
                            : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Recorded Payments List */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Payment Receipts
                  </span>
                  {viewingBill.payments && viewingBill.payments.length > 0 ? (
                    <div className="space-y-1.5">
                      {viewingBill.payments.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-2.5 bg-emerald-50/40 border border-emerald-100 rounded-lg text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-800">
                              ₹{(Number(p.amount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </span>
                            <span className="text-[11px] text-slate-500 ml-2">
                              via {p.paymentMode}
                            </span>
                            {p.transactionReference && (
                              <span className="text-[10px] text-slate-400 ml-2 font-mono">
                                Ref: {p.transactionReference}
                              </span>
                            )}
                            {p.remarks && (
                              <div className="text-[10px] text-slate-500 mt-0.5">Note: {p.remarks}</div>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-100">
                      No payments recorded yet for this bill.
                    </div>
                  )}
                </div>

                {/* Quick record payment if outstanding remains */}
                {viewingBill.paymentStatus !== 'PAID' && (
                  <div className="pt-3 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => {
                        setPayingBill(viewingBill);
                        setPaymentForm({
                          amount: Number(viewingBill.outstandingAmount || 0) / 100,
                          paymentMode: 'BANK',
                          transactionReference: '',
                          remarks: '',
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Record Payment for this Bill</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SEPARATE BILL / INVOICE TEMPLATE MODAL */}
      {/* ======================================================== */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Bill & Invoice Letterhead Format
                  </h3>
                  <p className="text-xs text-slate-500">
                    Separate company template specifically for Invoices & Bills
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowTemplateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {templateStatusMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium">
                {templateStatusMsg}
              </div>
            )}

            {/* Active Status Box */}
            <div
              className={`p-4 rounded-xl border ${
                templateInfo.hasCustom
                  ? 'bg-emerald-50/50 border-emerald-300'
                  : 'bg-slate-50 border-slate-200'
              } space-y-2 text-xs`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    templateInfo.hasCustom ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                />
                <span className="font-bold text-slate-900">
                  {templateInfo.hasCustom
                    ? 'Active Company Invoice Template'
                    : 'System Default Invoice Format Active'}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                {templateInfo.hasCustom ? (
                  <>
                    Template file: <strong className="font-mono text-emerald-900">{templateInfo.name}</strong>
                    {templateInfo.updatedAt && (
                      <span className="block text-slate-400 text-[10px] mt-0.5">
                        Uploaded on: {new Date(templateInfo.updatedAt).toLocaleDateString()}
                      </span>
                    )}
                  </>
                ) : (
                  'No company invoice template uploaded. Invoices are generated using the FOA standard Tax Invoice format.'
                )}
              </p>
            </div>

            {/* Quick Actions for Starter Sample and Preview */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleTemplate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Starter Invoice Template (.docx)</span>
              </button>

              <button
                type="button"
                onClick={handlePreviewInvoiceTemplate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preview Populated (.docx)</span>
              </button>
            </div>

            {/* Upload Area */}
            <div className="space-y-3">
              <label className="font-semibold text-slate-700 text-xs block">
                {templateInfo.hasCustom
                  ? 'Replace / Upload New Invoice Word (.docx) Template'
                  : 'Upload Company Invoice Word (.docx) Template'}
              </label>

              <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50/50 group">
                <Upload className="w-8 h-8 text-slate-400 group-hover:text-blue-600 mb-2 transition-colors" />
                <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-700">
                  {uploadingTemplate ? 'Uploading and extracting letterhead...' : 'Click to select Word document (.docx)'}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  Contains company logo, letterhead headers, footers & invoice design
                </span>
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleUploadTemplate}
                  disabled={uploadingTemplate}
                  className="hidden"
                />
              </label>

              {templateInfo.hasCustom && (
                <button
                  type="button"
                  onClick={handleRevertTemplate}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revert to System Default Invoice Format</span>
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CREATE BILL MODAL (Job-Wise & Direct Cash) */}
      {/* ======================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create New Bill</h3>
                <p className="text-xs text-slate-500">
                  Select billing type: Job-Wise (Project & Job) or Direct Cash
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateBill} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* Type Switcher */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Select Billing Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setBillForm((prev) => ({
                        ...prev,
                        billType: 'JOB_WISE',
                      }))
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      billForm.billType === 'JOB_WISE'
                        ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Briefcase
                        className={`w-4 h-4 ${
                          billForm.billType === 'JOB_WISE' ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="font-bold text-slate-900">i) Job Wise Bill</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Billed against a specific Project & Job with contract & milestone tracking.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setBillForm((prev) => ({
                        ...prev,
                        billType: 'DIRECT_CASH',
                        projectId: '',
                        jobId: '',
                      }))
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      billForm.billType === 'DIRECT_CASH'
                        ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Wallet
                        className={`w-4 h-4 ${
                          billForm.billType === 'DIRECT_CASH' ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="font-bold text-slate-900">ii) Direct Cash Bill</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Direct point-of-sale / over-the-counter billing without linking to any project/job.
                    </p>
                  </button>
                </div>
              </div>

              {/* Conditional Fields based on Bill Type */}
              {billForm.billType === 'JOB_WISE' ? (
                <div className="p-4 bg-blue-50/40 rounded-xl border border-blue-100 space-y-3">
                  <div className="font-semibold text-blue-900 flex items-center gap-1.5 text-xs">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>Project & Job Linkage (Required for Job-Wise Billing)</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Select Project *</label>
                      <select
                        required
                        value={billForm.projectId}
                        onChange={(e) => handleProjectChange(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">-- Choose Project --</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.projectNumber ? `[${p.projectNumber}] ` : ''}
                            {p.projectName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-slate-700 block mb-1">
                        Select Job under Project *
                      </label>
                      <select
                        required
                        disabled={!billForm.projectId || loadingJobs}
                        value={billForm.jobId}
                        onChange={(e) => setBillForm({ ...billForm, jobId: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">
                          {loadingJobs
                            ? 'Loading jobs...'
                            : availableJobs.length === 0
                            ? '-- No jobs found for this project --'
                            : '-- Choose Job --'}
                        </option>
                        {availableJobs.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.jobNumber ? `[${j.jobNumber}] ` : ''}
                            {j.jobName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-medium text-slate-700 block mb-1">Client (Auto-linked)</label>
                    <select
                      value={billForm.clientId}
                      onChange={(e) => setBillForm({ ...billForm, clientId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">-- Optional / Select Client --</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.clientName} {c.clientCode ? `(${c.clientCode})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-emerald-50/40 rounded-xl border border-emerald-100 space-y-3">
                  <div className="font-semibold text-emerald-900 flex items-center gap-1.5 text-xs">
                    <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Direct Cash Customer Information</span>
                  </div>

                  <div>
                    <label className="font-medium text-slate-700 block mb-1">
                      Customer / Client (Optional for Direct Cash)
                    </label>
                    <select
                      value={billForm.clientId}
                      onChange={(e) => setBillForm({ ...billForm, clientId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">-- Counter Customer / Walk-In --</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.clientName} {c.clientCode ? `(${c.clientCode})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Bill Date *</label>
                  <input
                    type="date"
                    required
                    value={billForm.billDate}
                    onChange={(e) => setBillForm({ ...billForm, billDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={billForm.dueDate}
                    onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
                  />
                </div>
              </div>

              {/* Line Items: Description, Quantity, Rate, Tax Rate */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold text-slate-800">
                    Bill Items & Components (Total = Main + TAX) *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {billForm.items.map((item, idx) => {
                    const itemQty = parseFloat(item.quantity) || 0;
                    const itemRate = parseFloat(item.rate) || 0;
                    const itemTaxRate = parseFloat(item.taxRate) || 0;
                    const itemMain = itemQty * itemRate;
                    const itemTax = (itemMain * itemTaxRate) / 100;
                    const itemTotal = itemMain + itemTax;

                    return (
                      <div
                        key={idx}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                      >
                        <div className="flex items-start gap-2">
                          <span className="w-5 text-center font-bold text-slate-400 mt-2 text-xs">
                            {idx + 1}.
                          </span>
                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <div className="sm:col-span-6">
                              <input
                                type="text"
                                required
                                placeholder="Item description or service..."
                                value={item.description}
                                onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <input
                                type="number"
                                min="0.01"
                                step="any"
                                required
                                placeholder="Qty"
                                value={item.quantity}
                                onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                required
                                placeholder="Rate (₹)"
                                value={item.rate}
                                onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <select
                                value={item.taxRate}
                                onChange={(e) => handleItemChange(idx, 'taxRate', e.target.value)}
                                className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                              >
                                <option value="0">0% GST</option>
                                <option value="5">5% GST</option>
                                <option value="12">12% GST</option>
                                <option value="18">18% GST</option>
                                <option value="28">28% GST</option>
                              </select>
                            </div>
                          </div>

                          {billForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg mt-0.5"
                              title="Delete Row"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* Breakdown per item */}
                        <div className="flex items-center justify-end gap-3 text-[11px] text-slate-500 pr-2">
                          <span>
                            Main: <strong className="text-slate-700">₹{itemMain.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
                          </span>
                          <span>+</span>
                          <span>
                            TAX ({itemTaxRate}%): <strong className="text-purple-700">₹{itemTax.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
                          </span>
                          <span>=</span>
                          <span className="font-bold text-slate-900">
                            Line Total: ₹{itemTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Real-time Financial Breakdown: Total = Main + TAX */}
              <div className="bg-slate-900 text-white p-4 rounded-xl space-y-2">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Amount Breakdown: Total = Main + TAX
                </div>
                <div className="grid grid-cols-3 gap-3 pt-1 border-t border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Main (Taxable Amount)</span>
                    <span className="text-base font-bold text-indigo-300">
                      ₹{formCalculations.mainAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">TAX (GST Component)</span>
                    <span className="text-base font-bold text-purple-300">
                      + ₹{formCalculations.taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Total Bill Amount</span>
                    <span className="text-lg font-extrabold text-emerald-400">
                      = ₹{formCalculations.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingBill}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg shadow-sm shadow-blue-200"
                >
                  {submittingBill ? 'Generating Bill...' : 'Generate & Issue Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* RECORD PART / FULL PAYMENT MODAL */}
      {/* ======================================================== */}
      {payingBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Receive Payment: {payingBill.billNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {payingBill.billType === 'JOB_WISE'
                    ? `Job-Wise (${payingBill.project?.projectName || 'Project'})`
                    : 'Direct Cash Billing'}
                </p>
              </div>
              <button
                onClick={() => setPayingBill(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Overview for this bill */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Bill Amount:</span>
                <span className="font-bold text-slate-900">
                  ₹{(Number(payingBill.totalAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Already Received:</span>
                <span className="font-semibold text-emerald-700">
                  ₹{(Number(payingBill.totalReceived || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 font-bold">
                <span className="text-rose-700">Outstanding Balance Due:</span>
                <span className="text-rose-700 text-sm">
                  ₹{(Number(payingBill.outstandingAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Payment Amount to Receive (₹) *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPaymentForm({
                        ...paymentForm,
                        amount: Number(payingBill.outstandingAmount || 0) / 100,
                      })
                    }
                    className="text-[10px] text-blue-600 hover:underline font-semibold"
                  >
                    Full Balance
                  </button>
                </div>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Enter part payment or full amount"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                {Number(paymentForm.amount) > 0 && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Balance remaining after this payment:{' '}
                    <strong className="text-slate-700">
                      ₹{Math.max(
                        0,
                        Number(payingBill.outstandingAmount || 0) / 100 - Number(paymentForm.amount)
                      ).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </strong>
                  </p>
                )}
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Mode *</label>
                <select
                  value={paymentForm.paymentMode}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMode: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="BANK">Bank Transfer / NEFT / RTGS</option>
                  <option value="UPI">UPI / QR</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CASH">Cash</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Reference / UTR / Cheque #
                </label>
                <input
                  type="text"
                  value={paymentForm.transactionReference}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, transactionReference: e.target.value })
                  }
                  placeholder="e.g. UTR / Transaction reference"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Remarks / Note</label>
                <input
                  type="text"
                  value={paymentForm.remarks}
                  onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                  placeholder="e.g. 1st installment / milestone advance"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold rounded-lg shadow-xs"
                >
                  {submittingPayment ? 'Recording...' : 'Confirm Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
