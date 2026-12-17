import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Box,
  Calculator,
  ChevronLeft,
  Cpu,
  FileCheck2,
  FileSpreadsheet,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sun,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { MachineXLogo } from '../common/EngineeringIcons';
import { toast } from '../../store/toastStore';

const NAV_BY_ROLE = {
  customer: [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/new-quote', label: 'New Quotation', icon: PlusCircle },
    { to: '/app/viewer', label: 'CAD Viewer', icon: Box },
    { to: '/app/dfm', label: 'DFM Reports', icon: ShieldCheck },
    { to: '/app/materials', label: 'Material Library', icon: Layers },
    { to: '/app/processes', label: 'Processes', icon: Cpu },
    { to: '/app/compare', label: 'Cost Comparison', icon: FileSpreadsheet },
    { to: '/app/quotes', label: 'Quotation History', icon: History },
    { to: '/app/profile', label: 'Profile & Security', icon: User },
  ],
  manufacturer: [
    { to: '/manufacturer/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/manufacturer/requests', label: 'Quote Requests', icon: FileCheck2 },
    { to: '/manufacturer/catalog', label: 'Materials & Machines', icon: Wrench },
    { to: '/manufacturer/pricing', label: 'Process & Cost Config', icon: Sliders },
    { to: '/manufacturer/customers', label: 'Customers', icon: Users },
    { to: '/app/profile', label: 'Profile & Company', icon: User },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Overview', icon: Shield },
    { to: '/admin/users', label: 'Users & Roles', icon: Users },
    { to: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 },
    { to: '/manufacturer/requests', label: 'All Quotations', icon: FileCheck2 },
    { to: '/manufacturer/catalog', label: 'Materials & Machines', icon: Wrench },
    { to: '/admin/settings', label: 'DFM & Pricing Settings', icon: Settings },
  ],
};

export function AppShell({ children, title, subtitle, actions }) {
  const { user, logout } = useAuthStore();
  const { dark, toggle: toggleTheme } = useThemeStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.customer;

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out', 'Your session has been closed.');
    navigate('/login');
  };

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-[#111827] dark:text-slate-100">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#111827] text-slate-200 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
            <Link to="/" className="flex items-center gap-2.5">
              <MachineXLogo className="w-8 h-8" />
              <div>
                <div className="text-sm font-bold text-white tracking-tight font-heading">MachineX CAD</div>
                <div className="text-[10px] font-tech uppercase tracking-wider text-blue-400">
                  {user?.role || 'customer'} portal
                </div>
              </div>
            </Link>
            <button
              type="button"
              className="lg:hidden text-slate-400 hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-800 space-y-2">
            <div className="px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate font-heading">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {actions}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-500 transition-colors"
                title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}

