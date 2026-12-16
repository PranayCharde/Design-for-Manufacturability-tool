import { Router } from 'express';
import {
  createMachine,
  listMachines,
  listProcesses,
  updateMachine,
  updateProcess,
} from '../controllers/manufacturingController.js';
import { authenticate, authorize } from '../middleware/auth.js';

export const processRouter = Router();
processRouter.get('/', listProcesses);
processRouter.patch('/:id', authenticate, authorize('manufacturer', 'admin'), updateProcess);

export const machineRouter = Router();
machineRouter.get('/', listMachines);
machineRouter.post('/', authenticate, authorize('manufacturer', 'admin'), createMachine);
machineRouter.patch('/:id', authenticate, authorize('manufacturer', 'admin'), updateMachine);

