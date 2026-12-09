import { Router } from 'express';
import {
  getChecklist,
  saveChecklist,
  deleteChecklist,
  getReviews,
  createReview,
  deleteReview,
  getAdminStats,
  getWeather,
  getExchangeRates,
} from '../controllers/extraController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { adminMiddleware } from '../middleware/adminMiddleware.js';

export const checklistRoutes = Router();
checklistRoutes.use(authMiddleware);
checklistRoutes.get('/:tripId', getChecklist);
checklistRoutes.post('/:tripId', saveChecklist);
checklistRoutes.put('/:tripId', saveChecklist);
checklistRoutes.delete('/:tripId', deleteChecklist);

export const reviewRoutes = Router();
reviewRoutes.get('/:destinationId', getReviews);
reviewRoutes.post('/:destinationId', authMiddleware, createReview);
reviewRoutes.delete('/:id', authMiddleware, adminMiddleware, deleteReview);

export const adminRoutes = Router();
adminRoutes.use(authMiddleware, adminMiddleware);
adminRoutes.get('/stats', getAdminStats);

export const utilityRoutes = Router();
utilityRoutes.get('/weather', getWeather);
utilityRoutes.get('/exchange-rates', getExchangeRates);
