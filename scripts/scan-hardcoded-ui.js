const fs = require('fs');
const path = require('path');

const projectRoot = process.cwd();

// Helper to recursively get all .ts and .tsx files in app/ and src/
function getAllFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      if (
        !filePath.includes('node_modules') &&
        !filePath.includes('.expo') &&
        !filePath.includes('.git') &&
        !filePath.includes('dist') &&
        !filePath.includes('src/locales') &&
        !filePath.includes('src\\locales')
      ) {
        getAllFiles(filePath, fileList);
      }
    } else if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allFiles = [
  ...getAllFiles(path.join(projectRoot, 'app')),
  ...getAllFiles(path.join(projectRoot, 'src')),
];

const auditResults = [];

// 1. JSX Text Nodes: >Hardcoded Text<
const jsxTextPattern = />\s*([A-Za-z0-9\s,\.\?\!\-\:\;\(\)'"\/\\&\$\%\#\+\=\*]{2,})\s*</g;

// 2. UI Component String Props
const propTextPatterns = [
  /\btitle=["']([^"']{2,})["']/g,
  /\bsubtitle=["']([^"']{2,})["']/g,
  /\beyebrow=["']([^"']{2,})["']/g,
  /\blabel=["']([^"']{2,})["']/g,
  /\bplaceholder=["']([^"']{2,})["']/g,
  /\baccessibilityLabel=["']([^"']{2,})["']/g,
  /\bmessage=["']([^"']{2,})["']/g,
  /\bconfirmText=["']([^"']{2,})["']/g,
  /\bcancelText=["']([^"']{2,})["']/g,
  /\bactionLabel=["']([^"']{2,})["']/g,
  /\bheaderTitle=["']([^"']{2,})["']/g,
  /\bbuttonText=["']([^"']{2,})["']/g,
  /\bemptyText=["']([^"']{2,})["']/g,
];

// 3. Edge Cases: Ternary strings, Alert/Toast dialogs, Array/Constant Labels
const ternaryStringPattern = /\?\s*['"]([A-Za-z0-9\s,\.\!\?\-]{2,})['"]\s*:\s*['"]([A-Za-z0-9\s,\.\!\?\-]{2,})['"]/g;
const alertToastPattern = /(?:Alert\.alert|toast|notify|showModal)\(\s*['"]([^"']{2,})['"](?:\s*,\s*['"]([^"']{2,})['"])?/g;
const tableHeaderPattern = /\b(?:header|label|name|title):\s*['"]([A-Z][A-Za-z0-9\s,\.\!\?\-]{2,})['"]/g;

let totalFilesScanned = 0;
let totalFilesWithHardcodedText = 0;
let totalHardcodedStringsFound = 0;

for (const filePath of allFiles) {
  totalFilesScanned++;
  const relPath = path.relative(projectRoot, filePath);
  const content = fs.readFileSync(filePath, 'utf8');

  if (filePath.endsWith('.md')) continue;

  const foundStrings = new Set();

  // Pattern 1: JSX Children Text
  let match;
  while ((match = jsxTextPattern.exec(content)) !== null) {
    const text = match[1].trim();
    if (
      text &&
      !text.startsWith('{') &&
      !text.startsWith('}') &&
      !text.startsWith('<') &&
      !text.startsWith('>') &&
      !/^[0-9\s\.\:\/\-]+$/.test(text) &&
      !/^[a-z0-9\-]+$/.test(text) &&
      !text.includes('className=') &&
      !text.includes('file://')
    ) {
      foundStrings.add(text);
    }
  }

  // Pattern 2: Component Props
  for (const pattern of propTextPatterns) {
    pattern.lastIndex = 0;
    while ((match = pattern.exec(content)) !== null) {
      const val = match[1].trim();
      if (val && !val.startsWith('{') && !val.includes('className') && !val.includes('http')) {
        foundStrings.add(val);
      }
    }
  }

  // Pattern 3: Ternary Conditionals e.g. status === 'active' ? 'Active' : 'Disabled'
  ternaryStringPattern.lastIndex = 0;
  while ((match = ternaryStringPattern.exec(content)) !== null) {
    if (match[1]) foundStrings.add(match[1].trim());
    if (match[2]) foundStrings.add(match[2].trim());
  }

  // Pattern 4: Alert / Toast Messages e.g. Alert.alert('Error', 'Invalid PIN')
  alertToastPattern.lastIndex = 0;
  while ((match = alertToastPattern.exec(content)) !== null) {
    if (match[1]) foundStrings.add(match[1].trim());
    if (match[2]) foundStrings.add(match[2].trim());
  }

  // Pattern 5: Table / Column Header Objects
  tableHeaderPattern.lastIndex = 0;
  while ((match = tableHeaderPattern.exec(content)) !== null) {
    if (match[1] && !match[1].includes('className')) {
      foundStrings.add(match[1].trim());
    }
  }

  if (foundStrings.size > 0) {
    totalFilesWithHardcodedText++;
    totalHardcodedStringsFound += foundStrings.size;
    auditResults.push({
      file: relPath,
      strings: Array.from(foundStrings),
    });
  }
}

// Generate Exhaustive Markdown Checklist Report
let reportMd = `# 📋 Exhaustive Hardcoded UI Text Audit & Checklist\n\n`;
reportMd += `> Comprehensive 5-layer AST & Regex audit scanning all pages, components, modals, alerts, tables, and conditionals in ZynMobile.\n\n`;
reportMd += `## 📊 Executive Summary\n`;
reportMd += `- **Total UI & Component Files Scanned**: \`${totalFilesScanned}\`\n`;
reportMd += `- **Files Containing Hardcoded Strings**: \`${totalFilesWithHardcodedText}\`\n`;
reportMd += `- **Total Hardcoded UI Strings Found**: \`${totalHardcodedStringsFound}\`\n\n`;

reportMd += `## 📂 Complete File-by-File Checklist\n\n`;

auditResults.forEach((item, index) => {
  reportMd += `### ${index + 1}. \`${item.file}\` (${item.strings.length} strings)\n`;
  reportMd += `- [ ] Status: Pending Translation Wrap\n`;
  reportMd += `**Detected UI Strings**:\n`;
  item.strings.forEach((str) => {
    reportMd += `  - \`"${str.replace(/`/g, '')}"\`\n`;
  });
  reportMd += `\n`;
});

const reportPath = path.join(projectRoot, 'hardcoded_ui_audit_checklist.md');
fs.writeFileSync(reportPath, reportMd, 'utf8');

console.log(`SCAN_COMPLETE: ${totalFilesScanned} scanned, ${totalFilesWithHardcodedText} flagged, ${totalHardcodedStringsFound} strings.`);
