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
  BANKWISE_GROQ_API_KEY: 'synthetic-browser-test-key', BANKWISE_GROQ_MODEL: 'synthetic-browser-model',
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
  let acceptDialogs=true;
  let sequence = 0; const waiting = new Map(); const errors = [];
  ws.onmessage = event => { const data=JSON.parse(event.data); if(data.id) { const entry=waiting.get(data.id); waiting.delete(data.id); data.error ? entry.reject(new Error(data.error.message)) : entry.resolve(data.result); }
    if(data.method === 'Page.javascriptDialogOpening') void cdp('Page.handleJavaScriptDialog',{accept:acceptDialogs});
    if(data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.text); };
  function cdp(method, params={}) { return new Promise((resolve,reject) => { const id=++sequence; waiting.set(id,{resolve,reject}); const timer=setTimeout(()=>{if(waiting.has(id)){waiting.delete(id);reject(new Error('CDP timed out: '+method));}},15000);timer.unref(); ws.send(JSON.stringify({id,method,params})); }); }
  await cdp('Browser.getVersion'); console.log('Browser protocol ready'); await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('DOM.enable');
  async function evaluate(expression) { const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true}); if(result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; }
  async function navigate(route, expected) { console.log('Checking',route); await cdp('Page.navigate',{url:'http://127.0.0.1:5481'+route}); await waitFor(() => evaluate('document.body.innerText.toLowerCase().includes('+JSON.stringify(expected.toLowerCase())+')'),route); assert.equal(await evaluate('document.querySelector("#root").children.length > 0'),true); }
  async function api(route, body) { return evaluate(`(async()=>{const r=await fetch('/api${route}',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-Requested-With':'BankWise'},body:JSON.stringify(${JSON.stringify(body)})});return {status:r.status,body:await r.json()}})()`); }
  async function sendQuestion(question) {
    await evaluate(`(()=>{const input=document.querySelector('textarea[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,${JSON.stringify(question)});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await pause(100);
    await evaluate('document.querySelector("form").requestSubmit()');
  }
  async function fillForm(values){await evaluate(`(()=>{const values=${JSON.stringify(values)};for(const [name,value] of Object.entries(values)){const input=document.querySelector('form [name="'+name+'"]');if(!input)throw new Error('Missing field '+name);const proto=input.tagName==='SELECT'?HTMLSelectElement.prototype:input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(input,value);input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}));}})()`);await pause(120);}
  async function clickText(text){await evaluate(`Array.from(document.querySelectorAll('button')).find(button=>button.textContent===${JSON.stringify(text)}).click()`);}
  async function catalogAction(title,action){await waitFor(()=>evaluate(`Array.from(document.querySelectorAll('article')).some(row=>row.textContent.includes(${JSON.stringify(title)})&&Array.from(row.querySelectorAll('button')).some(button=>button.textContent===${JSON.stringify(action)}))`),title+' '+action);await evaluate(`Array.from(document.querySelectorAll('article')).find(row=>row.textContent.includes(${JSON.stringify(title)})).querySelectorAll('button').forEach(button=>{if(button.textContent===${JSON.stringify(action)})button.click()})`);}
  await navigate('/', 'Banking information');
  for (const [route,title] of [['/about','About BankWise'],['/products','Products'],['/fees','Fees'],['/faq','Frequently asked questions'],['/public-documents','Public documents'],['/contact','Contact and support'],['/privacy','Privacy Policy'],['/terms','Terms and Conditions'],['/chat','Approved sources only']]) await navigate(route,title);
  const publicAnswer=await api('/public/chat/ask',{question:'No approved source is present for this verification question'});
  assert.equal(publicAnswer.status,200);assert.deepEqual(publicAnswer.body.citations,[]);assert.equal(publicAnswer.body.mode,'unavailable');
  await waitFor(()=>evaluate('document.body.innerText.includes("No approved documents are available for your access level yet")'),'honest empty-library status');
  await cdp('Network.enable');
  await cdp('Network.setBlockedURLs',{urls:['*/api/chat/ask']});
  await evaluate(`(()=>{const input=document.querySelector('textarea[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'What are the personal loan requirements?');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Unable to connect to BankWise")'),'assistant network failure, not fake answer');
  assert.equal(await evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Retry question")'),true);
  await cdp('Network.setBlockedURLs',{urls:[]});
  await evaluate('Array.from(document.querySelectorAll("button")).find(button=>button.textContent==="Retry question").click()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Knowledge library awaiting approved sources")'),'assistant retry reaches actual backend');
  await evaluate('Array.from(document.querySelectorAll("button")).find(button=>button.textContent.includes("New Chat")).click()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Chat cleared")'),'assistant new conversation');
  assert.equal(await evaluate(`document.querySelector('textarea[aria-label="Question for BankWise"]').value`), '');
  console.log('PASS: actual public chat form, network interruption, honest no-source retry and new chat');
  await navigate('/contact','Send an enquiry');
  await fillForm({name:'Synthetic Browser Sender',email:'sender@browser.invalid',subject:'Browser contact verification',message:'Synthetic enquiry for browser verification only.'});
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Your enquiry was saved")'),'public contact persisted');
  assert.equal(await evaluate('document.body.innerText.includes("No email has been sent")'),true);
  console.log('PASS: anonymous contact form saved a real private enquiry without fake email delivery');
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
      await waitFor(()=>evaluate('document.body.innerText.includes("Document publish completed. Audience permissions remain enforced.")'),'publication committed');
      console.log('PASS: independent administrator approval and publication through React controls');
      await navigate('/admin/content','Public information');
      await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Add information').click()");
      await evaluate(`(()=>{const inputs=Array.from(document.querySelectorAll('form input')).filter(input=>input.type!=='checkbox');const values=['browser-faq','Educational use','Synthetic browser verification FAQ'];const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;inputs.forEach((input,i)=>{set.call(input,values[i]);input.dispatchEvent(new Event('input',{bubbles:true}));});const select=document.querySelector('form select[name=kind]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'faq');select.dispatchEvent(new Event('change',{bubbles:true}));const area=document.querySelector('form textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(area,'Synthetic browser fixture only. No bank fact is asserted.');area.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form input[type=checkbox]').click();})()`);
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
  await pause(100);await evaluate("Array.from(document.querySelectorAll('label')).find(label=>label.textContent.includes('Allow visitors to download')).querySelector('input').click()");
  await cdp('Page.handleJavaScriptDialog',{accept:acceptDialogs}).catch(()=>{});
  await evaluate("Array.from(document.querySelectorAll('form')).find(form=>form.textContent.includes('Document metadata and access')).requestSubmit()");
  await waitFor(()=>evaluate('document.body.innerText.includes("Metadata saved")'),'scope change');
  await navigate('/admin/approvals','Browser savings guide');
  assert.equal(await evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Publish")'),false,'Scope change withdraws publication');
  await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Approve').click()");
  await waitFor(()=>evaluate('Array.from(document.querySelectorAll("button")).some(button=>button.textContent==="Publish")'),'fresh approval');
  await evaluate("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Publish').click()");
  await waitFor(()=>evaluate('document.body.innerText.includes("Document publish completed. Audience permissions remain enforced.")'),'public publication committed');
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

  await api('/auth/login',{email:'admin@browser.invalid',password:'Synthetic-browser-password1'});
  await navigate('/admin/products','Products and fees');
  await clickText('Add draft');
  await fillForm({name:'Browser educational product',category:'Learning',description:'Synthetic product for isolated verification, not a real bank offer.',features:'Educational simulation only'});
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Draft saved")'),'catalog draft saved');
  await catalogAction('Browser educational product','Approve');
  await catalogAction('Browser educational product','Publish');
  await waitFor(()=>evaluate('document.body.innerText.includes("Publication action completed: publish")'),'product explicitly published');
  await navigate('/products','Browser educational product');
  await evaluate("Array.from(document.querySelectorAll('article')).find(row=>row.textContent.includes('Browser educational product')).querySelector('a').click()");
  await waitFor(()=>evaluate('document.body.innerText.includes("Educational simulation only")'),'product detail API content');
  await evaluate("Array.from(document.querySelectorAll('a')).find(a=>a.textContent==='Send a product enquiry').click()");
  await waitFor(()=>evaluate('document.querySelector("input[name=subject]")?.value === "Enquiry about Browser educational product"'),'product enquiry prefills contact subject');
  console.log('PASS: draft/approve/publish product, actual detail page and contact link');

  await navigate('/admin/fees','Products and fees');
  await clickText('Add draft');
  await fillForm({charge_type:'percentage',service:'Browser synthetic fee',category:'Learning',percentage:'1.25',description:'Synthetic isolated fee fixture, not a bank charge.'});
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Draft saved")'),'fee draft saved');
  await catalogAction('Browser synthetic fee','Approve');
  await catalogAction('Browser synthetic fee','Publish');
  await waitFor(()=>evaluate('document.body.innerText.includes("Publication action completed: publish")'),'fee published');
  await navigate('/fees','Browser synthetic fee');
  assert.equal(await evaluate('document.body.innerText.includes("1.25%")'),true);
  console.log('PASS: typed percentage fee draft/approval/publication and public display');

  await navigate('/admin/content','Public information');
  await clickText('Add information');
  await fillForm({slug:'about-purpose',kind:'page',category:'About',title:'Our Purpose',body:'Synthetic browser purpose for this educational application.'});
  await evaluate("document.querySelector('form input[type=checkbox]').click()");
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Content saved")'),'About section published');
  await navigate('/about','Synthetic browser purpose');
  console.log('PASS: administrator About section appears from published backend content');

  await navigate('/admin/contact','Browser contact verification');
  await clickText('Open enquiry');
  await evaluate("const select=document.querySelector('form select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'in_progress');select.dispatchEvent(new Event('change',{bubbles:true}));");
  await pause(100);await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("Enquiry saved")'),'contact status saved');
  const noteForm="Array.from(document.querySelectorAll('form')).find(form=>form.textContent.includes('Record type'))";
  await evaluate(`(()=>{const field=${noteForm}.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,'Synthetic internal response note.');field.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);await evaluate(noteForm+'.requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("No email was sent")'),'contact internal note saved');
  console.log('PASS: protected contact management status and internal note persisted');

  await navigate('/admin/staff-invitations','Staff invitations');
  await evaluate("(()=>{const input=document.querySelector('form input[type=email]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'invited@browser.invalid');input.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await pause(100);await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('!!document.querySelector("input[readonly]")'),'private invitation created');
  const invitation=await evaluate('document.querySelector("input[readonly]").value');
  await api('/auth/logout',{});
  await navigate('/register/staff','Register as Staff');
  await fillForm({name:'Synthetic invited staff',email:'invited@browser.invalid',password:'Synthetic-browser-password1',confirmation:'Synthetic-browser-password1',invitation_token:invitation});
  await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('location.pathname==="/staff"'),'staff invitation routes to staff dashboard');
  assert.equal(await evaluate("fetch('/api/auth/me').then(r=>r.json()).then(r=>r.role)"),'staff');
  assert.equal(await evaluate("fetch('/api/accounts').then(r=>r.json()).then(r=>r.items.length)"),0);
  console.log('PASS: actual admin invitation and distinct staff registration; no customer account created');

  // Regression: two actual document records, sequential uploads and isolated editors.
  await api('/auth/login',{email:'admin@browser.invalid',password:'Synthetic-browser-password1'});
  await navigate('/admin/documents','Document Management');
  const alpha=path.join(temp,'edit-alpha.txt'),beta=path.join(temp,'edit-beta.txt');
  await writeFile(alpha,Array.from({length:1000},(_,i)=>'Section '+i+': Synthetic document editor verification. Saved changes must remain associated with the correct original and version.').join('\n\n'));
  await writeFile(beta,'Synthetic second document for isolated metadata editing.');
  for(const [filename,title] of [[alpha,'Editor Alpha'],[beta,'Editor Beta']]){
    const dom=await cdp('DOM.getDocument');const picker=await cdp('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'});
    await cdp('DOM.setFileInputFiles',{nodeId:picker.nodeId,files:[filename]});
    await evaluate(`(()=>{const input=document.querySelector('form input:not([type=file])');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(title)});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await pause(100);await evaluate('document.querySelector("form").requestSubmit()');
    await waitFor(()=>evaluate(`Array.from(document.querySelectorAll('tbody tr')).some(row=>row.textContent.includes(${JSON.stringify(title)}))`),'uploaded '+title);
    assert.equal(await evaluate('document.querySelector("input[type=file]").value'),'','File picker clears after successful upload');
  }
  async function documentAction(title,action){await evaluate(`(()=>{const row=Array.from(document.querySelectorAll('tbody tr')).find(row=>row.textContent.includes(${JSON.stringify(title)}));const button=Array.from(row.querySelectorAll('button')).find(button=>button.textContent===${JSON.stringify(action)});button.scrollIntoView({block:'center'});button.click();})()`);}
  await documentAction('Editor Alpha','Edit access');
  await waitFor(()=>evaluate('!!document.querySelector("form[data-editing-document]")'),'alpha editor');
  const alphaId=await evaluate('document.querySelector("form[data-editing-document]").dataset.editingDocument');
  await pause(200);
  assert.equal(await evaluate('(()=>{const r=document.querySelector("form[data-editing-document]").getBoundingClientRect();return r.top>=0&&r.top<innerHeight-100;})()'),true,'Audience editor must be visible after clicking a document lower in the table');
  assert.equal(await evaluate('document.querySelectorAll("tbody tr").length>=2'),true,'Reading metadata does not clear document table');
  await documentAction('Editor Alpha','Edit access');
  await pause(250);
  assert.equal(await evaluate('(()=>{const r=document.querySelector("form[data-editing-document]").getBoundingClientRect();return r.top>=0&&r.top<innerHeight-100;})()'),true,'Reopening the same audience editor also scrolls it into view');
  const editorScreenshot=await cdp('Page.captureScreenshot',{format:'png'});await writeFile(path.join(root,'history/DOCUMENT_EDITOR_VISIBLE.png'),Buffer.from(editorScreenshot.data,'base64'));
  await evaluate(`(()=>{const input=document.querySelector('form[data-editing-document] input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Unsaved Alpha title');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);acceptDialogs=false;await documentAction('Editor Beta','Edit access');
  assert.equal(await evaluate('document.querySelector("form[data-editing-document]").dataset.editingDocument'),alphaId,'Cancel switch retains first document');
  assert.equal(await evaluate('document.querySelector("form[data-editing-document] input").value'),'Unsaved Alpha title');
  acceptDialogs=true;await documentAction('Editor Beta','Edit access');
  await waitFor(()=>evaluate(`document.querySelector('form[data-editing-document] input')?.value==='Editor Beta'`),'beta isolated editor');
  assert.notEqual(await evaluate('document.querySelector("form[data-editing-document]").dataset.editingDocument'),alphaId);
  await evaluate(`(()=>{const input=document.querySelector('form[data-editing-document] input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Editor Beta saved');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(100);await evaluate('document.querySelector("form[data-editing-document]").requestSubmit()');
  await waitFor(()=>evaluate('!document.querySelector("form[data-editing-document]") && document.body.innerText.includes("Editor Beta saved")'),'beta save');
  const editorDocs=await evaluate(`fetch('/api/documents',{credentials:'include'}).then(r=>r.json()).then(r=>r.items.filter(row=>row.title.startsWith('Editor ')).map(row=>({title:row.title,status:row.status})))`);
  assert.deepEqual(editorDocs.map(row=>row.title).sort(),['Editor Alpha','Editor Beta saved']);assert.equal(editorDocs.every(row=>row.status==='review'),true);
  await documentAction('Editor Alpha','View chunks');
  await waitFor(()=>evaluate('document.body.innerText.includes("Stored extracted chunks: Editor Alpha")'),'bounded chunk preview');
  assert.equal(await evaluate(`Array.from(document.querySelectorAll('section.content-section')).find(section=>section.textContent.includes('Stored extracted chunks:')).querySelectorAll('article').length`),25);
  await clickText('Next chunks');
  await waitFor(()=>evaluate('document.body.innerText.includes("Showing 26-")'),'next chunk page');
  await clickText('Close preview');
  await documentAction('Editor Alpha','Audit history');
  await waitFor(()=>evaluate('document.body.innerText.includes("Document audit history")'),'document audit panel');
  assert.equal(await evaluate(`(()=>{const panel=Array.from(document.querySelectorAll('section.content-section')).find(row=>row.textContent.includes('Document audit history'));const r=panel.getBoundingClientRect();return r.top>=0&&r.top<innerHeight-100;})()`),true,'Audit history must scroll into view');
  await clickText('Close history');
  await documentAction('Editor Beta saved','View document');
  let previewTarget;
  await waitFor(async()=>{const targets=await fetch(new URL('/json/list',debuggerUrl.replace('ws:','http:'))).then(r=>r.json());previewTarget=targets.find(target=>target.type==='page'&&target.url.startsWith('blob:'));return !!previewTarget;},'authorized original preview opens in new tab');
  await cdp('Target.closeTarget',{targetId:previewTarget.id});
  console.log('PASS: document audit panel is visible and authorized original preview opens in its own tab');
  console.log('PASS: two sequential uploads, picker reset, unsaved-switch cancel/confirm, isolated metadata save and bounded chunk pagination without browser exceptions');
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
  for (const [route,title] of [['/products','Banking products'],['/fees','Fees and charges'],['/public-documents','Public documents'],['/about','About BankWise'],['/contact','Contact and support']]) {
    await navigate(route,title);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),true,'Mobile public page width '+route);
  }
  console.log('PASS: all five completed public sections fit mobile viewport');
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),true);
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.equal(await evaluate('document.activeElement !== document.body'),true,'Keyboard can reach an interactive control');
  await navigate('/login','Welcome Back');
  for(const [width,label] of [[1280,'DESKTOP'],[360,'MOBILE']]){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<640});
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true,'Restored login fits '+width);
    assert.equal(await evaluate('!!document.querySelector("#auth-email") && !!document.querySelector("#auth-password")'),true);
    const screenshot=await cdp('Page.captureScreenshot',{format:'png'});
    await writeFile(path.join(root,'history/RESTORED_LOGIN_'+label+'.png'),Buffer.from(screenshot.data,'base64'));
  }
  console.log('PASS: restored two-panel login, native email/password fields and responsive desktop/mobile screenshots');
  assert.deepEqual(errors,[],'No unhandled browser exceptions');
  console.log('PASS: Chrome customer registration, session restoration, SQLite ledger, 20+ portal routes, staff/admin login and no unhandled browser exceptions.');
} finally {
  if(ws) ws.close();
  for(const child of children.reverse()) if(child.exitCode === null) child.kill();
  await pause(700);
  await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:300});
}
