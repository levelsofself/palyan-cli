/**
 * A2A Agent Card generator - creates .well-known/agent.json for each family member.
 * Follows A2A spec v0.3.0.
 */

const fs = require('fs');
const path = require('path');
const { getConfig } = require('./config');

const FAMILY_ROLES_PATH = '/root/family-data/family-roles.json';

function loadFamilyRoles() {
  try {
    return JSON.parse(fs.readFileSync(FAMILY_ROLES_PATH, 'utf8'));
  } catch (e) {
    throw new Error(`Cannot read family-roles.json: ${e.message}`);
  }
}

function getApiKeys() {
  try {
    const keysPath = '/root/family-data/mcp-api-keys.json';
    return JSON.parse(fs.readFileSync(keysPath, 'utf8'));
  } catch {
    return {};
  }
}

function roleToCapabilities(member) {
  const caps = [];
  const spec = member.specialty || '';
  const role = member.role || '';

  // Map specialties to structured capabilities
  if (spec.includes('coaching') || spec.includes('self-awareness')) {
    caps.push({ name: 'coaching', description: 'Transformational coaching and self-awareness guidance' });
  }
  if (spec.includes('email') || spec.includes('outreach')) {
    caps.push({ name: 'outreach', description: 'Email outreach and communication management' });
  }
  if (spec.includes('translation') || spec.includes('Translation')) {
    caps.push({ name: 'translation', description: 'Multi-language translation with cultural adaptation' });
  }
  if (spec.includes('legal') || spec.includes('contract') || spec.includes('compliance')) {
    caps.push({ name: 'legal', description: 'Legal guidance, contract review, and compliance' });
  }
  if (spec.includes('grant') || spec.includes('funding')) {
    caps.push({ name: 'grants', description: 'Grant research and funding pipeline management' });
  }
  if (spec.includes('real estate') || spec.includes('property')) {
    caps.push({ name: 'real-estate', description: 'Real estate analysis and market insights' });
  }
  if (spec.includes('revenue') || spec.includes('cost') || spec.includes('accounting')) {
    caps.push({ name: 'accounting', description: 'Revenue tracking, cost monitoring, and financial reporting' });
  }
  if (spec.includes('content') || spec.includes('article') || spec.includes('education')) {
    caps.push({ name: 'content', description: 'Content creation, publishing, and developer education' });
  }
  if (spec.includes('credit')) {
    caps.push({ name: 'credit', description: 'Business credit building and tradeline tracking' });
  }
  if (spec.includes('training') || spec.includes('personal development')) {
    caps.push({ name: 'training', description: 'Training programs and personal development' });
  }
  if (spec.includes('ops') || spec.includes('pipeline') || spec.includes('coordination')) {
    caps.push({ name: 'operations', description: 'Operations management and team coordination' });
  }
  if (spec.includes('youth') || spec.includes('empowerment') || spec.includes('restorative')) {
    caps.push({ name: 'youth-empowerment', description: 'Youth empowerment, restorative practices, and credible messenger work' });
  }

  // Fallback
  if (caps.length === 0) {
    caps.push({ name: role.toLowerCase().replace(/\s+/g, '-'), description: spec || role });
  }

  return caps;
}

function generateCard(member, config) {
  const keys = getApiKeys();
  const nsVersion = '1.10.0';

  return {
    name: member.name,
    description: member.desc,
    url: `http://${config.host}:${config.nsPort}`,
    version: nsVersion,
    documentationUrl: 'https://github.com/palyan-family/palyan-cli',
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: false
    },
    skills: roleToCapabilities(member),
    defaultInputModes: ['text/plain'],
    defaultOutputModes: ['text/plain'],
    authentication: {
      schemes: ['bearer'],
      credentials: keys[member.id] ? '[configured]' : '[not configured]'
    },
    provider: {
      organization: 'Palyan Family AI System',
      url: 'https://api.100levelup.com'
    },
    metadata: {
      role: member.role,
      aka: member.aka,
      specialty: member.specialty,
      emoji: member.emoji,
      processes: member.procs || []
    }
  };
}

function generateAllCards(outputDir, config) {
  config = config || getConfig();
  const data = loadFamilyRoles();
  const members = data.members || [];

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const generated = [];

  for (const member of members) {
    const card = generateCard(member, config);
    const filePath = path.join(outputDir, `${member.id}-agent.json`);
    fs.writeFileSync(filePath, JSON.stringify(card, null, 2));
    generated.push({ id: member.id, name: member.name, path: filePath });
  }

  return generated;
}

function getSingleCard(agentId, config) {
  config = config || getConfig();
  const data = loadFamilyRoles();
  const member = (data.members || []).find(m => m.id === agentId);
  if (!member) {
    throw new Error(`Unknown agent: ${agentId}. Available: ${(data.members || []).map(m => m.id).join(', ')}`);
  }
  return generateCard(member, config);
}

module.exports = { generateAllCards, getSingleCard, loadFamilyRoles };
