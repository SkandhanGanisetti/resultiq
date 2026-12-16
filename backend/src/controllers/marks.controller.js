import * as service from '../services/marks.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const sheet = asyncHandler(async (req, res) => {
  const data = await service.getMarksSheet(req.params.id, req.query);
  res.json({ success: true, data });
});

export const save = asyncHandler(async (req, res) => {
  const result = await service.saveMarks(req.params.id, req.body.entries, req.user.id);
  res.json({ success: true, data: result });
});

export const importCsv = asyncHandler(async (req, res) => {
  const result = await service.importMarks(req.params.id, req.body.csv, req.user.id);
  res.json({ success: true, data: result });
});
