import React,{useState} from 'react';
import {BrowserRouter,Routes,Route,Navigate,useLocation} from 'react-router-dom';
import {AuthProvider} from './context/AuthContext';
import {useAuth} from './context/useAuth';
import {Navbar} from './components/Navbar';
import {Sidebar} from './components/Sidebar';
import {Footer} from './components/Footer';
import {Notifications} from './components/LocalWorkspaces';
import {ContentManager,AIReview} from './components/AdministrationWorkspaces';
import {ContactManagement} from './components/PublicAdministration';
import {HomePage,AboutPage,FAQPage,ContactPage,PublicDocumentsPage,PrivacyPage,TermsPage} from './pages/PublicPages';
import {ProductDetailPage} from './pages/ProductDetailPage';
import {AuthPage} from './pages/AuthPage';
import {PasswordRecoveryPage} from './pages/PasswordRecoveryPage';
import {AiBankingChatPage} from './pages/AiBankingChatPage';
import {ChatHistoryPage} from './pages/ChatHistoryPage';
import {BankingProductsPage} from './pages/BankingProductsPage';
import {BankingFeesPage} from './pages/BankingFeesPage';
import {PersonalLoanCalculatorPage} from './pages/PersonalLoanCalculatorPage';
import {SmeLoanCalculatorPage} from './pages/SmeLoanCalculatorPage';
import {SavingsCalculatorPage} from './pages/SavingsCalculatorPage';
import {StaffDocumentsPage} from './pages/StaffDocumentsPage';
import {AdminDashboard} from './pages/AdminDashboard';
import {AdminUsersPage} from './pages/AdminUsersPage';
import {AdminApprovalsPage} from './pages/AdminApprovalsPage';
import {AdminProductsFeesPage} from './pages/AdminProductsFeesPage';
import {AdminAnalyticsPage} from './pages/AdminAnalyticsPage';
import {AdminSecurityAuditPage} from './pages/AdminSecurityAuditPage';
import {AdminSettingsPage} from './pages/AdminSettingsPage';

function AppShell(){
 const {user,role,loading,authError}=useAuth();const location=useLocation();const [open,setOpen]=useState(false);const [collapsed,setCollapsed]=useState(false);
 const protect=(page,roles=['customer','staff','admin'])=>!user?<Navigate to="/login" state={{from:location}} replace/>:!roles.includes(role)?<div className="public-page" role="alert"><h1>Access denied</h1><p>{authError||'Your account does not have permission for this page.'}</p></div>:page;
 if(loading)return <p role="status" className="public-page">Loading BankWise...</p>;
 return <div className="min-h-screen flex flex-col"><a href="#main-content" className="sr-only focus:not-sr-only">Skip to content</a><Navbar onToggleSidebar={()=>setOpen(!open)} sidebarOpen={open} sidebarCollapsed={collapsed}/><div className="flex flex-1">{user&&<Sidebar isOpen={open} onClose={()=>setOpen(false)} collapsed={collapsed} onToggleCollapsed={()=>setCollapsed(!collapsed)}/>}<main id="main-content" className={`flex-1 min-w-0 flex flex-col ${user?(collapsed?'lg:ml-20':'lg:ml-64'):''}`}><div className="flex-1"><Routes>
 <Route path="/" element={<HomePage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/faq" element={<FAQPage/>}/><Route path="/contact" element={<ContactPage/>}/><Route path="/public-documents" element={<PublicDocumentsPage/>}/><Route path="/privacy" element={<PrivacyPage/>}/><Route path="/terms" element={<TermsPage/>}/>
 <Route path="/login" element={<AuthPage key="admin-login"/>}/><Route path="/auth" element={<Navigate to="/login" replace/>}/><Route path="/login/customer" element={<Navigate to="/login" replace/>}/><Route path="/login/staff" element={<Navigate to="/login" replace/>}/><Route path="/register" element={<Navigate to="/login" replace/>}/><Route path="/register/customer" element={<Navigate to="/login" replace/>}/><Route path="/register/staff" element={<Navigate to="/login" replace/>}/><Route path="/password-recovery" element={<PasswordRecoveryPage/>}/>
 <Route path="/portal" element={protect(<Navigate to="/admin" replace/>,['admin'])}/>
 <Route path="/products" element={<BankingProductsPage/>}/><Route path="/products/:id" element={<ProductDetailPage/>}/><Route path="/fees" element={<BankingFeesPage/>}/><Route path="/calculators/personal-loan" element={<PersonalLoanCalculatorPage/>}/><Route path="/calculators/sme-loan" element={<SmeLoanCalculatorPage/>}/><Route path="/calculators/savings" element={<SavingsCalculatorPage/>}/><Route path="/chat" element={<AiBankingChatPage key={user?.id||'public'}/>}/><Route path="/support" element={<Navigate to="/contact" replace/>}/>
 <Route path="/dashboard" element={<Navigate to="/login" replace/>}/><Route path="/documents" element={<Navigate to="/public-documents" replace/>}/><Route path="/profile" element={<Navigate to="/login" replace/>}/><Route path="/notifications" element={protect(<Notifications/>,['admin'])}/><Route path="/history" element={protect(<ChatHistoryPage/>,['admin'])}/>
 <Route path="/staff/*" element={<Navigate to="/login" replace/>}/>
 <Route path="/admin" element={protect(<AdminDashboard/>,['admin'])}/><Route path="/admin/users" element={protect(<AdminUsersPage/>,['admin'])}/><Route path="/admin/contact" element={protect(<ContactManagement/>,['admin'])}/><Route path="/admin/documents" element={protect(<StaffDocumentsPage/>,['admin'])}/><Route path="/admin/approvals" element={protect(<AdminApprovalsPage/>,['admin'])}/><Route path="/admin/content" element={protect(<ContentManager/>,['admin'])}/><Route path="/admin/ai" element={protect(<AIReview/>,['admin'])}/>
 <Route path="/admin/products" element={protect(<AdminProductsFeesPage key="products" initialTab="products"/>,['admin'])}/><Route path="/admin/fees" element={protect(<AdminProductsFeesPage key="fees" initialTab="fees"/>,['admin'])}/><Route path="/admin/analytics" element={protect(<AdminAnalyticsPage/>,['admin'])}/><Route path="/admin/audit" element={protect(<AdminSecurityAuditPage key="audit"/>,['admin'])}/><Route path="/admin/security" element={protect(<AdminSecurityAuditPage key="security" initialTab="security"/>,['admin'])}/><Route path="/admin/settings" element={protect(<AdminSettingsPage/>,['admin'])}/><Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></div><Footer/></main></div></div>;
}
export function App(){return <BrowserRouter><AuthProvider><AppShell/></AuthProvider></BrowserRouter>;}
export default App;
