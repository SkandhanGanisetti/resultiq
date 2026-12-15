import * as service from '../services/students.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await service.listStudents(req.query);
  res.json({ success: true, data });
});

export const getOne = asyncHandler(async (req, res) => {
  const student = await service.getStudent(req.params.id);
  res.json({ success: true, data: { student } });
});

export const create = asyncHandler(async (req, res) => {
  const student = await service.createStudent(req.body);
  res.status(201).json({ success: true, data: { student } });
});

export const update = asyncHandler(async (req, res) => {
  const student = await service.updateStudent(req.params.id, req.body);
  res.json({ success: true, data: { student } });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteStudent(req.params.id);
  res.json({ success: true, message: 'Student deleted' });
});
