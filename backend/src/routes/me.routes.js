import { Router } from 'express';
import * as controller from '../controllers/me.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as reports from '../controllers/reports.controller.js';
import * as notices from '../controllers/notices.controller.js';
import { myExamParamsSchema } from '../validators/results.validator.js';

const router = Router();

// The student portal: a student can only ever see their own data here.
router.use(authenticate, authorize('student'));

router.get('/profile', controller.profile);
router.get('/notices', notices.listForStudents);
router.get('/notices/unread-count', notices.unreadCount);
router.post('/notices/read', notices.markRead);
router.get('/results', controller.results);
router.get('/results/:examId', validate(myExamParamsSchema, 'params'), controller.resultDetail);
router.get('/results/:examId/pdf', validate(myExamParamsSchema, 'params'), reports.myResultPdf);

export default router;
