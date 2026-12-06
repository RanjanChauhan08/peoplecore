const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const reviewSchema = z.object({
  employeeId: z.string().uuid(),
  reviewPeriod: z.string().min(1),
  rating: z.number().min(1).max(5).optional(),
  comments: z.string().optional(),
});

router.post('/', requireRole('manager', 'hr_officer', 'administrator'), validateBody(reviewSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO performance_reviews (employee_id, reviewer_id, review_period, rating, comments)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [b.employeeId, req.user.sub, b.reviewPeriod, b.rating || null, b.comments || null]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.get('/employees/:employeeId', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM performance_reviews WHERE employee_id=$1 ORDER BY created_at DESC', [req.params.employeeId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
