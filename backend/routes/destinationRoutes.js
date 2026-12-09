import { Router } from 'express';
import {
  getDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  deleteDestination,
} from '../controllers/destinationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { adminMiddleware } from '../middleware/adminMiddleware.js';

const router = Router();

router.get('/', getDestinations);
router.get('/:id', getDestinationById);
router.post('/', authMiddleware, adminMiddleware, createDestination);
router.put('/:id', authMiddleware, adminMiddleware, updateDestination);
router.delete('/:id', authMiddleware, adminMiddleware, deleteDestination);

export default router;
