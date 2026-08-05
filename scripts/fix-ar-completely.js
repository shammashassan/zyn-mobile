const fs = require('fs');
const path = require('path');

const arPath = path.join(__dirname, '../src/locales/ar.ts');
let content = fs.readFileSync(arPath, 'utf8');

// Replace corrupted line 79
content = content.replace("revenue: 'الإيرا  sales: {", "revenue: 'الإيرادات',\n  sales: {");
content = content.replace("revenue: 'الإيرا sales: {", "revenue: 'الإيرادات',\n  sales: {");

// Extra check if revenue string is cut off
content = content.replace(/revenue:\s*'الإيرا[^'\n]*/g, "revenue: 'الإيرادات',");

fs.writeFileSync(arPath, content, 'utf8');
console.log('ar.ts repaired successfully!');
