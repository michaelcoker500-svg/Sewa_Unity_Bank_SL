import {
  BANKING_PRODUCTS,
  BANKING_FEES,
  UNANSWERED_QUESTIONS,
  KNOWLEDGE_GAPS,
  USERS_LIST,
  AUDIT_LOGS,
  SECURITY_EVENTS,
  SYSTEM_SETTINGS
} from './data';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    if (!res.ok) {
      throw new Error(`API error: ${res.status} ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.warn(`[BankWise API] Request to ${path} failed or offline. Falling back to client state:`, error.message);
    return null;
  }
}

export const api = {
  // Health
  getHealth: async () => {
    const data = await request('/api/health');
    if (!data) throw new Error('The API health endpoint is unavailable.');
    return data;
  },

  // AI Chat & Citations
  askAssistant: async (query) => {
    const res = await request('/api/chat/ask', {
      method: 'POST',
      body: JSON.stringify({ question: query }),
    });

    if (!res) {
      throw new Error('The banking assistant API is unavailable. No answer was generated.');
    }
    return res;
  },

  // Products
  getProducts: async () => {
    const data = await request('/api/products');
    return data || BANKING_PRODUCTS;
  },

  // Fees
  getFees: async () => {
    const data = await request('/api/fees');
    return data || BANKING_FEES;
  },

  // Loan Calculators
  calculatePersonalLoan: async ({ amount, rate, tenureMonths }) => {
    const res = await request('/api/calculate/personal-loan', {
      method: 'POST',
      body: JSON.stringify({ amount, rate, tenureMonths }),
    });

    if (res) return res;

    const r = (rate / 100) / 12;
    const n = tenureMonths;
    const emi = (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - amount;

    return {
      monthlyEMI: Math.round(emi * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalPayment: Math.round(totalPayment * 100) / 100,
      processingFee: Math.round(amount * 0.01 * 100) / 100,
    };
  },

  calculateSMELoan: async ({ amount, turnover, tenureMonths, rate }) => {
    const res = await request('/api/calculate/sme-loan', {
      method: 'POST',
      body: JSON.stringify({ amount, turnover, tenureMonths, rate }),
    });

    if (res) return res;

    const r = (rate / 100) / 12;
    const n = tenureMonths;
    const emi = (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const maxRecommendedLoan = turnover * 0.4;
    const stressRatio = ((emi * 12) / turnover) * 100;

    return {
      monthlyEMI: Math.round(emi * 100) / 100,
      totalInterest: Math.round((emi * n - amount) * 100) / 100,
      totalPayment: Math.round(emi * n * 100) / 100,
      debtServiceRatio: Math.round(stressRatio * 10) / 10,
      riskAssessment: stressRatio < 30 ? 'Low Risk' : stressRatio < 45 ? 'Moderate Risk' : 'High Risk',
      recommendedMaxLoan: Math.round(maxRecommendedLoan)
    };
  },

  calculateSavings: async ({ initial, monthly, tenureYears, rate }) => {
    const res = await request('/api/calculate/savings', {
      method: 'POST',
      body: JSON.stringify({ initial, monthly, tenureYears, rate }),
    });

    if (res) return res;

    const n = 12;
    const r = (rate / 100) / n;
    const totalMonths = tenureYears * 12;

    let balance = initial;
    let totalInvested = initial;

    const projections = [];

    for (let month = 1; month <= totalMonths; month++) {
      balance = (balance + monthly) * (1 + r);
      totalInvested += monthly;
      if (month % 12 === 0 || month === totalMonths) {
        projections.push({
          year: month / 12,
          balance: Math.round(balance),
          totalInvested: Math.round(totalInvested),
          interestEarned: Math.round(balance - totalInvested)
        });
      }
    }

    return {
      finalBalance: Math.round(balance),
      totalInvested: Math.round(totalInvested),
      totalInterest: Math.round(balance - totalInvested),
      projections
    };
  },

  // Staff Documents
  getDocuments: async () => {
    if (!isSupabaseConfigured()) throw new Error('Supabase Storage is not configured.');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error('Sign in with an authorised staff account to view private documents.');

    const { data, error } = await supabase.storage
      .from('bank-documents')
      .list('', { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) throw error;
    return (data || []).filter((item) => item.id).map((item) => ({
      name: item.name,
      size: item.metadata?.size || 0,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    }));
  },

  uploadDocument: async (file) => {
    if (!isSupabaseConfigured()) throw new Error('Supabase Storage is not configured.');
    if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
      throw new Error('Choose a PDF file.');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('The private storage bucket limit is 20 MB.');
    }
    if (await file.slice(0, 5).text() !== '%PDF-') {
      throw new Error('The selected file does not have a valid PDF signature.');
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error('Sign in with an authorised staff account to upload documents.');

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${crypto.randomUUID()}-${safeName}`;
    const { data, error } = await supabase.storage
      .from('bank-documents')
      .upload(path, file, {
        contentType: 'application/pdf',
        upsert: false,
      });
    if (error) throw error;
    return data;
  },

  getDocumentUrl: async (path) => {
    if (!isSupabaseConfigured()) throw new Error('Supabase Storage is not configured.');
    const { data, error } = await supabase.storage
      .from('bank-documents')
      .createSignedUrl(path, 60);
    if (error) throw error;
    return data.signedUrl;
  },

  // Unanswered Questions & Knowledge Gaps
  getUnansweredQuestions: async () => {
    const data = await request('/api/staff/unanswered-questions');
    return data || UNANSWERED_QUESTIONS;
  },

  getKnowledgeGaps: async () => {
    const data = await request('/api/staff/knowledge-gaps');
    return data || KNOWLEDGE_GAPS;
  },

  // Admin Management
  getUsers: async () => {
    const data = await request('/api/admin/users');
    return data || USERS_LIST;
  },

  getAuditLogs: async () => {
    const data = await request('/api/admin/audit-logs');
    return data || AUDIT_LOGS;
  },

  getSecurityEvents: async () => {
    const data = await request('/api/admin/security-events');
    return data || SECURITY_EVENTS;
  },

  getSystemSettings: async () => {
    const data = await request('/api/admin/settings');
    return data || SYSTEM_SETTINGS;
  }
};
