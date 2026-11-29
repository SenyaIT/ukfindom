import { NextRequest } from 'next/server';
import { downloadDocument } from '@/lib/yandex-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function contentDisposition(fileName: string) {
  const fallback = fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'document';
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export async function GET(req: NextRequest) {
  const key = new URL(req.url).searchParams.get('key');
  if (!key) return new Response('Missing key', { status: 400 });

  try {
    const file = await downloadDocument(key);
    const body = new Uint8Array(file.bytes.byteLength);
    body.set(file.bytes);

    return new Response(body, {
      headers: {
        'Content-Type': file.contentType,
        'Content-Disposition': contentDisposition(file.fileName),
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Yandex Object Storage download error:', error);
    return new Response('Не удалось скачать файл', { status: 500 });
  }
}
