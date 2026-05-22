import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api from '../api';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/cases').then(res => setCases(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-[#0A4A3C] text-white',
      closed: 'bg-[#E5E0D8] text-[#1A1A1A]',
      pending: 'bg-[#F2B759] text-[#1A1A1A]'
    };
    return <span className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest ${styles[status] || styles.pending}`}>{status}</span>;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-white border border-[#E5E0D8] p-8 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-[#0A4A3C] tracking-tight">Active Docket Overview</h1>
          <p className="text-sm text-[#6B6660] mt-2 max-w-xl leading-relaxed">
            Manage your case filings, review judicial requests, and access the AI-synthesized precedents repository.
          </p>
        </div>
        {user?.role === 'lawyer' && (
          <button
            onClick={() => navigate('/add-case')}
            className="bg-[#F2B759] text-[#1A1A1A] font-bold text-sm px-6 py-3 rounded-lg hover:bg-[#d4983a] hover:-translate-y-0.5 transition-all shadow-md shrink-0 flex items-center gap-2"
          >
            <span className="text-lg">➕</span> File New Plaint
          </button>
        )}
      </div>

      <div className="bg-white border border-[#E5E0D8] rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0A4A3C] text-[#F2B759] border-b border-[#E5E0D8]">
                <th className="p-5 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">Case ID</th>
                <th className="p-5 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">Status</th>
                <th className="p-5 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">Representation Side</th>
                <th className="p-5 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">Judge Assigned</th>
                <th className="p-5 text-[11px] font-bold uppercase tracking-widest">Next Hearing Round</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] text-sm bg-white">
              {loading ? (
                <tr><td colSpan="5" className="p-8 text-center text-[#6B6660] font-medium">Synchronizing with registry...</td></tr>
              ) : cases.length === 0 ? (
                <tr><td colSpan="5" className="p-12 text-center text-[#6B6660] italic">No active dockets found in your portfolio.</td></tr>
              ) : (
                cases.map((c, i) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/case/${c.id}`)}
                    className={`cursor-pointer transition-colors duration-200 hover:bg-[#F2B759]/10 ${i % 2 === 0 ? 'bg-[#FAFAF8]' : 'bg-white'}`}
                  >
                    <td className="p-5 font-bold text-[#0A4A3C]">{c.case_number || `Provisional #${c.id}`}</td>
                    <td className="p-5">{getStatusBadge(c.status)}</td>
                    <td className="p-5 capitalize font-medium text-[#1A1A1A]">{c.user_side || '—'}</td>
                    <td className="p-5 text-[#6B6660]">{c.judge_name ? `Hon'ble ${c.judge_name}` : 'Pending Assignment'}</td>
                    <td className="p-5 font-bold text-[#1A1A1A] flex items-center gap-2">
                      {c.hearing_date ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                          {new Date(c.hearing_date).toLocaleDateString()}
                        </>
                      ) : (
                        <span className="text-[#6B6660] font-normal">TBD</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
