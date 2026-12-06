const { Queue } = require('bullmq');
const { makeConnection } = require('../config/redis');

let queue;
function getPayrollQueue() {
  if (queue) return queue;
  const connection = makeConnection();
  if (!connection) return null;
  queue = new Queue('payroll-runs', { connection });
  return queue;
}

module.exports = { getPayrollQueue };
