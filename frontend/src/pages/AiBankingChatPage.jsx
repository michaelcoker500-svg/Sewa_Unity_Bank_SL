import React, { useState, useRef, useEffect } from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useAuth} from '../context/useAuth';
import {useResource} from '../hooks/useResource';
import { api } from '../services/api';
import { MessageSquare, Send, User, Sparkles, FileText, CheckCircle2, Copy, RotateCcw, BookOpen } from 'lucide-react';

export const AiBankingChatPage = () => {
  const location = useLocation();
  const {role}=useAuth();
  const availability=useResource(api.getAssistantStatus);
  const [answerScope,setAnswerScope]=useState('documents');
  const [notice,setNotice]=useState('');
  const inFlight=useRef(false);
  const initialQuery = location.state?.initialQuery || '';

  const [messages, setMessages] = useState(() => [
    {
      id: 'msg_welcome',
      sender: 'ai',
      text: "Ask about information in documents an administrator has approved and published for your audience. The assistant cites document titles and page references, and will say when its sources do not contain an answer.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      citations: [],
      suggestions: [
        'What is compound interest?',
        'How does a savings account work?',
        'How do I apply for a personal growth loan?'
      ]
    }
  ]);

  const [input, setInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [shareWithProvider, setShareWithProvider] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [sourcesOpen,setSourcesOpen]=useState({});
  const messagesEndRef = useRef(null);
  const sessionId = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || input;
    if (!query.trim() || inFlight.current) return;
    if(query.length>1500){setNotice('Use at most 1,500 characters.');return;}
    if(answerScope==='general'&&!shareWithProvider){setNotice('Allow Groq to receive your current question before using general education.');return;}
    inFlight.current=true;setNotice('');

    const userMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const history = messages.filter((m) => !m.id.startsWith('msg_') && !m.id.startsWith('err_')).slice(-10).map((m) => ({role: m.sender === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 1500)}));
      const response = await api.askAssistant(query, history, shareWithProvider, sessionId.current,answerScope);
      sessionId.current = response.session_id;
      
      const aiMessage = {
        id: `ai_${Date.now()}`,
        sender: 'ai',
        text: response.answer,
        mode: response.mode,
        reason:response.reason,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citations: response.citations || [],
        suggestions: response.suggestions?.length ? response.suggestions : response.citations?.length
          ? [`Summarize ${response.citations[0].documentName}`, 'Which page explains this topic?']
          : answerScope==='general' ? ['Explain that in simpler words', 'Give a practical example']
          : ['What specific topic should I search for?', 'Try asking about a product, fee, or requirement']
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {

      const errorMessage = {
        id: `err_${Date.now()}`,
        sender: 'ai',
        text: err.message || 'The assistant is unavailable. Please try again.',
        error:true,retryQuery:query,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citations: []
      };
      setMessages((prev) => [...prev, errorMessage]);
      setInput(query);
    } finally {
      inFlight.current=false;setLoading(false);
    }
  };

  const handleCopy = async (id, text) => {
    try {await navigator.clipboard.writeText(text);}catch{setNotice('Copy unavailable; select the text to copy it.');return;}
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    sessionId.current = null;setInput('');setNotice('');availability.reload();
    setMessages([
      {
        id: 'msg_welcome_reset',
        sender: 'ai',
        text: "Chat cleared. What else can BankWise assist you with today?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: [
          'What are the requirements for SME Credit?',
          'Calculate EMI for 50,000 SLE Personal Loan',
          'What fees apply to ATM cash withdrawals?'
        ]
      }
    ]);
  };

  return (
    <div className="assistant-page w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
      
      {/* Header Bar */}
      <div className="bg-white  border border-slate-200  rounded-md p-4 mb-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="w-10 h-10 shrink-0 rounded-lg bg-slate-800 flex items-center justify-center text-white">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-extrabold text-slate-900  text-base">BankWise Document assistant</h1>
              <span className="text-xs bg-amber-100  text-amber-800  font-bold px-2 py-0.5 rounded border border-amber-300 ">
                {answerScope==='general'?'General education':'Approved sources only'}
              </span>
            </div>
            <p className="text-xs text-slate-500 ">
              Searches published documents you are permitted to read
            </p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          disabled={loading}
          className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200  hover:bg-slate-100  text-slate-600  transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      <div role="status" className="mb-3 text-sm">{availability.loading&&<p>Checking available sources...</p>}{availability.error&&<p>{availability.error} <button className="underline" onClick={availability.reload}>Retry availability</button></p>}{availability.data&&<><p>{availability.data.retrieval_ready?`${availability.data.available_sources} published source versions available for your audience.`:'No approved and published documents are available for your access level yet.'}</p>{role==='admin'&&availability.data.awaiting_review>0&&<p>{availability.data.awaiting_review} versions await administrator review and publication. <Link className="underline" to="/admin/documents">Review documents</Link></p>}<p>{availability.data.external_synthesis_configured?'Groq is configured; live availability is checked when requested.':'Groq is not configured. Published source extracts remain available.'}</p></>}{notice&&<p role="alert">{notice}</p>}</div>
      {/* Main Chat Stream Container */}
      <div className="assistant-stream flex-1 overflow-y-auto bg-slate-50  border border-slate-200  rounded-lg p-4 sm:p-6 space-y-6 mb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 sm:gap-4 w-full max-w-5xl ${
              msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
            }`}
          >
            {/* Avatar */}
            <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md flex items-center justify-center shrink-0 shadow-sm ${
              msg.sender === 'user'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-700 text-white'
            }`}>
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
            </div>

            {/* Content Bubble */}
            <div className={`flex flex-col space-y-3 min-w-0 max-w-[90%] sm:max-w-[88%]`}>
              <div className={`p-4 sm:p-5 rounded-lg text-base leading-relaxed shadow-sm ${
                msg.sender === 'user'
                  ? 'bg-slate-900 text-white  rounded-tr-none'
                  : 'bg-white  text-slate-800  border border-slate-200  rounded-tl-none'
              }`}>
                <div className="whitespace-pre-wrap" role={msg.error?'alert':undefined}>{msg.text}</div>{msg.error&&<button className="underline" disabled={loading} onClick={()=>handleSendMessage(msg.retryQuery)}>Retry question</button>}
                {msg.mode && <p className="mt-3 text-xs font-semibold text-amber-700 ">{msg.reason==='provider_unavailable_local_sources'?'Showing matching approved information':msg.mode === 'documents' ? 'Answer from approved sources' : msg.mode === 'groq_documents' ? 'Answer based on approved sources' : msg.mode==='groq_general'?'General educational answer':'No matching approved source'}</p>}

                {/* Citations Block for AI Messages */}
                {msg.citations && msg.citations.length > 0 && <button className="mt-3 text-sm text-emerald-800 underline underline-offset-4" onClick={()=>setSourcesOpen(current=>({...current,[msg.id]:!current[msg.id]}))}>{sourcesOpen[msg.id]?'Hide sources':`Show sources (${msg.citations.length})`}</button>}
                {msg.citations && msg.citations.length > 0 && sourcesOpen[msg.id] && (
                  <div className="mt-4 pt-3 border-t border-slate-200  space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700  uppercase tracking-wider">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Document Sources ({msg.citations.length})</span>
                    </div>

                    <div className="space-y-2">
                      {msg.citations.map((cite, idx) => (
                        <div key={idx} className="p-2.5 rounded-md bg-slate-50  border border-slate-200  text-xs">
                          <div className="flex items-center justify-between font-bold text-slate-900  mb-1">
                            <span className="flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-emerald-600 " />
                              {cite.documentName}
                            </span>
                            <span className="text-xs bg-emerald-100  text-emerald-700  px-1.5 py-0.5 rounded font-mono">
                              {cite.page ? `Page ${cite.page}` : cite.reference || 'Section reference'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500  italic mb-1">
                            "{cite.section}"
                          </p>
                          {cite.snippet && (
                            <p className="text-xs text-slate-600  bg-white  p-2 rounded-lg border border-slate-100  font-mono">
                              {cite.snippet}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Copy / Action Footer */}
                <div className="flex items-center justify-between pt-2 text-xs opacity-70">
                  <span>{msg.timestamp}</span>
                  <button
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="hover:opacity-100 flex items-center gap-1"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Interactive Suggestions Chips */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {msg.suggestions.map((sug, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(sug)}
                      className="text-xs bg-white  hover:bg-emerald-50  border border-slate-200  text-slate-700  px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      <span>{sug}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {loading && (
          <div className="flex gap-3 max-w-xl items-center text-xs text-slate-500 ">
            <div className="w-8 h-8 rounded-md bg-emerald-600 text-white flex items-center justify-center ">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="bg-white  border border-slate-200  p-3 rounded-lg flex items-center gap-3">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-emerald-500 rounded " />
                <div className="w-2 h-2 bg-emerald-500 rounded  delay-100" />
                <div className="w-2 h-2 bg-emerald-500 rounded  delay-200" />
              </div>
              <span>Waiting for the assistant…</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Area */}
      <div className="bg-white  border border-slate-200  rounded-lg p-3 shadow-md">
        <label className="block mb-3 text-sm">Answer type<select className="ml-2 rounded border px-2 py-1" value={answerScope} disabled={loading} onChange={e=>setAnswerScope(e.target.value)}><option value="documents">Approved documents</option><option value="general">General banking education (Groq)</option></select></label>
        {answerScope==='general'&&<p className="mb-3 text-xs">General concepts without document sources; not official bank policy. Only your current question is sent.</p>}
        {answerScope==='documents'&&!role&&<p className="mb-3 text-xs text-slate-600">Questions about documents approved for public access may be processed by Groq to draft an answer. Only published public excerpts are sent. Do not enter personal or account information.</p>}
        {(answerScope==='general'||(answerScope==='documents'&&role==='admin'))&&<label className="flex items-start gap-2 mb-3 text-xs text-slate-600 ">
          <input aria-label="Allow Groq processing for this conversation" type="checkbox" disabled={loading||!availability.data?.external_synthesis_configured} checked={shareWithProvider} onChange={(event) => setShareWithProvider(event.target.checked)} />
          {answerScope==='general'?'Allow Groq to receive your current question for general education.':'Allow Groq to receive your question and permitted non-public published excerpts. Restricted, unpublished, KYC material and conversation history stay local.'}
        </label>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            rows={3}
            maxLength={1500}
            aria-label="Question for BankWise"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();handleSendMessage();}}}
            placeholder="Ask BankWise about rates, loan limits, account fees, or documentation..."
            className="assistant-composer min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-base text-slate-900  placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-3 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-emerald-600/30"
            >
              <span>{loading ? 'Sending…' : 'Send'}</span>
              <Send className="w-4 h-4" />
            </button>
        </form><p className="mt-2 text-xs text-slate-500">Enter to send. Shift+Enter for a new line.</p>
      </div>

    </div>
  );
};
