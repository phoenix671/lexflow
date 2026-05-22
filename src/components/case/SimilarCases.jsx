import { useState, useEffect } from 'react';
import api from '../../api';

export default function SimilarCases({ caseId, role, targetLanguage = 'en' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCases = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/ai/similar-cases', { case_id: parseInt(caseId) });
      setData(response.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch similar case precedents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (caseId) fetchCases();
  }, [caseId]);

  if (loading) return <div className="p-6 text-gray-500 flex items-center gap-2">🔄 Loading judicial precedents...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  const cases = data?.similar_cases || [];
  const synthesis = data?.synthesis || '';

  // Get dynamic outcome badge styling
  const getOutcomeStyle = (outcome) => {
    if (!outcome) return 'bg-gray-100 text-gray-700';
    const o = outcome.toLowerCase();
    if (o.includes('plaintiff won')) return 'bg-[#F2B759]/20 text-[#1A1A1A] border border-[#F2B759]';
    if (o.includes('defendant won')) return 'bg-green-50 text-green-700 border border-green-200';
    return 'bg-blue-50 text-blue-700 border border-blue-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <h2 className="text-lg font-bold text-secondary">⚖️ Precedents & Landmark Judgements</h2>
          <p className="text-xs text-text-secondary">AI-driven semantic matching against historic Supreme Court and High Court judgements</p>
        </div>
        <button
          onClick={fetchCases}
          disabled={loading}
          className="bg-primary text-text-on-primary text-xs font-semibold px-3 py-1.5 rounded hover:bg-primary-dark transition-all shadow-sm flex items-center gap-1"
        >
          🔄 Refresh precedents
        </button>
      </div>

      {cases.length === 0 ? (
        <p className="text-sm text-text-secondary">No similar cases found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cases.map((c, i) => (
            <div
              key={i}
              className="bg-white border-l-4 border-l-primary border-t border-r border-b border-border rounded-r-lg p-4 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-text-primary leading-tight">{c.name}</h3>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 uppercase tracking-wide ${getOutcomeStyle(c.outcome)}`}>
                    {c.outcome || 'Ruling'}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-1">{c.court} • {c.year}</p>
                <p className="text-xs text-text-primary mt-2 bg-[#FAFAF8] p-2.5 rounded border border-border italic leading-relaxed">
                  "{c.summary}"
                </p>
              </div>
              <div className="mt-3 pt-3 border-t border-border/60 grid grid-cols-2 gap-2 text-[11px] text-text-secondary">
                <div>
                  <span className="font-semibold text-secondary block">Similarities:</span>
                  <span className="line-clamp-2">{c.similarities}</span>
                </div>
                <div>
                  <span className="font-semibold text-red-700 block">Differences:</span>
                  <span className="line-clamp-2">{c.differences}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {synthesis && (
        <div className="bg-secondary text-white rounded-lg p-5 border border-[#1a6b58] shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#F2B759] mb-2 flex items-center gap-1.5">
            <span>📝</span> AI PRECEDENT SYNTHESIS & FORECAST
          </h4>
          <p className="text-sm leading-relaxed text-gray-100">{synthesis}</p>
        </div>
      )}

    </div>
  );
}
