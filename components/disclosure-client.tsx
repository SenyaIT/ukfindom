'use client';

import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';

type Doc = {
  id: string;
  name: string;
  fileName: string;
  uploadedAt: string;
  size: number;
};

export function DisclosureClient() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/documents')
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load documents');
        return response.json();
      })
      .then((data) => setDocs(Array.isArray(data) ? data : []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
        Загрузка документов…
      </div>
    );
  }

  if (!docs.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
        Документы пока не опубликованы.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      {docs.map((doc) => (
        <div
          key={doc.id}
          className="flex flex-col gap-4 border-b border-slate-200 p-5 last:border-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <div className="font-medium">{doc.name}</div>
            <div className="mt-1 text-xs text-slate-400">
              Опубликовано: {new Date(doc.uploadedAt).toLocaleDateString('ru-RU')}
            </div>
          </div>
          <a
            href={`/api/documents/download?key=${encodeURIComponent(doc.id)}`}
            className="inline-flex items-center gap-2 text-sm font-semibold"
          >
            <Download size={17}/>Скачать
          </a>
        </div>
      ))}
    </div>
  );
}
