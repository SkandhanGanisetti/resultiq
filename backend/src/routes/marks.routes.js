import { Router } from 'express';
import * as controller from '../controllers/marks.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { importMarksSchema, marksSheetQuerySchema, saveMarksSchema } from '../validators/marks.validator.js';

// Mounted at /exams/:id/marks, so the exam id comes from the parent route.
const router = Router({ mergeParams: true });

// Every marks route is for administrators only.
router.use(authenticate, authorize('admin'));

router.get('/', validate(idParamSchema, 'params'), validate(marksSheetQuerySchema, 'query'), controller.sheet);
router.put('/', validate(idParamSchema, 'params'), validate(saveMarksSchema), controller.save);
router.post('/import', validate(idParamSchema, 'params'), validate(importMarksSchema), controller.importCsv);

export default router;
