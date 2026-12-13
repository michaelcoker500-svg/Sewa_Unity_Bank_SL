// Real Chrome + Vite proxy + FastAPI + disposable SQLite, no cloud credentials.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await mkdtemp(path.join(tmpdir(), 'bankwise-browser-'));
const children = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = (url, options = {}) => originalFetch(url, { ...options, signal: AbortSignal.timeout(1500) });
const env = { ...process.env, BANKWISE_DATABASE_PATH: path.join(temp, 'browser.sqlite3'),
  BANKWISE_DOCUMENTS_PATH: path.join(temp, 'documents'), BANKWISE_GROQ_CHAT_ENABLED: 'false',
  BANKWISE_FRONTEND_ORIGIN: 'http://127.0.0.1:5481', BANKWISE_BACKEND_PORT: '48001' };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function start(command, args, cwd = root) {
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(child); return child;
}
async function waitFor(check, label) {
  for (let i = 0; i < 100; i++) { try { if (await check()) return; } catch {} await pause(100); }
  throw new Error('Timed out: ' + label);
}
let ws;
try {
  // Refuse occupied ports rather than inspecting somebody else's application.
  for (const port of [48001,5481]) {
    try { await fetch(`http://127.0.0.1:${port}`); throw new Error('Test port already occupied: '+port); }
    catch (error) { if (error.message.startsWith('Test port')) throw error; }
  }
  const python = path.join(root, 'backend/.venv/Scripts/python.exe');
  const backend = start(python, ['-m','uvicorn','app.main:app','--host','127.0.0.1','--port','48001'], path.join(root,'backend'));
  let backendError = ''; backend.stderr.on('data', chunk => { backendError += chunk.toString(); });
  await waitFor(async () => (await fetch('http://127.0.0.1:48001/api/health')).ok, 'SQLite backend');
  console.log('Backend ready');
  // Bootstrap synthetic staff/admin with direct local ORM, never real accounts.
  const seed = start(python, ['-c', "from app.database.connection import SessionLocal; from app.core.security import hash_password; from app.models.banking import User; db=SessionLocal(); db.add_all([User(email=r+'@browser.invalid',name=r,role=r,password_hash=hash_password('Synthetic-browser-password1')) for r in ['admin','staff']]); db.commit(); db.close()"], path.join(root,'backend'));
  await new Promise((resolve,reject) => { seed.on('exit', code => code === 0 ? resolve() : reject(new Error('Synthetic fixture failed'))); seed.on('error',reject); });
  start(process.execPath, ['node_modules/vite/bin/vite.js','preview','--configLoader','native','--port','5481'], path.join(root,'frontend'));
  await waitFor(async () => (await fetch('http://127.0.0.1:5481')).ok, 'Vite preview');
  const chrome = start('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-extensions','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking', '--remote-debugging-port=0','--user-data-dir='+path.join(temp,'chrome'), 'about:blank']);
  let stderr = ''; chrome.stderr.on('data', chunk => { stderr += chunk.toString(); });
  await waitFor(() => stderr.includes('DevTools listening on ws://'), 'Chrome debugger');
  console.log('Browser ready');
  const debuggerUrl = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderr)[1];
  const pages = await (await fetch(new URL('/json/list', debuggerUrl.replace('ws:', 'http:')))).json();
  ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve,reject) => { ws.onopen=resolve; ws.onerror=reject; });
  let sequence = 0; const waiting = new Map(); const errors = [];
  ws.onmessage = event => { const data=JSON.parse(event.data); if(data.id) { const entry=waiting.get(data.id); waiting.delete(data.id); data.error ? entry.reject(new Error(data.error.message)) : entry.resolve(data.result); }
    if(data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.text); };
  function cdp(method, params={}) { return new Promise((resolve,reject) => { const id=++sequence; waiting.set(id,{resolve,reject}); const timer=setTimeout(()=>{if(waiting.has(id)){waiting.delete(id);reject(new Error('CDP timed out: '+method));}},15000);timer.unref(); ws.send(JSON.stringify({id,method,params})); }); }
  await cdp('Browser.getVersion'); console.log('Browser protocol ready'); await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('DOM.enable');
  async function evaluate(expression) { const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if(result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; }
  async function navigate(route, expected) { console.log('Checking',route); await cdp('Page.navigate',{url:'http://127.0.0.1:5481'+route}); await waitFor(() => evaluate('document.body.innerText.toLowerCase().includes('+JSON.stringify(expected.toLowerCase())+')'),route); assert.equal(await evaluate('document.querySelector("#root").children.length > 0'),true); }
  async function api(route, body) { return evaluate(`(async()=>{const r=await fetch('/api${route}',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-Requested-With':'BankWise'},body:JSON.stringify(${JSON.stringify(body)})});return {status:r.status,body:await r.json()}})()`); }
  async function sendQuestion(question) {
    await evaluate(`(()=>{const input=document.querySelector('input[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(question)});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await pause(100);
    await evaluate('document.querySelector("form").requestSubmit()');
  }
  await navigate('/', 'Banking information');
  for (const [route,title] of [['/about','About BankWise'],['/products','Products'],['/fees','Fees'],['/faq','Frequently asked questions'],['/public-documents','Public documents'],['/contact','Contact and support'],['/privacy','Privacy Policy'],['/terms','Terms and Conditions'],['/chat','Approved sources only']]) await navigate(route,title);
  const publicAnswer=await api('/public/chat/ask',{question:'No approved source is present for this verification question'});
  assert.equal(publicAnswer.status,200);assert.deepEqual(publicAnswer.body.citations,[]);assert.equal(publicAnswer.body.mode,'unavailable');
  await waitFor(()=>evaluate('document.body.innerText.includes("No approved documents are available for your access level yet")'),'honest empty-library status');
  await cdp('Network.enable');
  await cdp('Network.setBlockedURLs',{urls:['*/api/chat/ask']});
  await evaluate(`(()=>{const input=document.querySelector('input[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'What are the personal loan requirements?');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Unable to connect to BankWise")'),'assistant network failure, not fake answer');
  assert.equal(await evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Retry question")'),true);
  await cdp('Network.setBlockedURLs',{urls:[]});
  await evaluate('Array.from(document.querySelectorAll("button")).find(button=>button.textContent==="Retry question").click()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Knowledge library awaiting approved sources")'),'assistant retry reaches actual backend');
  await evaluate('Array.from(document.querySelectorAll("button")).find(button=>button.textContent.includes("New Chat")).click()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Chat cleared")'),'assistant new conversation');
  assert.equal(await evaluate(`document.querySelector('input[aria-label="Question for BankWise"]').value`), '');
  console.log('PASS: actual public chat form, network interruption, honest no-source retry and new chat');
  await navigate('/admin','Sign');
  assert.equal(await evaluate('location.pathname.startsWith("/login")'),true,'Anonymous administrator route redirects');
  await navigate('/register', 'Create');
  // Exercise the actual controlled React registration form.
  await evaluate(`(()=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; const values={email:'customer@browser.invalid',password:'Synthetic-browser-password1',text:'Browser Customer'};document.querySelectorAll('form input').forEach(input=>{set.call(input,values[input.type]||'Browser Customer');input.dispatchEvent(new Event('input',{bubbles:true}));});document.querySelector('form').requestSubmit();})()`);
  await waitFor(() => evaluate('location.pathname === "/dashboard"'), 'customer registration redirect');
  await waitFor(() => evaluate('document.body.innerText.includes("No saved transactions yet")'), 'customer dashboard');
  const account = await evaluate(`fetch('/api/accounts').then(r=>r.json()).then(r=>r.items[0].id)`);
  assert.equal((await api('/accounts/'+account+'/transactions',{kind:'deposit',amount:25})).status,201);
  await navigate('/dashboard','25.00');
  await evaluate(`(()=>{const input=document.querySelector('form input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'5');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);
  await evaluate("document.querySelector('form').requestSubmit()");
  await waitFor(()=>evaluate('document.body.innerText.includes("30.00")'),'saved simulation refresh');
  assert.equal(await evaluate("fetch('/api/accounts').then(response=>response.json()).then(result=>result.items[0].balance)"),30);
  console.log('PASS: customer transaction form saves and refreshes the persisted balance');

  await navigate('/admin','Access denied');
  assert.equal((await api('/admin/users',{})).status,403);
  for (const [route,text] of [['/profile','My profile'],['/products','Savings'],['/fees','Simulated account'],['/documents','No documents'],['/notifications','educational simulation account'],['/support','Support enquiries'],['/calculators/personal-loan','Personal Loan'],['/calculators/savings','Savings'],['/chat','Approved sources only'],['/history','Conversation history']]) await navigate(route,text);
  assert.equal((await api('/chat/ask',{question:'Explain savings'})).body.mode,'unavailable');
  await navigate('/history','Explain savings');
  await api('/auth/logout',{});
  const uploadFile = path.join(temp, 'approved-guide.txt');
  await writeFile(uploadFile, 'Educational savings guide explains monthly contributions and interest.');
  for(const role of ['staff','admin']) {
    assert.equal((await api('/auth/login',{email:role+'@browser.invalid',password:'Synthetic-browser-password1'})).status,200);
    const routes=role==='staff'?[['/staff/customers','Permitted customer lookup'],['/staff','Staff workspace'],['/staff/documents','Documents'],['/staff/unanswered','Knowledge gaps']]:[['/admin/content','Public information'],['/admin/ai','Assistant questions'],['/admin','Administrator overview'],['/admin/users','Users and roles'],['/admin/approvals','Document review'],['/admin/products','Products'],['/admin/fees','Fees'],['/admin/audit','Audit'],['/admin/settings','Settings']];
    for(const [route,text] of routes) await navigate(route,text);
    await navigate('/chat','Approved sources only');
    await waitFor(()=>evaluate('document.body.innerText.includes("No approved documents are available for your access level yet")'),role+' draft-only assistant status');
    if (role === 'staff') {
      await navigate('/staff/documents','Private documents');
      const dom=await cdp('DOM.getDocument');
      const fileInput=await cdp('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'});
      await cdp('DOM.setFileInputFiles',{nodeId:fileInput.nodeId,files:[uploadFile]});
      await evaluate(`(()=>{const input=document.querySelector('form input:not([type=file])');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Browser savings guide');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
      await evaluate(`(()=>{const select=document.querySelectorAll('form select')[1];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'CUSTOMER');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await pause(100);
      await evaluate("document.querySelector('form').requestSubmit()");
      await waitFor(()=>evaluate('document.body.innerText.includes("processing: ready")'),'TXT upload extraction');
      console.log('PASS: staff document upload through React form');
    } else {
      await navigate('/admin/approvals','Browser savings guide');
      await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Approve').click()");
      await waitFor(()=>evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Publish")'),'independent approval');
      await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Publish').click()");
      await waitFor(()=>evaluate('document.body.innerText.includes("published")'),'publication');
      console.log('PASS: independent administrator approval and publication through React controls');
      await navigate('/admin/content','Public information');
      await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Add information').click()");
      await evaluate(`(()=>{const inputs=Array.from(document.querySelectorAll('form input')).filter(input=>input.type!=='checkbox');const values=['browser-faq','Educational use','Synthetic browser verification FAQ'];const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;inputs.forEach((input,i)=>{set.call(input,values[i]);input.dispatchEvent(new Event('input',{bubbles:true}));});const select=document.querySelector('form select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'faq');select.dispatchEvent(new Event('change',{bubbles:true}));const area=document.querySelector('form textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(area,'Synthetic browser fixture only. No bank fact is asserted.');area.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form input[type=checkbox]').click();})()`);
      await pause(100);await evaluate("document.querySelector('form').requestSubmit()");
      await waitFor(()=>evaluate('document.body.innerText.includes("Content saved")'),'published FAQ form');
      console.log('PASS: administrator public-content form saved published FAQ');

    }
    await api('/auth/logout',{});
  }
  assert.equal((await api('/auth/login',{email:'customer@browser.invalid',password:'Synthetic-browser-password1'})).status,200);
  await navigate('/documents','Browser savings guide');
  assert.equal((await api('/chat/ask',{question:'Explain monthly savings contributions'})).body.mode,'documents');
  await navigate('/chat','Approved sources only');
  await sendQuestion('Explain monthly savings contributions');
  await waitFor(()=>evaluate('document.body.innerText.toLowerCase().includes("document sources")'),'customer UI source citations');
  assert.equal(await evaluate('document.body.innerText.includes("Browser savings guide") && document.body.innerText.includes("Page 1")'),true);
  console.log('PASS: customer chat form retrieves approved permitted evidence and renders actual title/page citations');
  await navigate('/history','monthly savings contributions');
  await api('/auth/logout',{});
  await api('/auth/login',{email:'admin@browser.invalid',password:'Synthetic-browser-password1'});
  await navigate('/staff/documents','Browser savings guide');
  await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Edit access').click()");
  await waitFor(()=>evaluate('document.body.innerText.includes("Document metadata and access")'),'metadata form');
  await evaluate(`(()=>{const form=Array.from(document.querySelectorAll('form')).find(form=>form.textContent.includes('Document metadata and access'));const select=form.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'PUBLIC');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await pause(100);await evaluate("Array.from(document.querySelectorAll('form')).find(form=>form.textContent.includes('Document metadata and access')).requestSubmit()");
  await waitFor(()=>evaluate('document.body.innerText.includes("Metadata saved")'),'scope change');
  await navigate('/admin/approvals','Browser savings guide');
  assert.equal(await evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Publish")'),false,'Scope change withdraws publication');
  await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Approve').click()");
  await waitFor(()=>evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Publish")'),'fresh approval');
  await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Publish').click()");
  await waitFor(()=>evaluate('document.body.innerText.includes("published")'),'public publication');
  await api('/auth/logout',{});
  assert.equal((await api('/public/chat/ask',{question:'monthly savings contributions'})).body.mode,'documents');
  await navigate('/chat','Approved sources only');
  await sendQuestion('Explain monthly savings contributions');
  await waitFor(()=>evaluate('document.body.innerText.toLowerCase().includes("document sources")'),'public UI source citations after independent fixture publication');
  assert.equal(await evaluate('document.body.innerText.includes("Browser savings guide") && document.body.innerText.includes("Page 1")'),true);
  for (const width of [360,1280]) {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<640});
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),true,'Chat layout width '+width);
  }
  await cdp('Emulation.clearDeviceMetricsOverride');
  console.log('PASS: public chat renders approved fixture citations on mobile and desktop');
  await navigate('/public-documents','Browser savings guide');
  await navigate('/faq','Synthetic browser verification FAQ');
  assert.equal(await evaluate('document.body.innerText.includes("Educational use")'),true);
  await evaluate(`(()=>{const input=document.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'nonexistent-faq-search');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await waitFor(()=>evaluate('document.body.innerText.includes("No FAQs match your search")'),'FAQ search empty state');
  await evaluate(`(()=>{const input=document.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'');input.dispatchEvent(new Event('input',{bubbles:true}));const select=document.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'Educational use');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await waitFor(()=>evaluate('document.body.innerText.includes("Synthetic browser verification FAQ")'),'FAQ category filter');
  console.log('PASS: published FAQ category and public search controls');
  console.log('PASS: internal-to-public metadata change required fresh approval; anonymous source answer and FAQ verified');

  await api('/auth/logout',{});
  await navigate('/', 'Banking information');
  for (const width of [360,768,1280]) {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<640});
    await pause(150);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),true,'No horizontal overflow at '+width);
  }
  await cdp('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1,mobile:true});
  await evaluate('document.querySelector(".public-menu-toggle").click()');
  assert.equal(await evaluate('document.querySelector("#public-navigation").getBoundingClientRect().height > 0'),true);
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),true);
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.equal(await evaluate('document.activeElement !== document.body'),true,'Keyboard can reach an interactive control');
  assert.deepEqual(errors,[],'No unhandled browser exceptions');
  console.log('PASS: Chrome customer registration, session restoration, SQLite ledger, 20+ portal routes, staff/admin login and no unhandled browser exceptions.');
} finally {
  if(ws) ws.close();
  for(const child of children.reverse()) if(child.exitCode === null) child.kill();
  await pause(700);
  await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:300});
}
