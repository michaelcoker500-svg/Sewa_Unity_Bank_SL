import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../frontend/src/services/api.js', import.meta.url), 'utf8');
async function client(reply = { items: [] }, status = 200) {
  const calls = []; const events = [];
  const context = vm.createContext({ AbortSignal, FormData, Event, URL,
    window: { dispatchEvent: value => events.push(value.type) },
    fetch: async (url, options) => { calls.push({ url, options }); return { ok: status < 400, status, json: async () => reply, blob: async () => new Blob(['document']) }; }, Blob });
  const module = new vm.SourceTextModule(source, { context, initializeImportMeta(meta) { meta.env = {}; } });
  await module.link(() => { throw new Error('The local API client must have no cloud SDK imports.'); });
  await module.evaluate(); return { ...module.namespace, calls, events };
}
test('requests use same-origin API, HttpOnly-cookie credentials and CSRF header', async () => {
  const { api, calls } = await client(); await api.getAccounts();
  assert.equal(calls[0].url, '/api/accounts'); assert.equal(calls[0].options.credentials, 'include');
  assert.equal(calls[0].options.headers['X-Requested-With'], 'BankWise');
  assert.equal(calls[0].options.headers.Authorization, undefined);
});
test('registration never submits a privileged role', async () => {
  const { api, calls } = await client(); await api.register('test@test.invalid', 'synthetic-password', 'Test');
  assert.deepEqual(JSON.parse(calls[0].options.body), {email:'test@test.invalid', password:'synthetic-password', name:'Test'});
});
test('401 clears frontend session and preserves status', async () => {
  const { api, events } = await client({}, 401);
  await assert.rejects(api.me(), error => error.status === 401); assert.deepEqual(events, ['bankwise:session-expired']);
});
test('403, 409 and 503 are explicit errors, never demo fallback', async () => {
  for (const status of [403,409,503]) { const { api } = await client({},status); await assert.rejects(api.getDocuments(), error => error.status === status); }
});
test('loan request matches FastAPI contract and validates response', async () => {
  const { api, calls } = await client({ monthly_payment:100,total_payment:1200,total_interest:0 });
  assert.equal((await api.calculatePersonalLoan({ amount:1200,rate:0,tenureMonths:12 })).monthlyEMI,100);
  assert.deepEqual(JSON.parse(calls[0].options.body),{principal:1200,annual_rate:0,months:12});
});
test('saved estimates submit inputs, not authoritative results', async () => {
  const { api,calls } = await client(); await api.saveSimulation('loan',{principal:1200,annual_rate:0,months:12});
  assert.deepEqual(Object.keys(JSON.parse(calls[0].options.body)), ['kind','inputs']);
});
test('multipart upload has no JSON content type', async () => {
  const { api,calls } = await client(); await api.uploadDocument(new Blob(['test']), 'Guide','staff');
  assert.equal(calls[0].url,'/api/documents'); assert.ok(calls[0].options.body instanceof FormData);
  assert.equal(calls[0].options.headers['Content-Type'],undefined);
});
test('document download uses authenticated blob request', async () => {
  const { request,calls } = await client(); const blob=await request('/api/documents/versions/id/download',{responseType:'blob'});
  assert.equal(blob.size,8); assert.equal(calls[0].options.credentials,'include');
});
test('conversation id is sent for subsequent chat turns', async () => {
  const { api,calls }=await client({answer:'No sources',citations:[]}); await api.askAssistant('Hello',[],false,'session');
  assert.equal(JSON.parse(calls[0].options.body).session_id,'session');
});

test('assistant availability uses the scoped status endpoint', async () => {
  const {api,calls}=await client({available_sources:0,retrieval_ready:false});
  assert.equal((await api.getAssistantStatus()).retrieval_ready,false);
  assert.equal(calls[0].url,'/api/chat/status');
});

test('general education is an explicit scope with provider consent', async () => {
  const {api,calls}=await client({answer:'General education',mode:'groq_general',citations:[]});
  await api.askAssistant('What is interest?',[],true,null,'general');
  const body=JSON.parse(calls[0].options.body);
  assert.equal(body.answer_scope,'general');assert.equal(body.share_with_provider,true);
});

test('assistant provider errors use safe codes and ignore arbitrary response text', async () => {
  const {api}=await client({detail:{code:'assistant_authentication_failed',message:'Do not expose provider detail'}},503);
  await assert.rejects(api.askAssistant('Question'), error=>error.code==='assistant_authentication_failed'&&error.message.includes('backend configuration')&&!error.message.includes('Do not expose'));
  const other=await client({detail:{code:'unexpected',message:'private internal error'}},503);
  await assert.rejects(other.api.askAssistant('Question'),error=>!error.message.includes('private'));
});
