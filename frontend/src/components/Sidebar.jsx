import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { LayoutDashboard, MessageSquare, History, CreditCard, Calculator, Briefcase, PiggyBank, Receipt, User, HelpCircle, FileText, AlertCircle, Users, FileCheck, Package, FileSpreadsheet, BarChart3, ShieldAlert, Settings, ChevronRight, Home } from 'lucide-react';

export const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapsed }) => {
  const { role } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, onClose]);

  const customerNav = [
    { label: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Banking assistant', icon: MessageSquare, path: '/chat' },
    { label: 'Chat History', icon: History, path: '/history' },
    { label: 'My documents', icon: FileText, path: '/documents' },
    { label: 'Notifications', icon: FileText, path: '/notifications' },
    { label: 'Products & Services', icon: CreditCard, path: '/products' },
    { label: 'Personal Loan Calc', icon: Calculator, path: '/calculators/personal-loan' },
    { label: 'SME Loan Calc', icon: Briefcase, path: '/calculators/sme-loan' },
    { label: 'Savings Calculator', icon: PiggyBank, path: '/calculators/savings' },
    { label: 'Fees & Charges', icon: Receipt, path: '/fees' },
    { label: 'My Profile', icon: User, path: '/profile' },
    { label: 'Feedback & Support', icon: HelpCircle, path: '/support' }
  ];

  const staffNav = [
    {label:'Contact enquiries',icon:HelpCircle,path:'/staff/contact'},
    {label:'Permitted customers',icon:Users,path:'/staff/customers'},
    { label: 'Staff Dashboard', icon: LayoutDashboard, path: '/staff' },
    { label: 'Internal Library', icon: FileText, path: '/staff/documents' },
    { label: 'Unanswered Questions', icon: AlertCircle, path: '/staff/unanswered' }
  ];

  const adminNav = [
    {label:'Document Management',icon:FileText,path:'/admin/documents'},
    {label:'Contact enquiries',icon:HelpCircle,path:'/admin/contact'},
    {label:'Public information',icon:FileText,path:'/admin/content'},
    {label:'AI question review',icon:MessageSquare,path:'/admin/ai'},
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
    badgeColor = "bg-slate-700 text-slate-200";
  } else if (role === 'admin') {
    currentNav = adminNav;
    sectionTitle = "ADMINISTRATION";
    sectionBadge = "System Admin";
    badgeColor = "bg-slate-700 text-slate-200";
  } else if (role !== 'customer') {
    currentNav = [];
    sectionTitle = 'ACCESS UNAVAILABLE';
    sectionBadge = 'Unassigned';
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
        id="portal-navigation"
        aria-label="Portal navigation"
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 ${collapsed ? 'lg:w-20' : 'lg:w-64'} bg-slate-900 text-slate-300 border-r border-slate-800 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:visible flex flex-col justify-between ${
          isOpen ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
      >
        <div className="px-3 py-4 overflow-y-auto flex-1 custom-scrollbar">
          <button type="button" onClick={onToggleCollapsed} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} aria-expanded={!collapsed} className="hidden lg:flex w-full items-center justify-center rounded-lg border border-slate-700 p-2 mb-4 text-slate-200 hover:bg-slate-800">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : 'BankWise · Collapse'}
          </button>
          {/* Public Home Navigation link */}
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors mb-3 border border-slate-800"
          >
            <Home className="w-4 h-4 text-emerald-400" />
            <span className={collapsed ? 'lg:hidden' : ''}>Public home</span>
          </NavLink>

          {/* Section Header */}
          <div className={`flex items-center justify-between px-3 mb-2 ${collapsed ? 'lg:hidden' : ''}`}>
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
                  title={item.label}
                  aria-label={item.label}
                  to={item.path}
                  onClick={onClose}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-slate-700 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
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
          {role === 'admin' && <nav aria-label="Public banking information" className="mt-5 space-y-1 border-t border-slate-700 pt-4">
            <p className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${collapsed ? 'lg:hidden' : ''}`}>Public information</p>
            {[['/','Public website',Home],['/products','Products & Services',CreditCard],['/fees','Fees & Charges',Receipt],['/chat','Public assistant',MessageSquare]].map(([path,label,Icon])=><NavLink key={path} to={path} onClick={onClose} title={label} aria-label={label} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"><Icon className="h-4 w-4" /><span className={collapsed ? 'lg:hidden' : ''}>{label}</span></NavLink>)}
          </nav>}
        </div>

        {/* Sidebar Footer AI assistant launcher banner */}
        <div className={`p-3 border-t border-slate-800/80 bg-slate-950/60 ${collapsed ? 'lg:hidden' : ''}`}>
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-slate-100 font-semibold text-xs">
              <MessageSquare className="w-4 h-4" />
              <span>Banking assistant</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Answers quote published sources permitted for your account. Missing sources are reported.
            </p>
            <NavLink
              to="/chat"
              onClick={onClose}
              className="mt-1 flex items-center justify-between text-xs font-semibold text-slate-200 hover:text-white transition-colors"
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
