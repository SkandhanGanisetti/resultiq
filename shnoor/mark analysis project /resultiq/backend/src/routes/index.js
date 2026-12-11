import { Router } from 'express';
import { testConnection } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import authRoutes from './auth.routes.js';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const time = await testConnection();
    res.json({ success: true, message: 'API and database are running', time });
  })
);

router.use('/auth', authRoutes);

export default router;
