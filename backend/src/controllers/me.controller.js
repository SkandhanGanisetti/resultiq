import * as service from '../services/results.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const profile = asyncHandler(async (req, res) => {
  const student = await service.getMyProfile(req.user.id);
  res.json({ success: true, data: { student } });
});

export const results = asyncHandler(async (req, res) => {
  const data = await service.getMyResults(req.user.id);
  res.json({ success: true, data });
});

export const resultDetail = asyncHandler(async (req, res) => {
  const data = await service.getMyResultDetail(req.user.id, req.params.examId);
  res.json({ success: true, data });
});
