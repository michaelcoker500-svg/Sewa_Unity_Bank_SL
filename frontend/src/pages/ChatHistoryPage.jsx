import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import {Page} from '../components/Page';
import {useResource} from '../hooks/useResource';
export function ChatHistoryPage() {
  const [offset,setOffset]=useState(0);
  const load=useCallback(()=>api.getConversations(offset),[offset]);
  const resource = useResource(load);
  const [conversation, setConversation] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function open(id) {
    setBusy(true); setError(''); setConversation(null);
    try { setConversation(await api.getConversation(id)); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  async function remove(id) {
    if (busy || !window.confirm('Delete this saved conversation?')) return;
    setBusy(true); setError('');
    try { await api.deleteConversation(id); setConversation(null); resource.reload(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <Page title="Conversation history" subtitle="Only your conversations are shown. Source access is checked again when history is opened." resource={resource}>
    <div className="flex gap-3"><button className="button-secondary" disabled={busy||offset===0} onClick={()=>setOffset(Math.max(0,offset-30))}>Previous conversations</button><button className="button-secondary" disabled={busy||resource.data?.length!==30} onClick={()=>setOffset(offset+30)}>Next conversations</button></div>
    <Link to="/chat" className="inline-block rounded-lg bg-emerald-700 px-4 py-2 text-white">New conversation</Link>
    {error && <p role="alert">{error}</p>}{busy && <p role="status">Loading...</p>}
    <div className="grid gap-6 lg:grid-cols-3"><div className="space-y-3">{resource.data?.map(row => <div key={row.id} className="space-x-3 rounded-xl border p-4"><button disabled={busy} onClick={() => open(row.id)} className="text-left font-medium underline">{row.title}</button><button disabled={busy} onClick={() => remove(row.id)} className="text-sm text-red-700">Delete</button></div>)}{resource.data?.length === 0 && <p>No conversations saved yet.</p>}</div>
    <div className="space-y-4 lg:col-span-2">{conversation&&<form className="flex flex-wrap gap-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const title=new FormData(e.currentTarget).get('title');await api.renameConversation(conversation.id,title);setConversation({...conversation,title});resource.reload();}catch(err){setError(err.message);}finally{setBusy(false);}}}><label>Conversation title<input className="ml-2 rounded border p-2" name="title" key={conversation.id} defaultValue={conversation.title} required maxLength={120}/></label><button className="button-secondary" disabled={busy}>Rename conversation</button></form>}{conversation?.messages.map(message => <article key={message.id} className="rounded-xl border p-5"><p className="mb-2 text-xs font-bold uppercase">{message.sender}</p><p className="whitespace-pre-wrap">{message.content}</p>{message.citations?.map(citation => <p key={citation.chunk_id} className="mt-3 text-xs text-slate-500">{citation.documentName}, page {citation.page}, {citation.section}</p>)}</article>)}</div></div>
  </Page>;
}
