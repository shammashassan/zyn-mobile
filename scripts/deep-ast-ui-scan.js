const fs = require('fs');
const path = require('path');

const projectRoot = process.cwd();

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

const unlocalizedItems = [];

for (const filePath of allFiles) {
  const relPath = path.relative(projectRoot, filePath);
  const content = fs.readFileSync(filePath, 'utf8');

  // Check if file uses t()
  const usesTranslation = content.includes('useTranslation') || content.includes(' t(');

  // Match raw JSX text e.g. <Text>Some English String</Text>
  const rawJsxMatches = [];
  const jsxRegex = />\s*([A-Z][A-Za-z0-9\s,\.\?\!\-\:\;\(\)'"\/\\&\$\%\#\+\=\*]{2,})\s*</g;
  let match;
  while ((match = jsxRegex.exec(content)) !== null) {
    const text = match[1].trim();
    if (
      text &&
      !text.startsWith('{') &&
      !text.startsWith('}') &&
      !text.startsWith('<') &&
      !text.includes('className') &&
      !/^[0-9\s\.\:\/\-]+$/.test(text)
    ) {
      rawJsxMatches.push(text);
    }
  }

  // Match raw props e.g. title="Some String", placeholder="Search...", label="..."
  const rawPropMatches = [];
  const propRegex = /\b(title|subtitle|eyebrow|label|placeholder|accessibilityLabel|message|buttonText)=["']([A-Z][^"']{2,})["']/g;
  while ((match = propRegex.exec(content)) !== null) {
    const propName = match[1];
    const val = match[2].trim();
    if (val && !val.includes('className') && !val.includes('http') && !val.includes('/')) {
      rawPropMatches.push(`${propName}="${val}"`);
    }
  }

  if (rawJsxMatches.length > 0 || rawPropMatches.length > 0) {
    unlocalizedItems.push({
      file: relPath,
      usesTranslation,
      jsxTexts: rawJsxMatches,
      props: rawPropMatches,
    });
  }
}

console.log('=== DEEP AST UI SCANNER REPORT ===');
console.log(`Scanned ${allFiles.length} files.`);
console.log(`Found ${unlocalizedItems.length} files with unlocalized strings:`);
unlocalizedItems.forEach((item) => {
  console.log(`\n📄 ${item.file} (usesTranslation: ${item.usesTranslation})`);
  if (item.jsxTexts.length > 0) console.log('  JSX Text:', item.jsxTexts);
  if (item.props.length > 0) console.log('  Props:', item.props);
});
