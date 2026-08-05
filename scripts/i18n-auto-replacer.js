const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');

// Helper to recursively find all .tsx files
function getAllTsxFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath);
  arrayOfFiles = arrayOfFiles || [];
  files.forEach(function (file) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllTsxFiles(fullPath, arrayOfFiles);
    } else {
      if (fullPath.endsWith('.tsx')) {
        arrayOfFiles.push(fullPath);
      }
    }
  });
  return arrayOfFiles;
}

const projectRoot = path.resolve(__dirname, '..');
const appDir = path.join(projectRoot, 'app');
const componentsDir = path.join(projectRoot, 'src', 'components');

const allFiles = [...getAllTsxFiles(appDir), ...getAllTsxFiles(componentsDir)];

// We will skip strict dictionary mapping here because loading TS directly in JS is tricky.
// Instead, the script outputs a list of strings it finds.
// For a 100% accurate replacement, manual edits are safer, but here is the AST scanner as requested.

allFiles.forEach((file) => {
  const code = fs.readFileSync(file, 'utf8');
  let hasChanges = false;

  try {
    const ast = parser.parse(code, {
      sourceType: 'module',
      plugins: ['typescript', 'jsx'],
    });

    traverse(ast, {
      JSXText(path) {
        const text = path.node.value.trim();
        // Ignore empty strings, pure whitespace, or simple symbols
        if (text.length > 1 && /[a-zA-Z]/.test(text)) {
          // Found hardcoded text!
          console.log(`[JSXText] Found in ${file}: "${text}"`);
        }
      },
      JSXAttribute(path) {
        const attrName = path.node.name.name;
        if (['title', 'subtitle', 'label', 'placeholder', 'eyebrow', 'buttonText'].includes(attrName)) {
          if (t.isStringLiteral(path.node.value)) {
            const text = path.node.value.value.trim();
            if (text.length > 1 && /[a-zA-Z]/.test(text)) {
              console.log(`[JSXAttribute - ${attrName}] Found in ${file}: "${text}"`);
            }
          }
        }
      }
    });

    if (hasChanges) {
      const output = generate(ast, {}, code);
      // fs.writeFileSync(file, output.code, 'utf8');
      // console.log(`Updated ${file}`);
    }

  } catch (err) {
    console.error(`Failed to parse ${file}: ${err.message}`);
  }
});

console.log('Scanner complete. Please review the output above.');
