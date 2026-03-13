#!/usr/bin/env node

/**
 * palyan - Governance and operations CLI for multi-agent AI systems.
 * Wraps Nervous System MCP, Game MCP, Ops MCP, and agent dispatch.
 */

const { Command } = require('commander');
const { getConfig } = require('../lib/config');
const { callNs } = require('../lib/mcp-client');
const { listAgents, dispatchAgent, getAgentLogs } = require('../lib/agent-dispatch');
const { generateAllCards, getSingleCard, loadFamilyRoles } = require('../lib/a2a-cards');
const fmt = require('../lib/formatter');
const fs = require('fs');
const path = require('path');

const program = new Command();

program
  .name('palyan')
  .description('Governance and operations CLI for multi-agent AI systems')
  .version('1.0.0')
  .option('--host <host>', 'MCP server host')
  .option('--port <port>', 'NS MCP server port')
  .option('--auth <token>', 'Authentication token');

// Helper to get config from global opts
function cfg() {
  const opts = program.opts();
  return getConfig(opts);
}

// Helper to handle MCP call errors
async function run(fn) {
  try {
    await fn();
  } catch (e) {
    fmt.error(e.message);
    process.exit(1);
  }
}

// ==========================================
// LAYER 1 - Governance commands (NS MCP)
// ==========================================

program
  .command('status')
  .description('System health - RAM, disk, CPU, process states, crash counts')
  .action(() => run(async () => {
    fmt.header('System Health Status');
    const result = await callNs('get_health_status', {}, cfg());
    fmt.mcpResult(result);
  }));

// -- Audit subcommands --
const audit = program.command('audit').description('Audit and compliance commands');

audit
  .command('full')
  .description('Full drift audit across all systems')
  .action(() => run(async () => {
    fmt.header('Full Drift Audit');
    const result = await callNs('drift_audit', { scope: 'full' }, cfg());
    fmt.mcpResult(result);
  }));

