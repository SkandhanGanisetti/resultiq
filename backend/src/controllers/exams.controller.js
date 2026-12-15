import * as service from '../services/exams.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const data = await service.listExams(req.query);
  res.json({ success: true, data });
});

export const getOne = asyncHandler(async (req, res) => {
  const exam = await service.getExam(req.params.id);
  res.json({ success: true, data: { exam } });
});

export const create = asyncHandler(async (req, res) => {
  const exam = await service.createExam(req.body);
  res.status(201).json({ success: true, data: { exam } });
});

export const update = asyncHandler(async (req, res) => {
  const exam = await service.updateExam(req.params.id, req.body);
  res.json({ success: true, data: { exam } });
});

export const setStatus = asyncHandler(async (req, res) => {
  const exam = await service.setExamStatus(req.params.id, req.body.status);
  res.json({ success: true, data: { exam } });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteExam(req.params.id);
  res.json({ success: true, message: 'Exam deleted' });
});
