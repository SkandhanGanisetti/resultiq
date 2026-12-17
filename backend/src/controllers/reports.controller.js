import * as service from '../services/reports.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function send(res, file) {
  res.set({
    'Content-Type': file.type,
    'Content-Disposition': `attachment; filename="${file.filename}"`,
    'Content-Length': file.buffer.length,
    'Cache-Control': 'no-store',
  });
  res.send(file.buffer);
}

export const studentPdf = asyncHandler(async (req, res) => {
  send(res, await service.studentResultPdf(req.params.studentId, req.query.examId));
});

export const studentCsv = asyncHandler(async (req, res) => {
  send(res, await service.studentResultCsv(req.params.studentId, req.query.examId));
});

export const classPdf = asyncHandler(async (req, res) => {
  const { examId, ...filters } = req.query;
  send(res, await service.classSummaryPdf(examId, filters));
});

export const classCsv = asyncHandler(async (req, res) => {
  const { examId, ...filters } = req.query;
  send(res, await service.classResultsCsv(examId, filters));
});

export const myResultPdf = asyncHandler(async (req, res) => {
  send(res, await service.myResultPdf(req.user.id, req.params.examId));
});
