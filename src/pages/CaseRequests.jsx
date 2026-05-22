import { useState, useEffect } from 'react';
import api from '../api';

export default function CaseRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState(null);
  const [showAccept, setShowAccept] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [caseNumber, setCaseNumber] = useState('');
  const [hearingDate, setHearingDate] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchRequests = () => {
    api.get('/cases/requests/pending').then(res => setRequests(res.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleSelect = async (req) => {
    setSelectedReq(req);
    setAiAnalysis(null);
    if (req.plaint?.id) {
      setAiLoading(true);
      try {
        const res = await api.post(`/ai/analyze-plaint/${req.plaint.id}`);
        setAiAnalysis(res.data);
      } catch (e) { console.error('AI analysis failed:', e); }
      setAiLoading(false);
    }
  };

  const handleAccept = async () => {
    setProcessing(true);
    try {
      await api.post(`/cases/requests/${selectedReq.id}/accept`, {
        case_number: caseNumber,
        hearing_date: new Date(hearingDate).toISOString()
      });
      setShowAccept(false);
      setSelectedReq(null);
      setCaseNumber('');
      setHearingDate('');
      fetchRequests();
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to accept');
    }
    setProcessing(false);
  };

  const handleReject = async () => {
    setProcessing(true);
    try {
      await api.post(`/cases/requests/${selectedReq.id}/reject`, { reason: rejectReason });
      setShowReject(false);
      setSelectedReq(null);
      setRejectReason('');
      fetchRequests();
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to reject');
    }
    setProcessing(false);
  };

  if (loading) return <div className="p-8 text-secondary flex items-center gap-2">🔄 Loading case requests...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Pending Case Requests</h1>
        <p className="text-sm text-text-secondary mt-1">Review filed plaints, run AI analysis, and issue case numbers.</p>
      </div>

      <div className="flex gap-6">
        {/* Request list */}
        <div className="w-1/3 shrink-0">
          {requests.length === 0 ? (
            <div className="bg-white border border-border rounded-lg p-8 text-center text-text-secondary shadow-sm">
              No pending case filings in registry.
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map(r => (
                <div
                  key={r.id}
                  onClick={() => handleSelect(r)}
                  className={`bg-white border rounded-lg p-4 cursor-pointer hover-card-lift transition-all shadow-sm ${
                    selectedReq?.id === r.id ? 'border-primary border-2 bg-primary/5' : 'border-border hover:border-text-secondary'
                  }`}
                >
                  <p className="text-sm font-bold text-text-primary">Plaint Claim #{r.plaint_id}</p>
                  <p className="text-xs text-text-secondary mt-1">Lawyer: {r.lawyer_name || 'Unknown'}</p>
                  <span className="inline-block mt-2 px-2.5 py-0.5 bg-primary text-text-on-primary text-[9px] font-bold uppercase tracking-wider rounded">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail view */}
        <div className="flex-1 min-w-0">
          {selectedReq ? (
            <div className="space-y-6">
              {/* Top Details & Plaint */}
              <div className="bg-white border border-border rounded-lg shadow-md overflow-hidden">
                <div className="p-6 bg-secondary text-white border-b border-border flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Plaint File Review</h2>
                    <p className="text-xs text-gray-300">Submitted by: Advocate {selectedReq.lawyer_name}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowAccept(true)}
                      className="bg-primary text-text-on-primary text-xs font-bold px-4 py-2 rounded hover:bg-primary-dark transition-all shadow"
                    >
                      ✓ Accept Case
                    </button>
                    <button
                      onClick={() => setShowReject(true)}
                      className="bg-[#C0392B] text-white text-xs font-bold px-4 py-2 rounded hover:bg-red-700 transition-all shadow"
                    >
                      ✕ Reject Plaint
                    </button>
                  </div>
                </div>

                {/* Plaint text */}
                <div className="p-6 border-b border-border">
                  <h3 className="text-sm font-bold text-secondary mb-2 flex items-center gap-1">
                    <span>📄</span> Extracted Plaint Text
                  </h3>
                  <div className="bg-[#FAFAF8] border border-border rounded p-4 text-xs text-text-primary max-h-60 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {selectedReq.plaint?.extracted_text || 'No text extracted'}
                  </div>
                </div>

                {/* AI Analysis and Chat side-by-side! */}
                <div className="p-6 bg-[#FAFAF8] border-t border-border">
                  <h3 className="text-sm font-bold text-secondary mb-4 flex items-center gap-1.5">
                    <span>🤖</span> AI Plaint Analysis & Intelligent Assistant
                  </h3>
                  
                  <div className="w-full">
                    <div className="bg-secondary text-white rounded-lg p-5 border border-secondary shadow-md space-y-4">
                      {aiLoading ? (
                        <p className="text-xs text-gray-300 animate-pulse">Running semantic InLegalBERT analysis...</p>
                      ) : aiAnalysis ? (
                        <div className="space-y-4">
                          <div>
                            <p className="text-[10px] font-bold text-[#F2B759] uppercase tracking-wider mb-1">
                              Summary (BART summarization)
                            </p>
                            <p className="text-xs leading-relaxed text-gray-100">{aiAnalysis.summary}</p>
                          </div>
                          
                          {aiAnalysis.legal_points?.length > 0 && (
                            <div>
                              <p className="text-[10px] font-bold text-[#F2B759] uppercase tracking-wider mb-1">
                                Identified Legal Claims
                              </p>
                              <ul className="text-xs leading-relaxed text-gray-200 list-disc pl-4 space-y-1">
                                {aiAnalysis.legal_points.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {aiAnalysis.suggested_sections?.length > 0 && (
                            <div>
                              <p className="text-[10px] font-bold text-[#F2B759] uppercase tracking-wider mb-1.5">
                                Applicable IPC / CrPC Sections
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {aiAnalysis.suggested_sections.map((s, i) => (
                                  <span key={i} className="px-2 py-0.5 bg-secondary-light/40 border border-primary/30 text-primary text-[10px] font-semibold rounded">
                                    {s.section}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-300">Select a case filing from the registry to view automatic analysis.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-lg p-12 text-center text-text-secondary shadow-sm">
              Select a case filing request from the left registry panel to initiate judicial review.
            </div>
          )}
        </div>
      </div>

      {/* Accept Modal */}
      {showAccept && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-lg p-6 w-full max-w-md border border-border shadow-2xl">
            <h3 className="text-lg font-bold text-secondary mb-4 flex items-center gap-1">
              <span>✓</span> Assign Case Number & Date
            </h3>
            <div className="mb-4">
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">Case ID/Number</label>
              <input
                value={caseNumber}
                onChange={e => setCaseNumber(e.target.value)}
                className="w-full border border-border bg-[#FAFAF8] rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text-primary font-bold"
                placeholder="e.g. CIV/2026/109"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">First Scheduled Hearing</label>
              <input
                type="datetime-local"
                value={hearingDate}
                onChange={e => setHearingDate(e.target.value)}
                className="w-full border border-border bg-[#FAFAF8] rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text-primary"
                required
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowAccept(false)} className="text-sm font-semibold px-4 py-2 border border-border rounded hover:bg-[#FAFAF8]">Cancel</button>
              <button
                onClick={handleAccept}
                disabled={processing || !caseNumber || !hearingDate}
                className="text-sm font-semibold px-4 py-2 bg-primary text-text-on-primary rounded hover:bg-primary-dark disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Accept Case'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showReject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-lg p-6 w-full max-w-md border border-border shadow-2xl">
            <h3 className="text-lg font-bold text-red-700 mb-4 flex items-center gap-1">
              <span>✕</span> Reject Plaint Request
            </h3>
            <div className="mb-4">
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">Reason for Rejection</label>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                className="w-full border border-border bg-[#FAFAF8] rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text-primary"
                rows={4}
                placeholder="Specify deficiencies in the plaint filing..."
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowReject(false)} className="text-sm font-semibold px-4 py-2 border border-border rounded hover:bg-[#FAFAF8]">Cancel</button>
              <button
                onClick={handleReject}
                disabled={processing}
                className="text-sm font-semibold px-4 py-2 bg-[#C0392B] text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Reject Plaint'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
