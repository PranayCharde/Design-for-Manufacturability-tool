import { ManufacturingProcess } from '../models/ManufacturingProcess.js';
import { Machine } from '../models/Machine.js';
import { logActivity } from '../middleware/activityLogger.js';

export async function listProcesses(req, res, next) {
  try {
    const filter = req.query.all === 'true' ? {} : { active: true };
    const processes = await ManufacturingProcess.find(filter).sort({ name: 1 }).lean();
    return res.json({ processes });
  } catch (err) {
    next(err);
  }
}

export async function updateProcess(req, res, next) {
  try {
    const allowed = [
      'machineHourlyRateInr',
      'setupCostInr',
      'labourCostPerHourInr',
      'toolingCostInr',
      'minOrderQuantity',
      'estimatedLeadTimeDays',
      'active',
      'isDemoRate',
      'finishingOptions',
      'constraints',
    ];
    const update = { updatedBy: req.user._id, isDemoRate: false };
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }

    const processDoc = await ManufacturingProcess.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!processDoc) {
      return res.status(404).json({ error: 'Manufacturing process not found.' });
    }

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'process.update',
      resourceType: 'ManufacturingProcess',
      resourceId: processDoc._id,
      details: update,
      ipAddress: req.ip,
    });

    return res.json({ process: processDoc });
  } catch (err) {
    next(err);
  }
}

export async function listMachines(req, res, next) {
  try {
    const filter = {};
    if (req.query.processCode) filter.processCode = req.query.processCode;
    const machines = await Machine.find(filter).sort({ processCode: 1, name: 1 }).lean();
    return res.json({ machines });
  } catch (err) {
    next(err);
  }
}

export async function createMachine(req, res, next) {
  try {
    const machine = await Machine.create({
      name: req.body.name,
      manufacturerId: req.user._id,
      processCode: req.body.processCode,
      controllerType: req.body.controllerType || '',
      axesCount: Number(req.body.axesCount || 3),
      workEnvelopeMm: req.body.workEnvelopeMm || [800, 500, 500],
      hourlyRateInr: Number(req.body.hourlyRateInr || 1200),
      toleranceMm: Number(req.body.toleranceMm || 0.05),
      status: req.body.status || 'active',
    });
    return res.status(201).json({ machine });
  } catch (err) {
    next(err);
  }
}

export async function updateMachine(req, res, next) {
  try {
    const machine = await Machine.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!machine) {
      return res.status(404).json({ error: 'Machine not found.' });
    }
    return res.json({ machine });
  } catch (err) {
    next(err);
  }
}

