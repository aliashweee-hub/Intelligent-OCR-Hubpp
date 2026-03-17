import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Currency = 'SAR' | 'YER' | 'USD';

export const CURRENCIES: Record<Currency, { symbol: string; name: string; rate: number }> = {
  SAR: { symbol: 'ر.س', name: 'الريال السعودي', rate: 1 },
  YER: { symbol: 'ر.ي', name: 'الريال اليمني', rate: 66.5 },
  USD: { symbol: '$', name: 'الدولار الأمريكي', rate: 0.267 },
};

interface CurrencyStore {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (amount: number) => string;
  symbol: string;
}

export const useCurrency = create<CurrencyStore>()(
  persist(
    (set, get) => ({
      currency: 'SAR',
      setCurrency: (currency) => set({ currency }),
      get symbol() {
        return CURRENCIES[get().currency].symbol;
      },
      format: (amount: number) => {
        const { currency } = get();
        const { symbol, rate } = CURRENCIES[currency];
        const converted = amount * rate;
        return `${converted.toLocaleString('ar-SA', { maximumFractionDigits: 2 })} ${symbol}`;
      },
    }),
    { name: 'grocery-currency' }
  )
);
