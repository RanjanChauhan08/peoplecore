require('dotenv').config();
const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const fetch = require('node-fetch');
const { Pool } = require('pg');

const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const PAYROLL_SERVICE_URL = process.env.PAYROLL_SERVICE_URL || 'http://localhost:8000';

// Processing is idempotent: it's always safe to re-run the same payroll period — payslip rows
// are upserted on (payroll_period_id, employee_id), so a retried/failed job never double-pays.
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
      timeout: 10000,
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

const worker = new Worker(
  'payroll-runs',
  async (job) => {
    try {
      await runPayroll(job.data.payrollPeriodId);
    } catch (err) {
      await pool.query(`UPDATE payroll_periods SET status='failed' WHERE id=$1`, [job.data.payrollPeriodId]).catch(() => {});
      throw err; // let BullMQ retry per the job's attempts/backoff config
    }
  },
  { connection, concurrency: 2 }
);

worker.on('completed', (job) => console.log(`[worker] payroll run ${job.id} completed`));
worker.on('failed', (job, err) => console.error(`[worker] payroll run ${job?.id} failed:`, err.message));

function shutdown(signal) {
  console.log(`[worker] received ${signal}, shutting down gracefully`);
  worker.close().finally(() => process.exit(0));
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

console.log('[worker] listening for payroll-runs jobs');
