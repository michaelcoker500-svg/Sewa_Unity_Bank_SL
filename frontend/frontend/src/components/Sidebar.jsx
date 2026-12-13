import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  MessageSquare,
  History,
  CreditCard,
  Calculator,
  Briefcase,
  PiggyBank,
  Receipt,
  User,
  HelpCircle,
  FileText,
  AlertCircle,
  Users,
  FileCheck,
  Package,
  FileSpreadsheet,
  BarChart3,
  ShieldAlert,
  Settings,
  Sparkles,
  ChevronRight,
  Home
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { role } = useAuth();
  const location = useLocation();

  const customerNav = [
    { label: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'AI Assistant', icon: MessageSquare, path: '/chat', badge: 'AI' },
    { label: 'Chat History', icon: History, path: '/history' },
    { label: 'Products & Services', icon: CreditCard, path: '/products' },
    { label: 'Personal Loan Calc', icon: Calculator, path: '/calculators/personal-loan' },
    { label: 'SME Loan Calc', icon: Briefcase, path: '/calculators/sme-loan' },
    { label: 'Savings Calculator', icon: PiggyBank, path: '/calculators/savings' },
    { label: 'Fees & Charges', icon: Receipt, path: '/fees' },
    { label: 'My Profile', icon: User, path: '/profile' },
    { label: 'Feedback & Support', icon: HelpCircle, path: '/support' }
  ];

  const staffNav = [
    { label: 'Staff Dashboard', icon: LayoutDashboard, path: '/staff' },
    { label: 'Internal Library', icon: FileText, path: '/staff/documents' },
    { label: 'Unanswered Questions', icon: AlertCircle, path: '/staff/unanswered' }
  ];

  const adminNav = [
    { label: 'Admin Dashboard', icon: LayoutDashboard, path: '/admin' },
    { label: 'User Management', icon: Users, path: '/admin/users' },
    { label: 'Document Approval', icon: FileCheck, path: '/admin/approvals' },
    { label: 'Product Management', icon: Package, path: '/admin/products' },
    { label: 'Fee Schedule Admin', icon: FileSpreadsheet, path: '/admin/fees' },
    { label: 'Analytics & Reports', icon: BarChart3, path: '/admin/analytics' },
    { label: 'Audit Logs', icon: FileText, path: '/admin/audit' },
    { label: 'Security Events', icon: ShieldAlert, path: '/admin/security' },
    { label: 'System Settings', icon: Settings, path: '/admin/settings' }
  ];

  let currentNav = customerNav;
  let sectionTitle = "CUSTOMER PORTAL";
  let sectionBadge = "Customer";
  let badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300";

  if (role === 'staff') {
    currentNav = staffNav;
    sectionTitle = "STAFF WORKSPACE";
    sectionBadge = "Officer";
    badgeColor = "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300";
  } else if (role === 'admin') {
    currentNav = adminNav;
    sectionTitle = "ADMINISTRATION";
    sectionBadge = "System Admin";
    badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300";
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 border-r border-slate-800 transform transition-transform duration-200 ease-in-out lg:translate-x-0 flex flex-col justify-between ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-3 py-4 overflow-y-auto flex-1 custom-scrollbar">
          {/* Public Home Navigation link */}
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors mb-3 border border-slate-800"
          >
            <Home className="w-4 h-4 text-emerald-400" />
            <span>Public Home Landing</span>
          </NavLink>

          {/* Section Header */}
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {sectionTitle}
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${badgeColor}`}>
              {sectionBadge}
            </span>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {currentNav.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white font-semibold shadow-md shadow-emerald-900/40'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer AI assistant launcher banner */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-950 to-slate-900 border border-emerald-900/50 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>Sewa Unity AI Assistant</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Demo assistant only; approved banking documents are not indexed.
            </p>
            <NavLink
              to="/chat"
              onClick={onClose}
              className="mt-1 flex items-center justify-between text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              <span>Launch Chat</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
};
