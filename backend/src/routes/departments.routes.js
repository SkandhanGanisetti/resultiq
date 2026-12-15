import { Router } from 'express';
import * as controller from '../controllers/departments.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { departmentSchema } from '../validators/departments.validator.js';

const router = Router();

// Every department route is for administrators only.
router.use(authenticate, authorize('admin'));

router.get('/', controller.list);
router.post('/', validate(departmentSchema), controller.create);
router.put('/:id', validate(idParamSchema, 'params'), validate(departmentSchema), controller.update);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

export default router;
