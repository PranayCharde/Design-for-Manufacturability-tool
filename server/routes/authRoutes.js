import { Router } from 'express';
import { getMe, login, logout, register, updateProfile } from '../controllers/authController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/security.js';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', optionalAuthenticate, getMe);
router.patch('/profile', authenticate, updateProfile);

export default router;

