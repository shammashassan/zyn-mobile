import { create } from 'zustand';

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'SAR', symbol: 'ر.س', label: 'Saudi Riyal' },
];

interface OnboardingState {
  businessName: string;
  businessType: 'Retail' | 'Wholesale' | 'Service';
  logoPath: string | null;
  currencyCode: string;
  currencySymbol: string;
  phone: string;
  address: string;
  taxEnabled: boolean;
  taxLabel: string;
  taxNumber: string;
  taxRate: string;
  receiptFooter: string;
  setField: <K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  businessName: '',
  businessType: 'Retail',
  logoPath: null,
  currencyCode: 'INR',
  currencySymbol: '₹',
  phone: '',
  address: '',
  taxEnabled: false,
  taxLabel: 'GST',
  taxNumber: '',
  taxRate: '',
  receiptFooter: 'Thank you! Visit again.',
  setField: (key, value) => set({ [key]: value } as Partial<OnboardingState>),
}));
