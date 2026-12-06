const app = require('./app');

const port = process.env.PORT || 4000;
const server = app.listen(port, () => console.log(`[peoplecore-backend] listening on ${port}`));

function shutdown(signal) {
  console.log(`[peoplecore-backend] received ${signal}, shutting down gracefully`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
