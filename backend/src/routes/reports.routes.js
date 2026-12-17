import { Router } from 'express';
import * as controller from '../controllers/reports.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  classSummaryQuerySchema,
  studentResultParamsSchema,
  studentResultQuerySchema,
} from '../validators/results.validator.js';

const router = Router();

// Downloads for any student or class are for administrators only.
router.use(authenticate, authorize('admin'));

const studentChecks = [validate(studentResultParamsSchema, 'params'), validate(studentResultQuerySchema, 'query')];
const classChecks = [validate(classSummaryQuerySchema, 'query')];

router.get('/student/:studentId/pdf', ...studentChecks, controller.studentPdf);
router.get('/student/:studentId/csv', ...studentChecks, controller.studentCsv);
router.get('/class/pdf', ...classChecks, controller.classPdf);
router.get('/class/csv', ...classChecks, controller.classCsv);

export default router;
