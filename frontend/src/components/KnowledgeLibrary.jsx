import React, { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/useAuth';
import { Page } from './Page';
import { useResource } from '../hooks/useResource';

const scopes=['PUBLIC','CUSTOMER','STAFF','ADMIN','RESTRICTED'];
export function KnowledgeLibrary({ reviewOnly=false }) {
  const { user,role }=useAuth();
  const resource=useResource(api.getDocuments);
  const [file,setFile]=useState(null);
  const [title,setTitle]=useState('');
  const [scope,setScope]=useState('RESTRICTED');
  const [documentId,setDocumentId]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [editing,setEditing]=useState(null);
  const [users,setUsers]=useState([]);
  const [chunks,setChunks]=useState(null);
  const run=async operation=>{if(busy)return;setBusy(true);setNotice('');try{await operation();resource.reload();}catch(error){setNotice(error.message);}finally{setBusy(false);}};
  const review=(row,action)=>run(async()=>{await api.reviewDocument(row.id,action);setNotice(action==='reprocess'?'Reprocessed. Previous publication was withdrawn; a new review is required.':'Document updated.');});
  const edit=row=>run(async()=>{const [ids,accounts]=await Promise.all([api.getDocumentPermissions(row.document_id),api.getUsers()]);setUsers(accounts.filter(account=>account.active));setEditing({id:row.document_id,expected_revision:row.revision,title:row.title,description:row.description,category:row.category,classification:row.classification,retrieval_enabled:row.retrieval_enabled,archived:row.archived,permitted_user_ids:ids});});
  const download=row=>run(async()=>{const url=await api.getDocumentUrl(row.id);const a=document.createElement('a');a.href=url;a.download=row.original_filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);setNotice('Authorized download started.');});
  const sourceDocs=Array.from(new Map((resource.data||[]).filter(row=>!row.archived && (role==='admin'||row.uploaded_by===user.id)).map(row=>[row.document_id,row])).values());
  return <Page title={reviewOnly?'Document review and publication':'Private documents'} subtitle="Original files stay private. New sources are RESTRICTED and unpublished until reviewed. CUSTOMER scope is shared educational information; use RESTRICTED grants for individual access." resource={resource}>
    {notice && <p className="notice" role="status">{notice}</p>}
    {['staff','admin'].includes(role) && !reviewOnly && <form className="workspace-form" onSubmit={event=>{event.preventDefault();run(async()=>{if(!file)throw new Error('Choose a PDF, Word DOCX or TXT file.');await api.uploadDocument(file,title,scope,documentId);setFile(null);setNotice('Original stored and processed. Review is required before publication.');});}}>
      <h2 className="sm:col-span-2">Register a document or replacement version</h2>
      <label>Document<select value={documentId} onChange={event=>setDocumentId(event.target.value)}><option value="">New document</option>{sourceDocs.map(row=><option key={row.document_id} value={row.document_id}>{row.title}</option>)}</select></label>
      <label>Title<input maxLength={200} value={title} disabled={Boolean(documentId)} placeholder="Uses document title or filename when omitted" onChange={event=>setTitle(event.target.value)} /></label>
      <label>Access classification<select value={scope} disabled={Boolean(documentId)} onChange={event=>setScope(event.target.value)}>{scopes.filter(value=>value!=='ADMIN'||role==='admin').map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Original file<input type="file" accept=".pdf,.docx,.txt" required onChange={event=>setFile(event.target.files?.[0]||null)} /></label>
      <button className="button-primary" disabled={busy}>Save private version</button><p className="text-sm">PDF text and Word headings are extracted locally. Scanned PDFs require OCR. Word page numbers are not invented.</p>
    </form>}
    {editing && <form className="workspace-form" onSubmit={event=>{event.preventDefault();run(async()=>{const {id,...values}=editing;await api.updateDocument(id,values);setEditing(null);setNotice('Metadata saved. Classification changes require a new approval.');});}}>
      <h2 className="sm:col-span-2">Document metadata and access</h2>
      {['title','description','category'].map(key=><label key={key}>{key}<input required={key!=='description'} maxLength={key==='description'?3000:key==='title'?200:100} value={editing[key]} onChange={event=>setEditing({...editing,[key]:event.target.value})}/></label>)}
      <label>Access classification<select value={editing.classification} onChange={event=>setEditing({...editing,classification:event.target.value})}>{scopes.map(value=><option key={value}>{value}</option>)}</select></label>
      <label className="checkbox-label"><input type="checkbox" checked={editing.retrieval_enabled} onChange={event=>setEditing({...editing,retrieval_enabled:event.target.checked})}/> Include published versions in retrieval</label>
      <label className="checkbox-label"><input type="checkbox" checked={editing.archived} onChange={event=>setEditing({...editing,archived:event.target.checked})}/> Archived</label>
      {editing.classification==='RESTRICTED' && <fieldset className="sm:col-span-2"><legend>Explicit readers (administrators already have access)</legend><p className="text-sm">A role does not automatically grant RESTRICTED access. Publication is also required for reader retrieval.</p>{users.map(account=><label key={account.id} className="checkbox-label"><input type="checkbox" checked={editing.permitted_user_ids.includes(account.id)} onChange={event=>setEditing({...editing,permitted_user_ids:event.target.checked?[...editing.permitted_user_ids,account.id]:editing.permitted_user_ids.filter(id=>id!==account.id)})}/>{account.name} ({account.role})</label>)}</fieldset>}
      <div className="action-row"><button className="button-primary" disabled={busy}>Save metadata</button><button className="button-secondary" type="button" onClick={()=>setEditing(null)}>Cancel</button></div>
    </form>}
    <label className="search-field">Search document titles<input value={search} onChange={event=>setSearch(event.target.value)} /></label>
    {resource.data?.length===0 && <p className="empty-state">No documents are available to your account.</p>}
    <div className="document-list">{resource.data?.filter(row=>row.title.toLowerCase().includes(search.toLowerCase())).map(row=><article key={row.id}><div><h2>{row.title}</h2><p>{row.description}</p><p className="metadata">Version {row.version} · {row.classification} · {row.archived?'archived':row.status} · processing: {row.processing_status}</p><p className="metadata">{row.original_filename} · {row.chunk_count} chunks · SHA-256 {row.sha256}</p>{row.processing_error && <p role="status">{row.processing_error}</p>}</div>
      <div className="action-row">{!row.archived && <button className="button-secondary" disabled={busy} onClick={()=>download(row)}>Download</button>}
      {role==='admin' && <><button className="button-secondary" disabled={busy} onClick={()=>edit(row)}>Edit access</button><button className="button-secondary" disabled={busy} onClick={()=>run(async()=>setChunks(await api.getChunks(row.id)))}>View chunks</button>
      {!row.archived && <button className="button-secondary" disabled={busy} onClick={()=>review(row,'reprocess')}>Reprocess</button>}
      {!row.archived && row.status==='review' && row.uploaded_by!==user.id && <><button className="button-primary" disabled={busy} onClick={()=>review(row,'approve')}>Approve</button><button className="button-secondary" disabled={busy} onClick={()=>review(row,'reject')}>Reject</button></>}
      {!row.archived && row.status==='approved' && row.uploaded_by!==user.id && <button className="button-primary" disabled={busy||row.processing_status!=='ready'} onClick={()=>review(row,'publish')}>Publish</button>}
      {row.status==='published' && <button className="button-secondary" disabled={busy} onClick={()=>review(row,'unpublish')}>Unpublish</button>}
      {!row.archived ? <button className="button-secondary" disabled={busy} onClick={()=>{if(window.confirm('Archive this document and withdraw all published versions?'))review(row,'archive');}}>Archive</button> : <button className="button-secondary" disabled={busy} onClick={()=>{const confirmation=window.prompt('Type the exact document title to remove it from the library. Originals remain private for audit retention.');if(confirmation!==null)run(async()=>{await api.removeDocument(row.document_id,confirmation);setNotice('Removed from the library; the original is retained privately for audit.');});}}>Remove from library</button>}</>}
      </div></article>)}</div>
    {chunks && <section className="content-section"><div className="action-row"><h2>Stored extracted chunks</h2><button className="button-secondary" onClick={()=>setChunks(null)}>Close preview</button></div>{chunks.length===0 && <p>No text chunks are stored.</p>}{chunks.map(chunk=><article key={chunk.chunk_id}><h3>{chunk.document_title} · Chunk {chunk.sequence}</h3><p className="metadata">{chunk.page?`Page ${chunk.page}`:chunk.reference} · {chunk.section_heading} · {chunk.classification} · {chunk.publication_status}</p><p className="whitespace-pre-wrap">{chunk.text}</p></article>)}</section>}
  </Page>;
}
