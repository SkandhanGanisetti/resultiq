import { Router } from 'express';
import * as controller from '../controllers/notices.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { noticeSchema } from '../validators/notices.validator.js';

const router = Router();

// Only administrators post, change or delete notices.
router.use(authenticate, authorize('admin'));

router.get('/', controller.list);
router.post('/', validate(noticeSchema), controller.create);
router.put('/:id', validate(idParamSchema, 'params'), validate(noticeSchema), controller.update);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

export default router;
