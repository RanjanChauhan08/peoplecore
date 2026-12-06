const express = require('express');
const { query } = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('administrator', 'hr_officer'));

router.get('/', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM audit_logs WHERE org_id=$1 ORDER BY created_at DESC LIMIT 200', [req.user.orgId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
