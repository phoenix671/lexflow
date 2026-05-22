import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function JoinCase() {
  const navigate = useNavigate();
  const [caseNumber, setCaseNumber] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleJoin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const params = new URLSearchParams({ case_number: caseNumber });
      if (clientEmail) params.append('client_email', clientEmail);
      await api.post(`/cases/join?${params.toString()}`);
      setSuccess(`Successfully joined case ${caseNumber}`);
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to join case');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Join Court Case Representation</h1>
        <p className="text-sm text-text-secondary mt-1">Provide your verified case docket number to establish legal representation or access rights.</p>
      </div>

      <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
        <form onSubmit={handleJoin} className="space-y-4">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded p-3">{error}</div>}
          {success && <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded p-3">{success}</div>}

          <div>
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">Verified Case ID/Number</label>
            <input
              value={caseNumber}
              onChange={e => setCaseNumber(e.target.value)}
              className="w-full border border-border bg-[#FAFAF8] text-text-primary font-bold rounded px-3 py-2 text-sm focus:outline-none focus:border-primary"
              placeholder="e.g. CIV/2026/109"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-1">Linked Client Email Address (Optional)</label>
            <input
              type="email"
              value={clientEmail}
              onChange={e => setClientEmail(e.target.value)}
              className="w-full border border-border bg-[#FAFAF8] rounded px-3 py-2 text-sm focus:outline-none focus:border-primary text-text-primary"
              placeholder="client@example.com"
            />
            <p className="text-[10px] text-text-secondary mt-1">Establishing counsel link registers the client account under this case file.</p>
          </div>

          <button
            type="submit"
            disabled={loading || !caseNumber}
            className="bg-primary text-text-on-primary text-sm font-semibold px-6 py-2 rounded hover:bg-primary-dark transition-all disabled:opacity-50 shadow-sm"
          >
            {loading ? 'Processing...' : 'Link Representation'}
          </button>
        </form>
      </div>
    </div>
  );
}
