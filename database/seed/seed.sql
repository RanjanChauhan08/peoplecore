-- Demo org/department/employee data (idempotent via fixed IDs)
INSERT INTO organizations (id, name) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Acme PeopleCore Demo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO departments (id, org_id, name) VALUES
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Engineering'),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'Human Resources'),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Finance')
ON CONFLICT (id) DO NOTHING;

INSERT INTO leave_types (id, org_id, name, default_annual_days) VALUES
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', 'Paid Leave', 18),
  ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000001', 'Sick Leave', 10)
ON CONFLICT (id) DO NOTHING;

INSERT INTO employees (id, org_id, department_id, employee_code, full_name, email, title, date_of_joining, status) VALUES
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000012', 'EMP-001', 'Harper HR', 'admin@peoplecoredemo.test', 'HR Officer', '2024-01-10', 'active'),
  ('00000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000011', 'EMP-002', 'Morgan Manager', 'manager@peoplecoredemo.test', 'Engineering Manager', '2024-02-15', 'active'),
  ('00000000-0000-0000-0000-000000000033', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000011', 'EMP-003', 'Riley Rep', 'employee@peoplecoredemo.test', 'Software Engineer', '2024-03-01', 'active'),
  ('00000000-0000-0000-0000-000000000034', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'EMP-004', 'Parker Payroll', 'payroll@peoplecoredemo.test', 'Payroll Specialist', '2024-01-20', 'active')
ON CONFLICT (id) DO NOTHING;

UPDATE employees SET manager_id = '00000000-0000-0000-0000-000000000032'
  WHERE id = '00000000-0000-0000-0000-000000000033';

INSERT INTO salary_components (employee_id, component_type, name, amount, is_percentage) VALUES
  ('00000000-0000-0000-0000-000000000033', 'basic', 'Basic Salary', 50000, false),
  ('00000000-0000-0000-0000-000000000033', 'hra', 'House Rent Allowance', 20, true),
  ('00000000-0000-0000-0000-000000000033', 'allowance', 'Transport Allowance', 2000, false),
  ('00000000-0000-0000-0000-000000000033', 'tax', 'Income Tax', 10, true)
ON CONFLICT DO NOTHING;

INSERT INTO leave_balances (employee_id, leave_type_id, year, balance_days) VALUES
  ('00000000-0000-0000-0000-000000000033', '00000000-0000-0000-0000-000000000021', 2026, 18),
  ('00000000-0000-0000-0000-000000000033', '00000000-0000-0000-0000-000000000022', 2026, 10)
ON CONFLICT (employee_id, leave_type_id, year) DO NOTHING;
