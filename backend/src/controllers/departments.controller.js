import * as service from '../services/departments.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const departments = await service.listDepartments();
  res.json({ success: true, data: { departments } });
});

export const create = asyncHandler(async (req, res) => {
  const department = await service.createDepartment(req.body);
  res.status(201).json({ success: true, data: { department } });
});

export const update = asyncHandler(async (req, res) => {
  const department = await service.updateDepartment(req.params.id, req.body);
  res.json({ success: true, data: { department } });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteDepartment(req.params.id);
  res.json({ success: true, message: 'Department deleted' });
});
