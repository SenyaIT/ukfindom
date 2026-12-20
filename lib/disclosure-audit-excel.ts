import ExcelJS from 'exceljs';
import { actionLabels, type AuditEvent } from './disclosure-audit-types';

export async function auditWorkbook(events: AuditEvent[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Журнал раскрытия', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = [
    { header: 'Дата и время события (UTC)', width: 29 },
    { header: 'Дата и время начала (UTC)', width: 29 },
    { header: 'Событие', width: 26 },
    { header: 'Статус', width: 24 },
    { header: 'Название до', width: 45 },
    { header: 'Название после', width: 45 },
    { header: 'Дата публикации до (UTC)', width: 29 },
    { header: 'Дата публикации после (UTC)', width: 29 },
    { header: 'Исходный файл', width: 38 },
    { header: 'ID документа', width: 62 },
    { header: 'ID события', width: 65 },
  ];
  for (const event of events) {
    sheet.addRow([
      event.occurredAt ?? '', event.startedAt, actionLabels[event.action],
      event.occurredAt ? 'Подтверждено' : 'Не подтверждено',
      event.before?.name ?? '', event.after?.name ?? '',
      event.before?.uploadedAt ?? '', event.after?.uploadedAt ?? '',
      event.after?.fileName ?? event.before?.fileName ?? '',
      event.after?.id ?? event.before?.id ?? '', event.id,
    ]);
  }
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = { from: 'A1', to: 'K1' };
  return workbook.xlsx.writeBuffer();
}
