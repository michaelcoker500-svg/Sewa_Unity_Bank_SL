// Real website -> running FastAPI -> real Groq. No passwords or internal sources.
import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temporary=await mkdtemp(path.join(tmpdir(),'bankwise-live-chat-'));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let chrome,ws;
async function waitFor(check,label){for(let i=0;i<180;i++){if(await check())return;await pause(200);}throw new Error('Timed out: '+label);}
try {
  const status=await fetch('http://127.0.0.1:5173/api/chat/status').then(response=>response.json());
  assert.equal(status.external_synthesis_configured,true,'Running backend must have native provider configuration');
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--disable-extensions','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+temporary,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  let stderr='';chrome.stderr.on('data',chunk=>{stderr+=chunk.toString();});
  await waitFor(()=>stderr.includes('DevTools listening on ws://'),'Chrome startup');
  const debug=/DevTools listening on (ws:\/\/[^\s]+)/.exec(stderr)[1];
  const pages=await fetch(new URL('/json/list',debug.replace('ws:','http:'))).then(response=>response.json());
  ws=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let sequence=0;const pending=new Map();let assistantHttpStatus=null;
  ws.onmessage=event=>{const data=JSON.parse(event.data);if(data.id){const entry=pending.get(data.id);pending.delete(data.id);if(entry)data.error?entry.reject(new Error('Browser protocol error')):entry.resolve(data.result);}
    if(data.method==='Network.responseReceived'&&data.params.response.url.endsWith('/api/chat/ask'))assistantHttpStatus=data.params.response.status;};
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));const timer=setTimeout(()=>{if(pending.delete(id))reject(new Error('Browser command timeout'));},40000);timer.unref();});
  async function evaluate(expression){const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw new Error('Browser evaluation failed');return result.result.value;}
  await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:1100,deviceScaleFactor:1,mobile:false});
  await cdp('Page.navigate',{url:'http://127.0.0.1:5173/chat'});
  await waitFor(()=>evaluate(`!!document.querySelector('textarea[aria-label="Question for BankWise"]')`),'assistant page');
  await waitFor(()=>evaluate("(()=>{const control=document.querySelector('input[aria-label=\"Allow Groq processing for this conversation\"]');return !!control&&!control.disabled;})()"),'configuration loaded');
  await evaluate(`(()=>{const select=document.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'general');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await pause(150);
  await evaluate(`(()=>{document.querySelector('input[aria-label=\"Allow Groq processing for this conversation\"]').click();const input=document.querySelector('textarea[aria-label="Question for BankWise"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'What is compound interest? Explain briefly without a numerical example.');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(150);await evaluate('document.querySelector("form").requestSubmit()');
  await waitFor(()=>evaluate('document.body.innerText.includes("General education from Groq; no document sources or official bank policy") || !!document.querySelector("[role=alert]")'),'live answer or explicit error');
  const success=await evaluate('document.body.innerText.includes("General education from Groq; no document sources or official bank policy")');
  const screenshot=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(path.join(root,'history/AI_ASSISTANT_LIVE_PUBLIC.png'),Buffer.from(screenshot.data,'base64'));
  const result={status:success&&assistantHttpStatus===200?'VERIFIED':'BLOCKED',scope:'actual running Vite -> FastAPI -> real Groq, anonymous browser',http_status:assistantHttpStatus,
    general_education_answer_displayed:success,document_sources_sent:false,explicit_consent_checked:true,screenshot:'history/AI_ASSISTANT_LIVE_PUBLIC.png'};
  await writeFile(path.join(root,'history/LIVE_GENERAL_ASSISTANT_BROWSER_EVIDENCE.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  if(result.status!=='VERIFIED')process.exitCode=1;
} finally {
  if(ws)ws.close();
  if(chrome)chrome.kill();
  assert.equal(path.dirname(temporary),path.resolve(tmpdir()));
  assert.ok(path.basename(temporary).startsWith('bankwise-live-chat-'));
  await rm(temporary,{recursive:true,force:true,maxRetries:10,retryDelay:200}).catch(()=>{});
}
