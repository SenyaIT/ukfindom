export type DocumentSnapshot = {
  id: string;
  name: string;
  fileName: string;
  uploadedAt: string;
};

export type AuditEvent = {
  id: string;
  action: 'published' | 'updated' | 'removed';
  startedAt: string;
  occurredAt: string | null;
  before: DocumentSnapshot | null;
  after: DocumentSnapshot | null;
};

export const actionLabels: Record<AuditEvent['action'], string> = {
  published: 'Размещение',
  updated: 'Изменение',
  removed: 'Прекращение доступа',
};

export function moscowTime(value: string) {
  return new Date(value).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
}
