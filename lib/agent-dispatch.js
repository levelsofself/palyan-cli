/**
 * Agent dispatch - wraps run-agent.sh, reads agent configs from settings.json.
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const SETTINGS_PATH = '/root/.claude/settings.json';
const AGENT_SCRIPT = '/root/family-workers/run-agent.sh';
const DISPATCHER_STATE = '/root/family-data/dispatcher-state.json';
const LOGS_DIR = '/root/family-logs';

function getAgents() {
  try {
    const settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    return settings.agents || {};
  } catch (e) {
    return {};
  }
}

function getDispatcherState() {
  try {
    return JSON.parse(fs.readFileSync(DISPATCHER_STATE, 'utf8'));
  } catch {
    return {};
  }
}

function listAgents() {
  const agents = getAgents();
  const state = getDispatcherState();
  const result = [];

  for (const [id, agent] of Object.entries(agents)) {
    const agentState = state[id] || {};
    result.push({
      id,
      description: agent.description || '',
      model: agent.model || 'sonnet',
      status: agentState.status || 'idle',
      lastRun: agentState.lastRun || 'never'
    });
  }

  return result;
}

function dispatchAgent(agentName, task, budget = '1.00') {
  if (!fs.existsSync(AGENT_SCRIPT)) {
    throw new Error(`Agent script not found: ${AGENT_SCRIPT}`);
  }

  const agents = getAgents();
  if (!agents[agentName]) {
    throw new Error(`Unknown agent: ${agentName}. Available: ${Object.keys(agents).join(', ')}`);
  }

  // Write task file
  const taskFile = `/tmp/palyan-task-${agentName}-${Date.now()}.txt`;
  fs.writeFileSync(taskFile, task);

  // Launch in background
  const child = spawn('bash', [AGENT_SCRIPT, agentName, task, budget], {
    detached: true,
    stdio: 'ignore',
    cwd: '/root'
  });
  child.unref();

  return {
    agent: agentName,
    task,
    budget,
    pid: child.pid,
    taskFile
  };
}

function getAgentLogs(agentName, lines = 50) {
  try {
    // Find most recent log for this agent
    const files = fs.readdirSync(LOGS_DIR)
      .filter(f => f.startsWith(`agent-${agentName}`))
      .sort()
      .reverse();

    if (files.length === 0) {
      return `No logs found for agent: ${agentName}`;
    }

    const logPath = path.join(LOGS_DIR, files[0]);
    const content = fs.readFileSync(logPath, 'utf8');
    const allLines = content.split('\n');
    return allLines.slice(-lines).join('\n');
  } catch (e) {
    return `Error reading logs: ${e.message}`;
  }
}

module.exports = { getAgents, listAgents, dispatchAgent, getAgentLogs, getDispatcherState };
