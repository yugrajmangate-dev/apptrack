// Business rules for applications. Controllers call these; only this file talks to the model.
import mongoose from 'mongoose';
import { Application, STATUSES } from '../models/Application.js';
import { HttpError } from '../middleware/errors.js';

const EDITABLE = ['company', 'role', 'link', 'status', 'appliedOn', 'deadline', 'followUpOn', 'notes'];
// MongoDB puts empty (null) deadlines first when sorting ascending; `noDeadline` pushes them to the end.
const SORTS = { deadline: { noDeadline: 1, deadline: 1, createdAt: -1 }, newest: { createdAt: -1 }, company: { company: 1 } };

/** Keeps only the fields a client may set, so _id, history and timestamps cannot be overwritten. */
function pickEditable(body) {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
}

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid application id');
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function list({ status, q, sort = 'deadline' } = {}) {
  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) throw new HttpError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    filter.status = status;
  }
  if (q !== undefined && typeof q !== 'string') throw new HttpError(400, 'Search must be a single value');
  if (q && q.trim()) {
    const re = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ company: re }, { role: re }];
  }
  const order = SORTS[sort];
  if (!order) throw new HttpError(400, `Sort must be one of: ${Object.keys(SORTS).join(', ')}`);
  return Application.aggregate([
    { $match: filter },
    { $addFields: { noDeadline: { $cond: [{ $ifNull: ['$deadline', false] }, 0, 1] } } },
    { $sort: order },
    { $project: { noDeadline: 0 } },
  ]);
}

export async function get(id) {
  assertId(id);
  const app = await Application.findById(id).lean();
  if (!app) throw new HttpError(404, 'Application not found');
  return app;
}

export async function create(body) {
  const data = pickEditable(body);
  const app = new Application(data);
  await app.save();
  return app.toObject();
}

export async function update(id, body) {
  assertId(id);
  const app = await Application.findById(id);
  if (!app) throw new HttpError(404, 'Application not found');
  app.set(pickEditable(body));
  await app.save(); // validates (including the date check), then records a status change
  return app.toObject();
}

export async function remove(id) {
  assertId(id);
  const result = await Application.findByIdAndDelete(id);
  if (!result) throw new HttpError(404, 'Application not found');
}

/** Counts per status and the applications whose deadline falls within the next `days` days. */
export async function summary({ days = 7, now = new Date() } = {}) {
  const grouped = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const g of grouped) counts[g._id] = g.count;
  const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const dueSoon = await Application.find({
    deadline: { $gte: now, $lte: until },
    status: { $in: ['Saved', 'Applied'] },
  })
    .sort({ deadline: 1 })
    .lean();
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), counts, dueSoon };
}
