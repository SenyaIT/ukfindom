'use client';

import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { actionLabels, moscowTime, type AuditEvent } from '@/lib/disclosure-audit-types';

export function DisclosureAuditPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/disclosure-audit', { cache: 'no-store' });
      if (res.status === 401) { onUnauthorized(); return; }
      if (!res.ok) throw new Error('Не удалось загрузить журнал');
      setEvents(await res.json());
    } catch {
      setError('Не удалось загрузить журнал. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function download() {
    try {
      const res = await fetch('/api/disclosure-audit/export');
      if (res.status === 401) { onUnauthorized(); return; }
      if (!res.ok) throw new Error('Export failed');
      const url = URL.createObjectURL(await res.blob());
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = 'disclosure-audit.xlsx';
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('Не удалось выгрузить журнал.');
    }
  }

  const visible = events.filter(event => filter === 'all' || (filter === 'pending' ? !event.occurredAt : event.action === filter));
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Журнал событий раскрытия информации</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50"><RefreshCw size={16}/>Обновить</button>
          <button onClick={download} disabled={loading || !!error} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Download size={16}/>Выгрузить в Excel</button>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">Время событий — московское (UTC+3). В Excel выгружается весь журнал с временем UTC.</p>
      <label className="mt-4 inline-flex items-center gap-2 text-sm">Событие
        <select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-slate-300 p-2">
          <option value="all">Все события</option>
          <option value="published">Размещения</option><option value="updated">Изменения</option>
          <option value="removed">Прекращения доступа</option><option value="pending">Не подтверждены</option>
        </select>
      </label>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-5 text-sm text-slate-500">Загрузка журнала…</p> : !visible.length ? <p className="mt-5 text-sm text-slate-500">Нет событий по выбранному фильтру.</p> : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500"><tr>
              <th className="p-3">Дата и время</th><th className="p-3">Событие</th><th className="p-3">Документ</th><th className="p-3">Дата публикации</th><th className="p-3">Статус</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map(event => (
              <tr key={event.id} className="align-top">
                <td className="p-3 whitespace-nowrap">{moscowTime(event.occurredAt ?? event.startedAt)}{!event.occurredAt && <div className="text-xs text-slate-500">Начало операции</div>}</td>
                <td className="p-3">{actionLabels[event.action]}</td>
                <td className="p-3 break-words">
                  {event.before && event.after && event.before.name !== event.after.name ? <><div className="text-slate-500">{event.before.name}</div><div>→ {event.after.name}</div></> : (event.after ?? event.before)?.name}
                  <div className="mt-1 text-xs text-slate-500">{(event.after ?? event.before)?.fileName}</div>
                </td>
                <td className="p-3 whitespace-nowrap">
                  {event.before?.uploadedAt && event.after?.uploadedAt && event.before.uploadedAt !== event.after.uploadedAt ? <><div className="text-slate-500">{moscowTime(event.before.uploadedAt)}</div><div>→ {moscowTime(event.after.uploadedAt)}</div></> : (event.after ?? event.before)?.uploadedAt ? moscowTime((event.after ?? event.before)!.uploadedAt) : '—'}
                </td>
                <td className="p-3">{event.occurredAt ? <span className="text-green-700">Подтверждено</span> : <span className="text-amber-700">Требует проверки</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
