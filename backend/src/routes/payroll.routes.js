const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ApiError } = require('../middleware/errorHandler');
const { getPayrollQueue } = require('../jobs/queue');
const { runPayroll } = require('../services/payrollRunner');

const router = express.Router();
router.use(requireAuth);

const periodSchema = z.object({ periodStart: z.string(), periodEnd: z.string() });

router.post('/periods', requireRole('payroll_specialist', 'administrator'), validateBody(periodSchema), async (req, res, next) => {
  try {
    const result = await query(
      `INSERT INTO payroll_periods (org_id, period_start, period_end) VALUES ($1,$2,$3) RETURNING *`,
      [req.user.orgId, req.body.periodStart, req.body.periodEnd]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return next(new ApiError(409, 'duplicate', 'A payroll period for these dates already exists'));
    next(err);
  }
});

router.get('/periods', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM payroll_periods WHERE org_id=$1 ORDER BY period_start DESC', [req.user.orgId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// When REDIS_URL is configured (local docker-compose / full deployments), the run is enqueued
// as a retry-safe background job for automation-worker. When it isn't (this deployment's
// Render free tier has no Redis service), the same idempotent logic runs inline instead —
// a documented trade-off: smaller payroll runs stay correct and safe to retry either way.
router.post('/periods/:id/run', requireRole('payroll_specialist', 'administrator'), async (req, res, next) => {
  try {
    const periodResult = await query('SELECT * FROM payroll_periods WHERE id=$1 AND org_id=$2', [req.params.id, req.user.orgId]);
    const period = periodResult.rows[0];
    if (!period) throw new ApiError(404, 'not_found', 'Payroll period not found');
    await query(`UPDATE payroll_periods SET status='processing' WHERE id=$1`, [period.id]);

    const queue = getPayrollQueue();
    if (queue) {
      await queue.add('run-payroll', { payrollPeriodId: period.id, orgId: req.user.orgId }, {
        jobId: `payroll-run-${period.id}`, // idempotent: re-posting the same run is deduped by job id
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      });
      return res.status(202).json({ data: { payrollPeriodId: period.id, status: 'processing' } });
    }

    try {
      await runPayroll(period.id);
      res.status(200).json({ data: { payrollPeriodId: period.id, status: 'completed' } });
    } catch (runErr) {
      await query(`UPDATE payroll_periods SET status='failed' WHERE id=$1`, [period.id]).catch(() => {});
      throw runErr;
    }
  } catch (err) { next(err); }
});

router.get('/payslips/:employeeId', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT ps.* FROM payslips ps JOIN employees e ON e.id = ps.employee_id
       WHERE ps.employee_id=$1 AND e.org_id=$2 ORDER BY ps.generated_at DESC`,
      [req.params.employeeId, req.user.orgId]
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
