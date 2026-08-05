export interface MoreSectionItem {
  key: string;
  label: string;
  subtitle: string;
  href: string;
}

export interface MoreSectionGroup {
  title: string;
  items: MoreSectionItem[];
}

export const MORE_SECTION_GROUPS: MoreSectionGroup[] = [
  {
    title: 'Operations',
    items: [
      {
        key: 'purchases',
        label: 'Purchases & Receiving',
        subtitle: 'Purchase orders, stock receipts & inventory impact',
        href: '/more/purchases',
      },
    ],
  },
  {
    title: 'Relationships',
    items: [
      {
        key: 'customers',
        label: 'Customers',
        subtitle: 'Customer directory, balances, statements & history',
        href: '/more/customers',
      },
      {
        key: 'suppliers',
        label: 'Suppliers',
        subtitle: 'Vendor directory, payables & purchase history',
        href: '/more/suppliers',
      },
    ],
  },
  {
    title: 'Finance & Team',
    items: [
      {
        key: 'expenses',
        label: 'Expenses',
        subtitle: 'Business spend logging, category breakdown & receipts',
        href: '/more/expenses',
      },
      {
        key: 'salary',
        label: 'Salary & Payroll',
        subtitle: 'Employee profiles, base pay, bonuses & pay slips',
        href: '/more/salary',
      },
      {
        key: 'reports',
        label: 'Reports & Analytics',
        subtitle: 'Profit & loss narrative, gross margin & sales trends',
        href: '/more/reports',
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        key: 'settings',
        label: 'Settings & Security',
        subtitle: 'Business profile, printer setup, PIN lock & backup',
        href: '/settings',
      },
    ],
  },
];
