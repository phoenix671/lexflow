import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api, { BACKEND_URL } from '../api';
import SimilarCases from '../components/case/SimilarCases';
import TranslationBar from '../components/case/TranslationBar';

export default function CaseView() {
  const { caseId } = useParams();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState(null);
  const [hearings, setHearings] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [messages, setMessages] = useState([]);
  const [framework, setFramework] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Input states
  const [newHearingDate, setNewHearingDate] = useState('');
  const [disputeText, setDisputeText] = useState('');
  const [selectedHearing, setSelectedHearing] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [wsFile, setWsFile] = useState(null);
  const [newMsg, setNewMsg] = useState('');
  const [closingVerdict, setClosingVerdict] = useState('');
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [frameworkLoading, setFrameworkLoading] = useState(false);

  // File viewer modal state
  const [viewerFile, setViewerFile] = useState(null);

  // Translation States (Phase 2 additions)
  const [currentLang, setCurrentLang] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [translatedData, setTranslatedData] = useState({});

  const chatEndRef = useRef(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [cRes, hRes, eRes, mRes, fRes] = await Promise.all([
        api.get(`/cases/${caseId}`),
        api.get(`/hearings?case_id=${caseId}`),
        api.get(`/evidence?case_id=${caseId}`),
        api.get(`/chat/${caseId}`).catch(() => ({ data: [] })),
        api.get(`/framework/${caseId}`).catch(() => ({ data: null }))
      ]);
      setCaseData(cRes.data);
      setHearings(hRes.data);
      setEvidence(eRes.data);
      setMessages(mRes.data);
      setFramework(fRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [caseId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTab]);

  // Handle on-demand multi-language translation caching
  const handleLanguageChange = async (lang) => {
    setCurrentLang(lang);
    if (lang === 'en') return;
    if (translatedData[lang]) return; // use cache

    setTranslating(true);
    try {
      const nextTranslations = {};

      // 1. Translate Plaint
      if (caseData?.plaint?.extracted_text) {
        const res = await api.post('/translate', { text: caseData.plaint.extracted_text, target_language: lang });
        nextTranslations.plaint = res.data.translated_text;
      }

      // 2. Translate Written Statements
      if (caseData?.written_statements?.length > 0) {
        nextTranslations.written_statements = [];
        for (const ws of caseData.written_statements) {
          const res = await api.post('/translate', { text: ws.extracted_text, target_language: lang });
          nextTranslations.written_statements.push({ id: ws.id, text: res.data.translated_text });
        }
      }

      // 3. Translate Hearings points of dispute
      if (hearings?.length > 0) {
        nextTranslations.hearings = [];
        for (const h of hearings) {
          if (h.points_of_dispute) {
            const res = await api.post('/translate', { text: h.points_of_dispute, target_language: lang });
            nextTranslations.hearings.push({ id: h.id, text: res.data.translated_text });
          }
        }
      }

      // 4. Translate Framework
      if (framework?.framework_json) {
        const fw = framework.framework_json;
        const nextFw = { ...fw };
        
        if (fw.case_summary) {
          const res = await api.post('/translate', { text: fw.case_summary, target_language: lang });
          nextFw.case_summary = res.data.translated_text;
        }
        if (fw.judge_advisory) {
          const res = await api.post('/translate', { text: fw.judge_advisory, target_language: lang });
          nextFw.judge_advisory = res.data.translated_text;
        }
        
        const translateArray = async (arr) => {
          if (!arr) return [];
          const nextArr = [];
          for (const item of arr) {
            const res = await api.post('/translate', { text: item, target_language: lang });
            nextArr.push(res.data.translated_text);
          }
          return nextArr;
        };

        nextFw.plaintiff_arguments = await translateArray(fw.plaintiff_arguments);
        nextFw.defendant_arguments = await translateArray(fw.defendant_arguments);
        nextFw.strong_evidence_plaintiff = await translateArray(fw.strong_evidence_plaintiff);
        nextFw.strong_evidence_defendant = await translateArray(fw.strong_evidence_defendant);
        nextFw.applicable_sections = await translateArray(fw.applicable_sections);
        nextFw.disputed_points = await translateArray(fw.disputed_points);
        nextFw.gaps_in_case = await translateArray(fw.gaps_in_case);

        nextTranslations.framework = nextFw;
      }

      setTranslatedData(prev => ({
        ...prev,
        [lang]: nextTranslations
      }));
    } catch (err) {
      console.error('Translation error:', err);
    } finally {
      setTranslating(false);
    }
  };

  // Helper getters to return correct translated string or original
  const getPlaintText = () => {
    if (currentLang !== 'en' && translatedData[currentLang]?.plaint) {
      return translatedData[currentLang].plaint;
    }
    return caseData?.plaint?.extracted_text || 'No text extracted';
  };

  const getWsText = (wsId, origText) => {
    if (currentLang !== 'en' && translatedData[currentLang]?.written_statements) {
      const match = translatedData[currentLang].written_statements.find(w => w.id === wsId);
      if (match) return match.text;
    }
    return origText || 'No text';
  };

  const getHearingDispute = (hearingId, origDispute) => {
    if (currentLang !== 'en' && translatedData[currentLang]?.hearings) {
      const match = translatedData[currentLang].hearings.find(h => h.id === hearingId);
      if (match) return match.text;
    }
    return origDispute;
  };

  const getFrameworkData = () => {
    if (currentLang !== 'en' && translatedData[currentLang]?.framework) {
      return translatedData[currentLang].framework;
    }
    return framework?.framework_json;
  };

  const addHearing = async () => {
    if (!newHearingDate) return;
    try {
      await api.post(`/hearings?case_id=${caseId}`, { hearing_date: new Date(newHearingDate).toISOString() });
      setNewHearingDate('');
      const res = await api.get(`/hearings?case_id=${caseId}`);
      setHearings(res.data);
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to add hearing');
    }
  };

  const updateDispute = async (hearingId) => {
    if (!disputeText) return;
    try {
      await api.patch(`/hearings/${hearingId}`, { points_of_dispute: disputeText });
      setDisputeText('');
      const res = await api.get(`/hearings?case_id=${caseId}`);
      setHearings(res.data);
    } catch (e) {
      alert(e.response?.data?.detail || 'Failed to update dispute');
    }
  };

  const sendMessage = async () => {
    if (!newMsg.trim()) return;
    try {
      await api.post(`/chat/${caseId}`, { content: newMsg });
      setNewMsg('');
      const res = await api.get(`/chat/${caseId}`);
      setMessages(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const uploadEvidence = async () => {
    if (!evidenceFile || !selectedHearing) return;
    const formData = new FormData();
    formData.append('file', evidenceFile);
    formData.append('hearing_id', selectedHearing);
    formData.append('case_id', caseId);
    try {
      await api.post('/evidence', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setEvidenceFile(null);
      const res = await api.get(`/evidence?case_id=${caseId}`);
      setEvidence(res.data);
    } catch (e) {
      alert(e.response?.data?.detail || 'Upload failed');
    }
  };

  const uploadWS = async () => {
    if (!wsFile) return;
    const formData = new FormData();
    formData.append('file', wsFile);
    try {
      await api.post(`/written-statement/${caseId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setWsFile(null);
      fetchAll();
    } catch (e) {
      alert(e.response?.data?.detail || 'Upload failed');
    }
  };

  const closeCase = async () => {
    try {
      await api.patch(`/cases/${caseId}/close`, { verdict: closingVerdict });
      setShowCloseModal(false);
      fetchAll();
    } catch (e) {
      alert(e.response?.data?.detail || 'Error');
    }
  };

  const rebuildFramework = async () => {
    setFrameworkLoading(true);
    try {
      const res = await api.post(`/framework/${caseId}/rebuild`);
      setFramework({ framework_json: res.data.framework, last_updated: new Date().toISOString() });
    } catch (e) {
      console.error(e);
    }
    setFrameworkLoading(false);
  };

  if (loading) return <div className="p-8 text-secondary flex items-center gap-2">🔄 Loading court dossier...</div>;
  if (!caseData) return <div className="p-8 text-red-500 font-bold">⚠️ Case docket records not found</div>;

  const isJudge = user?.role === 'judge';
  const isLawyer = user?.role === 'lawyer';
  const isClient = user?.role === 'client';
  const isDefendantLawyer = caseData.user_side === 'defendant' && isLawyer;
  const isClosed = caseData.status === 'closed';

  const fileUrl = (path) => `${BACKEND_URL}/files/${path}`;
  const getFileIcon = (path) => {
    if (!path) return '📁';
    const ext = path.split('.').pop().toLowerCase();
    if (ext === 'pdf') return '📕';
    if (['png', 'jpg', 'jpeg'].includes(ext)) return '🖼️';
    if (['doc', 'docx'].includes(ext)) return '📘';
    if (ext === 'mp4') return '🎥';
    return '📄';
  };
  const getFileName = (path) => {
    if (!path) return 'Unknown File';
    const parts = path.split('/');
    const rawName = parts[parts.length - 1];
    return rawName.replace(/^\d+-/, ''); // Remove prepended numeric IDs
  };
  const isImage = (path) => {
    if (!path) return false;
    const ext = path.split('.').pop().toLowerCase();
    return ['png', 'jpg', 'jpeg'].includes(ext);
  };
  const isPdf = (path) => {
    if (!path) return false;
    return path.split('.').pop().toLowerCase() === 'pdf';
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'hearings', label: 'Hearings' },
    { id: 'evidence', label: 'Evidence & Exhibits' },
    { id: 'precedents', label: '⚖️ AI Precedents' },
    { id: 'chat', label: 'Counsel Room Chat' },
    { id: 'framework', label: '🤖 AI Case Framework' },
  ];

  return (
    <div className="space-y-6">
      {/* Translation Bar for Client login */}
      {isClient && (
        <TranslationBar
          currentLang={currentLang}
          onLanguageChange={handleLanguageChange}
          loading={translating}
        />
      )}

      {/* Header */}
      <div className="bg-white border border-border rounded-lg p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest">Case Docket</span>
          <h1 className="text-2xl font-bold text-secondary flex items-center gap-2 mt-0.5">
            <span>🏛️</span> Case No. {caseData.case_number || `[PROVISIONAL #${caseData.id}]`}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs font-semibold text-text-secondary">
            <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
              caseData.status === 'active' ? 'bg-secondary text-white' :
              caseData.status === 'closed' ? 'bg-gray-100 text-text-secondary border border-border' :
              'bg-primary text-text-on-primary'
            }`}>
              {caseData.status}
            </span>
            {caseData.judge_name && <span>Judge: Hon'ble {caseData.judge_name}</span>}
            {caseData.user_side && <span className="capitalize">Your Representation Side: {caseData.user_side}</span>}
          </div>
        </div>
        {isJudge && !isClosed && (
          <button
            onClick={() => setShowCloseModal(true)}
            className="bg-[#C0392B] text-white text-sm font-semibold px-5 py-2.5 rounded hover:bg-red-700 transition-all shadow-md shrink-0 self-start sm:self-center"
          >
            ⚖️ Close Case & Deliver Verdict
          </button>
        )}
      </div>

      {/* Closed banner */}
      {isClosed && (
        <div className="bg-secondary/15 border-l-4 border-l-secondary border border-secondary/20 rounded-r-lg p-5 shadow-sm">
          <p className="font-bold text-secondary text-sm flex items-center gap-1.5">
            <span>📢</span> ADJUDICATED VERDICT & FINAL COURT ORDER
          </p>
          <p className="text-xs text-text-primary mt-2 bg-white p-3 rounded border border-border italic leading-relaxed whitespace-pre-wrap">
            "{caseData.closing_verdict || 'N/A'}"
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-border space-x-2 overflow-x-auto pb-px">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${
              activeTab === t.id
                ? 'border-primary text-secondary'
                : 'border-transparent text-text-secondary hover:text-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Plaint Panel */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
              <h3 className="text-sm font-bold text-secondary mb-3 flex items-center gap-1.5">
                <span>📄</span> Statement of Plaint
              </h3>
              {caseData.plaint ? (
                <div className="text-xs leading-relaxed text-text-primary max-h-60 overflow-y-auto whitespace-pre-wrap bg-[#FAFAF8] p-4 rounded border border-border">
                  {getPlaintText()}
                </div>
              ) : <p className="text-xs text-text-secondary">No plaint filing attached to docket.</p>}
            </div>

            {/* Written Statements Panel */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
              <h3 className="text-sm font-bold text-secondary mb-3 flex items-center gap-1.5">
                <span>📘</span> Defendant Written Statements
              </h3>
              
              <div className="grid grid-cols-1 gap-4">
                {caseData.written_statements?.length > 0 ? (
                  caseData.written_statements.map((ws, i) => (
                    <div key={i} className="flex flex-col gap-3">
                      <div className="bg-[#FAFAF8] border border-border rounded p-4 text-xs leading-relaxed text-text-primary">
                        <div className="flex items-center justify-between border-b border-border/60 pb-2 mb-2">
                          <p className="text-[10px] font-bold text-text-secondary">
                            Advocate: {ws.lawyer_name} • {new Date(ws.uploaded_at).toLocaleDateString()}
                          </p>
                          <span className="bg-secondary text-white text-[8px] font-bold px-2 py-0.5 rounded">DEFENSE STATEMENT</span>
                        </div>
                        <div className="max-h-36 overflow-y-auto whitespace-pre-wrap italic">
                          "{getWsText(ws.id, ws.extracted_text)}"
                        </div>
                      </div>


                    </div>
                  ))
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-text-secondary">No defense statements recorded yet.</p>
                    {isDefendantLawyer && !isClosed && (
                      <div className="bg-[#FAFAF8] border border-border p-4 rounded flex flex-col gap-3">
                        <p className="text-xs font-bold text-secondary">Upload Written Statement</p>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="file"
                            accept=".pdf,.docx,.txt"
                            onChange={e => setWsFile(e.target.files[0])}
                            className="text-xs border border-border px-3 py-1.5 rounded bg-white text-text-primary shrink-0"
                          />
                          {wsFile && (
                            <button
                              onClick={uploadWS}
                              className="bg-primary text-text-on-primary text-xs font-semibold px-4 py-2 rounded hover:bg-primary-dark transition-all shadow-sm"
                            >
                              Upload Written Statement
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Hearings Summary Panel */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
              <h3 className="text-sm font-bold text-secondary mb-3 flex items-center gap-1.5">
                <span>📅</span> Hearings & Disputed Points
              </h3>
              <div className="space-y-3">
                {hearings.length > 0 ? (
                  hearings.map(h => (
                    <div key={h.id} className="bg-[#FAFAF8] border border-border rounded p-4">
                      <div className="flex items-center justify-between border-b border-border/60 pb-2 mb-2">
                        <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                          Round #{h.round_number} • {new Date(h.hearing_date).toLocaleString()}
                        </p>
                        <span className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          h.status === 'completed' ? 'bg-gray-200 text-gray-600' : 'bg-primary text-text-on-primary'
                        }`}>
                          {h.status}
                        </span>
                      </div>
                      <div className="text-xs text-text-primary">
                        {h.points_of_dispute ? (
                          <div className="italic whitespace-pre-wrap">"{getHearingDispute(h.id, h.points_of_dispute)}"</div>
                        ) : (
                          <span className="text-text-secondary italic">Points of dispute pending judge's entry.</span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-text-secondary">No hearings scheduled yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Side Info Panel */}
          <div className="space-y-6">
            {/* Participants */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
              <h3 className="text-sm font-bold text-secondary mb-3 border-b border-border pb-2">Litigation Parties</h3>
              <div className="space-y-2">
                {caseData.participants?.map((p, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary truncate">{p.lawyer_name || 'Advocate Pending'}</p>
                      <p className="text-[10px] text-text-secondary truncate">Client: {p.client_name || 'Unlinked'}</p>
                    </div>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      p.side === 'plaintiff' ? 'bg-[#F2B759]/20 text-[#1A1A1A]' : 'bg-green-50 text-green-700'
                    }`}>
                      {p.side}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Case Stats */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm text-xs space-y-3">
              <h3 className="text-sm font-bold text-secondary border-b border-border pb-2">Docket Overview</h3>
              <div className="flex justify-between">
                <span className="text-text-secondary">Next Hearing:</span>
                <strong className="text-text-primary">{caseData.hearing_date ? new Date(caseData.hearing_date).toLocaleString() : 'Scheduling Pending'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Total hearings scheduled:</span>
                <strong className="text-text-primary">{hearings.length} rounds</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Exhibits & Evidence:</span>
                <strong className="text-text-primary">{evidence.length} files</strong>
              </div>
            </div>


          </div>
        </div>
      )}

      {activeTab === 'hearings' && (
        <div className="space-y-6">
          {isJudge && !isClosed && (
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm flex flex-col sm:flex-row items-end gap-3 max-w-xl">
              <div className="flex-1 w-full">
                <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">Schedule Next Hearing Round</label>
                <input
                  type="datetime-local"
                  value={newHearingDate}
                  onChange={e => setNewHearingDate(e.target.value)}
                  className="w-full border border-border bg-[#FAFAF8] text-text-primary px-3 py-2 rounded text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <button
                onClick={addHearing}
                disabled={!newHearingDate}
                className="bg-primary text-text-on-primary text-sm font-semibold px-5 py-2 rounded hover:bg-primary-dark transition-all disabled:opacity-50 shadow-sm shrink-0 w-full sm:w-auto h-9"
              >
                Schedule Round
              </button>
            </div>
          )}

          <div className="space-y-4">
            {hearings.map(h => (
              <div key={h.id} className="bg-white border border-border rounded-lg p-5 shadow-sm hover-card-lift transition-all">
                <div className="flex items-center justify-between border-b border-border/60 pb-3 mb-3">
                  <div>
                    <span className="text-sm font-bold text-secondary">Round #{h.round_number} Hearing</span>
                    <span className="text-xs text-text-secondary ml-3">{new Date(h.hearing_date).toLocaleString()}</span>
                  </div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    h.status === 'completed' ? 'bg-gray-100 text-text-secondary border border-border' : 'bg-secondary text-white'
                  }`}>
                    {h.status}
                  </span>
                </div>
                
                {h.points_of_dispute && (
                  <div className="bg-[#FAFAF8] border border-border rounded p-4 text-xs">
                    <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-1.5">Points of dispute / Hearing Notes</p>
                    <p className="text-text-primary leading-relaxed whitespace-pre-wrap">{getHearingDispute(h.id, h.points_of_dispute)}</p>
                  </div>
                )}
                
                {isJudge && !isClosed && !h.points_of_dispute && (
                  <div className="flex gap-2 max-w-xl">
                    <input
                      placeholder="Enter points of dispute for this hearing..."
                      value={disputeText}
                      onChange={e => setDisputeText(e.target.value)}
                      className="flex-1 border border-border bg-[#FAFAF8] text-text-primary rounded px-3 py-1.5 text-xs focus:outline-none focus:border-primary"
                    />
                    <button
                      onClick={() => updateDispute(h.id)}
                      className="bg-secondary text-white text-xs font-semibold px-4 py-1.5 rounded hover:bg-secondary-light transition-all shadow-sm"
                    >
                      Submit Points of Dispute
                    </button>
                  </div>
                )}
              </div>
            ))}
            {hearings.length === 0 && <p className="text-xs text-text-secondary italic">No scheduled hearings on docket yet.</p>}
          </div>
        </div>
      )}

      {activeTab === 'evidence' && (
        <div className="w-full">
          {/* Evidence Upload Form & Cards */}
          <div className="w-full space-y-6">
            {isLawyer && !isClosed && (
              <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
                <h3 className="text-sm font-bold text-secondary mb-3">Submit Exhibit Evidence</h3>
                <div className="flex flex-col sm:flex-row items-end gap-4">
                  <div className="w-full sm:flex-1">
                    <label className="block text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-1.5">For Upcoming Hearing Round</label>
                    <select
                      value={selectedHearing || ''}
                      onChange={e => setSelectedHearing(e.target.value)}
                      className="w-full border border-border bg-[#FAFAF8] text-text-primary text-xs px-3 py-2 rounded focus:outline-none focus:border-primary cursor-pointer"
                    >
                      <option value="">Select a hearing round...</option>
                      {hearings.filter(h => h.status === 'upcoming').map(h => (
                        <option key={h.id} value={h.id}>Round #{h.round_number} — {new Date(h.hearing_date).toLocaleDateString()}</option>
                      ))}
                    </select>
                  </div>
                  <div className="w-full sm:flex-1">
                    <label className="block text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-1.5 font-medium text-gray-500">File Attachment</label>
                    <input
                      type="file"
                      accept=".pdf,.docx,.png,.jpg,.jpeg,.mp4"
                      onChange={e => setEvidenceFile(e.target.files[0])}
                      className="w-full text-xs border border-border bg-[#FAFAF8] px-3 py-1 rounded"
                    />
                  </div>
                  <button
                    onClick={uploadEvidence}
                    disabled={!evidenceFile || !selectedHearing}
                    className="bg-primary text-text-on-primary text-xs font-semibold px-4 py-2 rounded hover:bg-primary-dark transition-all disabled:opacity-50 shadow-sm w-full sm:w-auto h-9 shrink-0"
                  >
                    Submit Exhibit
                  </button>
                </div>
                <p className="text-[10px] text-text-secondary mt-2">Note: Exhibits are only accepted up to 24 hours prior to hearing docket times.</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {evidence.map(ev => (
                <div
                  key={ev.id}
                  onClick={() => setViewerFile(ev)}
                  className="bg-white border border-border rounded-lg p-4 cursor-pointer hover-card-lift transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl shrink-0">{getFileIcon(ev.file_path)}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary truncate">{getFileName(ev.file_path)}</p>
                      <p className="text-[9px] text-text-secondary mt-0.5">{ev.file_type?.toUpperCase()} Exhibit • Counsel: {ev.lawyer_name}</p>
                      <p className="text-[9px] text-text-secondary/80 mt-0.5">{new Date(ev.submitted_at).toLocaleString()}</p>
                    </div>
                  </div>
                  {isImage(ev.file_path) && (
                    <img src={fileUrl(ev.file_path)} alt="preview" className="mt-3 rounded w-full h-32 object-cover bg-gray-50 border border-border" />
                  )}
                  {ev.extracted_text && !isImage(ev.file_path) && (
                    <p className="text-[10px] text-text-secondary mt-3 line-clamp-2 bg-[#FAFAF8] p-2 rounded border border-border italic">
                      "{ev.extracted_text.substring(0, 120)}..."
                    </p>
                  )}
                  <p className="text-[10px] text-secondary font-bold hover:underline mt-3 self-end flex items-center gap-0.5">
                    <span>Preview Document</span>
                    <span>→</span>
                  </p>
                </div>
              ))}
              {evidence.length === 0 && <p className="text-xs text-text-secondary italic col-span-2">No evidentiary exhibits filed yet.</p>}
            </div>
          </div>


        </div>
      )}

      {/* File Viewer Modal */}
      {viewerFile && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setViewerFile(null)}>
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-border" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-border bg-secondary text-white rounded-t-lg">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getFileIcon(viewerFile.file_path)}</span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Exhibit Preview</p>
                  <p className="text-sm font-bold text-white leading-tight">{getFileName(viewerFile.file_path)}</p>
                  <p className="text-[10px] text-gray-300">Filer: Advocate {viewerFile.lawyer_name} • {new Date(viewerFile.submitted_at).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={fileUrl(viewerFile.file_path)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold bg-secondary-light px-3 py-1.5 rounded hover:bg-[#155a4a] text-white border border-primary/20"
                >
                  Open Original ↗
                </a>
                <button onClick={() => setViewerFile(null)} className="text-white hover:text-primary text-xl px-2 font-semibold">✕</button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-[#FAFAF8]">
              {isImage(viewerFile.file_path) ? (
                <img src={fileUrl(viewerFile.file_path)} alt="evidence" className="max-w-full max-h-[60vh] mx-auto rounded shadow-lg border border-border" />
              ) : isPdf(viewerFile.file_path) ? (
                <iframe src={fileUrl(viewerFile.file_path)} className="w-full h-[65vh] rounded border border-border shadow-md" title="PDF Viewer" />
              ) : viewerFile.extracted_text ? (
                <pre className="text-xs text-text-primary whitespace-pre-wrap font-mono bg-white p-4 rounded border border-border shadow-inner leading-relaxed">{viewerFile.extracted_text}</pre>
              ) : (
                <div className="text-center py-16">
                  <p className="text-text-secondary text-sm">Rich preview is not supported for this file format.</p>
                  <a href={fileUrl(viewerFile.file_path)} target="_blank" rel="noreferrer" className="text-secondary font-bold text-xs mt-3 inline-block hover:underline">
                    Download File Instead ↗
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Precedents Tab */}
      {activeTab === 'precedents' && (
        <SimilarCases caseId={caseId} role={user?.role} targetLanguage={currentLang} />
      )}

      {activeTab === 'chat' && (
        <div className="bg-white border border-border rounded-lg shadow-sm">
          <div className="p-4 border-b border-border bg-secondary text-white rounded-t-lg flex items-center justify-between">
            <h3 className="text-sm font-bold tracking-wide">Litigation Counsel Room Chat</h3>
            <span className="text-[10px] uppercase font-bold text-primary tracking-wider">Advocates & Judge Only</span>
          </div>
          
          <div className="h-96 overflow-y-auto p-4 space-y-3 bg-[#FAFAF8]">
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-md rounded-lg px-3 py-2 text-sm shadow-sm ${
                  m.sender_id === user?.id
                    ? 'bg-primary text-text-on-primary rounded-br-none'
                    : 'bg-white border border-border text-text-primary rounded-bl-none'
                }`}>
                  <p className={`text-[9px] uppercase font-semibold mb-0.5 tracking-wider ${
                    m.sender_id === user?.id ? 'text-secondary/70' : 'text-secondary'
                  }`}>
                    {m.sender_name} ({m.role})
                  </p>
                  <p className="leading-relaxed">{m.content}</p>
                </div>
              </div>
            ))}
            {messages.length === 0 && <p className="text-center text-text-secondary text-xs py-16">No messages recorded in litigation room.</p>}
            <div ref={chatEndRef} />
          </div>
          
          {!isClosed && (
            <div className="border-t border-border p-3 flex gap-2">
              <input
                value={newMsg}
                onChange={e => setNewMsg(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Type a message to other counsels..."
                className="flex-1 border border-border bg-[#FAFAF8] rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text-primary"
              />
              <button
                onClick={sendMessage}
                className="bg-secondary text-white text-sm font-semibold px-5 py-2 rounded hover:bg-secondary-light transition-all shadow-sm"
              >
                Send Message
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'framework' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-lg font-bold text-secondary">🤖 AI Case Framework & Dossier</h3>
              <p className="text-xs text-text-secondary">Pegasus summarized timeline, disputed clauses, and gap warnings.</p>
            </div>
            <button
              onClick={rebuildFramework}
              disabled={frameworkLoading}
              className="bg-primary text-text-on-primary text-xs font-semibold px-4 py-2 rounded hover:bg-primary-dark transition-all disabled:opacity-50 shadow-sm shrink-0"
            >
              {frameworkLoading ? '🔄 Synthesizing...' : '🔄 Synthesize Framework'}
            </button>
          </div>

          <div className="w-full">
            {/* Rebuilt framework segments */}
            <div className="w-full">
              {getFrameworkData() ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Section title="Case Summary Summary" content={getFrameworkData().case_summary} />
                  <Section title="Judicial Clerk Advisory" content={getFrameworkData().judge_advisory} show={isJudge} />
                  
                  <ListSection title="Plaintiff Claims & Submissions" items={getFrameworkData().plaintiff_arguments} color="blue" />
                  <ListSection title="Defendant Claims & Denials" items={getFrameworkData().defendant_arguments} color="orange" />
                  
                  <ListSection title="Admissible Plaintiff Evidence" items={getFrameworkData().strong_evidence_plaintiff} color="blue" />
                  <ListSection title="Admissible Defendant Evidence" items={getFrameworkData().strong_evidence_defendant} color="orange" />
                  
                  <ListSection title="IPC / Code Sections" items={getFrameworkData().applicable_sections} color="purple" />
                  <ListSection title="Disputed Points of Litigation" items={getFrameworkData().disputed_points} color="gray" />
                  
                  <ListSection title="Missing Proofs & Gaps" items={getFrameworkData().gaps_in_case} color="red" />
                  
                  {getFrameworkData().chat_summary && (
                    <Section title="Counsels Consultation Timeline" content={getFrameworkData().chat_summary} />
                  )}
                </div>
              ) : (
                <div className="bg-white border border-border rounded-lg p-12 text-center shadow-sm">
                  <p className="text-text-secondary font-medium">No docket framework initialized yet.</p>
                  <p className="text-xs text-text-secondary mt-1">Initiate AI analysis to map the legal arguments.</p>
                </div>
              )}

              {framework?.last_updated && (
                <p className="text-[10px] text-text-secondary mt-4">Analysis update cycle: {new Date(framework.last_updated).toLocaleString()}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Close Case Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-lg p-6 w-full max-w-md border border-border shadow-2xl">
            <h3 className="text-lg font-bold text-[#C0392B] mb-4 flex items-center gap-1">
              <span>⚖️</span> Deliver Judgment & Adjudicate
            </h3>
            <div className="mb-4">
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">Verdict decree & orders</label>
              <textarea
                value={closingVerdict}
                onChange={e => setClosingVerdict(e.target.value)}
                className="w-full border border-border bg-[#FAFAF8] text-text-primary rounded px-3 py-2 text-sm focus:outline-none focus:border-primary"
                rows={5}
                placeholder="Enter formal civil court order, relief quantum, costs, or dismissals..."
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowCloseModal(false)} className="text-sm font-semibold px-4 py-2 border border-border rounded hover:bg-[#FAFAF8]">Cancel</button>
              <button
                onClick={closeCase}
                disabled={!closingVerdict}
                className="text-sm font-semibold px-4 py-2 bg-[#C0392B] text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                Deliver Judgment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, content, show = true }) {
  if (!show || !content) return null;
  return (
    <div className="bg-white border border-border rounded-lg p-4 shadow-sm">
      <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-2">{title}</p>
      <p className="text-xs leading-relaxed text-text-primary">{content}</p>
    </div>
  );
}

function ListSection({ title, items, color = 'gray' }) {
  if (!items || items.length === 0) return null;
  const colors = {
    blue: 'bg-blue-50 text-blue-800 border-l-2 border-l-blue-400',
    orange: 'bg-orange-50 text-orange-800 border-l-2 border-l-[#F2B759]',
    purple: 'bg-purple-50 text-purple-800 border-l-2 border-l-purple-400',
    red: 'bg-red-50 text-red-800 border-l-2 border-l-red-400',
    gray: 'bg-gray-50 text-gray-800 border-l-2 border-l-gray-400',
  };
  return (
    <div className="bg-white border border-border rounded-lg p-4 shadow-sm">
      <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-2">{title}</p>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className={`text-xs rounded px-2.5 py-1.5 font-medium leading-relaxed ${colors[color]}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
