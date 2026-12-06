const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const deptSchema = z.object({ name: z.string().min(1), parentDepartmentId: z.string().uuid().optional() });

router.get('/', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM departments WHERE org_id=$1 ORDER BY name', [req.user.orgId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.post('/', requireRole('hr_officer', 'administrator'), validateBody(deptSchema), async (req, res, next) => {
  try {
    const result = await query(
      'INSERT INTO departments (org_id, name, parent_department_id) VALUES ($1,$2,$3) RETURNING *',
      [req.user.orgId, req.body.name, req.body.parentDepartmentId || null]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
