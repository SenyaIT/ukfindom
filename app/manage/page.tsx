'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Check, FileText, LogOut, Pencil, Trash2, Upload, X } from 'lucide-react';

import { DisclosureAuditPanel } from '@/components/disclosure-audit-panel';
import { ExpandableText } from '@/components/expandable-text';

type Doc = { id: string; name: string; fileName: string; uploadedAt: string; size: number };

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export default function ManagePage() {
  const [auth, setAuth] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<'documents' | 'audit'>('documents');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [docs, setDocs] = useState<Doc[]>([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const response = await fetch('/api/documents', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      setDocs(await response.json());
    } catch { setError('Не удалось загрузить документы'); }
  };
  function unauthorized() {
    setAuth(false);
    setError('Сессия истекла. Войдите снова.');
  }
  async function signOut() {
    const res = await fetch('/api/login', { method: 'DELETE' });
    if (!res.ok) { alert('Не удалось выйти'); return; }
    setAuth(false); setDocs([]); setTab('documents');
  }

  useEffect(() => {
    fetch('/api/login', { cache: 'no-store' })
      .then(res => res.json()).then(data => setAuth(data.ok === true))
      .catch(() => setAuth(false)).finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (auth) load();
  }, [auth]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setError('');
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password }),
    });
    if (response.ok) {
      setPassword('');
      setAuth(true);
    } else {
      const data = await response.json().catch(() => ({}));
      setError(data.error || 'Неверный логин или пароль');
    }
  }

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    const form = new FormData();
    form.append('title', title);
    form.append('file', file);
    const response = await fetch('/api/documents', { method: 'POST', body: form });
    setBusy(false);
    if (response.status === 401) { unauthorized(); return; }
    if (response.status === 503) void load();
    if (response.ok) {
      setTitle('');
      setFile(null);
      (document.getElementById('doc-file') as HTMLInputElement).value = '';
      load();
    } else {
      const data = await response.json();
      alert(data.error || 'Ошибка загрузки');
    }
  }

  function beginEdit(doc: Doc) {
    setEditingId(doc.id);
    setEditTitle(doc.name);
    setEditDate(toDateTimeLocal(doc.uploadedAt));
  }

  async function saveEdit(id: string) {
    if (!editTitle.trim() || !editDate) return;
    setSaving(true);
    const response = await fetch('/api/documents', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: id, title: editTitle, uploadedAt: new Date(editDate).toISOString() }),
    });
    setSaving(false);
    if (response.status === 401) { unauthorized(); return; }
    if (response.status === 503) void load();
    if (response.ok) {
      setEditingId(null);
      load();
    } else {
      const data = await response.json().catch(() => ({}));
      alert(data.error || 'Не удалось сохранить изменения');
    }
  }

  async function remove(id: string) {
    if (!confirm('Удалить документ без возможности восстановления?')) return;
    const res = await fetch(`/api/documents?key=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.status === 401) { unauthorized(); return; }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Не удалось удалить документ');
    }
    void load();
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-slate-100 text-slate-500">Проверка входа…</main>;
  if (!auth) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 p-5">
        <form onSubmit={signIn} className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-[.2em] text-slate-400">Финдом</div>
          <h1 className="mt-3 text-3xl font-semibold">Управление</h1>
          <p className="mt-2 text-sm text-slate-500">Вход в административный раздел</p>
          <label className="mt-7 grid gap-2 text-sm font-medium">Логин<input value={login} onChange={(event) => setLogin(event.target.value)} className="rounded-xl border border-slate-300 px-4 py-3" /></label>
          <label className="mt-4 grid gap-2 text-sm font-medium">Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="rounded-xl border border-slate-300 px-4 py-3" /></label>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          <button className="mt-6 w-full rounded-xl bg-slate-950 py-3 text-sm font-semibold text-white">Войти</button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 px-4 py-5 sm:px-6 lg:px-8">
          <div><div className="text-xs uppercase tracking-[.18em] text-slate-400">Финдом</div><div className="text-xl font-semibold">Документы</div></div>
          <button onClick={signOut} className="flex items-center gap-2 text-sm"><LogOut size={17} />Выйти</button>
        </div>
      </header>
      <nav className="mx-auto flex w-full max-w-[1600px] flex-wrap gap-3 px-4 pt-6 sm:px-6 lg:px-8" aria-label="Разделы управления">
        <button onClick={() => setTab('documents')} aria-pressed={tab === 'documents'} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'documents' ? 'bg-slate-950 text-white' : 'bg-white text-slate-700'}`}>Документы</button>
        <button onClick={() => setTab('audit')} aria-pressed={tab === 'audit'} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'audit' ? 'bg-slate-950 text-white' : 'bg-white text-slate-700'}`}>Журнал событий</button>
      </nav>
      {tab === 'audit' ? <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8"><DisclosureAuditPanel onUnauthorized={unauthorized}/></div> : (
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-5 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:px-8">
        <form onSubmit={upload} className="h-fit min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-3"><Upload /><h2 className="text-lg font-semibold">Загрузить документ</h2></div>
          <label className="mt-6 grid gap-2 text-sm font-medium">Название<textarea required rows={2} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full min-w-0 resize-y rounded-xl border border-slate-300 px-4 py-3" /></label>
          <label className="mt-4 grid gap-2 text-sm font-medium">Файл<input id="doc-file" required type="file" accept=".pdf,.doc,.docx" onChange={(event) => setFile(event.target.files?.[0] || null)} className="w-full min-w-0 max-w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
          <button disabled={busy} className="mt-5 w-full rounded-xl bg-slate-950 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Загрузка...' : 'Опубликовать'}</button>
          <p className="mt-4 text-xs leading-5 text-slate-400">PDF, DOC, DOCX. Файл сохраняется в Yandex Object Storage; дату публикации можно изменить после загрузки.</p>
        </form>
        <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold">Опубликованные документы</h2>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {!docs.length ? <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-9 text-center text-sm text-slate-400">Документов пока нет</div> : (
            <div className="mt-5 divide-y divide-slate-200">
              {docs.map((doc) => (
                <div key={doc.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-2 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4">
                  <FileText className="mt-1 hidden shrink-0 text-slate-400 sm:block" />
                  {editingId === doc.id ? (
                    <div className="col-span-2 min-w-0 space-y-3">
                      <label className="grid gap-1 text-xs font-medium text-slate-500">Название<textarea rows={3} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="w-full min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" /></label>
                      <label className="grid gap-1 text-xs font-medium text-slate-500">Дата публикации<input type="datetime-local" value={editDate} onChange={(event) => setEditDate(event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" /></label>
                      <div className="flex flex-wrap gap-2">
                        <button disabled={saving} onClick={() => saveEdit(doc.id)} className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Check size={15} />Сохранить</button>
                        <button onClick={() => setEditingId(null)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"><X size={15} />Отмена</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0"><ExpandableText text={doc.name} className="font-medium"/><div className="mt-1 text-xs text-slate-400">{new Date(doc.uploadedAt).toLocaleString('ru-RU')} · {(doc.size / 1024 / 1024).toFixed(2)} MB</div></div>
                      <div className="flex shrink-0 items-center gap-1"><button onClick={() => beginEdit(doc)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Редактировать"><Pencil size={18} /></button>
                      <button onClick={() => remove(doc.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Удалить"><Trash2 size={18} /></button></div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      )}
    </main>
  );
}
