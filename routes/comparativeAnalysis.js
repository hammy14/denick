/**
 * Comparative Crime Analysis Routes
 * 
 * Endpoints for comparative analysis of crime statistics across regions,
 * time periods, and crime types.
 */

import { Router } from 'express';
import { requireAuth } from './_helpers.js';
import comparativeAnalysisService from '../src/services/comparativeAnalysisService.js';

export default function comparativeAnalysisRoutes(pools) {
  const router = Router();

/**
 * GET /api/comparative/regions
 * Compare crime statistics across regions
 * 
 * Query Parameters:
 * - regions: comma-separated list of regions (required)
 * - crime_type: filter by crime type (optional)
 * - year: filter by year (optional)
 * - month: filter by month (optional)
 */
router.get('/regions', requireAuth, async (req, res) => {
  try {
    const { regions, crime_type, year, month } = req.query;

    if (!regions) {
      return res.status(400).json({
        ok: false,
        error: 'regions parameter is required'
      });
    }

    const regionList = regions.split(',').map(r => r.trim());
    const filters = {};
    if (crime_type) filters.crime_type = crime_type;
    if (year) filters.year = parseInt(year);
    if (month) filters.month = parseInt(month);

    const result = await comparativeAnalysisService.compareRegions(regionList, filters);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /regions endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to compare regions'
    });
  }
});

/**
 * GET /api/comparative/time-periods
 * Compare crime statistics across time periods
 * 
 * Query Parameters:
 * - periods: comma-separated list of periods in format YYYY-YYYY (required)
 * - state: filter by state (optional)
 * - crime_type: filter by crime type (optional)
 */
router.get('/time-periods', requireAuth, async (req, res) => {
  try {
    const { periods, state, crime_type } = req.query;

    if (!periods) {
      return res.status(400).json({
        ok: false,
        error: 'periods parameter is required'
      });
    }

    const periodList = periods.split(',').map(p => p.trim());
    const filters = {};
    if (state) filters.state = state;
    if (crime_type) filters.crime_type = crime_type;

    const result = await comparativeAnalysisService.compareTimePeriods(periodList, filters);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /time-periods endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to compare time periods'
    });
  }
});

/**
 * GET /api/comparative/crime-types
 * Compare crime statistics across crime types
 * 
 * Query Parameters:
 * - crime_types: comma-separated list of crime types (required)
 * - state: filter by state (optional)
 * - year: filter by year (optional)
 */
router.get('/crime-types', requireAuth, async (req, res) => {
  try {
    const { crime_types, state, year } = req.query;

    if (!crime_types) {
      return res.status(400).json({
        ok: false,
        error: 'crime_types parameter is required'
      });
    }

    const typeList = crime_types.split(',').map(t => t.trim());
    const filters = {};
    if (state) filters.state = state;
    if (year) filters.year = parseInt(year);

    const result = await comparativeAnalysisService.compareCrimeTypes(typeList, filters);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /crime-types endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to compare crime types'
    });
  }
});

/**
 * GET /api/comparative/benchmarks
 * Calculate benchmarks for crime statistics
 * 
 * Query Parameters:
 * - state: filter by state (optional)
 * - crime_type: filter by crime type (optional)
 * - year: filter by year (optional)
 */
router.get('/benchmarks', requireAuth, async (req, res) => {
  try {
    const { state, crime_type, year } = req.query;

    const filters = {};
    if (state) filters.state = state;
    if (crime_type) filters.crime_type = crime_type;
    if (year) filters.year = parseInt(year);

    const result = await comparativeAnalysisService.calculateBenchmarks(filters);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /benchmarks endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to calculate benchmarks'
    });
  }
});

/**
 * GET /api/comparative/metrics
 * Get performance metrics for comparison
 * 
 * Query Parameters:
 * - state: filter by state (optional)
 * - crime_type: filter by crime type (optional)
 * - year: filter by year (optional)
 */
router.get('/metrics', requireAuth, async (req, res) => {
  try {
    const { state, crime_type, year } = req.query;

    const filters = {};
    if (state) filters.state = state;
    if (crime_type) filters.crime_type = crime_type;
    if (year) filters.year = parseInt(year);

    const result = await comparativeAnalysisService.getPerformanceMetrics(filters);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /metrics endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to get performance metrics'
    });
  }
});

/**
 * GET /api/comparative/trends
 * Compare trends between datasets
 * 
 * Query Parameters:
 * - dataset1: first dataset filter (JSON string)
 * - dataset2: second dataset filter (JSON string)
 */
router.get('/trends', requireAuth, async (req, res) => {
  try {
    const { dataset1, dataset2 } = req.query;

    if (!dataset1 || !dataset2) {
      return res.status(400).json({
        ok: false,
        error: 'dataset1 and dataset2 parameters are required'
      });
    }

    const data1 = typeof dataset1 === 'string' ? JSON.parse(dataset1) : dataset1;
    const data2 = typeof dataset2 === 'string' ? JSON.parse(dataset2) : dataset2;

    const result = await comparativeAnalysisService.compareTrends(data1, data2);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /trends endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to compare trends'
    });
  }
});

/**
 * POST /api/comparative/statistical-test
 * Perform statistical test on two datasets
 * 
 * Body Parameters:
 * - data1: first dataset (array)
 * - data2: second dataset (array)
 * - test_type: type of test (t-test, chi-square, etc.)
 */
router.post('/statistical-test', requireAuth, async (req, res) => {
  try {
    const { data1, data2, test_type } = req.body;

    if (!data1 || !data2) {
      return res.status(400).json({
        ok: false,
        error: 'data1 and data2 are required'
      });
    }

    const result = await comparativeAnalysisService.performStatisticalTest(
      data1,
      data2,
      test_type || 't-test'
    );

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /statistical-test endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to perform statistical test'
    });
  }
});

/**
 * GET /api/comparative/report
 * Generate comprehensive comparison report
 * 
 * Query Parameters:
 * - analysis: analysis data (JSON string)
 */
router.get('/report', requireAuth, async (req, res) => {
  try {
    const { analysis } = req.query;

    if (!analysis) {
      return res.status(400).json({
        ok: false,
        error: 'analysis parameter is required'
      });
    }

    const analysisData = typeof analysis === 'string' ? JSON.parse(analysis) : analysis;
    const result = await comparativeAnalysisService.generateReport(analysisData);

    res.json({
      ok: true,
      data: result
    });
  } catch (error) {
    console.error('Error in /report endpoint:', error);
    res.status(500).json({
      ok: false,
      error: error.message || 'Failed to generate report'
    });
  }
});

  return router;
}

