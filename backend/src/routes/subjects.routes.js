import { Router } from 'express';
import * as controller from '../controllers/subjects.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { listSubjectsQuerySchema, subjectSchema } from '../validators/subjects.validator.js';

const router = Router();

// Every subject route is for administrators only.
router.use(authenticate, authorize('admin'));

router.get('/', validate(listSubjectsQuerySchema, 'query'), controller.list);
router.post('/', validate(subjectSchema), controller.create);
router.put('/:id', validate(idParamSchema, 'params'), validate(subjectSchema), controller.update);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

export default router;
