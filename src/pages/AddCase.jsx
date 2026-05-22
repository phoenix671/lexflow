import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function AddCase() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [plaintId, setPlaintId] = useState(null);
  const [plaintText, setPlaintText] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/plaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSuccess(true);
      setPlaintId(res.data.id);
      setPlaintText(res.data.extracted_text || '');

      if (res.data.id) {
        setAiLoading(true);
        try {
          const aiRes = await api.post(`/ai/analyze-plaint/${res.data.id}`);
          setAiAnalysis(aiRes.data);
        } catch (e) { console.error('AI error:', e); }
        setAiLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload plaint');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-[#0A4A3C] to-[#1a6b58] rounded-xl p-8 shadow-xl text-white">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-[#F2B759]">Initiate Court Docket</h1>
        <p className="text-sm text-gray-200 max-w-2xl leading-relaxed">
          Upload the initial plaint document. Our legal intelligence layer will automatically extract verbatim text, parse claims, and synthesize the structural arguments for registry review.
        </p>
      </div>

      <div className="max-w-4xl mx-auto space-y-8">
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D8] rounded-2xl p-8 shadow-md hover:shadow-lg transition-shadow duration-300">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#E5E0D8]">
            <div className="bg-[#0A4A3C]/10 p-2.5 rounded-lg">
              <svg className="w-5 h-5 text-[#0A4A3C]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-[#0A4A3C]">Upload Plaint Filing</h2>
          </div>
          
          {error && <div className="bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r p-4 mb-6 shadow-sm">{error}</div>}
          {success && (
            <div className="bg-[#0A4A3C]/5 border-l-4 border-[#0A4A3C] text-[#0A4A3C] text-sm rounded-r p-4 mb-6 font-semibold shadow-sm flex items-center gap-2">
              <span>✓</span> Plaint successfully lodged in registry cache.
            </div>
          )}

          <div className="mb-6">
            <label className="block text-xs font-bold text-[#6B6660] uppercase tracking-wider mb-3">Document Attachment</label>
            <div className="relative group">
              <input
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                onChange={e => setFile(e.target.files[0])}
                className="w-full text-sm border-2 border-dashed border-[#E5E0D8] bg-[#FAFAF8] rounded-xl px-4 py-8 text-[#1A1A1A] cursor-pointer group-hover:border-[#0A4A3C] group-hover:bg-[#0A4A3C]/5 transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#F2B759] file:text-[#1A1A1A] hover:file:bg-[#d4983a]"
              />
            </div>
            <p className="text-[11px] text-[#6B6660] mt-2 font-medium">Supported formats: PDF, DOCX, TXT. Max filesize: 10MB.</p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading || !file || success}
              className="bg-[#F2B759] text-[#1A1A1A] text-sm font-bold px-8 py-3 rounded-lg hover:bg-[#d4983a] hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0 shadow-md flex-1 text-center"
            >
              {loading ? 'Synthesizing...' : 'Submit to Registry'}
            </button>

            {success && (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="border-2 border-[#0A4A3C] text-[#0A4A3C] text-sm font-bold px-6 py-3 rounded-lg hover:bg-[#0A4A3C] hover:text-white transition-all shadow-sm"
              >
                Dashboard
              </button>
            )}
          </div>
        </form>

        {aiAnalysis && (
          <div className="bg-[#0A4A3C] text-white border border-[#1a6b58] rounded-2xl p-8 shadow-xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            </div>
            
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#F2B759] border-b border-[#1a6b58] pb-3 flex items-center gap-2">
              <span className="bg-[#F2B759]/20 p-1 rounded">🤖</span> Dossier Extraction complete
            </h3>

            <div className="space-y-5 relative z-10">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Abstract Synthesis</p>
                <p className="text-sm leading-relaxed text-gray-100 bg-black/20 p-4 rounded-lg border border-white/5">{aiAnalysis.summary}</p>
              </div>
              
              {aiAnalysis.legal_points?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Legal Claims</p>
                  <ul className="text-xs text-gray-200 mt-1 space-y-2">
                    {aiAnalysis.legal_points.slice(0, 5).map((p, i) => (
                      <li key={i} className="flex gap-2 items-start">
                        <span className="text-[#F2B759] mt-0.5">•</span>
                        <span className="leading-relaxed">{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {aiAnalysis.suggested_sections?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Mapped Provisions</p>
                  <div className="flex flex-wrap gap-2">
                    {aiAnalysis.suggested_sections.map((s, i) => (
                      <div key={i} className="bg-[#1a6b58] border border-[#F2B759]/30 rounded px-2.5 py-1 text-[11px] font-medium flex gap-1.5 items-center">
                        <span className="font-bold text-[#F2B759]">{s.section}</span>
                        <span className="text-gray-300 px-1 border-l border-white/20">{s.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
