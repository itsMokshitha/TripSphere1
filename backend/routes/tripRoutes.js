import { Router } from 'express';
import {
  createTrip,
  getTrips,
  getTripById,
  updateTrip,
  deleteTrip,
} from '../controllers/tripController.js';
import { exportTripDetailsPdf, exportDraftTripPdf } from '../controllers/tripPdfController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

// Pre-confirmation draft trip PDF export (strictly sanitized, no DB mutation)
router.post('/preview-pdf', exportDraftTripPdf);

router.use(authMiddleware);
router.post('/', createTrip);
router.get('/', getTrips);
router.get('/:id/pdf', exportTripDetailsPdf);
router.get('/:id', getTripById);
router.put('/:id', updateTrip);
router.delete('/:id', deleteTrip);

export default router;
