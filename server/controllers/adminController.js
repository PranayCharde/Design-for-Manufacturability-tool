import { User } from '../models/User.js';
import { CADModel } from '../models/CADModel.js';
import { Quotation } from '../models/Quotation.js';
import { Material } from '../models/Material.js';
import { ManufacturingProcess } from '../models/ManufacturingProcess.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { PricingConfiguration } from '../models/PricingConfiguration.js';

export async function getAdminDashboard(_req, res, next) {
  try {
    const [
      usersTotal,
      customersCount,
      manufacturersCount,
      cadModelsCount,
      quotationsCount,
      materialsCount,
      processesCount,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'manufacturer' }),
      CADModel.countDocuments(),
      Quotation.countDocuments(),
      Material.countDocuments(),
      ManufacturingProcess.countDocuments(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(15).populate('actorId', 'name email role').lean(),
    ]);

    return res.json({
      stats: {
        usersTotal,
        customersCount,
        manufacturersCount,
        cadModelsCount,
        quotationsCount,
        materialsCount,
        processesCount,
      },
      recentLogs,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllUsers(_req, res, next) {
  try {
    const users = await User.find()
      .populate('companyId', 'name city type')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ users });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const update = {};
    if (req.body.role && ['customer', 'manufacturer', 'admin'].includes(req.body.role)) {
      update.role = req.body.role;
    }
    if (typeof req.body.isActive === 'boolean') {
      update.isActive = req.body.isActive;
    }
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).populate('companyId');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function getAdminAnalytics(_req, res, next) {
  try {
    const [quotesByStatus, quotesByProcess, formatBreakdown, revenueStats] = await Promise.all([
      Quotation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, valueInr: { $sum: '$totalPriceInr' } } }]),
      Quotation.aggregate([
        {
          $lookup: {
            from: 'manufacturingprocesses',
            localField: 'processId',
            foreignField: '_id',
            as: 'process',
          },
        },
        { $unwind: { path: '$process', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$process.name',
            count: { $sum: 1 },
            valueInr: { $sum: '$totalPriceInr' },
          },
        },
      ]),
      CADModel.aggregate([{ $group: { _id: '$format', count: { $sum: 1 } } }]),
      Quotation.aggregate([
        {
          $group: {
            _id: null,
            totalQuoteValueInr: { $sum: '$totalPriceInr' },
            avgQuoteValueInr: { $avg: '$totalPriceInr' },
          },
        },
      ]),
    ]);

    return res.json({
      quotesByStatus,
      quotesByProcess,
      formatBreakdown,
      revenueStats: revenueStats[0] || { totalQuoteValueInr: 0, avgQuoteValueInr: 0 },
    });
  } catch (err) {
    next(err);
  }
}

export async function getActivityLogs(_req, res, next) {
  try {
    const logs = await ActivityLog.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('actorId', 'name email role')
      .lean();
    return res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSettings(req, res, next) {
  try {
    const config = await PricingConfiguration.findOneAndUpdate(
      { scope: 'global' },
      { $set: req.body },
      { new: true, upsert: true }
    );
    return res.json({ config });
  } catch (err) {
    next(err);
  }
}

