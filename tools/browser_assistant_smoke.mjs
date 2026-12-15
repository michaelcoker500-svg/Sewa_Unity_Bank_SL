// Focused Chrome smoke test for public RAG answers and clickable follow-ups.
// Uses a disposable SQLite database and an explicitly synthetic educational source.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temp=await mkdtemp(path.join(tmpdir(),'bankwise-assistant-browser-'));
const backendPort=48121,frontendPort=5488;
const children=[];let socket=null;
const env={...process.env,BANKWISE_DATABASE_PATH:path.join(temp,'assistant.sqlite3'),
  BANKWISE_DOCUMENTS_PATH:path.join(temp,'private-documents'),BANKWISE_GROQ_CHAT_ENABLED:'false',
  BANKWISE_GROQ_API_KEY:'',BANKWISE_ADMIN_ONLY_MODE:'true',BANKWISE_FRONTEND_ORIGIN:`http://127.0.0.1:${frontendPort}`,
  BANKWISE_BACKEND_PORT:String(backendPort)};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function start(command,args,cwd){const child=spawn(command,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe']});children.push(child);return child;}
async function until(check,label){for(let i=0;i<100;i++){try{if(await check())return;}catch{}await wait(100);}throw new Error('Timed out waiting for '+label);}

try {
  for(const port of [backendPort,frontendPort]){
    try{await fetch(`http://127.0.0.1:${port}`);throw new Error(`Smoke-test port ${port} is occupied.`);}
    catch(error){if(error.message.includes('is occupied'))throw error;}
  }
  const python=path.join(root,'backend/.venv/Scripts/python.exe');
  const backend=start(python,['-m','uvicorn','app.main:app','--host','127.0.0.1','--port',String(backendPort)],path.join(root,'backend'));
  let backendError='';backend.stderr.on('data',chunk=>{backendError+=chunk.toString();});
  await until(async()=>{const r=await fetch(`http://127.0.0.1:${backendPort}/api/health`);return r.ok;},'disposable FastAPI');

  // Seed only a disposable source with clearly labelled educational example text.
  const seedCode="from app.database.connection import SessionLocal; from app.models.banking import User,Document,DocumentVersion; from app.core.security import hash_password; from app.documents.processing import extract_document; from app.documents.library import replace_chunks; db=SessionLocal(); u=User(email='browser@fixture.invalid',name='Browser fixture',role='admin',password_hash=hash_password('Synthetic-only-password1')); db.add(u); db.flush(); d=Document(owner_id=u.id,title='Synthetic savings learning guide',classification='PUBLIC',description='Synthetic browser fixture only.',category='Learning'); db.add(d); db.flush(); v=DocumentVersion(document_id=d.id,version=1,filename='synthetic-learning.txt',storage_key='browser-fixture.bin',mime_type='text/plain',size=200,sha256='0'*64,uploaded_by=u.id,status='published'); db.add(v); db.flush(); raw=b'Savings Accounts. Synthetic educational examples say savings accounts may earn interest. Minimum balances can vary by account. Monthly maintenance fees can vary by account.'; result=extract_document(raw,'synthetic-learning.txt'); replace_chunks(db,v,result); db.commit(); db.close()";
  const seed=start(python,['-c',seedCode],path.join(root,'backend'));
  await new Promise((resolve,reject)=>{seed.once('error',reject);seed.once('exit',code=>code===0?resolve():reject(new Error('Disposable assistant fixture setup failed.')));});

  const vite=start(process.execPath,[path.join(root,'frontend/node_modules/vite/bin/vite.js'),'preview','--configLoader','native','--port',String(frontendPort),'--strictPort'],path.join(root,'frontend'));
  await until(async()=>{const r=await fetch(`http://127.0.0.1:${frontendPort}/chat`);return r.ok;},'Vite preview');

  const chromePath='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const chrome=start(chromePath,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-extensions','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+path.join(temp,'chrome'),'about:blank'],root);
  let chromeLog='';chrome.stderr.on('data',chunk=>{chromeLog+=chunk.toString();});
  await until(()=>/DevTools listening on ws:\/\//.test(chromeLog),'Chrome DevTools');
  const debuggerUrl=/DevTools listening on (ws:\/\/[^\s]+)/.exec(chromeLog)[1];
  const httpBase=debuggerUrl.replace(/^ws:/,'http:').replace(/\/devtools\/browser\/.+$/,'');
  const targets=await fetch(`${httpBase}/json/list`).then(r=>r.json());
  socket=new WebSocket(targets.find(row=>row.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  const waiting=new Map(),errors=[];let sequence=0,chatRequests=0;
  socket.onmessage=event=>{const data=JSON.parse(event.data);if(data.id){const item=waiting.get(data.id);waiting.delete(data.id);data.error?item.reject(new Error(data.error.message)):item.resolve(data.result);}if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails.text);if(data.method==='Network.requestWillBeSent'&&data.params.request.url.endsWith('/api/chat/ask'))chatRequests++;};
  function command(method,params={}){return new Promise((resolve,reject)=>{const id=++sequence;waiting.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
  async function evaluate(expression){const result=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.text);return result.result.value;}
  await command('Runtime.enable');await command('Page.enable');await command('Network.enable');
  await command('Page.navigate',{url:`http://127.0.0.1:${frontendPort}/chat`});
  await until(()=>evaluate('document.querySelector(\'textarea[aria-label="Question for BankWise"]\') !== null'),'public assistant page');
  const query='Summarize savings accounts';
  await evaluate(`(()=>{const node=document.querySelector('textarea[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(node,${JSON.stringify(query)});node.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form').requestSubmit();})()`);
  await until(()=>evaluate('document.body.innerText.includes("Document extract:")'),'relevant local document extract');
  assert.equal(await evaluate('document.body.innerText.includes("Synthetic savings learning guide")'),false,'Sources must stay in the separate collapsed source panel.');
  assert.equal(await evaluate('document.body.innerText.includes("Current accounts")'),false,'No unrelated account section should appear.');
  const suggestion=await evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).map(x=>x.textContent.trim()).find(x=>x.startsWith('What does the approved information say about'))`);
  assert.ok(suggestion,'The response should show a separate evidence-grounded follow-up.');
  assert.equal(await evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).some(x=>x.textContent.includes('Text document'))`),false,'Generic parser labels must not be suggested as topics.');
  await until(()=>evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).some(x=>x.textContent.trim().startsWith('Show sources'))`),'separate source control');
  await evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).find(x=>x.textContent.trim().startsWith('Show sources')).scrollIntoView({block:'center',behavior:'instant'})`);
  await evaluate(`window.__smokeClicks=[];document.addEventListener('click',e=>window.__smokeClicks.push({target:e.target?.textContent?.trim().slice(0,50),button:e.target?.closest('button')?.textContent?.trim().slice(0,50)}),true)`);
  await evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).find(x=>x.textContent.trim().startsWith('Show sources')).click()`);
  try { await until(()=>evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).some(x=>x.textContent.trim().startsWith('Hide sources'))`),'open source toggle'); }
  catch { throw new Error('Source control did not toggle. Click events: '+JSON.stringify(await evaluate('window.__smokeClicks'))); }
  try { await until(()=>evaluate(`document.body.innerText.toLowerCase().includes('document sources')`),'separate citations panel'); }
  catch { throw new Error('Source panel was not visible. UI text: '+String(await evaluate('document.body.innerText')).slice(-1200)); }
  await evaluate(`Array.from(document.querySelectorAll('.assistant-stream button')).find(x=>x.textContent.trim()===${JSON.stringify(suggestion)}).click()`);
  await until(()=>chatRequests>=2,'suggestion submission through the assistant API');
  await until(()=>evaluate(`document.body.innerText.includes(${JSON.stringify(suggestion)})`),'suggestion shown as the next user question');
  assert.ok(await evaluate('document.body.innerText.includes("Document extract:")'));
  assert.deepEqual(errors,[],'No unhandled browser exceptions.');
  console.log('PASS: public assistant renders a relevant extract, keeps sources separate, and submits a clickable follow-up through FastAPI.');
  console.log('PASS: browser test used disposable SQLite and synthetic educational fixture data; Groq was disabled, so no provider request was made.');
} catch(error){
  if(error.message.includes('backendError')||error.message.includes('Vite'))console.error(backendError);
  throw error;
} finally {
  if(socket)socket.close();
  for(const child of children.reverse())if(child.exitCode===null)child.kill();
  await wait(400);await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:300});
}
