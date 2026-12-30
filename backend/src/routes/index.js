import { Router } from 'express';
import { testConnection } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import authRoutes from './auth.routes.js';
import departmentRoutes from './departments.routes.js';
import studentRoutes from './students.routes.js';
import subjectRoutes from './subjects.routes.js';
import examRoutes from './exams.routes.js';
import marksRoutes from './marks.routes.js';
import resultRoutes from './results.routes.js';
import meRoutes from './me.routes.js';
import reportRoutes from './reports.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import noticeRoutes from './notices.routes.js';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const time = await testConnection();
    res.json({ success: true, message: 'API and database are running', time });
  })
);

router.use('/auth', authRoutes);
router.use('/departments', departmentRoutes);
router.use('/students', studentRoutes);
router.use('/subjects', subjectRoutes);
router.use('/exams/:id/marks', marksRoutes);
router.use('/results', resultRoutes);
router.use('/reports', reportRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/notices', noticeRoutes);
router.use('/me', meRoutes);
router.use('/exams', examRoutes);

export default router;
