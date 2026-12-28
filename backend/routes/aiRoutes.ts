import { Router } from 'express';
import {
  deleteChat,
  generateInsights,
  getChat,
  getInsights,
  getPredictions,
  postChat,
} from '../controllers/aiController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth);

router.get('/chat', getChat);
router.post('/chat', postChat);
router.delete('/chat', deleteChat);

router.get('/insights', getInsights);
router.post('/insights/generate', generateInsights);
router.get('/predictions', getPredictions);

export default router;
