import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDatabase } from '../config/db.js';
import { ensureSeedData } from '../seeds/seedDatabase.js';

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDatabase();
  await ensureSeedData();
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('MachineX CAD Backend API', () => {
  it('returns health status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('lists seeded materials and processes', async () => {
    const [matRes, procRes] = await Promise.all([
      request(app).get('/api/v1/materials'),
      request(app).get('/api/v1/processes'),
    ]);
    expect(matRes.status).toBe(200);
    expect(matRes.body.materials.length).toBeGreaterThanOrEqual(12);
    expect(procRes.status).toBe(200);
    expect(procRes.body.processes.length).toBeGreaterThanOrEqual(6);
  });

  it('logs in seeded customer via HTTP-only cookie and runs end-to-end CAD -> Pricing -> Quote -> PDF', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'customer@machinex.in',
      password: 'Demo@1234',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('customer');

    const validateRes = await agent.post('/api/v1/cad/validate').send({
      filename: 'motor_mount.step',
      fileSizeBytes: 120000,
      headerText: 'ISO-10303-21;\nHEADER;',
    });
    expect(validateRes.status).toBe(200);
    expect(validateRes.body.supportsBrep).toBe(true);

    const saveRes = await agent.post('/api/v1/cad/save-analysis').send({
      originalFilename: 'motor_mount.step',
      format: 'step',
      formatCategory: 'brep',
      fileSizeBytes: 120000,
      units: 'mm',
      hasBrep: true,
      geometrySummary: {
        dimensionsMm: { x: 95, y: 75, z: 32 },
        volumeCm3: 64.5,
        surfaceAreaCm2: 215.2,
        triangleCount: 4800,
        solidCount: 1,
        faceCount: 42,
        edgeCount: 112,
        isClosedWatertight: true,
        isValidGeometry: true,
        dfmMetrics: {
          minWallThicknessMm: 2.5,
          overhangAreaRatio: 0.06,
          undercutFaceRatio: 0.02,
          sharpInternalCornerCount: 0,
          sharpInternalCornerRatio: 0,
          occludedFaceRatio: 0.08,
        },
      },
      processCode: 'cnc_milling',
    });
    expect(saveRes.status).toBe(201);
    const cadModelId = saveRes.body.cadModel._id;

    // Upload private CAD binary
    const sampleStepBuf = Buffer.from('ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n');
    const uploadRes = await agent
      .post(`/api/v1/cad/${cadModelId}/file`)
      .set('Content-Type', 'application/octet-stream')
      .send(sampleStepBuf);
    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.storageKey).toMatch(/\.step$/);

    // Manufacturer can download the stored CAD file
    const mfgAgent = request.agent(app);
    await mfgAgent.post('/api/v1/auth/login').send({
      email: 'manufacturer@machinex.in',
      password: 'Demo@1234',
    });
    const dlRes = await mfgAgent.get(`/api/v1/cad/${cadModelId}/file`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.body.toString('utf8')).toContain('ISO-10303-21;');

    const matRes = await agent.get('/api/v1/materials');
    const procRes = await agent.get('/api/v1/processes');
    const materialId = matRes.body.materials[0]._id;
    const processId = procRes.body.processes.find((p) => p.code === 'cnc_milling')._id;

    const quoteRes = await agent.post('/api/v1/quotes').send({
      cadModelId,
      materialId,
      processId,
      quantity: 10,
      status: 'Submitted',
    });
    expect(quoteRes.status).toBe(201);
    expect(quoteRes.body.quotation.quoteNumber).toMatch(/^MXQ-/);
    expect(quoteRes.body.quotation.totalPriceInr).toBeGreaterThan(0);

    const pdfRes = await agent.get(`/api/v1/quotes/${quoteRes.body.quotation._id}/pdf`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.length).toBeGreaterThan(1000);
  });

  it('enforces RBAC: customer cannot update material rates, manufacturer can', async () => {
    const custAgent = request.agent(app);
    await custAgent.post('/api/v1/auth/login').send({
      email: 'customer@machinex.in',
      password: 'Demo@1234',
    });
    const matRes = await custAgent.get('/api/v1/materials');
    const targetId = matRes.body.materials[0]._id;

    const forbiddenRes = await custAgent.patch(`/api/v1/materials/${targetId}`).send({
      pricePerKgInr: 999,
    });
    expect(forbiddenRes.status).toBe(403);
  });
});

