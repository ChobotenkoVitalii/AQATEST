// Stops Claude from opening .env by accident. It only reads the text of a tool call,
// so it cannot catch every possible way to reach the file.
const fs = require('fs');

const FIELDS = ['file_path', 'path', 'pattern', 'glob', 'command', 'notebook_path'];

// ".env" as a file name: "cat .env", "git show HEAD:.env", "*.env".
// Not "process.env", "a?.env", ".env.example" or an exclusion such as "!.env".
const ENV_REF = /(?<![\w)\]?!-])\.env(?!\.example)(?![\w-])/i;

// Names that start with a dot and contain a wildcard: ".en*", ".?nv", ".{env,x}".
const DOT_WILDCARD = /(?<![^\s"'`:=;|&<>()\\/])\.[^\s"'`:=;|&<>()\\/]*[*?[{][^\s"'`:=;|&<>()\\/]*/g;

function expandsToEnv(wildcard) {
  const source = wildcard
    .replace(/[.+^$]/g, '\\$&')
    .replace(/\[!/g, '[^')
    .replace(/\{([^}]*)\}/g, (_, list) => `(${list.replaceAll(',', '|')})`)
    .replace(/\*+/g, '.*')
    .replace(/\?/g, '.');
  try {
    return new RegExp(`^${source}$`, 'i').test('.env');
  } catch {
    return false;
  }
}

function touchesEnv(tool, field, value) {
  if (ENV_REF.test(value)) return true;
  // This one is a regular expression for file contents, not a file name.
  if (tool === 'Grep' && field === 'pattern') return false;
  const unquoted = value.replace(/"[^"]*"|'[^']*'/g, ' ');
  return [
    // In quotes, ".*" is almost always a regular expression, so there it needs a letter.
    ...(value.match(DOT_WILDCARD) || []).filter((name) => /[a-z]/i.test(name)),
    ...(unquoted.match(DOT_WILDCARD) || []),
  ].some(expandsToEnv);
}

let payload = {};
try {
  payload = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const input = payload.tool_input || {};
for (const field of FIELDS) {
  const value = input[field];
  if (typeof value === 'string' && touchesEnv(payload.tool_name, field, value)) {
    console.error(`Blocked: ${payload.tool_name || 'tool'} touches .env (${field}). .env holds real secrets; use .env.example instead.`);
    process.exit(2);
  }
}
process.exit(0);