// Default audit (no subcommand) runs full
audit
  .action(() => run(async () => {
    fmt.header('Full Drift Audit');
    const result = await callNs('drift_audit', { scope: 'full' }, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('drift')
  .description('Drift audit with specific scopes')
  .option('--scope <scope>', 'Scopes: roles,versions,files,processes', 'roles,versions,files,processes')
  .action((opts) => run(async () => {
    fmt.header('Drift Audit');
    const result = await callNs('drift_audit', { scope: opts.scope }, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('security')
  .description('Vulnerability scan')
  .action(() => run(async () => {
    fmt.header('Security Audit');
    const result = await callNs('security_audit', {}, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('compliance')
  .description('Bot standards validation')
  .action(() => run(async () => {
    fmt.header('Bot Compliance Check');
    const result = await callNs('bot_compliance_check', {}, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('pages')
  .description('Public page health check')
  .action(() => run(async () => {
    fmt.header('Page Health Check');
    const result = await callNs('page_health', { page: 'all' }, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('chain')
  .description('Tamper-proof log integrity verification')
  .action(() => run(async () => {
    fmt.header('Audit Chain Verification');
    const result = await callNs('verify_audit_chain', {}, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('deps')
  .description('Dependency mapping')
  .action(() => run(async () => {
    fmt.header('Dependency Check');
    const result = await callNs('check_dependencies', {}, cfg());
    fmt.mcpResult(result);
  }));

audit
  .command('pre-publish')
  .description('Scan before npm publish')
  .action(() => run(async () => {
    fmt.header('Pre-publish Audit');
    const result = await callNs('pre_publish_audit', {}, cfg());
    fmt.mcpResult(result);
  }));

// -- Top-level governance commands --

program
  .command('snapshot')
  .description('Full system snapshot with rollback script')
  .action(() => run(async () => {
    fmt.header('Creating Snapshot');
    const result = await callNs('create_snapshot', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('usage [days]')
  .description('Token usage per bot per day')
  .action((days) => run(async () => {
    const d = parseInt(days, 10) || 3;
    fmt.header(`Usage Report (${d} days)`);
    const result = await callNs('usage_report', { days: d }, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('diff')
  .description('What changed since last session')
  .action(() => run(async () => {
    fmt.header('Session Diff');
    const result = await callNs('check_session_diff', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('self-check')
  .description('NS self-diagnosis')
  .action(() => run(async () => {
    fmt.header('Nervous System Self-Check');
    const result = await callNs('self_check', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('kill')
  .description('Emergency stop all (requires --confirm)')
  .option('--confirm', 'Confirm emergency kill')
  .action((opts) => run(async () => {
    if (!opts.confirm) {
      fmt.error('Emergency kill requires --confirm flag. This will stop ALL processes.');
      process.exit(1);
    }
    fmt.header('EMERGENCY KILL SWITCH');
    fmt.warn('Stopping all processes...');
    const result = await callNs('emergency_kill_switch', { source: 'palyan-cli' }, cfg());
    fmt.mcpResult(result);
  }));

// -- Session commands --
const session = program.command('session').description('Session management');

session
  .command('close')
  .description('End-of-session: drift audit + propagators')
  .action(() => run(async () => {
    fmt.header('Session Close');
    const result = await callNs('session_close', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('propagate')
  .description('Run all 3 propagators')
  .action(() => run(async () => {
    fmt.header('Auto Propagate');
    const result = await callNs('auto_propagate', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('fix-drift')
  .description('Auto-fix doc drift')
  .action(() => run(async () => {
    fmt.header('Fix Doc Drift');
    const result = await callNs('fix_doc_drift', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('test-deploy')
  .description('5-step test pipeline')
  .action(() => run(async () => {
    fmt.header('Test Deployment Pipeline');
    const result = await callNs('test_deployment', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('framework')
  .description('Display NS behavioral rules')
  .action(() => run(async () => {
    fmt.header('Nervous System Framework');
    const result = await callNs('get_framework', {}, cfg());
    fmt.mcpResult(result);
  }));

program
  .command('info [topic]')
  .description('NS documentation (topics: overview, origin_story, implementation_guide, problem_it_solves, stats)')
  .action((topic) => run(async () => {
    const t = topic || 'overview';
    fmt.header(`Nervous System Info: ${t}`);
    const result = await callNs('get_nervous_system_info', { topic: t }, cfg());
    fmt.mcpResult(result);
  }));

// ==========================================
// LAYER 2 - Dispatch commands
// ==========================================

program
  .command('agents')
  .description('List all configured agents with status')
  .action(() => {
    fmt.header('Configured Agents');
    const agents = listAgents();
    if (agents.length === 0) {
      fmt.warn('No agents configured');
      return;
    }
    fmt.table(
      ['ID', 'Description', 'Model', 'Status'],
      agents.map(a => [a.id, a.description.substring(0, 60), a.model, a.status])
    );
  });

program
  .command('dispatch <agent> <task>')
  .description('Dispatch a background agent with a task')
  .option('--budget <usd>', 'Budget in USD', '1.00')
  .action((agent, task, opts) => {
    try {
      fmt.header(`Dispatching Agent: ${agent}`);
      const result = dispatchAgent(agent, task, opts.budget);
      fmt.success(`Agent ${result.agent} dispatched (PID: ${result.pid})`);
      fmt.info(`Task: ${task}`);
      fmt.info(`Budget: $${result.budget}`);
      fmt.info(`Logs: palyan logs ${agent}`);
    } catch (e) {
      fmt.error(e.message);
      process.exit(1);
    }
  });

program
  .command('logs <agent>')
  .description('Tail agent logs')
  .option('-n, --lines <n>', 'Number of lines', '50')
  .action((agent, opts) => {
    fmt.header(`Logs: ${agent}`);
    const logs = getAgentLogs(agent, parseInt(opts.lines, 10));
    console.log(logs);
  });

program
  .command('scan <lane>')
  .description('Trigger Kris 3C scanner (gov, grants, jobs)')
  .action((lane) => {
    const validLanes = ['gov', 'grants', 'jobs'];
    if (!validLanes.includes(lane)) {
      fmt.error(`Invalid lane: ${lane}. Valid: ${validLanes.join(', ')}`);
      process.exit(1);
    }
    try {
      fmt.header(`3C Scanner: ${lane}`);
      const { execSync } = require('child_process');
      const scriptPath = '/root/dept-kris/kris-3c-scanner.py';
      if (!fs.existsSync(scriptPath)) {
        fmt.error(`Scanner not found: ${scriptPath}`);
        process.exit(1);
      }
      const output = execSync(`python3 ${scriptPath} --lane ${lane}`, {
        timeout: 120000,
        encoding: 'utf8'
      });
      console.log(output);
    } catch (e) {
      fmt.error(`Scanner failed: ${e.message}`);
      process.exit(1);
    }
  });

program
  .command('inbox')
  .description('Read latest inbox triage')
  .action(() => {
    fmt.header('Inbox Triage');
    try {
      const dataDir = '/root/family-data';
      const files = fs.readdirSync(dataDir)
        .filter(f => f.startsWith('inbox-triage-'))
        .sort()
        .reverse();

      if (files.length === 0) {
        fmt.warn('No inbox triage files found');
        return;
      }

      const latest = path.join(dataDir, files[0]);
      fmt.info(`Latest: ${files[0]}`);
      console.log(fs.readFileSync(latest, 'utf8'));
    } catch (e) {
      fmt.error(e.message);
    }
  });

program
  .command('partners')
  .description('Partner tracker summary')
  .action(() => {
    fmt.header('Partner Tracker');
    try {
      const trackerPath = '/root/family-data/partner-tracker.json';
      if (!fs.existsSync(trackerPath)) {
        fmt.warn('partner-tracker.json not found');
        return;
      }
      const data = JSON.parse(fs.readFileSync(trackerPath, 'utf8'));
      const partners = Array.isArray(data) ? data : (data.partners || []);

      if (partners.length === 0) {
        fmt.info('No partners tracked yet');
        return;
      }

      fmt.table(
        ['Name', 'Status', 'Type', 'Last Contact'],
        partners.map(p => [
          p.name || p.organization || 'Unknown',
          p.status || 'unknown',
          p.type || p.category || '-',
          p.lastContact || p.last_contact || '-'
        ])
      );
    } catch (e) {
      fmt.error(e.message);
    }
  });

program
  .command('deadlines')
  .description('Parse deadlines from SESSION_HANDOFF.md')
  .action(() => {
    fmt.header('Deadlines');
    try {
      const handoffPath = '/root/family-data/SESSION_HANDOFF.md';
      if (!fs.existsSync(handoffPath)) {
        fmt.warn('SESSION_HANDOFF.md not found');
        return;
      }
      const content = fs.readFileSync(handoffPath, 'utf8');
      const lines = content.split('\n');
      let inDeadlines = false;
      const deadlines = [];

      for (const line of lines) {
        const lower = line.toLowerCase();
        if (lower.includes('deadline') || lower.includes('due date') || lower.includes('urgent')) {
          inDeadlines = true;
        }
        if (inDeadlines && line.trim() === '' && deadlines.length > 0) {
          inDeadlines = false;
        }
        if (inDeadlines && line.trim()) {
          deadlines.push(line.trim());
        }
        // Also catch date patterns anywhere
        if (/\b(mar|apr|may|jun|jul|aug|sep|oct|nov|dec|jan|feb)\s*\d{1,2}/i.test(line) && !deadlines.includes(line.trim())) {
          deadlines.push(line.trim());
        }
      }

      if (deadlines.length === 0) {
        fmt.info('No explicit deadlines found in SESSION_HANDOFF.md');
      } else {
        deadlines.forEach(d => console.log('  ' + d));
      }
    } catch (e) {
      fmt.error(e.message);
    }
  });

// ==========================================
// LAYER 3 - A2A Agent Cards
// ==========================================

program
  .command('a2a-cards')
  .description('Generate A2A Agent Cards for all family members')
  .option('--output <dir>', 'Output directory', './.well-known')
  .action((opts) => {
    try {
      fmt.header('A2A Agent Card Generation');
      const config = cfg();
      const cards = generateAllCards(opts.output, config);
      fmt.success(`Generated ${cards.length} agent cards`);
      fmt.table(
        ['Agent ID', 'Name', 'File'],
        cards.map(c => [c.id, c.name, c.path])
      );
    } catch (e) {
      fmt.error(e.message);
      process.exit(1);
    }
  });

program
  .command('a2a-card <agent>')
  .description('Show single agent A2A card')
  .action((agent) => {
    try {
      const config = cfg();
      const card = getSingleCard(agent, config);
      console.log(JSON.stringify(card, null, 2));
    } catch (e) {
      fmt.error(e.message);
      process.exit(1);
    }
  });

program.parse(process.argv);
