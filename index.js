// Dependencies
const { loadConfig } = require('./config');
const { createLogger } = require('./lib/logger');
const { startServers } = require('./lib/server');

const logger = createLogger();

async function main() {
  const config = loadConfig();
  const { stop } = await startServers(config, logger);

  // graceful shutdown
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      logger.info('shutting down', { signal });
      stop().then(() => process.exit(0));
    });
  }
}

main().catch((error) => {
  logger.error('could not start', { error: error.message });
  process.exitCode = 1;
});
