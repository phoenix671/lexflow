import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { path: '/', label: 'Dashboard', icon: '📋' },
    ...(user?.role === 'lawyer' ? [
      { path: '/add-case', label: 'Add Case', icon: '➕' },
      { path: '/join-case', label: 'Join Case', icon: '🔗' }
    ] : []),
    ...(user?.role === 'client' ? [
      { path: '/join-case', label: 'Join Case', icon: '🔗' }
    ] : []),
    ...(user?.role === 'judge' ? [
      { path: '/case-requests', label: 'Case Requests', icon: '⚖️' }
    ] : []),
  ];

  return (
    <div className="flex h-screen bg-[#FAFAF8] overflow-hidden font-sans">
      <aside className="w-64 bg-gradient-to-b from-[#0A4A3C] to-[#07362c] flex flex-col shadow-2xl text-white shrink-0 relative z-20">
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <div className="bg-[#F2B759] text-[#1A1A1A] p-2 rounded-lg shadow-md">
            <span className="text-xl">⚖️</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">LexFlow</h1>
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#F2B759]">Court Case Management</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 px-3">Main Navigation</p>
          {navLinks.map((link) => {
            const active = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${
                  active
                    ? 'bg-gradient-to-r from-[#F2B759] to-[#d4983a] text-[#1A1A1A] shadow-lg shadow-[#F2B759]/20 font-bold translate-x-1'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="text-lg">{link.icon}</span>
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-10 h-10 rounded-full bg-[#1a6b58] border-2 border-[#F2B759] flex items-center justify-center shadow-md">
              <span className="text-lg font-bold text-white">{user?.name?.charAt(0)?.toUpperCase()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">{user?.name || 'User'}</p>
              <p className="text-[10px] font-bold text-[#F2B759] uppercase tracking-wider">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-4 w-full flex items-center justify-center gap-2 text-xs font-bold text-gray-300 bg-white/5 hover:bg-[#F2B759] hover:text-[#1A1A1A] py-2.5 rounded-lg transition-all duration-300"
          >
            <span>🚪</span> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#FAFAF8] relative z-10">
        <header className="h-16 bg-white border-b border-[#E5E0D8] shadow-sm flex items-center justify-between px-8 shrink-0">
          <h2 className="text-sm font-bold text-[#1A1A1A]">Welcome back, <span className="text-[#0A4A3C]">{user?.name}</span></h2>
          <div className="flex items-center gap-4">
            <span className="flex h-2.5 w-2.5 rounded-full bg-[#10B981] animate-pulse"></span>
            <span className="text-xs font-bold text-[#6B6660]">Logged in as: <span className="text-[#1A1A1A] capitalize">{user?.role}</span></span>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
