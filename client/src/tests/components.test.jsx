import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../components/common/UIPrimitives';
import { DFMReportView } from '../components/dfm/DFMReportView';
import { PricingCalculator } from '../components/pricing/PricingCalculator';

describe('UI Components', () => {
  it('renders DFMReportView with real statuses and honest Not supported badges', () => {
    const analysis = {
      score: 78,
      overallStatus: 'Warning',
      evaluatedCheckCount: 5,
      totalCheckCount: 7,
      processCode: 'cnc_milling',
      recommendations: ['Add internal radii >= 1.0 mm.'],
      checks: [
        {
          id: 'min_wall_thickness',
          name: 'Minimum Wall Thickness',
          status: 'Pass',
          measuredValue: '2.50 mm',
          recommendedValue: '>= 0.80 mm',
          explanation: 'Wall meets CNC rules.',
          suggestion: 'None',
          isApproximate: true,
        },
        {
          id: 'hole_diameter_depth',
          name: 'Hole Diameter & Depth Checks',
          status: 'Not supported',
          measuredValue: 'Requires B-rep',
          recommendedValue: '>= 1.50 mm',
          explanation: 'Mesh-only STL lacks B-rep cylinders.',
          suggestion: 'Use caliper tool.',
          isApproximate: true,
        },
      ],
    };

    render(<DFMReportView analysis={analysis} />);
    expect(screen.getByText('78/100')).toBeInTheDocument();
    expect(screen.getByText('Minimum Wall Thickness')).toBeInTheDocument();
    expect(screen.getByText('Not supported')).toBeInTheDocument();
  });

  it('renders PricingCalculator with INR breakdown and weight metrics', () => {
    const pricingResult = {
      material: { name: 'Aluminium 6061', isDemoRate: true },
      process: { name: 'CNC Milling' },
      pricing: {
        quantity: 10,
        unitCost: 850,
        totalCost: 8500,
        weightMetrics: { finishedPartWeightKg: 0.12, rawStockWeightKg: 0.25 },
        timeMetrics: { indicativeHoursPerPart: 0.45, estimatedLeadTimeDays: 5 },
        breakdown: {
          rawMaterialCost: 500,
          materialWastageCost: 300,
          machiningCost: 3500,
          setupCost: 1800,
          toolingCost: 650,
          labourCost: 500,
          finishingCost: 0,
          inspectionCost: 290,
          packagingCost: 600,
          overheadCost: 200,
          profitMarginCost: 160,
        },
      },
    };

    render(
      <PricingCalculator
        pricingResult={pricingResult}
        loading={false}
        quantity={10}
        onQuantityChange={() => {}}
      />
    );
    expect(screen.getByText(/Demo INR Rates/i)).toBeInTheDocument();
    expect(screen.getByText(/CNC Milling/i)).toBeInTheDocument();
  });

  it('renders StatusBadge variants', () => {
    render(<StatusBadge status="Quoted" />);
    expect(screen.getByText('Quoted')).toBeInTheDocument();
  });
});

