const fs = require('fs');
const path = require('path');
const https = require('https');

const projectRoot = process.cwd();

// Translate text using Google Translate GTX endpoint
function translateText(text, targetLang) {
  return new Promise((resolve) => {
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return resolve(text);
    }
    // Skip numbers or code symbols alone
    if (/^[0-9\s\.\:\/\-\%\$\#\@\+\=\*]+$/.test(text)) {
      return resolve(text);
    }

    const params = [];
    let cleanText = text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, p1) => {
      params.push(`{{${p1}}}`);
      return `__PARAM_${params.length - 1}__`;
    });

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(cleanText)}`;

    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          let translated = parsed[0].map((item) => item[0]).join('');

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
  });
}

async function translateObject(obj, targetLang) {
  const result = {};
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === 'object' && val !== null) {
      result[key] = await translateObject(val, targetLang);
    } else {
      result[key] = await translateText(val, targetLang);
    }
  }
  return result;
}

function objectToTs(obj, exportName, indent = 2) {
  let str = `export const ${exportName} = {\n`;

  function formatObj(o, ind) {
    let s = '';
    const spaces = ' '.repeat(ind);
    for (const [key, val] of Object.entries(o)) {
      if (typeof val === 'object' && val !== null) {
        s += `${spaces}${key}: {\n${formatObj(val, ind + 2)}${spaces}},\n`;
      } else {
        const escaped = String(val).replace(/'/g, "\\'").replace(/\n/g, '\\n');
        s += `${spaces}${key}: '${escaped}',\n`;
      }
    }
    return s;
  }

  str += formatObj(obj, indent);
  str += '};\n';
  return str;
}

async function runDeepTranslate() {
  console.log('🚀 Executing Deep Multi-Language Translator...');
  const enTsPath = path.join(projectRoot, 'src/locales/en.ts');
  if (!fs.existsSync(enTsPath)) {
    console.error('Error: src/locales/en.ts not found!');
    return;
  }

  delete require.cache[require.resolve(enTsPath)];
  const { en } = require(enTsPath);

  console.log('🌐 Generating authentic Malayalam (ml.ts)...');
  const mlDict = await translateObject(en, 'ml');
  fs.writeFileSync(path.join(projectRoot, 'src/locales/ml.ts'), objectToTs(mlDict, 'ml'), 'utf8');
  console.log('✅ Generated src/locales/ml.ts');

  console.log('🌐 Generating authentic Hindi (hi.ts)...');
  const hiDict = await translateObject(en, 'hi');
  fs.writeFileSync(path.join(projectRoot, 'src/locales/hi.ts'), objectToTs(hiDict, 'hi'), 'utf8');
  console.log('✅ Generated src/locales/hi.ts');

  console.log('🌐 Generating authentic Arabic (ar.ts)...');
  const arDict = await translateObject(en, 'ar');
  fs.writeFileSync(path.join(projectRoot, 'src/locales/ar.ts'), objectToTs(arDict, 'ar'), 'utf8');
  console.log('✅ Generated src/locales/ar.ts');

  console.log('🎉 Deep Multi-Language Translation Complete!');
}

runDeepTranslate();
