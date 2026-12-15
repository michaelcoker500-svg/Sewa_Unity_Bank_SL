import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../frontend/src/services/api.js', import.meta.url), 'utf8');
async function client(reply = { items: [] }, status = 200) {
  const calls = []; const events = [];
  const context = vm.createContext({ AbortSignal, FormData, Event, URL, URLSearchParams,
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
test('public registration endpoints are not exposed by the administrator client', async () => {
  const { api } = await client(); assert.equal(api.register,undefined);assert.equal(api.registerStaff,undefined);
});
test('administrator creates only administrator accounts', async () => {
  const {api,calls}=await client({role:'admin'});await api.createUser({name:'Synthetic',email:'admin@test.invalid',password:'synthetic-password'});
  assert.equal(calls[0].url,'/api/admin/users');assert.deepEqual(JSON.parse(calls[0].options.body),{name:'Synthetic',email:'admin@test.invalid',password:'synthetic-password'});
});
test('401 clears frontend session and preserves status', async () => {
  const { api, events } = await client({}, 401);
  await assert.rejects(api.me(), error => error.status === 401); assert.deepEqual(events, ['bankwise:session-expired']);
});
test('failed administrator login is not mislabeled as an expired session', async () => {
  const {api,events}=await client({},401);
  await assert.rejects(api.login('inactive@test.invalid','synthetic-password'),error=>error.status===401&&error.message.includes('active administrator'));
  assert.deepEqual(events,[]);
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
test('assistant suggestions remain a separate validated response field', async () => {
  const {api,calls}=await client({answer:'Two sentence answer.',citations:[],suggested_questions:['Which minimum applies?']});
  const result=await api.askAssistant('Question');
  assert.deepEqual(result.suggested_questions,['Which minimum applies?']);
  assert.equal(result.answer.includes('Which minimum applies?'),false);
  assert.equal(calls[0].url,'/api/chat/ask');
});
test('malformed assistant suggestions are rejected', async () => {
  const {api}=await client({answer:'Answer',citations:[],suggested_questions:[42]});
  await assert.rejects(api.askAssistant('Question'),/Invalid assistant suggestions/);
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

test('account removal uses an authenticated same-origin request', async () => {
  const {api,calls}=await client();await api.removeUser('synthetic-id');
  assert.equal(calls[0].url,'/api/admin/users/synthetic-id');assert.equal(calls[0].options.method,'DELETE');assert.equal(calls[0].options.credentials,'include');
});

test('public contact and explicit catalog publication use the backend contracts', async () => {
  const {api,calls}=await client({id:'synthetic'});
  await api.submitContact({name:'Synthetic',email:'sender@new.test',subject:'Help',message:'Test'});
  assert.equal(calls[0].url,'/api/public/contact');
  await api.catalogPublication('products','synthetic',{action:'publish',expected_revision:2,notes:'Verified fixture'});
  assert.equal(calls[1].url,'/api/admin/products/synthetic/publication');
  assert.equal(JSON.parse(calls[1].options.body).expected_revision,2);
});

test('assistant provider errors use safe codes and ignore arbitrary response text', async () => {
  const {api}=await client({detail:{code:'assistant_authentication_failed',message:'Do not expose provider detail'}},503);
  await assert.rejects(api.askAssistant('Question'), error=>error.code==='assistant_authentication_failed'&&error.message.includes('backend configuration')&&!error.message.includes('Do not expose'));
  const other=await client({detail:{code:'unexpected',message:'private internal error'}},503);
  await assert.rejects(other.api.askAssistant('Question'),error=>!error.message.includes('private'));
});


test('restored client has no learning/search methods and preserves owner history controls', async () => {
  const {api,calls}=await client({items:[]});
  assert.equal(api.getLessons,undefined);assert.equal(api.search,undefined);
  await api.renameConversation('owned','New title');await api.getConversations(30);
  assert.equal(calls[0].options.method,'PATCH');assert.match(calls[1].url,/offset=30&limit=30/);
});
test('assistant cancellation signal reaches fetch without changing the request contract', async () => {
  const {api,calls}=await client({answer:'Answer',citations:[]});const controller=new AbortController();
  await api.askAssistant('Question',[],false,null,'documents',controller.signal);assert.equal(calls[0].options.signal,controller.signal);
});
