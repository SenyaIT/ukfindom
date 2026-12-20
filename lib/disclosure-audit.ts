import { randomUUID } from 'node:crypto';
import { GetObjectCommand, ListObjectsV2Command, PutObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import type { AuditEvent } from './disclosure-audit-types';

export const AUDIT_PREFIX = 'disclosure-audit/v1/';

export class AuditOperationUncertain extends Error {
  constructor(public readonly eventId: string, cause: unknown) {
    super('Document operation or audit completion could not be confirmed', { cause });
  }
}

type EventInput = Pick<AuditEvent, 'action' | 'before' | 'after'>;

async function writeEvent(s3: S3Client, bucket: string, event: AuditEvent, phase: 'started' | 'completed') {
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: AUDIT_PREFIX + event.id + '/' + phase + '.json',
    Body: JSON.stringify(event),
    ContentType: 'application/json',
  }));
}

// Persist the intent before touching the document. Separate immutable objects
// prevent concurrent events from overwriting each other. Unconfirmed outcomes
// remain visible for investigation rather than being reported as successful.
export async function auditedMutation<T>(
  s3: S3Client, bucket: string, input: EventInput, mutate: () => Promise<T>,
): Promise<T> {
  const startedAt = new Date().toISOString();
  const event: AuditEvent = {
    ...input, id: startedAt + '-' + randomUUID(), startedAt, occurredAt: null,
  };
  await writeEvent(s3, bucket, event, 'started');
  try {
    const result = await mutate();
    await writeEvent(s3, bucket, { ...event, occurredAt: new Date().toISOString() }, 'completed');
    return result;
  } catch (error) {
    throw new AuditOperationUncertain(event.id, error);
  }
}

export async function listAuditEvents(s3: S3Client, bucket: string): Promise<AuditEvent[]> {
  const selected = new Map<string, string>();
  let continuation: string | undefined;
  do {
    const page = await s3.send(new ListObjectsV2Command({
      Bucket: bucket, Prefix: AUDIT_PREFIX, ContinuationToken: continuation,
    }));
    for (const object of page.Contents ?? []) {
      const key = object.Key;
      if (!key) continue;
      const match = key.slice(AUDIT_PREFIX.length).match(/^([^/]+)\/(started|completed)\.json$/);
      if (!match) continue;
      if (match[2] === 'completed' || !selected.has(match[1])) selected.set(match[1], key);
    }
    continuation = page.IsTruncated ? page.NextContinuationToken : undefined;
    if (page.IsTruncated && !continuation) throw new Error('Incomplete audit listing');
  } while (continuation);

  const keys = [...selected.values()];
  const events: AuditEvent[] = [];
  // Limit concurrent S3 requests, including when exporting multiple years.
  for (let i = 0; i < keys.length; i += 20) {
    const batch = await Promise.all(keys.slice(i, i + 20).map(async (key) => {
      const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!result.Body) throw new Error('Missing audit record');
      return JSON.parse(await result.Body.transformToString()) as AuditEvent;
    }));
    events.push(...batch);
  }
  return events.sort((a, b) => (b.occurredAt ?? b.startedAt).localeCompare(a.occurredAt ?? a.startedAt) || b.id.localeCompare(a.id));
}
