import { Router } from 'express';
import { z } from 'zod';
import { dashboard } from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { optional } from '../validators/common.js';

const router = Router();

const querySchema = z.object({
  examId: optional(z.coerce.number().int().positive('Invalid exam')),
});

router.get('/', authenticate, authorize('admin'), validate(querySchema, 'query'), dashboard);

export default router;
