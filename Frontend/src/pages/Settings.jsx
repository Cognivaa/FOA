import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Settings as SettingsIcon, Save, Shield, Receipt, Layers, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { activeCompany, organization } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    projectOperationsEnabled: true,
    internalOperationsEnabled: true,
    multiCompanyAssignmentEnabled: true,
    quotationApprovalEnabled: false,
    tenderApprovalEnabled: false,
    billApprovalEnabled: false,
    paymentApprovalEnabled: false,
    defaultProgressMode: 'HYBRID',
    paymentAllocationMethod: 'INVOICE_LEVEL',
    allowJobWiseBilling: true,
    allowDirectCashBilling: true,
    allowMultipleBillsPerJob: true,
  });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const res = await apiRequest('/settings');
        if (res.data) setSettings((prev) => ({ ...prev, ...res.data }));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [activeCompany]);

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await apiRequest('/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
      alert('Settings updated successfully!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Organization Settings</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure business workflows, approval requirements, and accounting methods
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Approval Workflows */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Shield className="w-4 h-4 text-blue-600" />
          Configurable Approval Workflows
        </h3>
        <p className="text-xs text-slate-500">
          When enabled, items require formal approval before advancing to issued/sent status.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Quotation Approval</span>
            <input
              type="checkbox"
              checked={settings.quotationApprovalEnabled}
              onChange={() => handleToggle('quotationApprovalEnabled')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Tender Submission Approval</span>
            <input
              type="checkbox"
              checked={settings.tenderApprovalEnabled}
              onChange={() => handleToggle('tenderApprovalEnabled')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Bill / Invoice Approval</span>
            <input
              type="checkbox"
              checked={settings.billApprovalEnabled}
              onChange={() => handleToggle('billApprovalEnabled')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Payment Receipt Approval</span>
            <input
              type="checkbox"
              checked={settings.paymentApprovalEnabled}
              onChange={() => handleToggle('paymentApprovalEnabled')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Accounting & Billing Rules */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Receipt className="w-4 h-4 text-blue-600" />
          Billing Rules & Payment Allocation
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-xs text-slate-700 block mb-1.5">
              Payment Allocation Method
            </label>
            <select
              value={settings.paymentAllocationMethod}
              onChange={(e) => setSettings({ ...settings, paymentAllocationMethod: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="INVOICE_LEVEL">Method A: Invoice-Level Allocation (Deducts from Total)</option>
              <option value="COMPONENT_WISE">Method B: Component-Wise Allocation (Proportional Main + Tax)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-xs text-slate-700 block mb-1.5">
              Default Project Progress Mode
            </label>
            <select
              value={settings.defaultProgressMode}
              onChange={(e) => setSettings({ ...settings, defaultProgressMode: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="HYBRID">Hybrid (Weighted Manual + Automatic)</option>
              <option value="AUTOMATIC">Automatic (Rollup from Tasks)</option>
              <option value="MANUAL">Manual Entry Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Multi-Company Employee Assignment</span>
            <input
              type="checkbox"
              checked={settings.multiCompanyAssignmentEnabled}
              onChange={() => handleToggle('multiCompanyAssignmentEnabled')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <span className="text-xs font-semibold text-slate-800">Allow Multiple Bills per Job</span>
            <input
              type="checkbox"
              checked={settings.allowMultipleBillsPerJob}
              onChange={() => handleToggle('allowMultipleBillsPerJob')}
              className="w-4 h-4 rounded text-blue-600 cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

