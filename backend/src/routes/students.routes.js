import { Router } from 'express';
import * as controller from '../controllers/students.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  createStudentSchema,
  listStudentsQuerySchema,
  updateStudentSchema,
} from '../validators/students.validator.js';

const router = Router();

// Every student route is for administrators only.
router.use(authenticate, authorize('admin'));

router.get('/', validate(listStudentsQuerySchema, 'query'), controller.list);
router.post('/', validate(createStudentSchema), controller.create);
router.get('/:id', validate(idParamSchema, 'params'), controller.getOne);
router.put('/:id', validate(idParamSchema, 'params'), validate(updateStudentSchema), controller.update);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

export default router;
