import * as service from '../services/notices.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  const notices = await service.listAllNotices();
  res.json({ success: true, data: { notices } });
});

export const listForStudents = asyncHandler(async (req, res) => {
  const notices = await service.listActiveNotices(req.user.id);
  res.json({ success: true, data: { notices } });
});

export const unreadCount = asyncHandler(async (req, res) => {
  const count = await service.countUnread(req.user.id);
  res.json({ success: true, data: { count } });
});

export const markRead = asyncHandler(async (req, res) => {
  await service.markAllRead(req.user.id);
  res.json({ success: true, data: { count: 0 } });
});

export const create = asyncHandler(async (req, res) => {
  const notice = await service.createNotice(req.body, req.user.id);
  res.status(201).json({ success: true, data: { notice } });
});

export const update = asyncHandler(async (req, res) => {
  const notice = await service.updateNotice(req.params.id, req.body);
  res.json({ success: true, data: { notice } });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteNotice(req.params.id);
  res.json({ success: true, message: 'Notice deleted' });
});
