'use client';

import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { ExpandableText } from '@/components/expandable-text';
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
    <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Журнал событий раскрытия информации</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50"><RefreshCw size={16}/>Обновить</button>
          <button onClick={download} disabled={loading || !!error} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Download size={16}/>Выгрузить в Excel</button>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">Время событий — московское (UTC+3). В Excel выгружается весь журнал с временем UTC.</p>
      <label className="mt-4 flex max-w-full flex-wrap items-center gap-2 text-sm">Событие
        <select value={filter} onChange={e => setFilter(e.target.value)} className="min-w-0 max-w-full rounded-lg border border-slate-300 p-2">
          <option value="all">Все события</option>
          <option value="published">Размещения</option><option value="updated">Изменения</option>
          <option value="removed">Прекращения доступа</option><option value="pending">Не подтверждены</option>
        </select>
      </label>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-5 text-sm text-slate-500">Загрузка журнала…</p> : !visible.length ? <p className="mt-5 text-sm text-slate-500">Нет событий по выбранному фильтру.</p> : (
        <div className="mt-5 min-w-0">
          <div aria-hidden="true" className="hidden gap-4 border-b border-slate-200 px-3 py-3 text-sm font-semibold text-slate-500 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,2.6fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
            <span>Дата и время</span><span>Событие</span><span>Документ</span><span>Дата публикации</span><span>Статус</span>
          </div>
          <ul className="m-0 list-none divide-y divide-slate-200 p-0">
            {visible.map(event => (
              <li key={event.id} className="min-w-0 py-4 lg:px-3">
                <dl className="m-0 grid min-w-0 grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,2.6fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-4">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <dt className="mb-1 text-xs font-semibold text-slate-500 lg:sr-only">Дата и время</dt>
                    <dd className="m-0">{moscowTime(event.occurredAt ?? event.startedAt)}{!event.occurredAt && <div className="text-xs text-slate-500">Начало операции</div>}</dd>
                  </div>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <dt className="mb-1 text-xs font-semibold text-slate-500 lg:sr-only">Событие</dt>
                    <dd className="m-0">{actionLabels[event.action]}</dd>
                  </div>
                  <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                    <dt className="mb-1 text-xs font-semibold text-slate-500 lg:sr-only">Документ</dt>
                    <dd className="m-0 space-y-1">
                      {event.before && event.after && event.before.name !== event.after.name
                        ? <><ExpandableText text={event.before.name} className="text-slate-500"/><ExpandableText text={'→ ' + event.after.name}/></>
                        : <ExpandableText text={(event.after ?? event.before)?.name ?? '—'}/>}
                      {(event.after ?? event.before)?.fileName && <ExpandableText text={(event.after ?? event.before)!.fileName} className="text-xs text-slate-500"/>}
                    </dd>
                  </div>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <dt className="mb-1 text-xs font-semibold text-slate-500 lg:sr-only">Дата публикации</dt>
                    <dd className="m-0">
                      {event.before?.uploadedAt && event.after?.uploadedAt && event.before.uploadedAt !== event.after.uploadedAt ? <><div className="text-slate-500">{moscowTime(event.before.uploadedAt)}</div><div>→ {moscowTime(event.after.uploadedAt)}</div></> : (event.after ?? event.before)?.uploadedAt ? moscowTime((event.after ?? event.before)!.uploadedAt) : '—'}
                    </dd>
                  </div>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <dt className="mb-1 text-xs font-semibold text-slate-500 lg:sr-only">Статус</dt>
                    <dd className="m-0">{event.occurredAt ? <span className="text-green-700">Подтверждено</span> : <span className="text-amber-700">Требует проверки</span>}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
