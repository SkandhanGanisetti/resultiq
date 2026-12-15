import { Router } from 'express';
import * as controller from '../controllers/exams.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { examSchema, examStatusSchema, listExamsQuerySchema } from '../validators/exams.validator.js';

const router = Router();

// Every exam route is for administrators only.
router.use(authenticate, authorize('admin'));

router.get('/', validate(listExamsQuerySchema, 'query'), controller.list);
router.post('/', validate(examSchema), controller.create);
router.get('/:id', validate(idParamSchema, 'params'), controller.getOne);
router.put('/:id', validate(idParamSchema, 'params'), validate(examSchema), controller.update);
router.patch('/:id/status', validate(idParamSchema, 'params'), validate(examStatusSchema), controller.setStatus);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

export default router;
