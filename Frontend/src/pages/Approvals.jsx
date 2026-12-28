import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { CheckCircle2, XCircle, Clock, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Approvals() {
  const { activeCompany } = useAuth();
  const [tab, setTab] = useState('pending'); // 'pending' | 'history'
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [actionType, setActionType] = useState('approve'); // 'approve' | 'reject'
  const [remarks, setRemarks] = useState('');

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const endpoint = tab === 'pending' ? '/approvals/pending' : '/approvals/history';
      const res = await apiRequest(endpoint);
      setApprovals(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, [activeCompany, tab]);

  const handleAction = async (e) => {
    e.preventDefault();
    try {
      const endpoint = `/approvals/${selectedApproval.id}/${actionType}`;
      await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({ remarks }),
      });
      setSelectedApproval(null);
      setRemarks('');
      loadApprovals();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Approvals Workflow</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and decide on quotations, invoices, and payments requiring verification
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-slate-200/80 p-1 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setTab('pending')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              tab === 'pending' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending Queue
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              tab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Past History
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading approvals...</div>
        ) : approvals.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {tab === 'pending'
              ? 'All caught up! No pending approvals in this company.'
              : 'No historical approval decisions found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Record ID</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Submitted At</th>
                  <th className="px-4 py-3">Status</th>
                  {tab === 'pending' && <th className="px-4 py-3 text-right">Decision</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvals.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {a.module}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      {a.recordId?.slice(0, 8)}...
                    </td>
                    <td className="px-4 py-3 text-slate-600">Level {a.currentLevel || 1}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          a.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : a.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    {tab === 'pending' && (
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          onClick={() => {
                            setSelectedApproval(a);
                            setActionType('approve');
                          }}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-[11px] font-semibold border border-emerald-200"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            setSelectedApproval(a);
                            setActionType('reject');
                          }}
                          className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded text-[11px] font-semibold border border-rose-200"
                        >
                          Reject
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Modal */}
      {selectedApproval && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm p-6 text-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {actionType === 'approve' ? 'Approve Request' : 'Reject Request'}
            </h3>
            <p className="text-slate-500 mb-4">
              Module: <span className="font-semibold text-slate-700">{selectedApproval.module}</span>
            </p>

            <form onSubmit={handleAction} className="space-y-3.5">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {actionType === 'reject' ? 'Reason for Rejection *' : 'Remarks (Optional)'}
                </label>
                <textarea
                  rows="3"
                  required={actionType === 'reject'}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks or approval notes..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedApproval(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-1.5 text-white font-semibold rounded-lg shadow-sm ${
                    actionType === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {actionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

