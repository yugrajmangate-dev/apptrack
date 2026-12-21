// API tests against a throwaway in-memory MongoDB, so they never touch real data.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Application } from '../src/models/Application.js';

let mongo;
const app = createApp();
const api = () => request(app);

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(() => Application.deleteMany({}));

const valid = { company: 'Frigga Cloud', role: 'Software Developer Intern', link: 'https://frigga.cloud/careers', status: 'Applied' };

test('creates an application and records its first status', async () => {
  const res = await api().post('/api/applications').send(valid).expect(201);
  assert.equal(res.body.company, 'Frigga Cloud');
  assert.equal(res.body.history.length, 1);
  assert.equal(res.body.history[0].status, 'Applied');
});

test('rejects missing fields, a bad link and an unknown status with field messages', async () => {
  const res = await api().post('/api/applications').send({ link: 'frigga.cloud', status: 'Ghosted' }).expect(400);
  assert.deepEqual(Object.keys(res.body.fields).sort(), ['company', 'link', 'role', 'status']);
  assert.equal(res.body.fields.link, 'Link must start with http:// or https://');
});

test('rejects a deadline before the applied date', async () => {
  const res = await api()
    .post('/api/applications')
    .send({ ...valid, appliedOn: '2026-12-17', deadline: '2026-12-10' })
    .expect(400);
  assert.equal(res.body.fields.deadline, 'Deadline cannot be before the applied date');
});

test('saves, changes and clears the follow-up date', async () => {
  const { body: created } = await api()
    .post('/api/applications')
    .send({ ...valid, followUpOn: '2027-01-10' })
    .expect(201);
  const url = `/api/applications/${created._id}`;
  // Read back with GET each time, so the test checks what was stored and not just the reply.
  const stored = async () => (await api().get(url).expect(200)).body.followUpOn;
  assert.equal(await stored(), '2027-01-10T00:00:00.000Z');

  await api().patch(url).send({ followUpOn: '2027-01-17' }).expect(200);
  assert.equal(await stored(), '2027-01-17T00:00:00.000Z');

  await api().patch(url).send({ followUpOn: null }).expect(200);
  assert.equal(await stored(), null);
});

test('ignores fields the client may not set', async () => {
  const res = await api()
    .post('/api/applications')
    .send({ ...valid, history: [{ status: 'Offer' }], createdAt: '2000-01-01' })
    .expect(201);
  assert.equal(res.body.history.length, 1);
  assert.notEqual(new Date(res.body.createdAt).getFullYear(), 2000);
});

test('updating the status adds to the history; other edits do not', async () => {
  const { body: created } = await api().post('/api/applications').send(valid);
  await api().patch(`/api/applications/${created._id}`).send({ notes: 'Assessment received' }).expect(200);
  const res = await api().patch(`/api/applications/${created._id}`).send({ status: 'Interview' }).expect(200);
  assert.deepEqual(res.body.history.map((h) => h.status), ['Applied', 'Interview']);
  assert.equal(res.body.notes, 'Assessment received');
});

test('an invalid update is rejected and nothing is saved', async () => {
  const { body: created } = await api().post('/api/applications').send(valid);
  await api().patch(`/api/applications/${created._id}`).send({ company: '', status: 'Offer' }).expect(400);
  const { body } = await api().get(`/api/applications/${created._id}`).expect(200);
  assert.equal(body.company, 'Frigga Cloud');
  assert.equal(body.status, 'Applied');
});

test('lists with status filter, search and deadline sort', async () => {
  await api().post('/api/applications').send({ ...valid, company: 'Alpha', deadline: '2027-01-20' });
  await api().post('/api/applications').send({ ...valid, company: 'Beta', role: 'Backend Intern', deadline: '2027-01-05' });
  await api().post('/api/applications').send({ ...valid, company: 'Gamma', status: 'Rejected' });

  const all = await api().get('/api/applications').expect(200);
  assert.deepEqual(all.body.map((a) => a.company).slice(0, 2), ['Beta', 'Alpha']);

  const applied = await api().get('/api/applications?status=Applied').expect(200);
  assert.equal(applied.body.length, 2);

  const search = await api().get('/api/applications?q=backend').expect(200);
  assert.deepEqual(search.body.map((a) => a.company), ['Beta']);

  await api().get('/api/applications?status=Ghosted').expect(400);
  await api().get('/api/applications?sort=random').expect(400);
});

test('search treats special characters as plain text', async () => {
  await api().post('/api/applications').send({ ...valid, company: 'C++ Labs' });
  const res = await api().get('/api/applications?q=c%2B%2B').expect(200);
  assert.equal(res.body.length, 1);
});

test('bad ids give 400, missing records give 404, unknown routes give 404', async () => {
  await api().get('/api/applications/not-an-id').expect(400);
  const missing = new mongoose.Types.ObjectId();
  await api().get(`/api/applications/${missing}`).expect(404);
  await api().patch(`/api/applications/${missing}`).send({ notes: 'x' }).expect(404);
  await api().delete(`/api/applications/${missing}`).expect(404);
  const res = await api().get('/api/nothing').expect(404);
  assert.match(res.body.error, /No route/);
});

test('malformed JSON gets a clear 400', async () => {
  const res = await api().post('/api/applications').set('Content-Type', 'application/json').send('{"company":').expect(400);
  assert.equal(res.body.error, 'Request body is not valid JSON');
});

test('deletes an application', async () => {
  const { body: created } = await api().post('/api/applications').send(valid);
  await api().delete(`/api/applications/${created._id}`).expect(204);
  await api().get(`/api/applications/${created._id}`).expect(404);
});

test('summary counts by status and lists open applications due within 7 days', async () => {
  const soon = new Date(Date.now() + 2 * 86400000).toISOString();
  const later = new Date(Date.now() + 30 * 86400000).toISOString();
  await api().post('/api/applications').send({ ...valid, company: 'Soon', status: 'Saved', deadline: soon });
  await api().post('/api/applications').send({ ...valid, company: 'Later', deadline: later });
  await api().post('/api/applications').send({ ...valid, company: 'Done', status: 'Rejected', deadline: soon });

  const res = await api().get('/api/applications/summary').expect(200);
  assert.equal(res.body.total, 3);
  assert.deepEqual(res.body.counts, { Saved: 1, Applied: 1, Interview: 0, Offer: 0, Rejected: 1 });
  assert.deepEqual(res.body.dueSoon.map((a) => a.company), ['Soon']);
});

test('health reports the database state', async () => {
  const res = await api().get('/api/health').expect(200);
  assert.deepEqual(res.body, { ok: true, db: 'connected' });
});
