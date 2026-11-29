import { NextRequest, NextResponse } from 'next/server';
import {
  allowedDocument,
  deleteDocument,
  listDocuments,
  uploadDocument,
  updateDocument,
} from '@/lib/yandex-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function storageError(error: unknown) {
  console.error('Yandex Object Storage error:', error);
  return NextResponse.json(
    { error: 'Не удалось выполнить операцию с хранилищем. Проверьте настройки Yandex Cloud.' },
    { status: 500 },
  );
}

export async function GET() {
  try {
    return NextResponse.json(await listDocuments());
  } catch (error) {
    return storageError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const title = String(form.get('title') || '').trim();
    const file = form.get('file');

    if (!title || !(file instanceof File)) {
      return NextResponse.json({ error: 'Заполните название и выберите файл' }, { status: 400 });
    }
    if (!allowedDocument(file.name)) {
      return NextResponse.json({ error: 'Разрешены PDF, DOC и DOCX' }, { status: 400 });
    }

    const item = await uploadDocument(file, title);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return storageError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const key = String(body.key || '');
    const title = String(body.title || '').trim();
    const uploadedAt = String(body.uploadedAt || '');
    const date = new Date(uploadedAt);

    if (!key || !title || Number.isNaN(date.getTime())) {
      return NextResponse.json({ error: 'Укажите название и корректную дату' }, { status: 400 });
    }

    await updateDocument(key, title, date.toISOString());
    return NextResponse.json({ ok: true });
  } catch (error) {
    return storageError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const key = new URL(req.url).searchParams.get('key');
    if (!key) return NextResponse.json({ error: 'key required' }, { status: 400 });
    await deleteDocument(key);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return storageError(error);
  }
}
