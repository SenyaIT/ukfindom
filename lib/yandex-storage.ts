import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import path from 'path';

export type StoredDocument = {
  id: string;
  name: string;
  fileName: string;
  uploadedAt: string;
  size: number;
};

const PREFIX = 'documents/';

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function storageConfig() {
  return {
    endpoint: requiredEnv('YC_S3_ENDPOINT'),
    region: requiredEnv('YC_S3_REGION'),
    bucket: requiredEnv('YC_S3_BUCKET'),
    accessKeyId: requiredEnv('YC_S3_ACCESS_KEY'),
    secretAccessKey: requiredEnv('YC_S3_SECRET_KEY'),
  };
}

let client: S3Client | null = null;

export function getStorageClient() {
  if (!client) {
    const config = storageConfig();
    client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }
  return client;
}

function bucket() {
  return storageConfig().bucket;
}

function encodeMetadata(value: string) {
  return encodeURIComponent(value);
}

function decodeMetadata(value: string | undefined, fallback = '') {
  if (!value) return fallback;
  try {
    return decodeURIComponent(value);
  } catch {
    return fallback || value;
  }
}

function safeObjectName(name: string) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, ext).replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return `${base}${ext}`;
}

export function allowedDocument(fileName: string) {
  return ['.pdf', '.doc', '.docx'].includes(path.extname(fileName).toLowerCase());
}

export async function listDocuments(): Promise<StoredDocument[]> {
  const s3 = getStorageClient();
  const result = await s3.send(
    new ListObjectsV2Command({
      Bucket: bucket(),
      Prefix: PREFIX,
    }),
  );

  const objects = (result.Contents ?? [])
    .filter((object) => object.Key && object.Key !== PREFIX)
    .sort((a, b) => (b.LastModified?.getTime() ?? 0) - (a.LastModified?.getTime() ?? 0));

  const documents = await Promise.all(
    objects.map(async (object) => {
      const key = object.Key!;
      const fallbackName = key.split('/').pop() || 'document';
      let title = '';
      let originalName = '';
      try {
        const head = await s3.send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
        title = decodeMetadata(head.Metadata?.title);
        originalName = decodeMetadata(head.Metadata?.['original-name']);
        const publishedAt = decodeMetadata(head.Metadata?.['published-at']);
        return {
          id: key,
          name: title || originalName || fallbackName,
          fileName: originalName || fallbackName,
          uploadedAt: publishedAt || (object.LastModified ?? new Date()).toISOString(),
          size: object.Size ?? 0,
        };
      } catch {
        // Listing should still work even if one object's metadata cannot be read.
      }
      return {
        id: key,
        name: title || originalName || fallbackName,
        fileName: originalName || fallbackName,
        uploadedAt: (object.LastModified ?? new Date()).toISOString(),
        size: object.Size ?? 0,
      };
    }),
  );

  return documents;
}

export async function uploadDocument(file: File, title: string): Promise<StoredDocument> {
  const s3 = getStorageClient();
  const originalName = file.name;
  const objectName = `${Date.now()}-${crypto.randomUUID()}-${safeObjectName(originalName)}`;
  const key = `${PREFIX}${objectName}`;
  const body = Buffer.from(await file.arrayBuffer());

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: body,
      ContentType: file.type || 'application/octet-stream',
      Metadata: {
        title: encodeMetadata(title),
        'original-name': encodeMetadata(originalName),
        'published-at': new Date().toISOString(),
      },
    }),
  );

  return {
    id: key,
    name: title,
    fileName: originalName,
    uploadedAt: new Date().toISOString(),
    size: body.byteLength,
  };
}

export async function updateDocument(key: string, title: string, uploadedAt: string) {
  if (!key.startsWith(PREFIX)) throw new Error('Invalid object key');

  const s3 = getStorageClient();
  const current = await s3.send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
  const metadata = current.Metadata ?? {};

  await s3.send(
    new CopyObjectCommand({
      Bucket: bucket(),
      Key: key,
      CopySource: `${bucket()}/${key.split('/').map(encodeURIComponent).join('/')}`,
      MetadataDirective: 'REPLACE',
      ContentType: current.ContentType,
      Metadata: {
        ...metadata,
        title: encodeMetadata(title),
        'published-at': uploadedAt,
      },
    }),
  );
}

export async function deleteDocument(key: string) {
  if (!key.startsWith(PREFIX)) throw new Error('Invalid object key');
  await getStorageClient().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

export async function downloadDocument(key: string) {
  if (!key.startsWith(PREFIX)) throw new Error('Invalid object key');
  const result = await getStorageClient().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if (!result.Body) throw new Error('File body is empty');

  const bytes = await result.Body.transformToByteArray();
  const originalName = decodeMetadata(result.Metadata?.['original-name'], key.split('/').pop() || 'document');

  return {
    bytes,
    fileName: originalName,
    contentType: result.ContentType || 'application/octet-stream',
  };
}
