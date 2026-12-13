import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  CreditCard,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import CommandPalette from './CommandPalette';
import Footer from './Footer';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/analytics', label: 'Business Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Documents & Legal',
    items: [
      { to: '/contracts', label: 'Contracts', icon: FileCheck2 },
      { to: '/upload', label: 'Document Upload', icon: UploadCloud },
    ],
  },
  {
    label: 'Revenue Operations',
    items: [
      { to: '/invoices', label: 'Invoices', icon: Receipt },
      { to: '/purchase-orders', label: 'Purchase Orders', icon: PackageCheck },
      { to: '/payments', label: 'Payments', icon: CreditCard },
    ],
  },
  {
    label: 'AI & Governance',
    items: [
      { to: '/assistant', label: 'AI Assistant (RAG)', icon: Bot },
      { to: '/agents', label: 'AI Agent Activity', icon: Activity },
      { to: '/notifications', label: 'Notifications & Audit', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api
      .get('/notifications?limit=30')
      .then((res) => setUnreadCount(res.data.unread || 0))
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Enterprise Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 bg-[#172554] text-slate-100 flex flex-col border-r border-[#1E293B] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-[252px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-semibold text-[14px] tracking-tight text-white truncate">
                  ContractIQ
                </div>
                <div className="text-[11px] text-slate-400 truncate">Revenue Intelligence</div>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => {
                  const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
                  return (
                    <Link
                      key={to}
                      to={to}
                      title={collapsed ? label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-white/10 text-white'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#2563EB]" />
                      )}
                      <span className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'mx-auto' : ''}`}>
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#60A5FA]' : 'text-slate-400 group-hover:text-slate-200'}`} />
                        {!collapsed && <span className="truncate">{label}</span>}
                      </span>
                      {!collapsed && to === '/notifications' && unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#DC2626] text-white font-semibold tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-white/10 bg-[#1E293B]/60">
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : 'mb-2.5'}`}>
            <div className="w-8 h-8 rounded-full bg-[#2563EB]/25 border border-[#2563EB]/40 flex items-center justify-center text-[11px] font-semibold text-blue-100 shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-white truncate">{user?.full_name}</div>
                <div className="text-[11px] text-slate-400 truncate">{user?.organization_name || 'Organization'}</div>
              </div>
            )}
          </div>
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-medium text-slate-200 capitalize">
                {user?.role?.replace('_', ' ')}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-medium text-slate-200 transition-colors"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="mt-2 w-full flex items-center justify-center p-1.5 rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              className="flex items-center justify-between gap-3 w-full max-w-md h-9 px-3 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[13px] text-[#64748B] transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                <span className="truncate">Search contracts, invoices, POs, or actions...</span>
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] bg-white border border-[#E2E8F0] rounded">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-[#16A34A] border border-[#E2E8F0]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              RAG + Agents Ready
            </span>
            <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
              Human Approval Gate Active
            </span>
            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 flex flex-col">
          <div key={location.pathname} className="flex-1 p-4 sm:p-6 lg:p-8 animate-page-enter">
            <Outlet />
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}
