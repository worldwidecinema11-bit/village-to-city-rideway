import { useQuery } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_RATES, formatMoney, isCurrency, type Currency, type Rates } from "@/lib/fare";
import { settingsQuery } from "@/lib/queries";
import { useAuth } from "./use-auth";

interface CurrencyValue {
  currency: Currency;
  rates: Rates;
  setCurrency: (currency: Currency) => void;
  /** Formats an amount stored in the base currency (₹) in the chosen currency. */
  money: (baseAmount: number) => string;
}

const CurrencyContext = createContext<CurrencyValue | null>(null);
const STORAGE_KEY = "vtc-currency";

function guessCurrency(): Currency {
  const locale = navigator.language;
  if (locale.endsWith("-IN")) return "INR";
  if (locale.endsWith("-GB")) return "GBP";
  if (/-(DE|FR|ES|IT|NL|PT|IE|AT|BE|FI|GR)$/.test(locale)) return "EUR";
  if (locale.endsWith("-US")) return "USD";
  return "INR";
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currency, setCurrencyState] = useState<Currency>("INR");
  const settings = useQuery(settingsQuery);
  const rates = settings.data?.rates ?? DEFAULT_RATES;

  // Device choice first, then the currency saved on the account once signed in.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    setCurrencyState(isCurrency(saved) ? saved : guessCurrency());
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void supabase
      .from("profiles")
      .select("currency")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (!cancelled && !isCurrency(saved) && isCurrency(data?.currency)) setCurrencyState(data.currency);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setCurrency = useCallback(
    (next: Currency) => {
      setCurrencyState(next);
      window.localStorage.setItem(STORAGE_KEY, next);
      if (userId) void supabase.from("profiles").update({ currency: next }).eq("id", userId).then(() => undefined);
    },
    [userId],
  );

  const value = useMemo<CurrencyValue>(
    () => ({ currency, rates, setCurrency, money: (amount) => formatMoney(amount, currency, rates) }),
    [currency, rates, setCurrency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyValue {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider");
  return value;
}
