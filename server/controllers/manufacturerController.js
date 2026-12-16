import { Quotation } from '../models/Quotation.js';
import { Material } from '../models/Material.js';
import { ManufacturingProcess } from '../models/ManufacturingProcess.js';
import { Machine } from '../models/Machine.js';
import { User } from '../models/User.js';
import { ActivityLog } from '../models/ActivityLog.js';

export async function getManufacturerDashboard(req, res, next) {
  try {
    const [
      totalRequests,
      pendingReview,
      quotedCount,
      acceptedCount,
      materialsCount,
      machinesCount,
      recentRequests,
      recentLogs,
    ] = await Promise.all([
      Quotation.countDocuments({ status: { $ne: 'Draft' } }),
      Quotation.countDocuments({ status: { $in: ['Submitted', 'Under review'] } }),
      Quotation.countDocuments({ status: 'Quoted' }),
      Quotation.countDocuments({ status: { $in: ['Accepted', 'Completed'] } }),
      Material.countDocuments({ available: true }),
      Machine.countDocuments({ status: 'active' }),
      Quotation.find({ status: { $ne: 'Draft' } })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('customerId', 'name email')
        .populate('cadModelId', 'originalFilename format geometrySummary')
        .populate('materialId', 'name')
        .populate('processId', 'name')
        .lean(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(12).populate('actorId', 'name role').lean(),
    ]);

    const revenuePipeline = await Quotation.aggregate([
      { $match: { status: { $in: ['Quoted', 'Accepted', 'Completed'] } } },
      { $group: { _id: null, totalValueInr: { $sum: '$totalPriceInr' } } },
    ]);

    return res.json({
      stats: {
        totalRequests,
        pendingReview,
        quotedCount,
        acceptedCount,
        materialsCount,
        machinesCount,
        pipelineValueInr: revenuePipeline[0]?.totalValueInr || 0,
      },
      recentRequests,
      recentLogs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getManufacturerRequests(req, res, next) {
  try {
    const filter = { status: { $ne: 'Draft' } };
    if (req.query.status) {
      filter.status = req.query.status;
    }
    const requests = await Quotation.find(filter)
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email phone companyId')
      .populate('cadModelId')
      .populate('analysisId')
      .populate('materialId')
      .populate('processId')
      .lean();

    return res.json({ requests });
  } catch (err) {
    next(err);
  }
}

export async function getManufacturerCustomers(_req, res, next) {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email phone jobTitle companyId createdAt lastLoginAt')
      .populate('companyId', 'name city state')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ customers });
  } catch (err) {
    next(err);
  }
}

