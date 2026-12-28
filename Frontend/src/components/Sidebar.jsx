import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Layers,
  CheckSquare,
  Building2,
  Users,
  FileText,
  Receipt,
  CreditCard,
  Settings,
  ShieldCheck,
  Building,
  CheckCircle2,
  ChevronDown,
  BarChart3,
  FileSignature,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { organization, activeCompany, authorizedCompanies, switchCompany, user } = useAuth();

  const navItemClass = ({ isActive }) =>
    `group flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
      isActive
        ? 'bg-blue-600 text-white shadow-soft-sm font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <aside className="w-64 bg-white border-r border-slate-200/90 h-screen flex flex-col flex-shrink-0 select-none shadow-2xs">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 flex items-center justify-center text-white font-black text-base shadow-soft-sm tracking-tight">
            FOA
          </div>
          <div className="overflow-hidden">
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-sm text-slate-900 leading-tight tracking-tight">FOA ERP</h1>
              <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60">
                PRO
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
              {organization?.name || 'Multi-Tenant Platform'}
            </p>
          </div>
        </div>

        {/* Company Switcher */}
        {authorizedCompanies && authorizedCompanies.length > 0 && (
          <div className="mt-3.5">
            <div className="flex items-center justify-between mb-1 px-0.5">
              <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Active Tenant
              </label>
              <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <div className="relative">
              <select
                value={activeCompany?.id || ''}
                onChange={(e) => switchCompany(e.target.value)}
                className="w-full appearance-none bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg py-1.5 pl-2.5 pr-8 text-xs font-semibold text-slate-700 hover:bg-slate-100/70 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all truncate"
              >
                {authorizedCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} {c.companyCode ? `(${c.companyCode})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 text-xs">
        {/* Main */}
        <div>
          <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Overview
          </span>
          <div className="mt-1 space-y-0.5">
            <NavLink to="/dashboard" className={navItemClass}>
              <LayoutDashboard className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Dashboard</span>
            </NavLink>
          </div>
        </div>

        {/* Operations */}
        <div>
          <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Operations
          </span>
          <div className="mt-1 space-y-0.5">
            <NavLink to="/projects" className={navItemClass}>
              <Briefcase className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Projects</span>
            </NavLink>
            <NavLink to="/jobs" className={navItemClass}>
              <Layers className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Jobs</span>
            </NavLink>
            <NavLink to="/tasks" className={navItemClass}>
              <CheckSquare className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Project Tasks</span>
            </NavLink>
            <NavLink to="/internal-tasks" className={navItemClass}>
              <Building2 className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Internal Tasks</span>
            </NavLink>
          </div>
        </div>

        {/* CRM & Sales */}
        <div>
          <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Sales & Proposals
          </span>
          <div className="mt-1 space-y-0.5">
            <NavLink to="/clients" className={navItemClass}>
              <Users className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Clients</span>
            </NavLink>
            <NavLink to="/quotations" className={navItemClass}>
              <FileText className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Quotations</span>
            </NavLink>
          </div>
        </div>

        {/* Finance */}
        <div>
          <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Finance & Billing
          </span>
          <div className="mt-1 space-y-0.5">
            <NavLink to="/bills" className={navItemClass}>
              <Receipt className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Bills & Invoices</span>
            </NavLink>
            <NavLink to="/payments" className={navItemClass}>
              <CreditCard className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Payments</span>
            </NavLink>
            <NavLink to="/reports" className={navItemClass}>
              <BarChart3 className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Reports</span>
            </NavLink>
            <NavLink to="/approvals" className={navItemClass}>
              <CheckCircle2 className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Approvals</span>
            </NavLink>
          </div>
        </div>

        {/* Organization Management */}
        <div>
          <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Organization
          </span>
          <div className="mt-1 space-y-0.5">
            <NavLink to="/companies" className={navItemClass}>
              <Building className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Companies</span>
            </NavLink>
            <NavLink to="/employees" className={navItemClass}>
              <Users className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Employees</span>
            </NavLink>
            <NavLink to="/hr-letters" className={navItemClass}>
              <FileSignature className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Offer &amp; Joining Letters</span>
            </NavLink>
            <NavLink to="/departments" className={navItemClass}>
              <Building2 className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Departments</span>
            </NavLink>
            <NavLink to="/roles" className={navItemClass}>
              <ShieldCheck className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Roles & Access</span>
            </NavLink>
            <NavLink to="/settings" className={navItemClass}>
              <Settings className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              <span>Settings</span>
            </NavLink>
          </div>
        </div>

        {/* SuperAdmin */}
        {user?.isPlatformAdmin && (
          <div>
            <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
              Platform Admin
            </span>
            <div className="mt-1 space-y-0.5">
              <NavLink to="/superadmin" className={navItemClass}>
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span className="text-purple-700 font-semibold">Super Admin</span>
              </NavLink>
            </div>
          </div>
        )}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-2xs">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-slate-800 truncate">{user?.name}</p>
            <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}


