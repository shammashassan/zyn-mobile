const fs = require('fs');
const path = require('path');

const newKeys = {
  customers: {
    clientRelationships: 'Client Relationships',
    customersTitle: 'Customers',
    registeredAccounts: '{{count}} registered accounts',
    accountMetrics: 'Account Metrics',
    clients: 'Clients',
    registeredCustomersCount: 'Registered Customers ({{count}})',
    owesAmount: 'Owes {{amount}}',
    creditAmount: '{{amount}} credit',
    clearBalance: 'Clear balance',
  },
  expenses: {
    categories: {
      rent: 'Rent',
      utilities: 'Utilities',
      transport: 'Transport',
      maintenance: 'Maintenance',
      marketing: 'Marketing',
      miscellaneous: 'Miscellaneous'
    }
  }
};

const translations = {
  ml: {
    customers: {
      clientRelationships: 'ക്ലയന്റ് ബന്ധങ്ങൾ',
      customersTitle: 'ഉപഭോക്താക്കൾ',
      registeredAccounts: '{{count}} രജിസ്റ്റർ ചെയ്ത അക്കൗണ്ടുകൾ',
      accountMetrics: 'അക്കൗണ്ട് മെട്രിക്‌സ്',
      clients: 'ക്ലയന്റുകൾ',
      registeredCustomersCount: 'രജിസ്റ്റർ ചെയ്ത ഉപഭോക്താക്കൾ ({{count}})',
      owesAmount: 'കൊടുക്കാനുള്ളത് {{amount}}',
      creditAmount: '{{amount}} ക്രെഡിറ്റ്',
      clearBalance: 'ബാലൻസ് തീർക്കുക',
    },
    expenses: {
      categories: {
        rent: 'വാടക',
        utilities: 'യൂട്ടിലിറ്റികൾ',
        transport: 'യാത്ര',
        maintenance: 'അറ്റകുറ്റപ്പണികൾ',
        marketing: 'മാർക്കറ്റിംഗ്',
        miscellaneous: 'പലവക'
      }
    }
  },
  hi: {
    customers: {
      clientRelationships: 'ग्राहक संबंध',
      customersTitle: 'ग्राहक',
      registeredAccounts: '{{count}} पंजीकृत खाते',
      accountMetrics: 'खाता मेट्रिक्स',
      clients: 'ग्राहक',
      registeredCustomersCount: 'पंजीकृत ग्राहक ({{count}})',
      owesAmount: 'बकाया {{amount}}',
      creditAmount: '{{amount}} क्रेडिट',
      clearBalance: 'शेष राशि साफ़ करें',
    },
    expenses: {
      categories: {
        rent: 'किराया',
        utilities: 'उपयोगिताएँ',
        transport: 'परिवहन',
        maintenance: 'रखरखाव',
        marketing: 'मार्केटिंग',
        miscellaneous: 'विविध'
      }
    }
  },
  ar: {
    customers: {
      clientRelationships: 'علاقات العملاء',
      customersTitle: 'العملاء',
      registeredAccounts: '{{count}} حسابات مسجلة',
      accountMetrics: 'مقاييس الحساب',
      clients: 'العملاء',
      registeredCustomersCount: 'العملاء المسجلين ({{count}})',
      owesAmount: 'يدين بـ {{amount}}',
      creditAmount: '{{amount}} رصيد',
      clearBalance: 'تصفية الرصيد',
    },
    expenses: {
      categories: {
        rent: 'إيجار',
        utilities: 'خدمات',
        transport: 'نقل',
        maintenance: 'صيانة',
        marketing: 'تسويق',
        miscellaneous: 'متفرقات'
      }
    }
  }
};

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
    console.error(e);
    return {};
  }
}

const langs = ['ml', 'hi', 'ar'];

for (const lang of langs) {
  const tsPath = path.join(__dirname, 'src/locales', `${lang}.ts`);
  const dict = loadExistingTsFileAsJs(tsPath);
  
  if (!dict.customers) dict.customers = {};
  Object.assign(dict.customers, translations[lang].customers);
  
  if (!dict.expenses) dict.expenses = {};
  if (!dict.expenses.categories) dict.expenses.categories = {};
  Object.assign(dict.expenses.categories, translations[lang].expenses.categories);
  
  fs.writeFileSync(tsPath, `export const ${lang} = ${objectToTs(dict)};\n`, 'utf8');
  console.log(`Updated ${lang}.ts`);
}
