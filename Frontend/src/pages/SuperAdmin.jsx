import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Building,
  Users,
  CreditCard,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  X,
  ExternalLink,
} from 'lucide-react';
import api from '../api/client';

export default function SuperAdmin() {
  const [stats, setStats] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: '',
    description: '',
    price: '',
    billingCycle: 'MONTHLY',
    maxCompanies: 5,
    maxEmployees: 50,
    storageLimitMb: 10240,
  });

  const [assignSubModal, setAssignSubModal] = useState(null); // holds org
  const [selectedPlanId, setSelectedPlanId] = useState('');

  useEffect(() => {
    fetchSuperAdminData();
  }, []);

  const fetchSuperAdminData = async () => {
    setLoading(true);
    try {
      const [dashRes, orgsRes, plansRes] = await Promise.all([
        api.get('/superadmin/dashboard'),
        api.get('/superadmin/organizations'),
        api.get('/superadmin/plans'),
      ]);
      setStats(dashRes.data.data);
      setOrganizations(orgsRes.data.data?.data || []);
      setPlans(plansRes.data.data || []);
    } catch (err) {
      console.error('Failed to load SuperAdmin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (org) => {
    const nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const confirmMsg = `Are you sure you want to change status of "${org.name}" to ${nextStatus}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      await api.patch(`/superadmin/organizations/${org.id}/status`, { status: nextStatus });
      fetchSuperAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/superadmin/plans', {
        ...newPlan,
        price: parseFloat(newPlan.price),
        maxCompanies: parseInt(newPlan.maxCompanies),
        maxEmployees: parseInt(newPlan.maxEmployees),
        storageLimitMb: parseInt(newPlan.storageLimitMb),
      });
      setShowPlanModal(false);
      setNewPlan({
        name: '',
        description: '',
        price: '',
        billingCycle: 'MONTHLY',
        maxCompanies: 5,
        maxEmployees: 50,
        storageLimitMb: 10240,
      });
      fetchSuperAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create plan');
    }
  };

  const handleAssignSubscription = async (e) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    try {
      await api.post(`/superadmin/organizations/${assignSubModal.id}/subscription`, {
        planId: selectedPlanId,
        billingCycle: 'MONTHLY',
        status: 'ACTIVE',
      });
      setAssignSubModal(null);
      fetchSuperAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign plan');
    }
  };

  const filteredOrgs = organizations.filter(
    (o) =>
      o.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.slug?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-purple-600" />
            Super Admin Control Center
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Global SaaS platform control, tenant organizations, subscriptions, and quotas.
          </p>
        </div>

        <button
          onClick={() => setShowPlanModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Create Subscription Plan
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Tenants
            </span>
            <Building className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {stats?.totalOrganizations || 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Companies
            </span>
            <Building className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {stats?.totalCompanies || 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Registered Users
            </span>
            <Users className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {stats?.totalUsers || 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Subscriptions
            </span>
            <CreditCard className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-2">
            {stats?.activeSubscriptions || 0}
          </p>
        </div>
      </div>

      {/* Organizations Directory */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
            <Building className="w-4 h-4 text-slate-500" />
            Tenant Organizations
          </h2>

          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search organizations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent border-none focus:outline-none flex-1 text-slate-800"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Subscription</th>
                <th className="px-4 py-3 text-center">Companies</th>
                <th className="px-4 py-3 text-center">Employees</th>
                <th className="px-4 py-3 text-center">Projects</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading organizations...
                  </td>
                </tr>
              ) : filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No organizations found.
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{org.name}</p>
                      <p className="text-[11px] text-slate-400">{org.email || '-'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{org.slug}</td>
                    <td className="px-4 py-3">
                      <span className="bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                        {org.subscription?.plan?.name || 'Default Tier'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-medium text-slate-700">
                      {org._count?.companies || 0}
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-medium text-slate-700">
                      {org._count?.memberships || 0}
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-medium text-slate-700">
                      {org._count?.projects || 0}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          org.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setAssignSubModal(org);
                            setSelectedPlanId(org.subscription?.planId || '');
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium transition"
                        >
                          Plan
                        </button>
                        <button
                          onClick={() => handleToggleStatus(org)}
                          className={`px-2 py-1 rounded text-[11px] font-medium transition ${
                            org.status === 'ACTIVE'
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {org.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subscription Plans Grid */}
      <div className="space-y-3">
        <h3 className="font-semibold text-slate-900 text-sm">Configured Subscription Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p) => (
            <div key={p.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-base">{p.name}</h4>
                <span className="text-xs font-bold text-purple-600 font-mono">
                  ₹{Number(p.price)}/mo
                </span>
              </div>
              <p className="text-xs text-slate-500">{p.description || 'Enterprise feature tier'}</p>
              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Max Companies:</span>
                  <span className="font-semibold text-slate-800">{p.maxCompanies}</span>
                </div>
                <div className="flex justify-between">
                  <span>Max Employees:</span>
                  <span className="font-semibold text-slate-800">{p.maxEmployees}</span>
                </div>
                <div className="flex justify-between">
                  <span>Storage Quota:</span>
                  <span className="font-semibold text-slate-800">
                    {(p.storageLimitMb / 1024).toFixed(1)} GB
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Create Plan */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-lg">Create Subscription Plan</h3>
              <button onClick={() => setShowPlanModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePlan} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Plan Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Starter, Pro, Enterprise"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Monthly Price (INR) *
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 4999"
                  value={newPlan.price}
                  onChange={(e) => setNewPlan({ ...newPlan, price: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Max Companies
                  </label>
                  <input
                    type="number"
                    value={newPlan.maxCompanies}
                    onChange={(e) => setNewPlan({ ...newPlan, maxCompanies: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Max Employees
                  </label>
                  <input
                    type="number"
                    value={newPlan.maxEmployees}
                    onChange={(e) => setNewPlan({ ...newPlan, maxEmployees: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition"
                >
                  Create Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Assign Plan */}
      {assignSubModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 text-base">Assign Subscription</h3>
                <p className="text-xs text-slate-500">{assignSubModal.name}</p>
              </div>
              <button onClick={() => setAssignSubModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignSubscription} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Subscription Plan
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                >
                  <option value="">Select plan...</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - ₹{Number(p.price)}/mo (Up to {p.maxCompanies} companies)
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssignSubModal(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition"
                >
                  Assign Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

