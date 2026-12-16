import { Material } from '../models/Material.js';
import { logActivity } from '../middleware/activityLogger.js';
import { materialSchema } from '../validators/schemas.js';

export async function listMaterials(req, res, next) {
  try {
    const filter = {};
    if (req.query.available === 'true') filter.available = true;
    if (req.query.category) filter.category = req.query.category;
    const materials = await Material.find(filter).sort({ category: 1, name: 1 }).lean();
    return res.json({ materials });
  } catch (err) {
    next(err);
  }
}

export async function createMaterial(req, res, next) {
  try {
    const data = materialSchema.parse(req.body);
    const code =
      data.code ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const material = await Material.create({
      ...data,
      code,
      isDemoRate: data.isDemoRate ?? false,
      updatedBy: req.user._id,
    });

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'material.create',
      resourceType: 'Material',
      resourceId: material._id,
      details: { name: material.name, pricePerKgInr: material.pricePerKgInr },
      ipAddress: req.ip,
    });

    return res.status(201).json({ material });
  } catch (err) {
    next(err);
  }
}

export async function updateMaterial(req, res, next) {
  try {
    const partialSchema = materialSchema.partial();
    const data = partialSchema.parse(req.body);
    const material = await Material.findByIdAndUpdate(
      req.params.id,
      {
        ...data,
        isDemoRate: data.isDemoRate ?? false,
        updatedBy: req.user._id,
      },
      { new: true, runValidators: true }
    );
    if (!material) {
      return res.status(404).json({ error: 'Material not found.' });
    }

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'material.update',
      resourceType: 'Material',
      resourceId: material._id,
      details: data,
      ipAddress: req.ip,
    });

    return res.json({ material });
  } catch (err) {
    next(err);
  }
}

