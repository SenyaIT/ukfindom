import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/manage-auth';
import { getDisclosureAudit } from '@/lib/yandex-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Войдите в административный раздел' }, { status: 401 });
  try {
    return NextResponse.json(await getDisclosureAudit(), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Disclosure audit read failed:', error);
    return NextResponse.json({ error: 'Не удалось загрузить журнал' }, { status: 500 });
  }
}
