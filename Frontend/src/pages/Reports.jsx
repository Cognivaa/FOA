import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Receipt,
  CreditCard,
  Percent,
  TrendingUp,
  Calendar,
  Filter,
  Download,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Reports() {
  const { activeCompany } = useAuth();
  const [activeTab, setActiveTab] = useState('billing'); // 'billing', 'payments', 'tax', 'progress'

  // Filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Data
  const [loading, setLoading] = useState(false);
  const [billingData, setBillingData] = useState({ data: [], total: 0 });
  const [paymentsData, setPaymentsData] = useState({ data: [], total: 0 });
  const [taxData, setTaxData] = useState(null);
  const [progressData, setProgressData] = useState({ data: [], total: 0 });

  useEffect(() => {
    fetchReport();
  }, [activeTab, activeCompany?.id]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      let params = {};
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      if (activeTab === 'billing') {
        if (statusFilter) params.status = statusFilter;
        const res = await api.get('/reports/billing', { params });
        setBillingData({
          data: res.data.data || [],
          total: res.data.pagination?.total || 0,
        });
      } else if (activeTab === 'payments') {
        const res = await api.get('/reports/payments', { params });
        setPaymentsData({
          data: res.data.data || [],
          total: res.data.pagination?.total || 0,
        });
      } else if (activeTab === 'tax') {
        const res = await api.get('/reports/tax', { params });
        setTaxData(res.data.data);
      } else if (activeTab === 'progress') {
        const res = await api.get('/reports/project-progress', { params });
        setProgressData({
          data: res.data.data || [],
          total: res.data.pagination?.total || 0,
        });
      }
    } catch (err) {
      console.error('Failed to load report data', err);
    } finally {
      setLoading(false);
    }
  };

  const formatRupees = (paise) => {
    if (!paise && paise !== 0) return '₹0.00';
    const num = Number(paise) / 100;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(num);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" />
            Executive Reports & Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time financial, tax compliance, payments, and project milestone reports.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('billing')}
          className={`flex items-center gap-2 pb-3 px-3 text-sm font-semibold transition border-b-2 ${
            activeTab === 'billing'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Billing Report
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`flex items-center gap-2 pb-3 px-3 text-sm font-semibold transition border-b-2 ${
            activeTab === 'payments'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Payments Received
        </button>
        <button
          onClick={() => setActiveTab('tax')}
          className={`flex items-center gap-2 pb-3 px-3 text-sm font-semibold transition border-b-2 ${
            activeTab === 'tax'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Percent className="w-4 h-4" />
          GST & Tax Compliance
        </button>
        <button
          onClick={() => setActiveTab('progress')}
          className={`flex items-center gap-2 pb-3 px-3 text-sm font-semibold transition border-b-2 ${
            activeTab === 'progress'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Project Progress
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {activeTab === 'billing' && (
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Payment Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">All Statuses</option>
                <option value="UNPAID">UNPAID</option>
                <option value="PARTIALLY_PAID">PARTIALLY_PAID</option>
                <option value="PAID">PAID</option>
              </select>
            </div>
          )}

          <button
            onClick={fetchReport}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
          >
            Apply Filter
          </button>
        </div>
      </div>

      {/* Tab 1: Billing Report */}
      {activeTab === 'billing' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Main Taxable</th>
                  <th className="px-4 py-3 text-right">Tax (GST)</th>
                  <th className="px-4 py-3 text-right">Total Amount</th>
                  <th className="px-4 py-3 text-right">Received</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-slate-400">
                      Loading billing records...
                    </td>
                  </tr>
                ) : billingData.data.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-slate-400">
                      No invoices found for the selected period.
                    </td>
                  </tr>
                ) : (
                  billingData.data.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900 font-mono">
                        {b.billNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {b.client?.clientName || 'Direct'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(b.billDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-600">
                        {formatRupees(b.mainAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-600">
                        {formatRupees(b.taxAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                        {formatRupees(b.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-600 font-medium">
                        {formatRupees(b.totalReceived)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-red-600 font-medium">
                        {formatRupees(b.outstandingAmount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            b.paymentStatus === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700'
                              : b.paymentStatus === 'PARTIALLY_PAID'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {b.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Payments Report */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Payment Date</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Allocation Method</th>
                  <th className="px-4 py-3 text-right">Amount Received</th>
                  <th className="px-4 py-3">Received By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      Loading payment receipts...
                    </td>
                  </tr>
                ) : paymentsData.data.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      No payments found for the selected period.
                    </td>
                  </tr>
                ) : (
                  paymentsData.data.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900 font-mono">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {p.bill?.billNumber || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {p.paymentMode}
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-mono">
                          {p.allocationMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600">
                        {formatRupees(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.receiver?.name || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: GST Tax Report */}
      {activeTab === 'tax' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Total Invoices
              </span>
              <p className="text-2xl font-bold text-slate-900 font-mono">
                {taxData?.billsCount || 0}
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Total Taxable Value
              </span>
              <p className="text-2xl font-bold text-slate-900 font-mono">
                {formatRupees(taxData?.totalTaxableAmount)}
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Total GST Collected
              </span>
              <p className="text-2xl font-bold text-blue-600 font-mono">
                {formatRupees(taxData?.totalTaxAmount)}
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-slate-600 space-y-2">
            <h4 className="font-semibold text-slate-800 text-sm">GST Compliance Summary</h4>
            <p>
              Under GST regulations, taxable components are calculated on bill issuance and verified
              during collection. Component-wise payment allocations ensure output tax liability is
              faithfully recognized on cash basis when configured.
            </p>
          </div>
        </div>
      )}

      {/* Tab 4: Project Progress Report */}
      {activeTab === 'progress' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Project Code</th>
                  <th className="px-4 py-3">Project Name</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3 text-right">Contract Value</th>
                  <th className="px-4 py-3 text-right">Budget</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      Loading project metrics...
                    </td>
                  </tr>
                ) : progressData.data.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      No projects found.
                    </td>
                  </tr>
                ) : (
                  progressData.data.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900 font-mono">
                        {p.projectCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{p.name}</td>
                      <td className="px-4 py-3 text-slate-600">{p.client?.clientName || '-'}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                        {formatRupees(p.contractAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-600">
                        {formatRupees(p.budgetAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-blue-600 h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, Number(p.progressPercentage))}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono font-semibold text-slate-700 w-9 text-right">
                            {Number(p.progressPercentage).toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.status === 'ACTIVE'
                              ? 'bg-blue-50 text-blue-700'
                              : p.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

