const fs = require('fs');
const path = require('path');

const arPath = path.join(__dirname, '../src/locales/ar.ts');
let arContent = fs.readFileSync(arPath, 'utf8');

if (arContent.includes("revenue: 'الإيرا  sales: {")) {
  arContent = arContent.replace("revenue: 'الإيرا  sales: {", "revenue: 'الإيرادات',\n  },\n  sales: {");
  fs.writeFileSync(arPath, arContent, 'utf8');
  console.log('Fixed ar.ts!');
}
