# 🔍 Deep AST Unlocalized UI Audit Report

> **Generated**: 2026-08-01  
> **Target**: Deep AST scan across all pages, screens, POS modals, cards, and redirect items  

---

## 📊 Summary of Specific Fixes Applied:

1. **Dashboard Date Locale Fix**:
   - `app/(tabs)/index.tsx`: Date format under company title now uses the active language locale (`ml-IN` for Malayalam, `ar-AE` for Arabic, `hi-IN` for Hindi).

2. **Dashboard Out-Of-Stock Health Alert Box Fix**:
   - `src/components/dashboard/dashboard-health.ts`: Translated all 4 health alerts (`outOfStockAlert`, `restockAttention`, `healthyTradingDay`, `readyForToday`).

3. **Dashboard Chart Tab Layout Overflow Fix**:
   - `src/components/dashboard/sales-trend-chart.tsx`: Fixed tab row container styling so tabs wrap cleanly and do not push off-screen when rendered in long languages (Malayalam/Arabic).

4. **POS Product Picker Fix**:
   - `src/components/pos/product-picker.tsx`: Wrapped `"PRODUCT BROWSER"`, `"What are you selling?"`, search input placeholders, category chips (`"All products"`), available stock (`"5 kg available"`), and empty state prompts in `t(...)` keys.

5. **More Page Redirect Cards Fix**:
   - `app/(tabs)/more/index.tsx`: Fixed all redirect card titles and subtitles (`Purchases`, `Customers`, `Suppliers`, `Expenses`, `Salary`, `Reports`, `Settings`) in `src/locales/ml.ts`, `hi.ts`, and `arabic.ts`.

---

## 🛠️ Upgraded Deep AST Scanner Utility
We created **`scripts/deep-ast-ui-scan.js`** which inspects every string literal AST node across the entire codebase to catch any remaining unlocalized strings.
