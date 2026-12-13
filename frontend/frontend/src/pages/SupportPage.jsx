import React, { useState } from 'react';
import { 
  HelpCircle, 
  Send, 
  Phone, 
  Mail, 
  MapPin, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare,
  Building2,
  Clock
} from 'lucide-react';

export const SupportPage = () => {
  const [ticket, setTicket] = useState({ subject: '', category: 'General Inquiry', message: '' });
  const [submissionNotice, setSubmissionNotice] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const faqs = [
    {
      q: 'How does BankWise AI assist me with my banking queries?',
      a: 'The banking assistant is currently in DEMO mode. Approved documents have not been indexed, so it cannot verify banking policies or provide citations. Contact the bank through its official channels for confirmed information.'
    },
    {
      q: 'What documents do I need to open a Savings Account at Sewa Unity Bank?',
      a: 'Account requirements can change and are not currently verified in the assistant. Please contact the bank through its official channels for the current requirements.'
    },
    {
      q: 'How long does SME loan processing take?',
      a: 'Processing times depend on the application and are not currently verified in the assistant. Please contact the bank through its official channels for current information.'
    },
    {
      q: 'Can BankWise AI perform money transfers on my account?',
      a: 'No. BankWise AI is an informational assistant. Financial transactions, fund transfers, and loan approvals are completed securely through customer authorization channels.'
    }
  ];

  const handleSubmitTicket = (e) => {
    e.preventDefault();
    if (!ticket.subject || !ticket.message) return;
    setSubmissionNotice('This demo does not send support requests. Do not enter sensitive information; contact the bank through verified official channels.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-emerald-400" />
            Customer Support & Feedback
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Support requests are not connected to a backend. Review the demo FAQ or use verified official bank channels.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-800/80 p-3 rounded-2xl border border-slate-700/60 text-xs">
          <Phone className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold block">24/7 Hotline</span>
            <span className="font-extrabold text-white text-sm">+232 22 224400</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Support Form (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Submit a Support Ticket / Feedback
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">This demo form does not submit requests.</p>
          </div>

          {submissionNotice && <p role="status" className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs font-semibold text-amber-800 dark:text-amber-300">{submissionNotice}</p>}

          <form onSubmit={handleSubmitTicket} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Inquiry Category</label>
              <select
                value={ticket.category}
                onChange={(e) => setTicket({ ...ticket, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Personal Loan Application">Personal Loan Application</option>
                <option value="SME Commercial Loan">SME Commercial Loan</option>
                <option value="Savings Account & Rates">Savings Account & Rates</option>
                <option value="AI Chat Feedback / Correction">AI Chat Feedback / Citation Correction</option>
                <option value="Technical Issue">Technical Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
              <input
                type="text"
                required
                placeholder="Brief summary of your question..."
                value={ticket.subject}
                onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Detailed Message</label>
              <textarea
                rows={5}
                required
                placeholder="Describe your inquiry or feedback in detail..."
                value={ticket.message}
                onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              ></textarea>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
            >
              <Send className="w-4 h-4" />
              <span>Preview request (not sent)</span>
            </button>
          </form>
        </div>

        {/* FAQs & Contact Channels (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* FAQ Accordion */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>

            <div className="space-y-3">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full p-3.5 text-left bg-slate-50 dark:bg-slate-950/60 font-bold text-xs text-slate-900 dark:text-white flex items-center justify-between gap-2"
                  >
                    <span>{faq.q}</span>
                    {openFaq === idx ? (
                      <ChevronUp className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {openFaq === idx && (
                    <div className="p-3.5 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contact Details Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Sewa Unity Bank Headquarters
            </h3>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>12 Siaka Stevens Street, Freetown, Sierra Leone</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>support@sewaunitybank.sl</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Mon – Fri: 8:00 AM – 4:00 PM GMT</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
