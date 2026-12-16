import * as service from '../services/results.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const studentResult = asyncHandler(async (req, res) => {
  const data = await service.getStudentResult(req.params.studentId, req.query.examId);
  res.json({ success: true, data });
});

export const classSummary = asyncHandler(async (req, res) => {
  const { examId, ...filters } = req.query;
  const data = await service.getClassSummary(examId, filters);
  res.json({ success: true, data });
});
