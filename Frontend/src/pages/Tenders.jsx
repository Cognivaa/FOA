import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { FileCheck2, Plus, Trophy, XCircle, ArrowRightCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Tenders() {
  const { activeCompany } = useAuth();
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    tenderNumber: '',
    title: '',
    department: '',
    publicationDate: new Date().toISOString().split('T')[0],
    submissionDeadline: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    estimatedValue: 1000000,
    emdAmount: 50000,
    tenderFee: 5000,
  });

  const loadTenders = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/tenders');
      setTenders(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenders();
  }, [activeCompany]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/tenders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          companyId: activeCompany?.id,
          estimatedValue: Number(form.estimatedValue),
          emdAmount: Number(form.emdAmount),
          tenderFee: Number(form.tenderFee),
        }),
      });
      setShowModal(false);
      loadTenders();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRecordResult = async (id, result) => {
    try {
      await apiRequest(`/tenders/${id}/record-result`, {
        method: 'POST',
        body: JSON.stringify({ result }),
      });
      loadTenders();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleConvertToProject = async (id) => {
    try {
      await apiRequest(`/tenders/${id}/convert-to-project`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      alert('Won tender converted to project successfully!');
      loadTenders();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Tenders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track government & private bids, EMD deposits, and convert won proposals
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Tender</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading tenders...</div>
        ) : tenders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No tenders found. Click "New Tender" to track a submission.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Tender #</th>
                  <th className="px-4 py-3">Title / Authority</th>
                  <th className="px-4 py-3">Estimated Value</th>
                  <th className="px-4 py-3">EMD</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Result / Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tenders.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-blue-600">{t.tenderNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500">{t.department || '—'}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ₹{(Number(t.estimatedValue || 0) / 100).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      ₹{(Number(t.emdAmount || 0) / 100).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {t.submissionDeadline ? new Date(t.submissionDeadline).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          t.result === 'WON'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : t.result === 'LOST'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {t.result || t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      {!t.result && (
                        <>
                          <button
                            onClick={() => handleRecordResult(t.id, 'WON')}
                            className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-semibold border border-emerald-200"
                          >
                            Mark Won
                          </button>
                          <button
                            onClick={() => handleRecordResult(t.id, 'LOST')}
                            className="px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded text-[11px] font-semibold border border-rose-200"
                          >
                            Mark Lost
                          </button>
                        </>
                      )}
                      {t.result === 'WON' && !t.convertedProjectId && (
                        <button
                          onClick={() => handleConvertToProject(t.id)}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded text-[11px] font-semibold border border-blue-200"
                        >
                          Convert to Project
                        </button>
                      )}
                      {t.convertedProjectId && (
                        <span className="text-[10px] text-slate-400 font-semibold">Converted</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">Add Tender</h3>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tender Number *</label>
                  <input
                    type="text"
                    required
                    value={form.tenderNumber}
                    onChange={(e) => setForm({ ...form, tenderNumber: e.target.value })}
                    placeholder="TND-2026-001"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Highway Bridge Survey"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Issuing Authority / Dept</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. Public Works Department"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Est. Value (₹)</label>
                  <input
                    type="number"
                    value={form.estimatedValue}
                    onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">EMD (₹)</label>
                  <input
                    type="number"
                    value={form.emdAmount}
                    onChange={(e) => setForm({ ...form, emdAmount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fee (₹)</label>
                  <input
                    type="number"
                    value={form.tenderFee}
                    onChange={(e) => setForm({ ...form, tenderFee: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Publication Date</label>
                  <input
                    type="date"
                    value={form.publicationDate}
                    onChange={(e) => setForm({ ...form, publicationDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Submission Deadline</label>
                  <input
                    type="date"
                    value={form.submissionDeadline}
                    onChange={(e) => setForm({ ...form, submissionDeadline: e.target.value })}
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
                  Save Tender
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

