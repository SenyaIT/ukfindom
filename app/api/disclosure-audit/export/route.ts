import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/manage-auth';
import { getDisclosureAudit } from '@/lib/yandex-storage';
import { auditWorkbook } from '@/lib/disclosure-audit-excel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Войдите в административный раздел' }, { status: 401 });
  try {
    const buffer = await auditWorkbook(await getDisclosureAudit());
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="disclosure-audit-' + new Date().toISOString().slice(0, 10) + '.xlsx"',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Disclosure audit export failed:', error);
    return NextResponse.json({ error: 'Не удалось выгрузить журнал' }, { status: 500 });
  }
}
