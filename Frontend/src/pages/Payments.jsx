import React, { useState, useEffect, useMemo } from 'react';
import { API_BASE, apiRequest } from '../api/client';
import {
  CreditCard,
  Receipt,
  Plus,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  X,
  FileText,
  RotateCcw,
  Wallet,
  ArrowRight,
  Building2,
  Calendar,
  Banknote,
  QrCode,
  ShieldCheck,
  Check,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Payments() {
  const { activeCompany } = useAuth();
  const [payments, setPayments] = useState([]);
  const [outstandingBills, setOutstandingBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL'); // ALL, BANK, UPI, CASH, CHEQUE
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, APPROVED, PENDING, REVERSED

  // Modals
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [viewingPayment, setViewingPayment] = useState(null);
  const [reversingPayment, setReversingPayment] = useState(null);
  const [reversalRemarks, setReversalRemarks] = useState('');

  // Form State for Recording Payment
  const [paymentForm, setPaymentForm] = useState({
    billId: '',
    amount: '',
    paymentMode: 'BANK',
    transactionReference: '',
    paymentDate: new Date().toISOString().split('T')[0],
    remarks: '',
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [submittingReversal, setSubmittingReversal] = useState(false);

  // Dedicated Receipt Template State (Separate from Quotation and Bill templates)
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateInfo, setTemplateInfo] = useState({
    hasCustom: false,
    name: 'FOA System Default Receipt Format',
    updatedAt: null,
    headerImage: null,
    footerImage: null,
    headerParagraphs: [],
    footerParagraphs: [],
  });
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [templateStatusMsg, setTemplateStatusMsg] = useState('');

  // Load Payments
  const loadPayments = async () => {
    try {
      setLoading(true);
      const query = activeCompany?.id ? `?companyId=${activeCompany.id}` : '';
      const res = await apiRequest(`/payments${query}`);
      setPayments(res.data || []);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load Outstanding Bills (for recording payment)
  const loadOutstandingBills = async () => {
    try {
      const query = activeCompany?.id ? `?companyId=${activeCompany.id}` : '';
      const res = await apiRequest(`/payments/outstanding${query}`);
      setOutstandingBills(res.data || []);
    } catch (err) {
      console.error('Failed to load outstanding bills:', err);
    }
  };

  // Load Template Info for receipt letterhead rendering (Separate Format from Bill & Quotation)
  const loadTemplateInfo = async () => {
    if (!activeCompany?.id) return;
    try {
      const res = await apiRequest(`/companies/${activeCompany.id}/settings`);
      const s = res.data?.settings || {};
      const rcptFmt = res.data?.activeReceiptFormat || {};

      const hasCustom =
        res.data?.hasCustomReceiptTemplate === true ||
        Boolean(s.receiptTemplateKey);

      const name =
        res.data?.receiptTemplateName ||
        rcptFmt.templateName ||
        (hasCustom ? 'Uploaded Company Receipt Template' : 'FOA System Default Receipt Format');

      const updatedAt = rcptFmt.updatedAt || s.receiptTemplateUpdatedAt || null;

      const headerImg =
        res.data?.receiptTemplateHeaderImage ||
        rcptFmt.headerImage ||
        s.receiptHeaderImage ||
        null;

      const footerImg =
        res.data?.receiptTemplateFooterImage ||
        rcptFmt.footerImage ||
        s.receiptFooterImage ||
        null;

      const headerParas =
        res.data?.receiptTemplateHeaderParagraphs?.length > 0
          ? res.data.receiptTemplateHeaderParagraphs
          : rcptFmt.headerParagraphs?.length > 0
          ? rcptFmt.headerParagraphs
          : s.receiptHeaderParagraphs?.length > 0
          ? s.receiptHeaderParagraphs
          : [];

      const footerParas =
        res.data?.receiptTemplateFooterParagraphs?.length > 0
          ? res.data.receiptTemplateFooterParagraphs
          : rcptFmt.footerParagraphs?.length > 0
          ? rcptFmt.footerParagraphs
          : s.receiptFooterParagraphs?.length > 0
          ? s.receiptFooterParagraphs
          : [];

      setTemplateInfo({
        hasCustom,
        name,
        updatedAt,
        headerImage: headerImg,
        footerImage: footerImg,
        headerParagraphs: headerParas,
        footerParagraphs: footerParas,
      });
    } catch (err) {
      console.warn('Error loading receipt template info:', err);
    }
  };

  useEffect(() => {
    if (activeCompany?.id) {
      loadPayments();
      loadOutstandingBills();
      loadTemplateInfo();
    }
  }, [activeCompany?.id]);

  // Selected bill in payment form
  const selectedBill = useMemo(() => {
    if (!paymentForm.billId) return null;
    return outstandingBills.find((b) => b.id === paymentForm.billId) || null;
  }, [paymentForm.billId, outstandingBills]);

  // Handle Form Input Change
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setPaymentForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Submit Record Payment
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.billId) {
      alert('Please select a bill to record payment against.');
      return;
    }

    const amt = Number(paymentForm.amount);
    const maxDue = selectedBill ? Number(selectedBill.outstandingAmount || 0) / 100 : 0;

    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid positive payment amount.');
      return;
    }

    if (amt > maxDue + 0.01) {
      alert(`Payment amount (₹${amt}) cannot exceed the bill's outstanding balance of ₹${maxDue.toLocaleString('en-IN')}`);
      return;
    }

    try {
      setSubmittingPayment(true);
      await apiRequest('/payments', {
        method: 'POST',
        body: JSON.stringify({
          billId: paymentForm.billId,
          amount: amt,
          paymentMode: paymentForm.paymentMode,
          transactionReference: paymentForm.transactionReference.trim(),
          paymentDate: paymentForm.paymentDate,
          remarks: paymentForm.remarks.trim(),
        }),
      });

      alert('Payment recorded successfully!');
      setShowRecordModal(false);
      setPaymentForm({
        billId: '',
        amount: '',
        paymentMode: 'BANK',
        transactionReference: '',
        paymentDate: new Date().toISOString().split('T')[0],
        remarks: '',
      });
      loadPayments();
      loadOutstandingBills();
    } catch (err) {
      alert(err.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  // Reverse Payment
  const handleReversePayment = async (e) => {
    e.preventDefault();
    if (!reversingPayment) return;
    if (!reversalRemarks.trim()) {
      alert('Please specify the reason for reversing this payment.');
      return;
    }

    try {
      setSubmittingReversal(true);
      await apiRequest(`/payments/${reversingPayment.id}/reverse`, {
        method: 'POST',
        body: JSON.stringify({ remarks: reversalRemarks.trim() }),
      });

      alert('Payment reversed successfully! Bill balance has been restored.');
      setReversingPayment(null);
      setReversalRemarks('');
      loadPayments();
      loadOutstandingBills();
    } catch (err) {
      alert(err.message || 'Failed to reverse payment');
    } finally {
      setSubmittingReversal(false);
    }
  };

  // Download Payment Receipt PDF
  const handleDownloadPdf = async (payment) => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const companyId = localStorage.getItem('foa_active_company_id');
      const res = await fetch(`${API_BASE}/payments/${payment.id}/pdf`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': companyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate receipt PDF');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.receiptNumber || payment.paymentNumber || 'receipt'}.pdf`;
      a.click();
    } catch (err) {
      alert('Error downloading receipt PDF: ' + err.message);
    }
  };

  // Download Payment Receipt Word (.docx)
  const handleDownloadDocx = async (payment) => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const companyId = localStorage.getItem('foa_active_company_id');
      const res = await fetch(`${API_BASE}/payments/${payment.id}/docx`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': companyId,
        },
      });
      if (!res.ok) throw new Error('Failed to generate receipt Word document');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.receiptNumber || payment.paymentNumber || 'receipt'}.docx`;
      a.click();
    } catch (err) {
      alert('Error downloading receipt DOCX: ' + err.message);
    }
  };

  // Handle dedicated receipt template upload
  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      alert('Only Word (.docx) documents are supported for receipt templates.');
      return;
    }
    try {
      setUploadingTemplate(true);
      const token = localStorage.getItem('foa_access_token');
      const formData = new FormData();
      formData.append('template', file);
      const res = await fetch(`${API_BASE}/companies/${activeCompany?.id}/receipt-template`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-company-id': activeCompany?.id,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to upload receipt template');
      setTemplateStatusMsg('Receipt Word template successfully uploaded and activated for this company!');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to upload receipt template');
    } finally {
      setUploadingTemplate(false);
    }
  };

  // Revert receipt template to system default
  const handleRevertTemplate = async () => {
    if (!confirm('Revert back to FOA System Default Receipt format?')) return;
    try {
      await apiRequest(`/companies/${activeCompany?.id}/receipt-template`, {
        method: 'DELETE',
      });
      setTemplateStatusMsg('Reverted to system default receipt format.');
      await loadTemplateInfo();
    } catch (err) {
      alert(err.message || 'Failed to revert receipt template');
    }
  };

  // Download starter sample receipt template
  const handleDownloadSampleTemplate = async () => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const res = await fetch(`${API_BASE}/companies/receipt-template/sample`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to download starter receipt template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'starter_receipt_template.docx';
      a.click();
    } catch (e) {
      alert(e.message || 'Error downloading sample receipt template');
    }
  };

  // Download preview of populated receipt template
  const handlePreviewReceiptTemplate = async () => {
    try {
      const token = localStorage.getItem('foa_access_token');
      const res = await fetch(
        `${API_BASE}/companies/${activeCompany?.id}/receipt-template/preview`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'x-company-id': activeCompany?.id,
          },
        }
      );
      if (!res.ok) throw new Error('Failed to preview receipt template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'receipt_template_preview.docx';
      a.click();
    } catch (e) {
      alert(e.message || 'Error downloading receipt preview');
    }
  };

  // Financial Metrics
  const metrics = useMemo(() => {
    let totalCollected = 0;
    let mainAllocated = 0;
    let taxAllocated = 0;
    let approvedCount = 0;

    payments.forEach((p) => {
      if (p.status !== 'REVERSED') {
        const amt = Number(p.amount || 0) / 100;
        totalCollected += amt;
        approvedCount += 1;

        if (p.paymentAllocations && p.paymentAllocations.length > 0) {
          const alloc = p.paymentAllocations[0];
          mainAllocated += Number(alloc.mainAmountAllocated || 0) / 100;
          taxAllocated += Number(alloc.taxAmountAllocated || 0) / 100;
        } else {
          mainAllocated += amt;
        }
      }
    });

    return {
      totalCollected,
      mainAllocated,
      taxAllocated,
      approvedCount,
    };
  }, [payments]);

  // Filtered payments list
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      // Search
      const searchLower = search.toLowerCase();
      const matchSearch =
        !search ||
        (p.paymentNumber && p.paymentNumber.toLowerCase().includes(searchLower)) ||
        (p.bill?.billNumber && p.bill.billNumber.toLowerCase().includes(searchLower)) ||
        (p.bill?.client?.clientName && p.bill.client.clientName.toLowerCase().includes(searchLower)) ||
        (p.transactionReference && p.transactionReference.toLowerCase().includes(searchLower)) ||
        (p.remarks && p.remarks.toLowerCase().includes(searchLower));

      // Mode
      const matchMode = modeFilter === 'ALL' || p.paymentMode === modeFilter;

      // Status
      const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;

      return matchSearch && matchMode && matchStatus;
    });
  }, [payments, search, modeFilter, statusFilter]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-200">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Payments & Receipts</h1>
              <p className="text-xs text-slate-500">
                Track payments recorded against bills, Main + TAX component allocations, and receipt vouchers
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Format Indicator Button (Dedicated Receipt Template vs System Default) */}
          <button
            onClick={() => {
              setTemplateStatusMsg('');
              setShowTemplateModal(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
              templateInfo.hasCustom
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
            title="Configure Separate Payment Receipt Format"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                templateInfo.hasCustom ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
              }`}
            />
            <span>
              {templateInfo.hasCustom ? 'Company Receipt Format' : 'Default Receipt Format'}
            </span>
          </button>

          <Link
            to="/bills"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            <Receipt className="w-4 h-4" />
            <span>Go to Invoices</span>
          </Link>

          <button
            onClick={() => {
              loadOutstandingBills();
              setShowRecordModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-emerald-200 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment Against Bill</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Total Collected, Main Allocation, TAX Allocation, Receipts Count */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider block">
            Total Collected
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block">
            ₹{metrics.totalCollected.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5 block">{metrics.approvedCount} Active Payments</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider block">
            Main (Taxable Base)
          </span>
          <span className="text-xl font-bold text-indigo-900 mt-1 block">
            ₹{metrics.mainAllocated.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-indigo-400 mt-0.5 block">Revenue Allocation</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-purple-600 uppercase tracking-wider block">
            TAX (GST Collected)
          </span>
          <span className="text-xl font-bold text-purple-900 mt-1 block">
            ₹{metrics.taxAllocated.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-purple-400 mt-0.5 block">Statutory Tax Allocation</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Outstanding Bills
          </span>
          <span className="text-xl font-bold text-slate-900 mt-1 block">
            {outstandingBills.length} Bills
          </span>
          <span className="text-[10px] text-amber-600 font-medium mt-0.5 block">
            Pending or Partial Collections
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payment #, bill #, client, ref..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="bg-transparent border-none text-slate-700 text-xs focus:ring-0 cursor-pointer"
            >
              <option value="ALL">All Modes</option>
              <option value="BANK">Bank Transfer / NEFT</option>
              <option value="UPI">UPI Payment</option>
              <option value="CASH">Cash Counter</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-slate-700 text-xs focus:ring-0 cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="APPROVED">Approved / Recorded</option>
              <option value="PENDING">Pending Approval</option>
              <option value="REVERSED">Reversed</option>
            </select>
          </div>

          <button
            onClick={() => {
              loadPayments();
              loadOutstandingBills();
            }}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors ml-auto sm:ml-0"
            title="Refresh Payments"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Payment # & Date</th>
                <th className="py-3 px-4">Recorded Against Bill</th>
                <th className="py-3 px-4 text-right">Amount Received</th>
                <th className="py-3 px-4">Main + TAX Allocation</th>
                <th className="py-3 px-4 text-right">Bill Balance Status</th>
                <th className="py-3 px-4">Mode & Reference</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                      <span>Loading payment records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <CreditCard className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-medium text-slate-600">No payment records found</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {payments.length === 0
                        ? 'No payments have been recorded yet. Click "Record Payment Against Bill" to record a collection.'
                        : 'No payments match the active search or filters.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const amt = Number(p.amount || 0) / 100;
                  const bill = p.bill || {};
                  const billTotal = Number(bill.totalAmount || 0) / 100;
                  const billOutstanding = Number(bill.outstandingAmount || 0) / 100;
                  const alloc = (p.paymentAllocations && p.paymentAllocations[0]) || {};
                  const mainAlloc = Number(alloc.mainAmountAllocated || 0) / 100;
                  const taxAlloc = Number(alloc.taxAmountAllocated || 0) / 100;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Payment # & Date */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 font-mono flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{p.paymentNumber}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('en-IN') : 'N/A'}
                        </div>
                        {p.receiver?.name && (
                          <div className="text-[10px] text-slate-400 mt-0.5">By {p.receiver.name}</div>
                        )}
                      </td>

                      {/* Recorded Against Bill */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded font-mono font-bold text-[11px]">
                              {bill.billNumber || 'Direct Payment'}
                            </span>
                            <span
                              className={`text-[9px] font-semibold px-1.5 py-0.2 rounded ${
                                bill.billType === 'JOB_WISE'
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {bill.billType === 'JOB_WISE' ? 'Job Wise' : 'Direct Cash'}
                            </span>
                          </div>

                          <div className="font-medium text-slate-800 text-[11px] truncate max-w-[190px]">
                            {bill.client?.clientName || 'Counter Customer / Walk-In'}
                          </div>

                          {bill.billType === 'JOB_WISE' && (bill.project || bill.job) && (
                            <div className="text-[10px] text-slate-400 truncate max-w-[190px]">
                              {bill.project?.projectName} {bill.job?.jobName ? `• ${bill.job.jobName}` : ''}
                            </div>
                          )}

                          <div className="text-[10px] text-slate-500">
                            Bill Total: <strong>₹{billTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
                          </div>
                        </div>
                      </td>

                      {/* Amount Received */}
                      <td className="py-3 px-4 text-right">
                        <div className="font-extrabold text-emerald-700 text-sm">
                          ₹{amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-400">Payment Received</div>
                      </td>

                      {/* Main + TAX Allocation */}
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-indigo-600 font-medium">Main (Base):</span>
                            <span className="font-semibold text-indigo-900">
                              ₹{mainAlloc.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-purple-600 font-medium">TAX (GST):</span>
                            <span className="font-semibold text-purple-900">
                              ₹{taxAlloc.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Bill Balance Status */}
                      <td className="py-3 px-4 text-right">
                        <div className="space-y-0.5">
                          <div>
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                bill.paymentStatus === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : bill.paymentStatus === 'PARTIALLY_PAID'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {bill.paymentStatus === 'PAID'
                                ? 'Fully Paid'
                                : bill.paymentStatus === 'PARTIALLY_PAID'
                                ? 'Partially Paid'
                                : 'Pending'}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-slate-600">
                            Remaining Due: <strong className="text-rose-700">₹{billOutstanding.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
                          </div>
                        </div>
                      </td>

                      {/* Mode & Reference */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="inline-flex items-center gap-1 font-semibold text-slate-800 text-[11px]">
                            {p.paymentMode === 'BANK' && <Building2 className="w-3.5 h-3.5 text-blue-600" />}
                            {p.paymentMode === 'UPI' && <QrCode className="w-3.5 h-3.5 text-purple-600" />}
                            {p.paymentMode === 'CASH' && <Banknote className="w-3.5 h-3.5 text-emerald-600" />}
                            {p.paymentMode === 'CHEQUE' && <FileText className="w-3.5 h-3.5 text-amber-600" />}
                            <span>{p.paymentMode}</span>
                          </div>

                          {p.transactionReference && (
                            <div className="text-[10px] font-mono text-slate-500 truncate max-w-[140px]" title={p.transactionReference}>
                              Ref: {p.transactionReference}
                            </div>
                          )}

                          {p.remarks && (
                            <div className="text-[10px] text-slate-400 italic truncate max-w-[140px]" title={p.remarks}>
                              {p.remarks}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : p.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewingPayment(p)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="View Payment Receipt"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDownloadPdf(p)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Download Receipt PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDownloadDocx(p)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Download Receipt Word (.docx)"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          {p.status === 'APPROVED' && (
                            <button
                              onClick={() => {
                                setReversingPayment(p);
                                setReversalRemarks('');
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Reverse Payment"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* MODAL: Record Payment Against Bill */}
      {showRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Record Payment Against Bill</h3>
                  <p className="text-[11px] text-slate-500">Apply collection, update balance, and allocate Main + TAX</p>
                </div>
              </div>
              <button
                onClick={() => setShowRecordModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-5 space-y-4">
              {/* Select Bill */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Bill / Invoice <span className="text-rose-500">*</span>
                </label>
                <select
                  name="billId"
                  value={paymentForm.billId}
                  onChange={handleFormChange}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="">-- Choose Outstanding Bill --</option>
                  {outstandingBills.map((b) => {
                    const total = Number(b.totalAmount || 0) / 100;
                    const due = Number(b.outstandingAmount || 0) / 100;
                    return (
                      <option key={b.id} value={b.id}>
                        {b.billNumber} • {b.client?.clientName || 'Counter Customer'} • Total ₹{total.toLocaleString('en-IN')} (Due ₹{due.toLocaleString('en-IN')})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Selected Bill Snapshot Card */}
              {selectedBill && (
                <div className="p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-xl text-xs space-y-2">
                  <div className="flex justify-between items-center border-b border-emerald-200/60 pb-1.5">
                    <span className="font-bold text-emerald-950">Invoice Context: {selectedBill.billNumber}</span>
                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      {selectedBill.billType === 'JOB_WISE' ? 'Job Wise Billing' : 'Direct Cash Sale'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Client:</span>
                      <strong className="text-slate-800">{selectedBill.client?.clientName || '-'}</strong>
                    </div>
                    {selectedBill.billType === 'JOB_WISE' && (
                      <div>
                        <span className="text-slate-500 block">Project / Job:</span>
                        <strong className="text-slate-800">
                          {selectedBill.project?.projectName} {selectedBill.job?.jobName ? `(${selectedBill.job.jobName})` : ''}
                        </strong>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-500 block">Total Billed:</span>
                      <strong className="text-slate-800">
                        ₹{(Number(selectedBill.totalAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-rose-600 block font-semibold">Outstanding Due:</span>
                      <strong className="text-rose-700 text-sm">
                        ₹{(Number(selectedBill.outstandingAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Amount & Payment Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount Received (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="amount"
                    value={paymentForm.amount}
                    onChange={handleFormChange}
                    placeholder="e.g. 5000"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  {selectedBill && (
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentForm((prev) => ({
                          ...prev,
                          amount: String(Number(selectedBill.outstandingAmount || 0) / 100),
                        }))
                      }
                      className="text-[10px] text-emerald-700 font-semibold hover:underline mt-1 block"
                    >
                      Fill Full Balance Due (₹{(Number(selectedBill.outstandingAmount || 0) / 100).toLocaleString('en-IN')})
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="paymentDate"
                    value={paymentForm.paymentDate}
                    onChange={handleFormChange}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Payment Mode & Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="paymentMode"
                    value={paymentForm.paymentMode}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="BANK">Bank Transfer (NEFT / RTGS)</option>
                    <option value="UPI">UPI / QR Code</option>
                    <option value="CASH">Direct Cash</option>
                    <option value="CHEQUE">Cheque / Demand Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transaction Ref / UTR / Cheque #
                  </label>
                  <input
                    type="text"
                    name="transactionReference"
                    value={paymentForm.transactionReference}
                    onChange={handleFormChange}
                    placeholder="e.g. UTR123456789"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  name="remarks"
                  value={paymentForm.remarks}
                  onChange={handleFormChange}
                  placeholder="Optional payment notes or bank narration..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-emerald-200 transition-colors disabled:opacity-50"
                >
                  {submittingPayment ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View Payment Receipt Voucher */}
      {viewingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Official Payment Receipt</h3>
                  <p className="text-[11px] text-slate-500">Receipt Voucher #{viewingPayment.paymentNumber}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                    templateInfo.hasCustom
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                  title="Configure Receipt Letterhead Format"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      templateInfo.hasCustom ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
                    }`}
                  />
                  <span>{templateInfo.hasCustom ? 'Company Format' : 'Default Format'}</span>
                </button>

                <button
                  onClick={() => handleDownloadPdf(viewingPayment)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                <button
                  onClick={() => handleDownloadDocx(viewingPayment)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold rounded-lg transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Word</span>
                </button>

                <button
                  onClick={() => setViewingPayment(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Receipt Body */}
            <div className="p-6 space-y-5 text-xs">
              {/* Header: Company Uploaded Letterhead (Image or Formatted Text) OR Default System Banner */}
              {templateInfo.hasCustom && (templateInfo.headerImage || (templateInfo.headerParagraphs && templateInfo.headerParagraphs.length > 0)) ? (
                <div className="space-y-3 pb-3 border-b border-slate-200">
                  {templateInfo.headerImage ? (
                    <div className="w-full rounded-lg overflow-hidden border border-slate-200 shadow-2xs bg-white">
                      <img
                        src={templateInfo.headerImage}
                        alt="Company Uploaded Header"
                        className="w-full h-auto object-contain block max-h-[140px]"
                      />
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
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

                  {/* Clean Receipt Metadata Strip below custom letterhead */}
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">
                    <span className="text-sm font-extrabold text-emerald-900 tracking-wide">
                      PAYMENT RECEIPT
                    </span>
                    <div className="flex items-center gap-4 text-xs font-medium text-emerald-800">
                      <span>
                        Receipt #: <strong className="text-emerald-950 font-mono">{viewingPayment.paymentNumber}</strong>
                      </span>
                      <span>
                        Date: <strong>{viewingPayment.paymentDate ? new Date(viewingPayment.paymentDate).toLocaleDateString('en-IN') : 'N/A'}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-start pb-4 border-b border-slate-200">
                  <div>
                    <span className="text-xl font-black text-emerald-700 tracking-tight block">
                      PAYMENT RECEIPT
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Receipt #: {viewingPayment.paymentNumber}
                    </span>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Date: <strong>{viewingPayment.paymentDate ? new Date(viewingPayment.paymentDate).toLocaleDateString('en-IN') : 'N/A'}</strong>
                    </div>
                  </div>

                  <div className="text-right space-y-0.5">
                    <div className="font-bold text-slate-900 text-sm">
                      {activeCompany?.companyName || 'FOA Company'}
                    </div>
                    <div className="text-[11px] text-slate-500">GSTIN: {activeCompany?.gstin || 'Unregistered'}</div>
                    <div className="text-[11px] text-slate-500">{activeCompany?.email || '-'}</div>
                  </div>
                </div>
              )}

              {/* Bill & Client Context Box */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                    RECEIVED FROM (CLIENT)
                  </span>
                  <div className="font-bold text-slate-900 text-sm mt-1">
                    {viewingPayment.bill?.client?.clientName || 'Counter Customer / Walk-In'}
                  </div>
                  {viewingPayment.bill?.client?.phone && (
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Phone: {viewingPayment.bill.client.phone}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                    RECORDED AGAINST INVOICE
                  </span>
                  <div className="font-mono font-bold text-blue-900 text-sm mt-1">
                    {viewingPayment.bill?.billNumber || 'Direct Payment'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Mode: {viewingPayment.bill?.billType === 'JOB_WISE' ? 'Job Wise Billing' : 'Direct Cash Sale'}
                  </div>
                  {viewingPayment.bill?.project && (
                    <div className="text-[10px] text-slate-400">
                      Project: {viewingPayment.bill.project.projectName}
                    </div>
                  )}
                </div>
              </div>

              {/* Amount & Allocation Card */}
              <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-emerald-950">Amount Received:</span>
                  <span className="text-xl font-extrabold text-emerald-800 font-mono">
                    ₹{(Number(viewingPayment.amount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </span>
                </div>

                {/* Main + TAX Allocation Breakdown */}
                <div className="pt-2 border-t border-emerald-200/60 grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-indigo-600 font-semibold block text-[11px]">Main Amount (Base Revenue)</span>
                    <span className="text-sm font-bold text-indigo-950 block mt-0.5">
                      ₹{viewingPayment.paymentAllocations?.[0]
                        ? (Number(viewingPayment.paymentAllocations[0].mainAmountAllocated || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
                        : (Number(viewingPayment.amount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                    <span className="text-purple-600 font-semibold block text-[11px]">TAX Component (GST)</span>
                    <span className="text-sm font-bold text-purple-950 block mt-0.5">
                      ₹{viewingPayment.paymentAllocations?.[0]
                        ? (Number(viewingPayment.paymentAllocations[0].taxAmountAllocated || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
                        : '0.00'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bill Status Snapshot */}
              {viewingPayment.bill && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Original Invoice Total:</span>
                    <span className="font-semibold text-slate-900">
                      ₹{(Number(viewingPayment.bill.totalAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Total Received on Bill:</span>
                    <span className="font-semibold">
                      ₹{(Number(viewingPayment.bill.totalReceived || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between text-rose-700 pt-1 border-t border-slate-200 font-bold">
                    <span>Current Outstanding Due on Bill:</span>
                    <span>
                      ₹{(Number(viewingPayment.bill.outstandingAmount || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}

              {/* Mode, Reference, Remarks */}
              <div className="grid grid-cols-2 gap-3 text-slate-600 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Payment Mode:</span>
                  <span className="font-semibold text-slate-800">{viewingPayment.paymentMode}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Transaction Reference:</span>
                  <span className="font-mono text-slate-800">{viewingPayment.transactionReference || 'N/A'}</span>
                </div>
                {viewingPayment.remarks && (
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[10px]">Remarks:</span>
                    <span className="text-slate-700 italic">{viewingPayment.remarks}</span>
                  </div>
                )}
                {viewingPayment.receiver?.name && (
                  <div className="col-span-2 text-[11px] text-slate-400">
                    Recorded by {viewingPayment.receiver.name} ({viewingPayment.receiver.email})
                  </div>
                )}
              </div>

              {/* Footer: Company Uploaded Letterhead Footer (Image or Formatted Text) OR Default System Disclaimer */}
              {templateInfo.hasCustom && (templateInfo.footerImage || (templateInfo.footerParagraphs && templateInfo.footerParagraphs.length > 0)) ? (
                <div className="pt-3 border-t border-slate-200">
                  {templateInfo.footerImage ? (
                    <img
                      src={templateInfo.footerImage}
                      alt="Company Uploaded Footer"
                      className="w-full h-auto object-contain block max-h-[80px] rounded"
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
                <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-400">
                  Official payment receipt voucher issued by Front Office Automation.
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setViewingPayment(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Reverse Payment Confirmation */}
      {reversingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Reverse Payment</h3>
                  <p className="text-[11px] text-slate-500">Voucher #{reversingPayment.paymentNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setReversingPayment(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReversePayment} className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Are you sure you want to reverse this payment of{' '}
                <strong className="text-slate-900">
                  ₹{(Number(reversingPayment.amount || 0) / 100).toLocaleString('en-IN')}
                </strong>{' '}
                recorded against invoice{' '}
                <strong className="text-blue-900">{reversingPayment.bill?.billNumber}</strong>?
              </p>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-[11px]">
                ⚠️ Reversing this payment will restore the outstanding balance due on the bill and write a balancing ledger entry.
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reason for Reversal <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={reversalRemarks}
                  onChange={(e) => setReversalRemarks(e.target.value)}
                  placeholder="e.g. Bank cheque bounce, incorrect bill tagged, or client requested refund..."
                  required
                  rows="3"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReversingPayment(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReversal}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm shadow-rose-200 transition-colors disabled:opacity-50"
                >
                  {submittingReversal ? 'Reversing...' : 'Confirm Reversal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SEPARATE PAYMENT RECEIPT TEMPLATE MODAL */}
      {/* ======================================================== */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Payment Receipt Letterhead & Format
                  </h3>
                  <p className="text-xs text-slate-500">
                    Separate company template specifically for Payment Receipts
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
                    ? 'Active Company Receipt Template'
                    : 'System Default Receipt Format Active'}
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
                  'No company receipt template uploaded. Receipts are generated using the FOA standard Payment Receipt voucher format.'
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
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Starter Receipt Template (.docx)</span>
              </button>

              <button
                type="button"
                onClick={handlePreviewReceiptTemplate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Preview Populated (.docx)</span>
              </button>
            </div>

            {/* Upload Zone */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Upload Custom Receipt Template (.docx)
              </label>
              <div className="relative border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-5 text-center bg-slate-50/50 hover:bg-emerald-50/20 transition-all cursor-pointer">
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleUploadTemplate}
                  disabled={uploadingTemplate}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="space-y-1">
                  <Upload className="w-6 h-6 text-emerald-600 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800">
                    {uploadingTemplate ? 'Processing template...' : 'Click to choose or drag & drop Word file (.docx)'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Separate from Invoices & Quotations. Keep your company header/footer letterhead and use placeholders.
                  </p>
                </div>
              </div>
            </div>

            {/* Template Tag Cheat Sheet */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-[11px]">
              <span className="font-bold text-slate-700 block text-[10px] uppercase tracking-wider">
                Supported Receipt Placeholders:
              </span>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-600 font-mono text-[10px]">
                <span>{'{{receiptNumber}}'}</span>
                <span>{'{{paymentDate}}'}</span>
                <span>{'{{amount}}'}</span>
                <span>{'{{amountWords}}'}</span>
                <span>{'{{paymentMode}}'}</span>
                <span>{'{{referenceNumber}}'}</span>
                <span>{'{{billNumber}}'}</span>
                <span>{'{{clientName}}'}</span>
                <span>{'{{mainAmount}}'}</span>
                <span>{'{{taxAmount}}'}</span>
              </div>
            </div>

            {/* Revert to default action */}
            <div className="flex items-center justify-between pt-2">
              {templateInfo.hasCustom && (
                <button
                  type="button"
                  onClick={handleRevertTemplate}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revert to System Default Receipt Format</span>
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
    </div>
  );
}

