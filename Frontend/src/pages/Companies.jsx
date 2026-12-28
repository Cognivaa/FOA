import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Building, Plus, Phone, Mail, FileText, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Companies() {
  const { activeCompany, organization, switchCompany } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    companyName: '',
    companyCode: '',
    gstin: '',
    pan: '',
    email: '',
    phone: '',
    settings: {
      quotationPrefix: 'QUO',
      tenderPrefix: 'TND',
      projectPrefix: 'PRJ',
      billPrefix: 'INV',
      receiptPrefix: 'REC',
    },
  });

  const loadCompanies = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/companies');
      setCompanies(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, [activeCompany]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/companies', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      alert('Company created successfully!');
      setShowModal(false);
      setForm({
        companyName: '',
        companyCode: '',
        gstin: '',
        pan: '',
        email: '',
        phone: '',
        settings: {
          quotationPrefix: 'QUO',
          tenderPrefix: 'TND',
          projectPrefix: 'PRJ',
          billPrefix: 'INV',
          receiptPrefix: 'REC',
        },
      });
      loadCompanies();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Companies Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage multi-company entities under {organization?.name}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Company</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 p-8 text-center text-xs text-slate-400">Loading companies...</div>
        ) : companies.length === 0 ? (
          <div className="col-span-3 bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-400">
            No companies found.
          </div>
        ) : (
          companies.map((c) => (
            <div
              key={c.id}
              className={`bg-white border rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between ${
                c.id === activeCompany?.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {c.companyCode}
                  </span>
                  {c.id === activeCompany?.id && (
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Active Company
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-base text-slate-900">{c.companyName}</h3>
                <div className="text-xs text-slate-500 mt-2 space-y-1">
                  {c.email && <p>Email: {c.email}</p>}
                  {c.phone && <p>Phone: {c.phone}</p>}
                  {c.gstin && <p className="font-mono text-[11px]">GSTIN: {c.gstin}</p>}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Status: {c.status}</span>
                {c.id !== activeCompany?.id && (
                  <button
                    onClick={() => switchCompany(c.id)}
                    className="px-3 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 rounded text-xs font-semibold transition-colors"
                  >
                    Switch Context
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 mb-4">Create New Company</h3>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Company Code *</label>
                  <input
                    type="text"
                    required
                    value={form.companyCode}
                    onChange={(e) => setForm({ ...form, companyCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. ALPHA"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg uppercase"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="e.g. Alpha Infrastructure Pvt Ltd"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    placeholder="27ABCDE1234F1Z5"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">PAN</label>
                  <input
                    type="text"
                    value={form.pan}
                    onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
                    placeholder="ABCDE1234F"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Official Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
                >
                  Create Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

