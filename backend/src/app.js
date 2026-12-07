require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const employeesRoutes = require('./routes/employees.routes');
const departmentsRoutes = require('./routes/departments.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const leaveRoutes = require('./routes/leave.routes');
const payrollRoutes = require('./routes/payroll.routes');
const performanceRoutes = require('./routes/performance.routes');
const documentsRoutes = require('./routes/documents.routes');
const auditRoutes = require('./routes/audit.routes');

const app = express();

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PeopleCore API is running successfully!',
    version: '1.0.0',
    status: 'Live'
  });
});

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('x-request-id', req.id);
  next();
});

app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/readyz', (req, res) => res.status(200).json({ status: 'ready' }));

const v1 = express.Router();
v1.use('/auth', authRoutes);
v1.use('/employees', employeesRoutes);
v1.use('/departments', departmentsRoutes);
v1.use('/attendance', attendanceRoutes);
v1.use('/leave', leaveRoutes);
v1.use('/payroll', payrollRoutes);
v1.use('/performance', performanceRoutes);
v1.use('/documents', documentsRoutes);
v1.use('/audit-logs', auditRoutes);
app.use('/api/v1', v1);

app.use((req, res) => res.status(404).json({ error: { code: 'not_found', message: 'Route not found' } }));
app.use(errorHandler);

module.exports = app;
