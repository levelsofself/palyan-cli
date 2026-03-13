/**
 * Terminal output formatting - colors, tables, status indicators.
 */

const chalk = require('chalk');
const Table = require('cli-table3');

const STATUS = {
  ok: chalk.green('OK'),
  warn: chalk.yellow('WARN'),
  fail: chalk.red('FAIL'),
  info: chalk.cyan('INFO'),
  running: chalk.green('RUNNING'),
  stopped: chalk.red('STOPPED'),
  idle: chalk.gray('IDLE')
};

function header(text) {
  console.log('\n' + chalk.bold.cyan(text));
  console.log(chalk.gray('-'.repeat(text.length)));
}

function success(text) {
  console.log(chalk.green('  [OK] ') + text);
}

function warn(text) {
  console.log(chalk.yellow('  [WARN] ') + text);
}

function error(text) {
  console.log(chalk.red('  [FAIL] ') + text);
}

function info(text) {
  console.log(chalk.cyan('  [INFO] ') + text);
}

function table(headers, rows) {
  const t = new Table({
    head: headers.map(h => chalk.bold.white(h)),
    style: { head: [], border: ['gray'] }
  });
  rows.forEach(r => t.push(r));
  console.log(t.toString());
}

function json(data) {
  console.log(JSON.stringify(data, null, 2));
}

function mcpResult(result) {
  if (!result) {
    error('No response from MCP server');
    return;
  }

  // MCP tools/call returns content array
  if (result.content && Array.isArray(result.content)) {
    for (const item of result.content) {
      if (item.type === 'text') {
        try {
          const parsed = JSON.parse(item.text);
          json(parsed);
        } catch {
          console.log(item.text);
        }
      }
    }
    return;
  }

  // Direct result object
  if (typeof result === 'object') {
    json(result);
    return;
  }

  console.log(result);
}

module.exports = { STATUS, header, success, warn, error, info, table, json, mcpResult };
