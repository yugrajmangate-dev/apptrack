// Turns HTTP requests into service calls and service results into HTTP responses.
// Express 5 forwards errors from async handlers to the error middleware by itself.
import * as service from '../services/applicationService.js';

export async function list(req, res) {
  res.json(await service.list(req.query));
}

export async function get(req, res) {
  res.json(await service.get(req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await service.create(req.body ?? {}));
}

export async function update(req, res) {
  res.json(await service.update(req.params.id, req.body ?? {}));
}

export async function remove(req, res) {
  await service.remove(req.params.id);
  res.status(204).end();
}

export async function summary(req, res) {
  res.json(await service.summary());
}
