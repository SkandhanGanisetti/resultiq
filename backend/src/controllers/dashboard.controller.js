import { getDashboard } from '../services/dashboard.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getDashboard(req.query.examId) });
});
