const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();
router.use(requireAuth);

const employeeSchema = z.object({
  departmentId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
  employeeCode: z.string().min(1),
  fullName: z.string().min(1),
  email: z.string().email(),
  title: z.string().optional(),
  dateOfJoining: z.string().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const { department_id: departmentId, status, page = '1', pageSize = '20' } = req.query;
    const conditions = ['org_id = $1'];
    const params = [req.user.orgId];
    if (departmentId) { params.push(departmentId); conditions.push(`department_id = $${params.length}`); }
    if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
    const limit = Math.min(parseInt(pageSize, 10) || 20, 100);
    const offset = (Math.max(parseInt(page, 10) || 1, 1) - 1) * limit;
    params.push(limit, offset);
    const result = await query(
      `SELECT * FROM employees WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ data: result.rows, page: Number(page), pageSize: limit });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM employees WHERE id=$1 AND org_id=$2', [req.params.id, req.user.orgId]);
    if (!result.rows[0]) throw new ApiError(404, 'not_found', 'Employee not found');
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.post('/', requireRole('hr_officer', 'administrator'), validateBody(employeeSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO employees (org_id, department_id, manager_id, employee_code, full_name, email, title, date_of_joining)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.orgId, b.departmentId || null, b.managerId || null, b.employeeCode, b.fullName, b.email, b.title || null, b.dateOfJoining || null]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return next(new ApiError(409, 'duplicate', 'Employee code or email already exists'));
    next(err);
  }
});

router.patch('/:id/offboard', requireRole('hr_officer', 'administrator'), async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE employees SET status='offboarding' WHERE id=$1 AND org_id=$2 RETURNING *`,
      [req.params.id, req.user.orgId]
    );
    if (!result.rows[0]) throw new ApiError(404, 'not_found', 'Employee not found');
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
