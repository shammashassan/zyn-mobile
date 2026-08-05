const fs = require('fs');
const path = require('path');
const https = require('https');

const projectRoot = process.cwd();

// Free Google Translate API helper
function translateText(text, targetLang) {
  return new Promise((resolve) => {
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return resolve(text);
    }
    // Protect parameters e.g. {{count}}
    const params = [];
    let cleanText = text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, p1) => {
      params.push(`{{${p1}}}`);
      return `__PARAM_${params.length - 1}__`;
    });

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(cleanText)}`;

    const req = https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          let translated = parsed[0].map((item) => item[0]).join('');

          // Restore parameters
          params.forEach((param, idx) => {
            translated = translated.replace(new RegExp(`__PARAM_${idx}__`, 'g'), param);
          });
          resolve(translated);
        } catch (e) {
          resolve(text);
        }
      });
    }).on('error', () => {
      resolve(text);
    });
    
    // Add 5 second timeout to prevent hanging
    req.setTimeout(5000, () => {
      req.abort();
      resolve(text);
    });
  });
}

async function translateObject(enObj, existingObj, targetLang) {
  const result = {};
  for (const [key, val] of Object.entries(enObj)) {
    if (typeof val === 'object' && val !== null) {
      result[key] = await translateObject(val, existingObj?.[key] || {}, targetLang);
    } else {
      // If the translation already exists and is not empty, skip translation
      if (existingObj && existingObj[key] && typeof existingObj[key] === 'string' && existingObj[key].trim() !== '') {
        result[key] = existingObj[key];
      } else {
        process.stdout.write('.');
        result[key] = await translateText(val, targetLang);
      }
    }
  }
  return result;
}

function objectToTs(obj, indent = 2) {
  let str = '{\n';
  const spaces = ' '.repeat(indent);

  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === 'object' && val !== null) {
      str += `${spaces}${key}: ${objectToTs(val, indent + 2)},\n`;
    } else {
      const escaped = String(val).replace(/'/g, "\\'");
      str += `${spaces}${key}: '${escaped}',\n`;
    }
  }

  str += ' '.repeat(indent - 2) + '}';
  return str;
}

function loadExistingTsFileAsJs(tsPath) {
  if (!fs.existsSync(tsPath)) return {};
  try {
    const fileContent = fs.readFileSync(tsPath, 'utf8');
    const jsContent = fileContent
      .replace(/export const [a-z]+ = /i, 'module.exports = ')
      .replace(/} as const;/g, '};')
      .replace(/export type.*$/m, '');
    
    const tempJsPath = tsPath.replace('.ts', '-temp.js');
    fs.writeFileSync(tempJsPath, jsContent, 'utf8');
    
    let dict;
    try {
      delete require.cache[require.resolve(tempJsPath)];
      dict = require(tempJsPath);
    } finally {
      if (fs.existsSync(tempJsPath)) fs.unlinkSync(tempJsPath);
    }
    return dict || {};
  } catch (e) {
    return {};
  }
}

async function runAutoTranslate() {
  console.log('🚀 Running Auto-Translation Script (Incremental Mode)...');
  const enTsPath = path.join(projectRoot, 'src/locales/en.ts');
  if (!fs.existsSync(enTsPath)) {
    console.error('Error: src/locales/en.ts not found!');
    return;
  }

  const en = loadExistingTsFileAsJs(enTsPath);
  if (!en || Object.keys(en).length === 0) {
    console.error('Error: Could not load en object from src/locales/en.ts');
    return;
  }

  const languages = [
    { code: 'ml', name: 'Malayalam' },
    { code: 'hi', name: 'Hindi' },
    { code: 'ar', name: 'Arabic' }
  ];

  for (const lang of languages) {
    console.log(`\n🌐 Translating English to ${lang.name} (${lang.code})...`);
    const tsPath = path.join(projectRoot, `src/locales/${lang.code}.ts`);
    const existingDict = loadExistingTsFileAsJs(tsPath);
    
    const translatedDict = await translateObject(en, existingDict, lang.code);
    fs.writeFileSync(tsPath, `export const ${lang.code} = ${objectToTs(translatedDict)};\n`, 'utf8');
    console.log(`\n✅ Generated src/locales/${lang.code}.ts`);
  }

  console.log('\n🎉 Auto-Translation Complete! All language files updated.');
}

runAutoTranslate();
