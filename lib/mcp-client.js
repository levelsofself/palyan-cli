/**
 * MCP client - makes JSON-RPC 2.0 calls to NS/Game/Ops MCP servers.
 */

const { getConfig } = require('./config');

let idCounter = 1;

async function callMcp(serverUrl, toolName, args = {}, authToken) {
  const payload = {
    jsonrpc: '2.0',
    id: idCounter++,
    method: 'tools/call',
    params: {
      name: toolName,
      arguments: args
    }
  };

  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(serverUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error(`MCP server returned HTTP ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();

  if (data.error) {
    throw new Error(`MCP error: ${data.error.message || JSON.stringify(data.error)}`);
  }

  return data.result;
}

async function callNs(toolName, args = {}, config) {
  config = config || getConfig();
  return callMcp(config.nsUrl, toolName, args, config.auth);
}

async function callGame(toolName, args = {}, config) {
  config = config || getConfig();
  return callMcp(config.gameUrl, toolName, args, config.auth);
}

async function callOps(toolName, args = {}, config) {
  config = config || getConfig();
  return callMcp(config.opsUrl, toolName, args, config.auth);
}

async function callBridge(toolName, args = {}, port, config) {
  config = config || getConfig();
  if (!config.bridgeUrl || !config.bridgeSecret) {
    throw new Error('Bridge not configured. Set PALYAN_BRIDGE_URL and PALYAN_BRIDGE_SECRET.');
  }

  const innerPayload = JSON.stringify({
    jsonrpc: '2.0',
    id: idCounter++,
    method: 'tools/call',
    params: { name: toolName, arguments: args }
  });

  const cmd = `curl -s -X POST http://localhost:${port}/mcp -H "Content-Type: application/json" -d '${innerPayload}'`;

  const res = await fetch(config.bridgeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: config.bridgeSecret, cmd })
  });

  if (!res.ok) {
    throw new Error(`Bridge returned HTTP ${res.status}`);
  }

  return res.json();
}

module.exports = { callNs, callGame, callOps, callBridge, callMcp };
