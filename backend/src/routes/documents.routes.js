const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const docSchema = z.object({ employeeId: z.string().uuid(), docType: z.string().min(1), fileName: z.string().min(1) });

router.post('/', validateBody(docSchema), async (req, res, next) => {
  try {
    const b = req.body;
    const result = await query(
      `INSERT INTO documents (employee_id, doc_type, file_name, uploaded_by) VALUES ($1,$2,$3,$4) RETURNING *`,
      [b.employeeId, b.docType, b.fileName, req.user.sub]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.get('/employees/:employeeId', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM documents WHERE employee_id=$1 ORDER BY created_at DESC', [req.params.employeeId]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
