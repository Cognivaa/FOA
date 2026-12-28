import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  Briefcase,
  MapPin,
  KeyRound,
  AlertCircle,
  ArrowRight,
  FileCheck2,
} from 'lucide-react';
import { apiRequest } from '../api/client';

const formatRupees = (paise) => {
  const num = Number(paise || 0) / 100;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function OfferAcceptance() {
  const { token } = useParams();
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [acceptResult, setAcceptResult] = useState(null);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const loadOffer = async () => {
      try {
        setLoading(true);
        const res = await apiRequest(`/hr-letters/public/offer/${token}`);
        setOffer(res.data);
      } catch (err) {
        setError(err.message || 'Unable to load offer letter');
      } finally {
        setLoading(false);
      }
    };
    loadOffer();
  }, [token]);

  const handleAccept = async () => {
    try {
      setSubmitting(true);
      setError('');
      const res = await apiRequest(`/hr-letters/public/offer/${token}/accept`, {
        method: 'POST',
      });
      setAcceptResult(res.data);
      setOffer(res.data.offer);
    } catch (err) {
      setError(err.message || 'Failed to accept offer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      const res = await apiRequest(`/hr-letters/public/offer/${token}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason }),
      });
      setOffer(res.data);
      setShowRejectBox(false);
    } catch (err) {
      setError(err.message || 'Failed to decline offer');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="text-xs text-slate-500 font-medium">Loading offer letter...</div>
      </div>
    );
  }

  if (!offer && error) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Offer Link Unavailable</h2>
          <p className="text-xs text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  const canRespond = ['DRAFT', 'SENT'].includes(offer?.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-blue-50/40 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-8 py-6 text-white">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-blue-200 font-bold">
                Offer of Employment
              </p>
              <h1 className="text-xl font-bold mt-1">
                {offer?.company?.companyName || offer?.organization?.name}
              </h1>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 rounded-full bg-white/15 text-xs font-mono font-semibold">
                {offer?.offerNumber}
              </span>
              <p className="text-[11px] text-blue-100 mt-1">
                Issued {formatDate(offer?.offerDate)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Greeting */}
          <div>
            <p className="text-sm font-bold text-slate-900">Dear {offer?.candidateName},</p>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              We are delighted to offer you the position of{' '}
              <span className="font-semibold text-slate-900">{offer?.designation}</span> at{' '}
              <span className="font-semibold text-slate-900">
                {offer?.company?.companyName || offer?.organization?.name}
              </span>
              . Please review the details of your offer below.
            </p>
          </div>

          {/* Key Terms Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <Briefcase className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold">Designation</p>
                <p className="font-semibold text-slate-900">{offer?.designation}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold">Department &amp; Type</p>
                <p className="font-semibold text-slate-900">
                  {offer?.department?.departmentName || 'General'} •{' '}
                  {String(offer?.employmentType || 'FULL_TIME').replace('_', ' ')}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold">Joining Date</p>
                <p className="font-semibold text-slate-900">{formatDate(offer?.joiningDate)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-slate-400 text-[10px] uppercase font-bold">Work Location</p>
                <p className="font-semibold text-slate-900">
                  {offer?.workLocation || offer?.company?.city || 'As assigned'}
                </p>
              </div>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Annual Compensation (CTC)</span>
              <span className="text-base font-extrabold text-blue-700">
                {formatRupees(offer?.salaryCtc)}
              </span>
            </div>
          </div>

          {offer?.termsAndConditions && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Terms &amp; Conditions
              </h3>
              <p className="text-xs text-slate-600 whitespace-pre-line bg-slate-50/60 border border-slate-200 rounded-lg p-3 leading-relaxed">
                {offer.termsAndConditions}
              </p>
            </div>
          )}

          {/* Acceptance Result / Status */}
          {acceptResult || offer?.status === 'ACCEPTED' ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-900">
                    Offer Accepted &amp; Employee Profile Created
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Welcome aboard! Your employee record and Joining Letter have been generated.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-emerald-200 rounded-lg p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee Code:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {acceptResult?.employee?.employeeCode || offer?.employeeCode || 'Assigned'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Joining Letter:</span>
                  <span className="font-mono font-bold text-indigo-700 flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    {acceptResult?.joiningLetter?.letterNumber || offer?.joiningLetter?.letterNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Portal Login Email:</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {acceptResult?.employee?.email || offer?.candidateEmail}
                  </span>
                </div>
              </div>

              {acceptResult?.defaultLoginPassword && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Your Default First-Time Login Password</span>
                  </div>
                  <p className="text-amber-800">
                    Password:{' '}
                    <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-amber-200">
                      {acceptResult.defaultLoginPassword}
                    </span>
                  </p>
                  <p className="text-[11px] text-amber-700">
                    Please sign in with this default password and update it immediately on your first login.
                  </p>
                </div>
              )}

              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm"
              >
                <span>Go to Employee Login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : offer?.status === 'REJECTED' ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-xs text-rose-800">
              <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span>This offer letter was declined on {formatDate(offer.rejectedAt)}.</span>
            </div>
          ) : !canRespond ? (
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
              This offer letter currently has status <span className="font-bold">{offer?.status}</span>.
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleAccept}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? 'Processing...' : 'Accept Offer & Create My Employee Account'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox(!showRejectBox)}
                  disabled={submitting}
                  className="py-2.5 px-4 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg"
                >
                  Decline Offer
                </button>
              </div>

              {showRejectBox && (
                <form onSubmit={handleReject} className="bg-rose-50/60 border border-rose-200 rounded-xl p-4 space-y-2.5 text-xs">
                  <label className="font-semibold text-rose-900 block">
                    Reason for declining (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Share any feedback..."
                    className="w-full px-3 py-2 border border-rose-200 rounded-lg bg-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(false)}
                      className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg"
                    >
                      Confirm Decline
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
