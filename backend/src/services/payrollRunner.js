const fetch = global.fetch || require('node-fetch');
const { pool } = require('../config/db');

const PAYROLL_SERVICE_URL = process.env.PAYROLL_SERVICE_URL || 'http://localhost:8000';

// Shared by the synchronous fallback path (no Redis/worker deployed) and, when REDIS_URL is
// set, by the automation-worker's queued path — same idempotent upsert either way, so a
// payroll period can always be safely re-run.
async function runPayroll(payrollPeriodId) {
  const periodResult = await pool.query('SELECT * FROM payroll_periods WHERE id=$1', [payrollPeriodId]);
  const period = periodResult.rows[0];
  if (!period) throw new Error(`payroll period ${payrollPeriodId} not found`);

  const employeesResult = await pool.query('SELECT id FROM employees WHERE org_id=$1 AND status=$2', [period.org_id, 'active']);

  for (const emp of employeesResult.rows) {
    const componentsResult = await pool.query('SELECT * FROM salary_components WHERE employee_id=$1', [emp.id]);
    const resp = await fetch(`${PAYROLL_SERVICE_URL}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ components: componentsResult.rows.map((c) => ({
        component_type: c.component_type, name: c.name, amount: Number(c.amount), is_percentage: c.is_percentage,
      })) }),
    });
    if (!resp.ok) throw new Error(`payroll-service error ${resp.status} for employee ${emp.id}`);
    const calc = await resp.json();

    await pool.query(
      `INSERT INTO payslips (payroll_period_id, employee_id, gross_pay, total_deductions, net_pay, breakdown)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (payroll_period_id, employee_id)
       DO UPDATE SET gross_pay=EXCLUDED.gross_pay, total_deductions=EXCLUDED.total_deductions,
                     net_pay=EXCLUDED.net_pay, breakdown=EXCLUDED.breakdown, generated_at=now()`,
      [payrollPeriodId, emp.id, calc.gross_pay, calc.total_deductions, calc.net_pay, JSON.stringify(calc)]
    );
  }

  await pool.query(`UPDATE payroll_periods SET status='completed' WHERE id=$1`, [payrollPeriodId]);
}

module.exports = { runPayroll };
