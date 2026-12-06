const express = require('express');
const { z } = require('zod');
const { query, pool } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(requireAuth);

const requestSchema = z.object({
  employeeId: z.string().uuid(),
  leaveTypeId: z.string().uuid(),
  startDate: z.string(),
  endDate: z.string(),
  daysRequested: z.number().positive(),
  reason: z.string().optional(),
});

router.post('/requests', validateBody(requestSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO leave_requests (employee_id, leave_type_id, start_date, end_date, days_requested, reason)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [b.employeeId, b.leaveTypeId, b.startDate, b.endDate, b.daysRequested, b.reason || null]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.get('/requests', async (req, res, next) => {
  try {
    const { employee_id: employeeId, status } = req.query;
    const conditions = [];
    const params = [];
    if (employeeId) { params.push(employeeId); conditions.push(`employee_id = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(`SELECT * FROM leave_requests ${where} ORDER BY created_at DESC LIMIT 200`, params);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// Approval debits the leave balance inside one transaction so a request can never be approved
// twice or leave the balance inconsistent if the debit fails.
router.patch('/requests/:id/decision', requireRole('manager', 'hr_officer', 'administrator'), async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { decision } = req.body; // 'approved' | 'rejected'
    if (!['approved', 'rejected'].includes(decision)) {
      throw new ApiError(400, 'validation_error', 'decision must be approved or rejected');
    }
    await client.query('BEGIN');
    const reqResult = await client.query(
      `SELECT * FROM leave_requests WHERE id=$1 AND status='pending' FOR UPDATE`,
      [req.params.id]
    );
    const leaveRequest = reqResult.rows[0];
    if (!leaveRequest) throw new ApiError(404, 'not_found', 'Pending leave request not found');

    if (decision === 'approved') {
      const year = new Date(leaveRequest.start_date).getFullYear();
      const balanceResult = await client.query(
        `SELECT * FROM leave_balances WHERE employee_id=$1 AND leave_type_id=$2 AND year=$3 FOR UPDATE`,
        [leaveRequest.employee_id, leaveRequest.leave_type_id, year]
      );
      const balance = balanceResult.rows[0];
      if (!balance || Number(balance.balance_days) < Number(leaveRequest.days_requested)) {
        throw new ApiError(409, 'insufficient_balance', 'Not enough leave balance to approve this request');
      }
      await client.query(
        `UPDATE leave_balances SET balance_days = balance_days - $1 WHERE id=$2`,
        [leaveRequest.days_requested, balance.id]
      );
    }

    const updated = await client.query(
      `UPDATE leave_requests SET status=$1, approver_id=$2, decided_at=now() WHERE id=$3 RETURNING *`,
      [decision, req.user.sub, req.params.id]
    );
    await client.query('COMMIT');
    res.json({ data: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

router.get('/balances/:employeeId', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM leave_balances WHERE employee_id=$1', [req.params.employeeId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
