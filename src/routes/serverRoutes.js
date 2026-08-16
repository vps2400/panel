import { Router } from 'express';
import {
  createServer,
  listServers,
  getServerById,
  rebootServer,
  stopServer,
  deleteServer,
} from '../controllers/serverController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.post('/', createServer);
router.get('/', listServers);
router.get('/:id', getServerById);
router.post('/:id/reboot', rebootServer);
router.post('/:id/stop', stopServer);
router.delete('/:id', deleteServer);

export default router;
