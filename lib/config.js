/**
 * Configuration loader for palyan-cli.
 * Priority: CLI flags > env vars > ~/.palyanrc > defaults
 */

const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  host: 'localhost',
  nsPort: 3475,
  gamePort: 3471,
  opsPort: 3472,
  auth: '',
  bridgeUrl: '',
  bridgeSecret: ''
};

function loadRcFile() {
  const rcPath = path.join(process.env.HOME || '~', '.palyanrc');
  try {
    if (fs.existsSync(rcPath)) {
      return JSON.parse(fs.readFileSync(rcPath, 'utf8'));
    }
  } catch (e) {
    // Silently fall through to defaults
  }
  return {};
}

function loadEnv() {
  const env = {};
  if (process.env.PALYAN_HOST) env.host = process.env.PALYAN_HOST;
  if (process.env.PALYAN_PORT) env.nsPort = parseInt(process.env.PALYAN_PORT, 10);
  if (process.env.PALYAN_AUTH) env.auth = process.env.PALYAN_AUTH;
  if (process.env.PALYAN_BRIDGE_URL) env.bridgeUrl = process.env.PALYAN_BRIDGE_URL;
  if (process.env.PALYAN_BRIDGE_SECRET) env.bridgeSecret = process.env.PALYAN_BRIDGE_SECRET;
  return env;
}

function getConfig(cliOpts = {}) {
  const rc = loadRcFile();
  const env = loadEnv();

  const config = { ...DEFAULTS, ...rc, ...env };

  // CLI flags override everything
  if (cliOpts.host) config.host = cliOpts.host;
  if (cliOpts.port) config.nsPort = parseInt(cliOpts.port, 10);
  if (cliOpts.auth) config.auth = cliOpts.auth;

  // Build base URLs
  config.nsUrl = `http://${config.host}:${config.nsPort}/mcp`;
  config.gameUrl = `http://${config.host}:${config.gamePort}/mcp`;
  config.opsUrl = `http://${config.host}:${config.opsPort}/mcp`;

  return config;
}

module.exports = { getConfig, DEFAULTS };
