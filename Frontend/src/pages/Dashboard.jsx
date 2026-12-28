import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import {
  Briefcase,
  FileText,
  FileCheck2,
  CheckSquare,
  ArrowUpRight,
  Receipt,
  CreditCard,
  AlertCircle,
  Building,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { activeCompany, organization } = useAuth();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const [overviewRes, projectsRes] = await Promise.all([
          apiRequest('/dashboard/overview').catch(() => ({ data: null })),
          apiRequest('/projects?limit=5').catch(() => ({ data: [] })),
        ]);

        setStats(overviewRes.data);
        setProjects(projectsRes.data || []);
      } catch (err) {
        console.error('Error loading dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [activeCompany]);

  // Format paise (BigInt string or number) into Rupees
  const formatRupees = (paise) => {
    const val = Number(paise || 0) / 100;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-soft-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Enterprise Overview
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
              Real-time
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Workspace: <span className="font-bold text-slate-800">{organization?.name}</span> • Active Company: <span className="font-bold text-blue-600">{activeCompany?.companyName}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Active Multi-Tenant Mode
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Projects */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft-sm hover:shadow-soft-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500 group-hover:bg-blue-600 transition-colors" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Projects</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-2xs">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats?.activeProjects || 0}</span>
            <span className="text-[11px] font-semibold text-slate-400">Under Execution</span>
          </div>
        </div>

        {/* Pending Quotations */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft-sm hover:shadow-soft-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500 group-hover:bg-amber-600 transition-colors" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Submitted Quotes</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-2xs">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats?.pendingQuotations || 0}</span>
            <span className="text-[11px] font-semibold text-amber-600">Pending Acceptance</span>
          </div>
        </div>

        {/* Won Tenders */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft-sm hover:shadow-soft-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500 group-hover:bg-emerald-600 transition-colors" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Won Tenders</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-2xs">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats?.wonTenders || 0}</span>
            <span className="text-[11px] font-semibold text-emerald-600">Awarded Contracts</span>
          </div>
        </div>

        {/* Open Tasks */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-soft-sm hover:shadow-soft-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-purple-500 group-hover:bg-purple-600 transition-colors" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Tasks</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shadow-2xs">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats?.openTasks || 0}</span>
            <span className="text-[11px] font-semibold text-purple-600">In Progress</span>
          </div>
        </div>
      </div>

      {/* Financial Health Overview */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-soft-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">Company Revenue & Financial Status</h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">Currency: INR (₹)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-1">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Total Invoiced Amount</span>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">
              {formatRupees(stats?.finance?.totalBilled)}
            </p>
            <span className="text-[11px] text-slate-400 block font-medium">Aggregate of all company bills</span>
          </div>

          <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-1">
            <span className="text-xs text-emerald-800 font-bold uppercase tracking-wider block">Total Collections Received</span>
            <p className="text-xl font-extrabold text-emerald-800 tabular-nums">
              {formatRupees(stats?.finance?.totalReceived)}
            </p>
            <span className="text-[11px] text-emerald-600 block font-semibold">Realized revenue in bank & cash</span>
          </div>

          <div className="p-4 bg-rose-50/50 border border-rose-200/80 rounded-xl space-y-1">
            <span className="text-xs text-rose-800 font-bold uppercase tracking-wider block">Total Outstanding Balance</span>
            <p className="text-xl font-extrabold text-rose-800 tabular-nums">
              {formatRupees(stats?.finance?.totalOutstanding)}
            </p>
            <span className="text-[11px] text-rose-600 block font-semibold">Pending receivables to collect</span>
          </div>
        </div>
      </div>

      {/* Recent Projects Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-soft-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-extrabold text-slate-900">Recent Projects</h3>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <Briefcase className="w-10 h-10 mx-auto text-slate-300 mb-2 opacity-60" />
            <p className="font-semibold text-slate-700">No projects found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Create your first project or convert from an approved quotation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3">Project #</th>
                  <th className="px-5 py-3">Project Name</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3 font-mono font-bold text-blue-600">{p.projectNumber}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{p.projectName}</td>
                    <td className="px-5 py-3 text-slate-600">{p.client?.clientName || '—'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-slate-100 border border-slate-200/60 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${p.finalProgress || 0}%` }}
                          ></div>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-slate-700 tabular-nums">
                          {p.finalProgress || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

