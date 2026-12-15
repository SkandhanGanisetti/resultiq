import * as service from '../services/subjects.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const subjects = await service.listSubjects(req.query);
  res.json({ success: true, data: { subjects } });
});

export const create = asyncHandler(async (req, res) => {
  const subject = await service.createSubject(req.body);
  res.status(201).json({ success: true, data: { subject } });
});

export const update = asyncHandler(async (req, res) => {
  const subject = await service.updateSubject(req.params.id, req.body);
  res.json({ success: true, data: { subject } });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteSubject(req.params.id);
  res.json({ success: true, message: 'Subject deleted' });
});
