import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calculator, FileText, ShieldCheck, Smartphone, MessageSquare, UserRound } from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';

export function PublicPage({ title, intro, children }) {
  return <div className="public-page"><header className="page-heading"><p className="eyebrow">BankWise · Sewa Unity Bank SL</p><h1>{title}</h1>{intro && <p>{intro}</p>}</header>{children}</div>;
}
function ContentStatus({ resource }) { return <>{resource.loading && <p role="status">Loading published information...</p>}{resource.error && <p role="alert">{resource.error}</p>}</>; }
function ApprovedContent({ kind, slug }) {
  const resource = useResource(api.getPublicContent);
  const rows = resource.data?.filter(row => kind ? row.kind === kind : row.slug === slug) || [];
  return <><ContentStatus resource={resource} />{rows.map(row => <article className="content-section" key={row.id}><h2>{row.title}</h2><p className="whitespace-pre-wrap">{row.body}</p></article>)}{!resource.loading && !resource.error && rows.length === 0 && <p className="empty-state">No administrator-approved {kind === 'contact' ? 'contact details' : kind === 'faq' ? 'frequently asked questions' : 'bank information'} have been published.</p>}</>;
}
export function HomePage() {
  const resource = useResource(api.getPublicContent);
  const announcements = resource.data?.filter(row => row.kind === 'announcement') || [];
  const home = resource.data?.find(row => row.slug === 'home');
  return <div className="bank-home">
    <section className="bank-hero" aria-labelledby="bank-home-title">
      <div className="bank-hero-photo"><img src="/assets/sewa-bankwise-hero.jpg" width="2098" height="750" fetchPriority="high" decoding="async" alt="Illustrative scene of a woman using a phone outside a modern office building." /></div>
      <div className="bank-hero-inner"><div className="bank-hero-copy">
        <p className="eyebrow">Sewa Unity Bank SL | BankWise</p>
        <h1 id="bank-home-title">Banking information.<br />Practical learning.</h1>
        <p>Explore approved product information, compare savings and loan illustrations, and ask questions using published documents.</p>
        <div className="action-row"><Link className="button-primary" to="/products">Explore banking products <ArrowRight size={18} /></Link><Link className="bank-hero-secondary" to="/chat">Ask the assistant <ArrowRight size={16} /></Link></div>
        <span className="bank-hero-context">An educational banking application. All account activity is simulated.</span>
      </div></div>
    </section>
    <div className="bank-home-inner">
      <nav className="bank-highlights" aria-label="Explore BankWise">{[
        [ShieldCheck, 'Private account', 'workspaces', '/login/customer'],
        [Calculator, 'Loan and savings', 'illustrations', '/calculators/personal-loan'],
        [FileText, 'Published', 'documents', '/public-documents'],
        [MessageSquare, 'Source-based', 'assistance', '/chat'],
      ].map(([Icon,first,second,path]) => <Link key={path} to={path}><Icon size={29} strokeWidth={1.8} aria-hidden="true" /><span>{first}<br />{second}</span><ArrowRight className="highlight-arrow" size={15} aria-hidden="true" /></Link>)}</nav>
      <p className="bank-educational-disclosure">BankWise is an educational banking application. It does not accept deposits, transfer real money or make lending decisions.</p>
      <ContentStatus resource={resource} />
      <section className="bank-solutions" aria-labelledby="bank-solutions-title">
        <div className="bank-solutions-main"><header><p className="eyebrow">Explore and learn</p><h2 id="bank-solutions-title">Your banking information, in one place.</h2><p>Useful information and practical tools for learning about banking.</p></header>
          <div className="bank-service-grid">{[
            [UserRound, 'Products and services', 'Read published product information and understand the available educational illustrations.', '/products'],
            [Calculator, 'Plan with calculators', 'Compare savings growth and loan repayments using your own assumptions.', '/calculators/savings'],
            [Smartphone, 'Your private workspace', 'Save simulated account activity, view your profile and send support enquiries.', '/login/customer'],
          ].map(([Icon,title,body,path]) => <article key={title}><Icon size={30} strokeWidth={1.65} aria-hidden="true" /><h3>{title}</h3><p>{body}</p><Link to={path}>Learn more <ArrowRight size={15} /></Link></article>)}</div>
        </div>
        <aside className="bank-assistant-panel"><BookOpen size={34} strokeWidth={1.5} aria-hidden="true" /><p className="eyebrow">The document assistant</p><h2>Ask a question.<br />See the source.</h2><p>Search approved documents available to you. Answers include source references, and clearly say when information is unavailable.</p><Link className="button-secondary" to="/chat">Ask the document assistant <ArrowRight size={16} /></Link><Link className="bank-panel-link" to="/public-documents">Browse public documents <ArrowRight size={14} /></Link></aside>
      </section>
      {home && <section className="content-section"><h2>{home.title}</h2><p className="whitespace-pre-wrap">{home.body}</p></section>}
      {announcements.length > 0 && <section className="content-section"><h2>Announcements</h2>{announcements.map(row => <article key={row.id}><h3>{row.title}</h3><p className="whitespace-pre-wrap">{row.body}</p></article>)}</section>}
      <section className="bank-help-row"><div><h2>Need more information?</h2><p>Find published answers or contact the application administrator.</p></div><div className="action-row"><Link className="button-secondary" to="/faq">Frequently asked questions</Link><Link className="button-primary" to="/contact">Contact and support <ArrowRight size={15} /></Link></div></section>
    </div>
  </div>;
}
export function AboutPage() { return <PublicPage title="About BankWise" intro="BankWise is the Sewa Unity Bank SL educational banking information project. It combines public information with private simulated account workspaces."><section className="content-section"><h2>Purpose and limits</h2><p>Use this application to understand published information and practise account workflows. It is not a licensed banking service, a real account provider or a lending decision system. Published bank-specific facts require administrator approval.</p></section><ApprovedContent slug="about" /></PublicPage>; }
export function FAQPage() {
  const resource=useResource(api.getPublicContent);
  const [search,setSearch]=React.useState('');const [category,setCategory]=React.useState('all');
  const faqs=(resource.data||[]).filter(row=>row.kind==='faq');
  const categories=[...new Set(faqs.map(row=>row.category||'General'))].sort();
  const rows=faqs.filter(row=>(category==='all'||(row.category||'General')===category)&&`${row.title} ${row.body}`.toLowerCase().includes(search.toLowerCase()));
  return <PublicPage title="Frequently asked questions" intro="Answers below are managed and published by an application administrator."><ContentStatus resource={resource}/><div className="workspace-form"><label>Search FAQs<input value={search} onChange={event=>setSearch(event.target.value)}/></label><label>FAQ category<select value={category} onChange={event=>setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label></div>{rows.map(row=><article className="content-section" key={row.id}><p className="metadata">{row.category||'General'}</p><h2>{row.title}</h2><p className="whitespace-pre-wrap">{row.body}</p></article>)}{!resource.loading&&!resource.error&&rows.length===0&&<p className="empty-state">{faqs.length?'No FAQs match your search.':'No administrator-approved frequently asked questions have been published.'}</p>}<Link to="/chat" className="button-secondary">Search approved documents</Link></PublicPage>;
}
export function ContactPage() { return <PublicPage title="Contact and support" intro="Use administrator-approved contact details. No branch address, operating hours or telephone number is assumed by this application."><ApprovedContent kind="contact" /><section className="content-section"><h2>Account assistance</h2><p>Signed-in account holders can send a private support enquiry. For forgotten passwords, contact the person who provided this installation; a trusted local operator must verify your identity before resetting access.</p><Link to="/support" className="button-primary">Open support enquiries</Link></section></PublicPage>; }

export function PublicDocumentsPage() {
  const resource = useResource(api.getPublicDocuments);
  const [notice,setNotice] = React.useState('');
  const download = async row => { try { const url=await api.getPublicDocumentUrl(row.id); const a=document.createElement('a');a.href=url;a.download=row.original_filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000); } catch(error) {setNotice(error.message);} };
  return <PublicPage title="Public documents" intro="Only published documents explicitly approved for PUBLIC access appear here. Internal training sources are not automatically public."><ContentStatus resource={resource} />{notice && <p role="alert">{notice}</p>}{resource.data?.length === 0 && <p className="empty-state">No public documents have been published.</p>}<div className="document-list">{resource.data?.map(row => <article key={row.id}><div><h2>{row.title}</h2><p>{row.description}</p><p className="metadata">{row.original_filename} · Version {row.version}{row.page_count ? ` · ${row.page_count} pages` : ''}</p></div><button className="button-secondary" onClick={()=>download(row)}>Download</button></article>)}</div></PublicPage>;
}

