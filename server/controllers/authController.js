import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { logActivity } from '../middleware/activityLogger.js';
import {
  loginSchema,
  profileUpdateSchema,
  registerSchema,
} from '../validators/schemas.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    jobTitle: user.jobTitle,
    company: user.companyId || null,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await User.hashPassword(data.password);
    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      phone: data.phone || '',
    });

    if (data.companyName) {
      const company = await Company.create({
        name: data.companyName,
        type: data.role === 'manufacturer' ? 'manufacturer' : 'customer',
        city: data.city || '',
        ownerId: user._id,
      });
      user.companyId = company._id;
      await user.save();
    }

    const populated = await User.findById(user._id).populate('companyId');
    const token = signAuthToken(populated);
    setAuthCookie(res, token);

    await logActivity({
      actorId: populated._id,
      actorRole: populated.role,
      action: 'auth.register',
      resourceType: 'User',
      resourceId: populated._id,
      ipAddress: req.ip,
    });

    return res.status(201).json({ user: sanitizeUser(populated) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select('+passwordHash').populate('companyId');
    if (!user || !(await user.comparePassword(data.password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is deactivated. Contact support.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    await logActivity({
      actorId: user._id,
      actorRole: user.role,
      action: 'auth.login',
      resourceType: 'User',
      resourceId: user._id,
      ipAddress: req.ip,
    });

    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  clearAuthCookie(res);
  return res.json({ message: 'Logged out successfully.' });
}

export async function getMe(req, res) {
  if (!req.user) {
    return res.json({ user: null });
  }
  return res.json({ user: sanitizeUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const data = profileUpdateSchema.parse(req.body);
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (data.name !== undefined) user.name = data.name;
    if (data.phone !== undefined) user.phone = data.phone;
    if (data.jobTitle !== undefined) user.jobTitle = data.jobTitle;
    await user.save();

    if (data.companyName || data.city || data.state || data.gstin) {
      if (user.companyId) {
        await Company.findByIdAndUpdate(user.companyId, {
          ...(data.companyName ? { name: data.companyName } : {}),
          ...(data.city !== undefined ? { city: data.city } : {}),
          ...(data.state !== undefined ? { state: data.state } : {}),
          ...(data.gstin !== undefined ? { gstin: data.gstin } : {}),
        });
      } else if (data.companyName) {
        const company = await Company.create({
          name: data.companyName,
          type: user.role === 'manufacturer' ? 'manufacturer' : 'customer',
          city: data.city || '',
          state: data.state || '',
          gstin: data.gstin || '',
          ownerId: user._id,
        });
        user.companyId = company._id;
        await user.save();
      }
    }

    const updated = await User.findById(user._id).populate('companyId');
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    await logActivity({
      actorId: user._id,
      actorRole: user.role,
      action: 'auth.change_password',
      resourceType: 'User',
      resourceId: user._id,
      ipAddress: req.ip,
    });

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

