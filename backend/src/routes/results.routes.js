import { Router } from 'express';
import * as controller from '../controllers/results.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  classSummaryQuerySchema,
  studentResultParamsSchema,
  studentResultQuerySchema,
} from '../validators/results.validator.js';

const router = Router();

// Reports for any student or class are for administrators only.
router.use(authenticate, authorize('admin'));

router.get(
  '/student/:studentId',
  validate(studentResultParamsSchema, 'params'),
  validate(studentResultQuerySchema, 'query'),
  controller.studentResult
);
router.get('/class', validate(classSummaryQuerySchema, 'query'), controller.classSummary);

export default router;
