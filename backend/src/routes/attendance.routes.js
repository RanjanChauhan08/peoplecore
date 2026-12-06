const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(requireAuth);

const eventSchema = z.object({
  employeeId: z.string().uuid(),
  eventType: z.enum(['check_in', 'check_out']),
  eventTime: z.string(),
  idempotencyKey: z.string().min(1),
});

// Idempotent: retrying the same check-in/out with the same idempotencyKey is a no-op, not a duplicate record.
router.post('/events', validateBody(eventSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO attendance_events (employee_id, event_type, event_time, idempotency_key)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (employee_id, idempotency_key) DO UPDATE SET event_type = EXCLUDED.event_type
       RETURNING *`,
      [b.employeeId, b.eventType, b.eventTime, b.idempotencyKey]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.get('/employees/:employeeId', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const params = [req.params.employeeId];
    let sql = 'SELECT * FROM attendance_events WHERE employee_id=$1';
    if (from) { params.push(from); sql += ` AND event_time >= $${params.length}`; }
    if (to) { params.push(to); sql += ` AND event_time <= $${params.length}`; }
    sql += ' ORDER BY event_time DESC LIMIT 200';
    const result = await query(sql, params);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
