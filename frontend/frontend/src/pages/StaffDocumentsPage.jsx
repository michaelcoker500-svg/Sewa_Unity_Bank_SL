import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileText, RefreshCw, Search, Upload } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export const StaffDocumentsPage = () => {
  const { role } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef(null);

  const refreshDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDocuments(await api.getDocuments());
    } catch (requestError) {
      setError(requestError.message || 'Could not load private storage contents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.getDocuments().then((items) => {
      if (active) setDocuments(items);
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Could not load private storage contents.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredDocuments = useMemo(
    () => documents.filter((document) => document.name.toLowerCase().includes(search.toLowerCase())),
    [documents, search],
  );

  const handleUpload = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!file) {
      setError('Select a PDF file to upload.');
      return;
    }
    if (!['staff', 'admin'].includes(role)) {
      setError('A verified staff or administrator role is required.');
      return;
    }

    setUploading(true);
    try {
      await api.uploadDocument(file);
      setNotice('Uploaded to the private bucket. Metadata registration, PDF extraction, review, and indexing are not yet implemented.');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await refreshDocuments();
    } catch (uploadError) {
      setError(uploadError.message || 'Upload failed. Check your staff access and try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleOpen = async (documentPath) => {
    setError('');
    try {
      const signedUrl = await api.getDocumentUrl(documentPath);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (openError) {
      setError(openError.message || 'Could not create a temporary private document link.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-white sm:p-8">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
          <AlertTriangle className="h-4 w-4" />
          Storage only — no document processing
        </div>
        <h1 className="text-2xl font-black sm:text-3xl">Private Document Storage</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Files use the existing private Supabase bucket. Storage access is enforced by Supabase policies for staff and administrators.
          Uploads are not yet registered in the document tables, extracted, reviewed, or made searchable by the assistant.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleUpload} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="bank-pdf" className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-100">
              PDF document (maximum 20 MB)
            </label>
            <input
              id="bank-pdf"
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 dark:text-slate-300"
            />
          </div>
          <button
            type="submit"
            disabled={uploading || !file || !['staff', 'admin'].includes(role)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading…' : 'Upload to private bucket'}
          </button>
        </form>

        {file && (
          <p className="mt-3 text-xs text-slate-500">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
            {file.size > MAX_FILE_SIZE ? ' · exceeds 20 MB storage limit' : ''}
          </p>
        )}
        {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Stored files</h2>
            <p className="text-xs text-slate-500">Files shown here are actual objects listed from the private bucket.</p>
          </div>
          <div className="flex gap-2">
            <label className="relative">
              <span className="sr-only">Search stored files</span>
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search files"
                className="rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            <button
              type="button"
              onClick={() => void refreshDocuments()}
              disabled={loading}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Refresh stored files"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading private bucket contents…</p>
        ) : filteredDocuments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            {documents.length === 0 ? 'No PDF objects are stored in the private bucket.' : 'No files match your search.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-3">Stored file</th>
                  <th className="px-5 py-3">Size</th>
                  <th className="px-5 py-3">Indexing status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDocuments.map((document) => (
                  <tr key={document.name}>
                    <td className="px-5 py-4 font-medium text-slate-800 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2"><FileText className="h-4 w-4 text-emerald-600" />{document.name}</span>
                    </td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{(document.size / (1024 * 1024)).toFixed(2)} MB</td>
                    <td className="px-5 py-4 text-amber-700 dark:text-amber-300">Not extracted or indexed</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleOpen(document.name)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Open securely
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
