import PDFDocument from 'pdfkit';

function formatInr(val) {
  const num = Number(val || 0);
  return `INR ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function generateQuotationPdfBuffer({ quotation, customer, cadModel, material, processDoc }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const navy = '#111827';
    const slate = '#475569';
    const blue = '#2563EB';
    const border = '#E2E8F0';

    // Header banner
    doc.rect(0, 0, doc.page.width, 88).fill(navy);
    doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('MACHINEX CAD', 45, 24);
    doc
      .fontSize(9.5)
      .font('Helvetica')
      .fillColor('#CBD5E1')
      .text('Precision Manufacturing Cost Estimation & DFM Platform', 45, 49);

    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .fillColor('#FFFFFF')
      .text(`QUOTATION #${quotation.quoteNumber}`, 320, 26, { align: 'right', width: 230 });
    doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor('#CBD5E1')
      .text(`Status: ${quotation.status}  |  Date: ${new Date(quotation.createdAt).toLocaleDateString('en-IN')}`, 320, 44, {
        align: 'right',
        width: 230,
      })
      .text(`Valid Until: ${new Date(quotation.validUntil).toLocaleDateString('en-IN')}`, 320, 58, {
        align: 'right',
        width: 230,
      });

    let y = 108;

    // Customer & Part Info columns
    doc.fillColor(navy).fontSize(10.5).font('Helvetica-Bold').text('CUSTOMER DETAILS', 45, y);
    doc.text('PART & PROCESS SPECIFICATION', 305, y);
    y += 16;

    doc.font('Helvetica').fontSize(9.5).fillColor(slate);
    doc.text(`Name: ${customer?.name || 'Customer'}`, 45, y);
    doc.text(`Email: ${customer?.email || '-'}`, 45, y + 14);
    doc.text(`Company: ${customer?.companyId?.name || 'Individual / Direct'}`, 45, y + 28);

    const dims = cadModel?.geometrySummary?.dimensionsMm || { x: 0, y: 0, z: 0 };
    doc.text(`CAD File: ${cadModel?.originalFilename || 'Part'} (${(cadModel?.format || '').toUpperCase()})`, 305, y);
    doc.text(
      `Dimensions: ${Number(dims.x).toFixed(1)} × ${Number(dims.y).toFixed(1)} × ${Number(dims.z).toFixed(1)} mm`,
      305,
      y + 14
    );
    doc.text(
      `Volume: ${Number(cadModel?.geometrySummary?.volumeCm3 || 0).toFixed(2)} cm³  |  Qty: ${quotation.quantity} pcs`,
      305,
      y + 28
    );

    y += 56;
    doc.moveTo(45, y).lineTo(550, y).strokeColor(border).stroke();
    y += 14;

    // Manufacturing Config & DFM Summary
    doc.fillColor(navy).fontSize(10.5).font('Helvetica-Bold').text('MANUFACTURING & DFM SUMMARY', 45, y);
    y += 16;
    doc.font('Helvetica').fontSize(9.5).fillColor(slate);
    doc.text(`Material: ${material?.name || quotation.pricingSnapshot?.ratesSnapshot?.materialName || '-'}`, 45, y);
    doc.text(`Process: ${processDoc?.name || quotation.pricingSnapshot?.ratesSnapshot?.processName || '-'}`, 305, y);
    y += 15;
    doc.text(`Surface Finish: ${quotation.finishingName || 'Standard'}`, 45, y);
    doc.text(`Est. Lead Time: ${quotation.estimatedLeadTimeDays} business days`, 305, y);
    y += 15;
    doc.text(
      `DFM Score: ${quotation.dfmSummary?.score ?? 0}/100 (${quotation.dfmSummary?.overallStatus || 'Unknown'})`,
      45,
      y
    );
    doc.text(
      `Warnings: ${quotation.dfmSummary?.warningsCount ?? 0}  |  Failures: ${quotation.dfmSummary?.failuresCount ?? 0}`,
      305,
      y
    );

    y += 24;
    doc.moveTo(45, y).lineTo(550, y).strokeColor(border).stroke();
    y += 16;

    // Cost Breakdown Table
    doc.fillColor(navy).fontSize(10.5).font('Helvetica-Bold').text('ESTIMATED COST BREAKDOWN (INR)', 45, y);
    y += 18;

    const b = quotation.pricingSnapshot?.breakdown || {};
    const rows = [
      ['Raw Material Cost (Finished Part Weight)', formatInr(b.rawMaterialCost)],
      ['Material Stock Allowance & Wastage', formatInr(b.materialWastageCost)],
      ['Machining / Processing Cost (Indicative Cycle Time)', formatInr(b.machiningCost)],
      ['Machine Setup & Programming', formatInr(b.setupCost)],
      ['Tooling & Consumables', formatInr(b.toolingCost)],
      ['Operator Labour Cost', formatInr(b.labourCost)],
      ['Surface Finishing', formatInr(b.finishingCost)],
      ['Quality Inspection', formatInr(b.inspectionCost)],
      ['Packaging & Handling', formatInr(b.packagingCost)],
      ['Manufacturing Overhead', formatInr(b.overheadCost)],
      ['Margin', formatInr(b.profitMarginCost)],
    ];

    doc.rect(45, y, 505, 22).fill('#F1F5F9');
    doc.fillColor(navy).fontSize(9).font('Helvetica-Bold').text('Cost Component', 55, y + 7);
    doc.text('Amount (INR)', 400, y + 7, { align: 'right', width: 140 });
    y += 22;

    doc.font('Helvetica').fontSize(9);
    rows.forEach(([label, amount], idx) => {
      if (idx % 2 === 1) {
        doc.rect(45, y, 505, 20).fill('#F8FAFC');
      }
      doc.fillColor('#334155').text(label, 55, y + 6);
      doc.fillColor(navy).text(amount, 400, y + 6, { align: 'right', width: 140 });
      y += 20;
    });

    y += 8;
    doc.rect(45, y, 505, 34).fill(navy);
    doc.fillColor('#FFFFFF').fontSize(10.5).font('Helvetica-Bold').text(`UNIT PRICE: ${formatInr(quotation.unitPriceInr)}`, 55, y + 11);
    doc
      .fillColor('#93C5FD')
      .fontSize(11)
      .text(`TOTAL (${quotation.quantity} pcs): ${formatInr(quotation.totalPriceInr)}`, 290, y + 10, {
        align: 'right',
        width: 250,
      });

    y += 50;
    doc.fillColor(slate).fontSize(8.5).font('Helvetica');
    doc.text(
      'Engineering Disclaimer: Machining cycle times are indicative heuristic estimates derived from geometry bounding volume, removal volume, and surface area. Final production lead times and tolerances are subject to CAM verification and manufacturer review.',
      45,
      y,
      { width: 505 }
    );

    if (quotation.customerNotes || quotation.manufacturerNotes) {
      y += 38;
      doc.fillColor(navy).fontSize(9.5).font('Helvetica-Bold').text('NOTES', 45, y);
      y += 14;
      doc.font('Helvetica').fontSize(8.5).fillColor(slate);
      if (quotation.customerNotes) {
        doc.text(`Customer: ${quotation.customerNotes}`, 45, y, { width: 505 });
        y += 18;
      }
      if (quotation.manufacturerNotes) {
        doc.text(`Manufacturer: ${quotation.manufacturerNotes}`, 45, y, { width: 505 });
      }
    }

    doc.end();
  });
}

