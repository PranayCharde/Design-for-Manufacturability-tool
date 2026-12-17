import { CADModel } from '../models/CADModel.js';
import { Analysis } from '../models/Analysis.js';
import { Material } from '../models/Material.js';
import { validateCadMetadata } from '../services/cad-processing/validateCadFile.js';
import { runDfmEvaluation } from '../services/dfm-engine/dfmService.js';
import { readCadBinary, saveCadBinary } from '../services/storage/cadStorage.js';
import { logActivity } from '../middleware/activityLogger.js';
import { cadValidateSchema, saveAnalysisSchema } from '../validators/schemas.js';

export async function validateCad(req, res, next) {
  try {
    const payload = cadValidateSchema.parse(req.body);
    const result = validateCadMetadata(payload);
    if (!result.valid) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function saveCadAnalysis(req, res, next) {
  try {
    const data = saveAnalysisSchema.parse(req.body);

    const validation = validateCadMetadata({
      filename: data.originalFilename,
      fileSizeBytes: data.fileSizeBytes,
    });
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const cadModel = await CADModel.create({
      ownerId: req.user._id,
      originalFilename: data.originalFilename,
      format: data.format,
      formatCategory: data.formatCategory,
      fileSizeBytes: data.fileSizeBytes,
      fileHashSha256: data.fileHashSha256 || '',
      units: data.units,
      hasBrep: data.hasBrep,
      geometrySummary: data.geometrySummary,
      validationNotes: [validation.signatureNote],
      status: 'analyzed',
    });

    const material = data.materialId ? await Material.findById(data.materialId).lean() : null;
    const dfmResult = await runDfmEvaluation({
      geometry: {
        ...data.geometrySummary,
        formatCategory: data.formatCategory,
        hasBrep: data.hasBrep,
      },
      processCode: data.processCode,
      material,
    });

    const analysis = await Analysis.create({
      cadModelId: cadModel._id,
      ownerId: req.user._id,
      processCode: data.processCode,
      materialId: material?._id || null,
      score: dfmResult.score,
      overallStatus: dfmResult.overallStatus,
      evaluatedCheckCount: dfmResult.evaluatedCheckCount,
      totalCheckCount: dfmResult.totalCheckCount,
      checks: dfmResult.checks,
      recommendations: dfmResult.recommendations,
      evaluatedAt: new Date(dfmResult.evaluatedAt),
    });

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'cad.save_analysis',
      resourceType: 'CADModel',
      resourceId: cadModel._id,
      details: { filename: data.originalFilename, processCode: data.processCode, score: dfmResult.score },
      ipAddress: req.ip,
    });

    return res.status(201).json({ cadModel, analysis });
  } catch (err) {
    next(err);
  }
}

export async function listMyCadModels(req, res, next) {
  try {
    const query = req.user.role === 'admin' ? {} : { ownerId: req.user._id };
    const models = await CADModel.find(query).sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ models });
  } catch (err) {
    next(err);
  }
}

export async function getCadById(req, res, next) {
  try {
    const cadModel = await CADModel.findById(req.params.id).lean();
    if (!cadModel) {
      return res.status(404).json({ error: 'CAD model not found.' });
    }
    const isOwner = cadModel.ownerId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role === 'customer') {
      return res.status(403).json({ error: 'Access denied to this CAD model.' });
    }
    const analyses = await Analysis.find({ cadModelId: cadModel._id })
      .sort({ createdAt: -1 })
      .populate('materialId', 'name category')
      .lean();
    return res.json({ cadModel, analyses });
  } catch (err) {
    next(err);
  }
}

export async function reanalyzeCad(req, res, next) {
  try {
    const cadModel = await CADModel.findById(req.params.id).lean();
    if (!cadModel) {
      return res.status(404).json({ error: 'CAD model not found.' });
    }
    const isOwner = cadModel.ownerId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role === 'customer') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const processCode = String(req.body.processCode || 'cnc_milling');
    const material = req.body.materialId ? await Material.findById(req.body.materialId).lean() : null;

    const dfmResult = await runDfmEvaluation({
      geometry: {
        ...cadModel.geometrySummary,
        formatCategory: cadModel.formatCategory,
        hasBrep: cadModel.hasBrep,
      },
      processCode,
      material,
    });

    const analysis = await Analysis.create({
      cadModelId: cadModel._id,
      ownerId: cadModel.ownerId,
      processCode,
      materialId: material?._id || null,
      score: dfmResult.score,
      overallStatus: dfmResult.overallStatus,
      evaluatedCheckCount: dfmResult.evaluatedCheckCount,
      totalCheckCount: dfmResult.totalCheckCount,
      checks: dfmResult.checks,
      recommendations: dfmResult.recommendations,
      evaluatedAt: new Date(dfmResult.evaluatedAt),
    });

    return res.json({ analysis });
  } catch (err) {
    next(err);
  }
}

export async function uploadCadFile(req, res, next) {
  try {
    const cadModel = await CADModel.findById(req.params.id);
    if (!cadModel) {
      return res.status(404).json({ error: 'CAD model not found.' });
    }
    if (cadModel.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the CAD owner can upload the source file.' });
    }
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      return res.status(400).json({ error: 'Empty CAD binary payload.' });
    }

    const headerText = buf.subarray(0, 512).toString('utf8');
    const headerHex = buf.subarray(0, 16).toString('hex');
    const check = validateCadMetadata({
      filename: cadModel.originalFilename,
      fileSizeBytes: buf.length,
      headerHex,
      headerText,
    });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { storageKey, sha256 } = await saveCadBinary({ buffer: buf, format: cadModel.format });
    cadModel.storageKey = storageKey;
    cadModel.fileHashSha256 = sha256;
    await cadModel.save();

    await logActivity({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'cad.upload_file',
      resourceType: 'CADModel',
      resourceId: cadModel._id,
      details: { bytes: buf.length },
      ipAddress: req.ip,
    });

    return res.json({ storageKey, fileHashSha256: sha256 });
  } catch (err) {
    next(err);
  }
}

export async function downloadCadFile(req, res, next) {
  try {
    const cadModel = await CADModel.findById(req.params.id).lean();
    if (!cadModel) {
      return res.status(404).json({ error: 'CAD model not found.' });
    }
    const isOwner = cadModel.ownerId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role === 'customer') {
      return res.status(403).json({ error: 'Access denied to this CAD file.' });
    }
    if (!cadModel.storageKey) {
      return res.status(404).json({ error: 'Source CAD binary was not uploaded for this model.' });
    }
    const buf = await readCadBinary(cadModel.storageKey);
    if (!buf) {
      return res.status(404).json({ error: 'Stored CAD file could not be located on server storage.' });
    }

    const safeName = cadModel.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    return res.send(buf);
  } catch (err) {
    next(err);
  }
}