export function PrivacyPage() { return <PublicPage title="Privacy Policy" intro="Application privacy notice · 13 December 2026. This describes the local educational application; it does not claim regulatory certification. Owner review is required before a public deployment.">
  <section className="prose-sections"><h2>Information collected</h2><p>BankWise stores names, email addresses, optional phone numbers, password hashes, session hashes, simulated account activity, saved calculations, support enquiries, notifications, uploaded documents and audit records in a local database and private files. Passwords are not stored in plain text.</p>
  <h2>Purpose and access</h2><p>The application uses these records to provide login, owner-restricted workspaces, document access and support. Staff can see assigned support cases and permitted documents. Administrators manage accounts, content, knowledge access, AI question review and audit activity. The local operating-system administrator can access the underlying files.</p>
  <h2>Questions and external AI</h2><p>Assistant questions, source references and feedback are recorded for administrator review, including questions asked without an account. A hashed network address is used for public rate limiting. Public visitors do not receive a private conversation history. Signed-in conversations are visible only to their owner through the history API.</p><p>Local retrieval does not send document contents to an external provider. If the operator enables Groq and you explicitly consent, general education sends only your current question without document extracts or previous conversation messages. Document synthesis sends your current question and matching approved PUBLIC document extracts. Staff, administrator and RESTRICTED extracts are not sent. Do not submit sensitive personal information. External provider handling is subject to that provider's terms.</p>
  <h2>Storage and retention</h2><p>Data is retained until an authorized operator removes it under the installation's retention procedure. There is no automatic retention schedule or encryption implemented by the application. Library removal prevents access but retains the original privately for audit retention; backups may retain earlier copies. The operator must protect local files, backups and disk access and should keep them outside cloud synchronization.</p>
  <h2>Cookies and account assistance</h2><p>An HttpOnly session cookie keeps you signed in; it expires and is removed on logout. No authentication token is stored in browser localStorage. Update your profile and password while signed in. For corrections, removal requests or forgotten passwords, contact the application administrator through published contact details or the person who provided this installation.</p><h2>Contact and updates</h2><p>No unverified legal entity, branch address, email or telephone number is provided here. Verified contact details and a retention policy must be approved by the owner before wider deployment. Changes to this notice must match actual application behavior.</p></section>
  <ApprovedContent slug="privacy-addendum" />
  </PublicPage>; }
