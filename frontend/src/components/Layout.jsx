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
    <div className="min-h-screen flex text-[#111827]">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#111827]/35 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Floating Mint-Glass Sidebar / Icon Rail */}
      <aside
        className={`fixed lg:sticky lg:top-3 lg:h-[calc(100vh-24px)] inset-y-0 left-0 z-40 lg:ml-3 lg:rounded-[26px] bg-white/85 backdrop-blur-md text-[#111827] flex flex-col border border-white shadow-[0_8px_32px_-8px_rgba(17,24,39,0.06)] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[74px]' : 'w-[236px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#EBF2F2]">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#176B5E] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(23,107,94,0.28)]">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-semibold text-[14px] tracking-tight text-[#111827] truncate">
                  ContractIQ
                </div>
                <div className="text-[11px] text-[#6B7280] truncate">Revenue Intelligence</div>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-full text-[#6B7280] hover:text-[#111827] hover:bg-[#EFF6F5]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-full text-[#6B7280] hover:text-[#176B5E] hover:bg-[#EAF4F2] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3.5 px-2.5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon }) => {
                  const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
                  return (
                    <Link
                      key={to}
                      to={to}
                      title={collapsed ? label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={`group flex items-center justify-between px-2 py-1.5 rounded-full text-[13px] font-medium transition-all ${
                        active
                          ? 'bg-[#EAF4F2] text-[#176B5E] font-semibold'
                          : 'text-[#4B5563] hover:bg-[#F3F8F7] hover:text-[#111827]'
                      }`}
                    >
                      <span className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'mx-auto' : ''}`}>
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                            active
                              ? 'bg-[#176B5E] text-white shadow-[0_2px_8px_rgba(23,107,94,0.28)]'
                              : 'bg-white border border-[#E6EFEF] text-[#6B7280] group-hover:text-[#176B5E] group-hover:border-[#CBE2DE]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        {!collapsed && <span className="truncate">{label}</span>}
                      </span>
                      {!collapsed && to === '/notifications' && unreadCount > 0 && (
                        <span className="mr-1 px-1.5 py-0.5 text-[10px] rounded-full bg-[#E11D48] text-white font-semibold tabular-nums">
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
        <div className="p-3 border-t border-[#EBF2F2] bg-[#F8FBFB]/70 lg:rounded-b-[26px]">
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : 'mb-2.5'}`}>
            <div className="w-8 h-8 rounded-full bg-[#176B5E] flex items-center justify-center text-[11px] font-semibold text-white shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-[#111827] truncate">{user?.full_name}</div>
                <div className="text-[11px] text-[#6B7280] truncate">{user?.organization_name || 'Organization'}</div>
              </div>
            )}
          </div>
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E5F4F1] text-[10px] font-semibold text-[#176B5E] capitalize">
                {user?.role?.replace('_', ' ')}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DCE8E7] hover:bg-[#F3F8F7] text-[11px] font-medium text-[#374151] transition-colors"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="mt-2 w-full flex items-center justify-center p-2 rounded-full text-[#6B7280] hover:bg-[#EAF4F2] hover:text-[#176B5E] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 px-4 lg:px-8 flex items-center justify-between gap-4 backdrop-blur-md bg-[#DDF1EE]/55 border-b border-white/60">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-full bg-white/90 border border-white text-[#4B5563] shadow-sm"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/agents"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  location.pathname.startsWith('/agents')
                    ? 'bg-[#176B5E] text-white shadow-sm'
                    : 'bg-white/90 text-[#111827] hover:bg-white border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> AI Agents
              </Link>
              <Link
                to="/analytics"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  location.pathname.startsWith('/analytics')
                    ? 'bg-[#176B5E] text-white shadow-sm'
                    : 'bg-white/90 text-[#111827] hover:bg-white border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Analytics
              </Link>
              <Link
                to="/invoices"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  location.pathname.startsWith('/invoices')
                    ? 'bg-[#176B5E] text-white shadow-sm'
                    : 'bg-white/90 text-[#111827] hover:bg-white border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)]'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" /> Invoices
              </Link>
            </div>

            <button
              onClick={() => setPaletteOpen(true)}
              className="flex items-center justify-between gap-3 w-full max-w-xs h-9 px-3.5 rounded-full bg-white/85 hover:bg-white border border-white shadow-[0_2px_10px_rgba(17,24,39,0.03)] text-[12px] text-[#6B7280] transition-all"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                <span className="truncate">Search contracts, invoices, POs...</span>
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-medium text-[#6B7280] bg-[#F4F7F7] border border-[#E2ECEB] rounded-full">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-white/90 text-[#176B5E] border border-white shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#176B5E]" />
              RAG + Agents Ready
            </span>
            <span className="hidden 2xl:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-medium bg-[#FEF3C7]/90 text-[#B45309] border border-[#FDE68A]">
              Human Approval Gate Active
            </span>

            <div className="hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/90 border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)]">
              <div className="w-7 h-7 rounded-full bg-[#176B5E] text-white text-[10px] font-semibold flex items-center justify-center">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="text-[12px] font-semibold text-[#111827] max-w-[110px] truncate">{user?.full_name}</div>
                <div className="text-[10px] text-[#6B7280] capitalize">{user?.role?.replace('_', ' ')}</div>
              </div>
            </div>

            <Link
              to="/notifications"
              className="relative w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)] flex items-center justify-center text-[#4B5563] hover:text-[#176B5E] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E11D48] ring-2 ring-white" />
              )}
            </Link>
            <Link
              to="/settings"
              className="w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-white shadow-[0_2px_8px_rgba(17,24,39,0.03)] flex items-center justify-center text-[#4B5563] hover:text-[#176B5E] transition-colors"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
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
