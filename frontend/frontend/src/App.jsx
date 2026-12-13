import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';

// Public
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';

// Customer
import { CustomerDashboard } from './pages/CustomerDashboard';
import { AiBankingChatPage } from './pages/AiBankingChatPage';
import { ChatHistoryPage } from './pages/ChatHistoryPage';
import { BankingProductsPage } from './pages/BankingProductsPage';
import { PersonalLoanCalculatorPage } from './pages/PersonalLoanCalculatorPage';
import { SmeLoanCalculatorPage } from './pages/SmeLoanCalculatorPage';
import { SavingsCalculatorPage } from './pages/SavingsCalculatorPage';
import { BankingFeesPage } from './pages/BankingFeesPage';
import { CustomerProfilePage } from './pages/CustomerProfilePage';
import { SupportPage } from './pages/SupportPage';

// Staff
import { StaffDashboard } from './pages/StaffDashboard';
import { StaffDocumentsPage } from './pages/StaffDocumentsPage';
import { StaffUnansweredPage } from './pages/StaffUnansweredPage';

// Admin
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminApprovalsPage } from './pages/AdminApprovalsPage';
import { AdminProductsFeesPage } from './pages/AdminProductsFeesPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminSecurityAuditPage } from './pages/AdminSecurityAuditPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';

const AppShell = () => {
  const { user, role, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const protect = (page, allowedRoles) => {
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
    return page;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf9f7] dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">Loading Sewa Unity Bank...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} sidebarOpen={sidebarOpen} />

      <div className="flex flex-1">
        {user && <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />}

        <main className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/register" element={<AuthPage initialMode="register" />} />

              {/* Publicly browsable banking info & calculators */}
              <Route path="/products" element={<BankingProductsPage />} />
              <Route path="/calculators/personal-loan" element={<PersonalLoanCalculatorPage />} />
              <Route path="/calculators/sme-loan" element={<SmeLoanCalculatorPage />} />
              <Route path="/calculators/savings" element={<SavingsCalculatorPage />} />
              <Route path="/fees" element={<BankingFeesPage />} />
              <Route path="/chat" element={<AiBankingChatPage />} />
              <Route path="/support" element={<SupportPage />} />

              {/* Customer Routes */}
              <Route path="/dashboard" element={protect(<CustomerDashboard />)} />
              <Route path="/history" element={protect(<ChatHistoryPage />)} />
              <Route path="/profile" element={protect(<CustomerProfilePage />)} />

              {/* Staff Routes */}
              <Route path="/staff" element={protect(<StaffDashboard />, ['staff', 'admin'])} />
              <Route path="/staff/documents" element={protect(<StaffDocumentsPage />, ['staff', 'admin'])} />
              <Route path="/staff/unanswered" element={protect(<StaffUnansweredPage />, ['staff', 'admin'])} />

              {/* Admin Routes */}
              <Route path="/admin" element={protect(<AdminDashboard />, ['admin'])} />
              <Route path="/admin/users" element={protect(<AdminUsersPage />, ['admin'])} />
              <Route path="/admin/approvals" element={protect(<AdminApprovalsPage />, ['admin'])} />
              <Route path="/admin/products" element={protect(<AdminProductsFeesPage initialTab="products" />, ['admin'])} />
              <Route path="/admin/fees" element={protect(<AdminProductsFeesPage initialTab="fees" />, ['admin'])} />
              <Route path="/admin/analytics" element={protect(<AdminAnalyticsPage />, ['admin'])} />
              <Route path="/admin/audit" element={protect(<AdminSecurityAuditPage initialTab="audit" />, ['admin'])} />
              <Route path="/admin/security" element={protect(<AdminSecurityAuditPage initialTab="security" />, ['admin'])} />
              <Route path="/admin/settings" element={protect(<AdminSettingsPage />, ['admin'])} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