export function TermsPage() { return <PublicPage title="Terms and Conditions" intro="Educational application terms · 13 December 2026. These terms require project-owner review and are not presented as legal advice."><section className="prose-sections">
  <h2>Educational use</h2><p>BankWise is a simulated educational banking application. It does not hold deposits, transfer real money, provide regulated financial services or make actual lending decisions. Catalog entries and calculator outputs are educational information, not offers or advice.</p>
  <h2>Accounts and responsibilities</h2><p>Use accurate synthetic information, protect your password and sign out of shared devices. Use only your own account. Do not attempt to change roles, guess private identifiers, access another person's records, disrupt the service or upload harmful or unlawful content. Administrators may deactivate accounts when access is inappropriate.</p>
  <h2>Documents and intellectual property</h2><p>Upload only materials you have permission to use. Document ownership and other rights remain with their respective holders. Access is limited by classification, explicit permissions and publication approval. Do not copy or disclose internal training or restricted material without authorization.</p>
  <h2>Assistant and information limits</h2><p>Answers depend on approved sources and may be incomplete. Check titles, sections and page references. Word documents may have section or paragraph references instead of page numbers. An optional external model may make mistakes even when given evidence. Do not treat answers as verified bank policies, personal financial advice or lending approval. When approved information is missing, consult the administrator or an independently verified official source.</p>
  <h2>Availability, changes and support</h2><p>The local service depends on the operator's computer, storage and configuration. Continuous availability and automatic recovery are not promised. The operator may update content, suspend access, revise terms or withdraw documents. Use the contact page or the person who supplied this installation for assistance.</p></section><ApprovedContent slug="terms-addendum" /></PublicPage>; }
