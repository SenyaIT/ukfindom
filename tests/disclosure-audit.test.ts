import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { GetObjectCommand, ListObjectsV2Command, PutObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import ExcelJS from 'exceljs';
import { NextRequest } from 'next/server';
import { auditedMutation, AuditOperationUncertain, listAuditEvents, AUDIT_PREFIX } from '../lib/disclosure-audit';
import { auditWorkbook } from '../lib/disclosure-audit-excel';
import { createSession, isAdmin, isSameOrigin, SESSION_COOKIE, validSession } from '../lib/manage-auth';
import type { DocumentSnapshot } from '../lib/disclosure-audit-types';

const before: DocumentSnapshot = { id: 'documents/one.pdf', name: '=1+1 Документ', fileName: 'one.pdf', uploadedAt: '2026-12-01T00:00:00.000Z' };
const after = { ...before, name: 'Новое название', uploadedAt: '2026-12-02T00:00:00.000Z' };

function fakeStorage(fail?: 'started' | 'completed') {
  const objects = new Map<string, string>();
  let lists = 0;
  const client = {
    async send(command: PutObjectCommand | ListObjectsV2Command | GetObjectCommand) {
      if (command instanceof PutObjectCommand) {
        const key = command.input.Key!;
        if (fail && key.endsWith(fail + '.json')) throw new Error('Storage unavailable');
        objects.set(key, String(command.input.Body));
        return {};
      }
      if (command instanceof ListObjectsV2Command) {
        assert.equal(command.input.Prefix, AUDIT_PREFIX);
        lists++;
        const keys = [...objects.keys()].sort();
        const start = Number(command.input.ContinuationToken || 0);
        const next = start + 2;
        return { Contents: keys.slice(start, next).map(Key => ({ Key })), IsTruncated: next < keys.length, NextContinuationToken: next < keys.length ? String(next) : undefined };
      }
      if (command instanceof GetObjectCommand) {
        return { Body: { transformToString: async () => objects.get(command.input.Key!)! } };
      }
      throw new Error('Unexpected command');
    },
  } as unknown as S3Client;
  return { client, objects, lists: () => lists };
}

test('publication, edit and removal are distinct durable events; all pages are read', async () => {
  const { client, objects, lists } = fakeStorage();
  let changed = false;
  await auditedMutation(client, 'bucket', { action: 'published', before: null, after: before }, async () => {
    assert.equal(objects.size, 1); changed = true;
  });
  assert.equal(changed, true);
  await auditedMutation(client, 'bucket', { action: 'updated', before, after }, async () => {});
  await auditedMutation(client, 'bucket', { action: 'removed', before: after, after: null }, async () => {});
  const events = await listAuditEvents(client, 'bucket');
  assert.equal(events.length, 3);
  assert.equal(new Set(events.map(e => e.id)).size, 3);
  assert.ok(events.every(e => e.occurredAt !== null));
  assert.ok(lists() > 1);
  const edited = events.find(e => e.action === 'updated')!;
  assert.deepEqual(edited.before, before);
  assert.deepEqual(edited.after, after);
  assert.ok(objects.size === 6);

  const buffer = await auditWorkbook(events);
  const reopened = new ExcelJS.Workbook();
  await reopened.xlsx.load(buffer);
  const sheet = reopened.getWorksheet('Журнал раскрытия')!;
  assert.equal(sheet.rowCount, 4);
  const row = sheet.getRows(2, 3)!.find(r => r.getCell(3).value === 'Изменение')!;
  // Text starting with "=" must remain text, not a spreadsheet formula.
  assert.equal(row.getCell(5).value, before.name);
  assert.equal(row.getCell(6).value, after.name);
});

test('mutation is not executed if the initial journal write fails', async () => {
  const { client } = fakeStorage('started');
  let changed = false;
  await assert.rejects(auditedMutation(client, 'bucket', { action: 'published', before: null, after }, async () => { changed = true; }));
  assert.equal(changed, false);
});

test('failed mutation and failed completion preserve unconfirmed intent', async () => {
  const first = fakeStorage();
  await assert.rejects(auditedMutation(first.client, 'bucket', { action: 'removed', before, after: null }, async () => { throw new Error('Delete failed'); }), AuditOperationUncertain);
  assert.equal((await listAuditEvents(first.client, 'bucket'))[0].occurredAt, null);
  const second = fakeStorage('completed');
  await assert.rejects(auditedMutation(second.client, 'bucket', { action: 'updated', before, after }, async () => {}), AuditOperationUncertain);
  assert.equal((await listAuditEvents(second.client, 'bucket'))[0].occurredAt, null);
});

test('sessions are signed and unauthorized or cross-origin requests are rejected', () => {
  process.env.MANAGE_LOGIN = 'test';
  process.env.MANAGE_PASSWORD = 'test-only-secret';
  const token = createSession();
  assert.ok(validSession(token));
  assert.equal(validSession(token.slice(0, -1) + (token.endsWith('0') ? '1' : '0')), false);
  assert.equal(validSession('1'), false);
  const request = new NextRequest('https://example.test/api/documents', { headers: { cookie: SESSION_COOKIE + '=' + token, origin: 'https://example.test' } });
  assert.equal(isAdmin(request), true);
  assert.equal(isSameOrigin(request), true);
  assert.equal(isAdmin(new NextRequest('https://example.test/api/documents')), false);
  assert.equal(isSameOrigin(new NextRequest('https://example.test/api/documents', { headers: { origin: 'https://evil.test' } })), false);
  process.env.MANAGE_PASSWORD = 'changed';
  assert.equal(validSession(token), false);
});

test('admin requests behind a TLS-terminating proxy use browser fetch metadata', () => {
  const internal = 'http://internal-service:3000/api/login';
  const publicOrigin = 'https://ukfindom.example.test';
  const request = (headers: Record<string, string>) => new NextRequest(internal, { method: 'POST', headers });
  assert.equal(isSameOrigin(request({ origin: publicOrigin, 'sec-fetch-site': 'same-origin' })), true);
  assert.equal(isSameOrigin(request({ origin: publicOrigin, 'sec-fetch-site': 'cross-site' })), false);
  assert.equal(isSameOrigin(request({ origin: publicOrigin, 'sec-fetch-site': 'same-site' })), false);
  assert.equal(isSameOrigin(request({ origin: publicOrigin })), false);
  assert.equal(isSameOrigin(request({ origin: 'null', 'sec-fetch-site': 'same-origin' })), false);
  assert.equal(isSameOrigin(request({})), false);
  assert.equal(isSameOrigin(request({ origin: 'http://internal-service:3000' })), true);
  assert.equal(isSameOrigin(request({ origin: publicOrigin, 'x-forwarded-host': 'ukfindom.example.test', 'x-forwarded-proto': 'https' })), false);
});
