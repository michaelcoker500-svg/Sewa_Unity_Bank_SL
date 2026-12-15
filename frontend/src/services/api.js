// FastAPI owns all data, credentials and private-file authorization.
const BASE_URL = ''; // Same-origin /api only; legacy frontend environment URLs are ignored.
export async function request(path, options = {}) {
  const { responseType = 'json', ...rest } = options;
  const form = typeof FormData !== 'undefined' && options.body instanceof FormData;
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...rest, credentials: 'include',
      signal: rest.signal || AbortSignal.timeout(30000),
      headers: { ...(form ? {} : { 'Content-Type': 'application/json' }), 'X-Requested-With': 'BankWise', ...rest.headers } });
  } catch (error) {
    throw new Error(rest.signal?.aborted ? 'Stopped waiting for the response. The server may still finish processing; check history before retrying.' : ['TimeoutError', 'AbortError'].includes(error.name) ? 'The request timed out. Please try again.' : 'Unable to connect to BankWise. Check that the local backend is running.');
  }
  if (!response.ok) {
    const loginRequest=path==='/api/auth/login';
    const messages = { 400: 'The request is invalid or unavailable.', 401: loginRequest ? 'Sign-in failed. This installation accepts active administrator accounts only.' : 'Your session expired. Please sign in again.', 403: 'You do not have permission for this operation.',
      404: 'The requested record is unavailable.', 409: 'The record changed or this action is not allowed. Reload and try again.',
      422: 'Please check the information entered.', 429: 'Too many requests. Please wait before retrying.',
      503: 'The service is unavailable. Please try again later.', 504: 'The assistant timed out. Please retry.' };
    const error = new Error(messages[response.status] || 'The operation could not be completed.');
    if((response.status===503||response.status===504)&&path==='/api/chat/ask'){
      const safe={assistant_authentication_failed:'The AI provider rejected its backend configuration. Contact the operator or use local sources.',assistant_not_configured:'External synthesis is not configured. Contact the operator or use local sources.',assistant_timeout:'The AI provider did not respond in time. Retry, or use local sources.',assistant_rate_limited:'The AI provider is busy. Please wait before retrying.',assistant_connection_error:'Unable to reach the AI provider. Retry, or use local sources.',assistant_model_unavailable:'The configured AI model is unavailable. Contact the operator.',assistant_invalid_response:'The AI provider returned an unusable response. Retry, or use local sources.',assistant_provider_error:'The AI provider is unavailable. Retry, or use local sources.'};
      try{const body=await response.json();if(safe[body?.detail?.code]){error.message=safe[body.detail.code];error.code=body.detail.code;}}catch{ /* Retain safe HTTP message. */ }
    }
    error.status = response.status;
    if (response.status === 401 && !loginRequest && typeof window !== 'undefined') window.dispatchEvent(new Event('bankwise:session-expired'));
    throw error;
  }
  try { return responseType === 'blob' ? await response.blob() : await response.json(); }
  catch { throw new Error('The service returned an invalid response.'); }
}
export const authenticatedRequest = request;
const get = path => request('/api' + path);
const send = (path, body, method = 'POST') => request('/api' + path, { method, body: JSON.stringify(body) });
const items = async path => {
  const result = await get(path);
  if (!Array.isArray(result?.items)) throw new Error('The service returned an invalid list.');
  return result.items;
};
export const api = {
  readAllNotifications: () => send('/notifications/read-all',{}),
  renameConversation: (id,title) => send('/conversations/'+encodeURIComponent(id),{title},'PATCH'),
  getHealth: () => get('/health'),
  me: () => get('/auth/me'),
  login: (email, password) => send('/auth/login', { email, password }),
  logout: () => send('/auth/logout', {}),
  refresh: () => send('/auth/refresh', {}),
  changePassword: (current_password, new_password) => send('/auth/password', { current_password, new_password }),
  getProfile: () => get('/profile'),
  updateProfile: values => send('/profile', values, 'PATCH'),
  getAccounts: () => items('/accounts'),
  getTransactions: () => items('/transactions'),
  simulateTransaction: (id, values) => send(`/accounts/${encodeURIComponent(id)}/transactions`, values),
  getNotifications: () => items('/notifications'),
  readNotification: id => send(`/notifications/${encodeURIComponent(id)}`, {}, 'PATCH'),
  getSupport: () => items('/support'),
  createSupport: values => send('/support', values),
  getReplies: id => items(`/support/${encodeURIComponent(id)}/replies`),
  reply: (id, body) => send(`/support/${encodeURIComponent(id)}/replies`, { body }),
  updateSupport: (id, status) => send(`/support/${encodeURIComponent(id)}`, { status }, 'PATCH'),
  getConversations: (offset=0) => items('/conversations?'+new URLSearchParams({offset,limit:30})),
  getConversation: id => get(`/conversations/${encodeURIComponent(id)}`),
  deleteConversation: id => request(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getProducts: () => get('/products'),
  getFees: () => get('/fees'),
  getSimulations: () => items('/simulations'),
  saveSimulation: (kind, inputs) => send('/simulations', { kind, inputs }),
  calculatePersonalLoan: async ({ amount, rate, tenureMonths }) => {
    const r = await send('/calculators/loan', { principal: amount, annual_rate: rate, months: tenureMonths });
    if (![r.monthly_payment, r.total_payment, r.total_interest].every(Number.isFinite)) throw new Error('Invalid calculation response.');
    return { monthlyEMI: r.monthly_payment, totalPayment: r.total_payment, totalInterest: r.total_interest,
      assumptions: r.assumptions, calculationVersion: r.calculation_version };
  },
  calculateSavings: async ({ initial, monthly, tenureYears, rate }) => {
    const r = await send('/calculators/savings', { initial_deposit: initial, monthly_contribution: monthly, annual_rate: rate, months: tenureYears * 12 });
    if (![r.final_balance, r.total_contributed, r.interest_earned].every(Number.isFinite) || !Array.isArray(r.projections)) throw new Error('Invalid calculation response.');
    return { finalBalance: r.final_balance, totalInvested: r.total_contributed, totalInterest: r.interest_earned,
      projections: r.projections, assumptions: r.assumptions, calculationVersion: r.calculation_version };
  },
  askAssistant: async (question, history = [], share_with_provider = false, session_id = null, answer_scope = 'documents', signal) => {
    const r = await request('/api/chat/ask', {method:'POST',body:JSON.stringify({ question, history, share_with_provider, session_id, answer_scope }),...(signal?{signal}:{})});
    if (typeof r.answer !== 'string' || !Array.isArray(r.citations)) throw new Error('Invalid assistant response.');
    if (r.suggested_questions !== undefined && (!Array.isArray(r.suggested_questions) || r.suggested_questions.some(item=>typeof item!=='string'))) throw new Error('Invalid assistant suggestions.');
    return r;
  },
  getDocuments: () => items('/documents'),
  getVersions: id => items(`/documents/${encodeURIComponent(id)}/versions`),
  uploadDocument: (file, title = '', classification = 'customer', document_id = '') => {
    const body = new FormData(); body.append('file', file); body.append('title', title);
    body.append('classification', classification); body.append('document_id', document_id);
    return request('/api/documents', { method: 'POST', body });
  },
  reviewDocument: (id, action, notes = '', expected_revision) => send(`/documents/versions/${encodeURIComponent(id)}/review`, { action, notes, ...(expected_revision ? {expected_revision} : {}) }),
  getDocumentUrl: async id => URL.createObjectURL(await request(`/api/documents/versions/${encodeURIComponent(id)}/download`, { responseType: 'blob' })),
  getUsers: () => items('/admin/users'),
  createUser: values => send('/admin/users', values),
  updateUser: (id, values) => send(`/admin/users/${encodeURIComponent(id)}`, values, 'PATCH'),
  removeUser: id => request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getAuditLogs: () => items('/admin/audit-logs'),
  getSecurityEvents: () => items('/admin/security-events'),
  getSystemSettings: () => get('/admin/settings'),
  saveSettings: values => send('/admin/settings', values, 'PUT'),
  getAdminDashboard: () => get('/admin/dashboard'),
  getStaffDashboard: () => get('/staff/dashboard'),
  getUnansweredQuestions: () => items('/staff/unanswered-questions'),
  getKnowledgeGaps: () => items('/staff/knowledge-gaps'),
  getAdminProducts: () => items('/admin/products'),
  getAdminFees: () => items('/admin/fees'),
  saveProduct: (values, id) => send('/admin/products' + (id ? '/' + encodeURIComponent(id) : ''), values, id ? 'PATCH' : 'POST'),
  saveFee: (values, id) => send('/admin/fees' + (id ? '/' + encodeURIComponent(id) : ''), values, id ? 'PATCH' : 'POST'),
  getPublicContent: () => items('/public/content'),
  getAdminContent: () => items('/admin/content'),
  saveContent: (values, id) => send('/admin/content' + (id ? '/' + encodeURIComponent(id) : ''), values, id ? 'PUT' : 'POST'),
  getPublicDocuments: () => items('/public/documents'),
  getPublicDocumentUrl: async id => URL.createObjectURL(await request(`/api/public/documents/versions/${encodeURIComponent(id)}/download`, { responseType: 'blob' })),
  updateDocument: (id, values) => send(`/documents/${encodeURIComponent(id)}`, values, 'PATCH'),
  getDocumentPermissions: id => items(`/documents/${encodeURIComponent(id)}/permissions`),
  getChunksPage: (id,offset=0) => get('/documents/versions/'+encodeURIComponent(id)+'/chunks?limit=25&offset='+offset),
  getChunks: id => items(`/documents/versions/${encodeURIComponent(id)}/chunks`),
  removeDocument: (id, confirmation) => send(`/documents/${encodeURIComponent(id)}`, { confirmation }, 'DELETE'),
  getAIQuestions: () => items('/admin/ai/questions'),
  reviewQuestion: (id, values) => send(`/admin/ai/questions/${encodeURIComponent(id)}`, values, 'PATCH'),
  feedback: values => send('/chat/feedback', values),
  findCustomers: query => items('/staff/customers?q=' + encodeURIComponent(query)),
  editUserProfile: (id, values) => send(`/admin/users/${encodeURIComponent(id)}/profile`, values, 'PATCH'),
  getAssistantStatus: () => get('/chat/status'),
  getContentHistory: id => items('/admin/content/'+encodeURIComponent(id)+'/history'),
  getDocumentAudit: id => items('/documents/'+encodeURIComponent(id)+'/audit'),
  getProductDetail: id => get('/products/'+encodeURIComponent(id)),
  catalogPublication: (kind,id,values) => send('/admin/'+kind+'/'+encodeURIComponent(id)+'/publication',values),
  getCatalogHistory: (kind,id) => items('/admin/'+kind+'/'+encodeURIComponent(id)+'/history'),
  submitContact: values => send('/public/contact',values),
  getContactMessages: query => get('/staff/contact-messages?'+new URLSearchParams(query||{})),
  updateContact: (id,values) => send('/staff/contact-messages/'+encodeURIComponent(id),values,'PATCH'),
  getContactResponses: id => get('/staff/contact-messages/'+encodeURIComponent(id)+'/responses'),
  addContactResponse: (id,values) => send('/staff/contact-messages/'+encodeURIComponent(id)+'/responses',values),
};
