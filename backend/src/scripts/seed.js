require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const sqlPath = path.join(__dirname, '..', '..', 'database', 'seed', 'seed.sql');
  const sql = fs.readFileSync(sqlPath, 'utf-8');
  await pool.query(sql);

  const orgId = '00000000-0000-0000-0000-000000000001';
  const passwordHash = await bcrypt.hash('Passw0rd!', 10);
  const demoUsers = [
    ['00000000-0000-0000-0000-000000000031', 'admin@peoplecoredemo.test', 'Harper HR', 'hr_officer'],
    ['00000000-0000-0000-0000-000000000032', 'manager@peoplecoredemo.test', 'Morgan Manager', 'manager'],
    ['00000000-0000-0000-0000-000000000033', 'employee@peoplecoredemo.test', 'Riley Rep', 'employee'],
    ['00000000-0000-0000-0000-000000000034', 'payroll@peoplecoredemo.test', 'Parker Payroll', 'payroll_specialist'],
  ];
  for (const [employeeId, email, name, role] of demoUsers) {
    await pool.query(
      `INSERT INTO users (org_id, employee_id, email, password_hash, name, role) VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (org_id, email) DO NOTHING`,
      [orgId, employeeId, email, passwordHash, name, role]
    );
  }
  await pool.end();
  console.log('[seed] done. Demo users created with password: Passw0rd!');
}

main().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
