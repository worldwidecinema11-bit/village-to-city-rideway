import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, VEHICLES, type VehicleType } from "@/lib/catalog";
import { commissionFor, CURRENCIES, CURRENCY_SYMBOL, type Currency } from "@/lib/fare";
import { pricingQuery, settingsQuery } from "@/lib/queries";

type PriceForm = Record<VehicleType, { base_fare: string; per_km: string; min_fare: string }>;
const EMPTY = { base_fare: "", per_km: "", min_fare: "" };
const FOREIGN: Exclude<Currency, "INR">[] = ["USD", "EUR", "GBP"];

function positive(value: string, label: string, allowZero = false): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || (!allowZero && n === 0)) throw new Error(`${label} must be a number above zero`);
  return n;
}

export function AdminPricing() {
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const pricing = useQuery(pricingQuery);
  const [commission, setCommission] = useState("");
  const [rates, setRates] = useState<Record<Exclude<Currency, "INR">, string>>({ USD: "", EUR: "", GBP: "" });
  const [prices, setPrices] = useState<PriceForm>({ bike: EMPTY, mini: EMPTY, sedan: EMPTY, suv: EMPTY });

  useEffect(() => {
    if (!settings.data) return;
    setCommission(String(settings.data.commissionPercent));
    setRates({ USD: String(settings.data.rates.USD), EUR: String(settings.data.rates.EUR), GBP: String(settings.data.rates.GBP) });
  }, [settings.data]);
  useEffect(() => {
    if (!pricing.data) return;
    setPrices((current) => {
      const next = { ...current };
      for (const row of pricing.data) {
        next[row.vehicle_type] = { base_fare: String(row.base_fare), per_km: String(row.per_km), min_fare: String(row.min_fare) };
      }
      return next;
    });
  }, [pricing.data]);

  const saveSettings = useMutation({
    mutationFn: async () => {
      const percent = Number(commission);
      if (!Number.isFinite(percent) || percent < 0 || percent > 50) throw new Error("Commission must be between 0% and 50%");
      const nextRates = {
        INR: 1,
        USD: positive(rates.USD, "USD rate"),
        EUR: positive(rates.EUR, "EUR rate"),
        GBP: positive(rates.GBP, "GBP rate"),
      };
      const { error } = await supabase
        .from("app_settings")
        .update({ commission_percent: percent, rates: nextRates, updated_at: new Date().toISOString() })
        .eq("id", true);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Commission and currency rates saved.");
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const savePrices = useMutation({
    mutationFn: async () => {
      for (const { id, name } of VEHICLES) {
        const form = prices[id];
        const { error } = await supabase
          .from("vehicle_pricing")
          .update({
            base_fare: positive(form.base_fare, `${name} base fare`, true),
            per_km: positive(form.per_km, `${name} per-km price`),
            min_fare: positive(form.min_fare, `${name} minimum fare`, true),
            updated_at: new Date().toISOString(),
          })
          .eq("vehicle_type", id);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      toast.success("Prices saved. New bookings use them right away.");
      await queryClient.invalidateQueries({ queryKey: ["pricing"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const submit = (run: () => void) => (event: FormEvent) => {
    event.preventDefault();
    run();
  };
  const percent = Number(commission);

  if (settings.isPending || pricing.isPending) return <div className="h-72 animate-pulse rounded-3xl bg-muted" />;

  return (
    <div className="grid gap-5">
      <form onSubmit={submit(() => saveSettings.mutate())} className="grid gap-4 rounded-3xl border bg-card p-5 shadow-card">
        <div>
          <h2 className="text-lg font-bold">Commission</h2>
          <p className="text-sm text-muted-foreground">Taken from the driver's prepaid wallet each time a ride is completed.</p>
        </div>
        <div className="grid gap-1.5 sm:max-w-xs">
          <Label htmlFor="commission">Commission percentage</Label>
          <div className="relative">
            <Input id="commission" type="number" inputMode="decimal" min="0" max="50" step="0.5" value={commission} onChange={(e) => setCommission(e.target.value)} required className="h-11 pr-9" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">%</span>
          </div>
          {Number.isFinite(percent) && percent >= 0 && percent <= 50 && (
            <p className="text-xs text-muted-foreground">
              On a ₹200 ride you earn ₹{commissionFor(200, percent)} and the driver keeps ₹{200 - commissionFor(200, percent)}.
            </p>
          )}
        </div>
        <div>
          <h3 className="text-base font-bold">Currency rates</h3>
          <p className="text-sm text-muted-foreground">How much one rupee (₹1) is worth. Customers see fares converted with these.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {FOREIGN.map((code) => (
              <div key={code} className="grid gap-1.5">
                <Label htmlFor={`rate-${code}`}>
                  ₹1 in {CURRENCY_SYMBOL[code]} {code}
                </Label>
                <Input
                  id={`rate-${code}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={rates[code]}
                  onChange={(e) => setRates({ ...rates, [code]: e.target.value })}
                  required
                  className="h-11"
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Supported: {CURRENCIES.map((c) => CURRENCY_SYMBOL[c]).join(" ")}</p>
        </div>
        <Button type="submit" disabled={saveSettings.isPending} className="h-11 rounded-full font-semibold sm:w-fit sm:px-8">
          {saveSettings.isPending ? "Saving…" : "Save commission and rates"}
        </Button>
      </form>

      <form onSubmit={submit(() => savePrices.mutate())} className="grid gap-4 rounded-3xl border bg-card p-5 shadow-card">
        <div>
          <h2 className="text-lg font-bold">Per-km pricing</h2>
          <p className="text-sm text-muted-foreground">Set in rupees (₹). Fare = base fare + per-km price × distance, never below the minimum.</p>
        </div>
        <div className="grid gap-3">
          {VEHICLES.map(({ id, name, icon: Icon }) => (
            <fieldset key={id} className="rounded-2xl bg-secondary p-4">
              <legend className="float-left mb-3 inline-flex w-full items-center gap-2 font-display font-bold">
                <Icon className="size-4" aria-hidden="true" /> {name}
              </legend>
              <div className="clear-both grid grid-cols-3 gap-2">
                {(
                  [
                    ["base_fare", "Base ₹"],
                    ["per_km", "Per km ₹"],
                    ["min_fare", "Minimum ₹"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="grid gap-1">
                    <Label htmlFor={`${id}-${field}`} className="text-xs">
                      {label}
                    </Label>
                    <Input
                      id={`${id}-${field}`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={prices[id][field]}
                      onChange={(e) => setPrices({ ...prices, [id]: { ...prices[id], [field]: e.target.value } })}
                      required
                      className="h-10 bg-card"
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <Button type="submit" disabled={savePrices.isPending} className="h-11 rounded-full font-semibold sm:w-fit sm:px-8">
          {savePrices.isPending ? "Saving…" : "Save prices"}
        </Button>
      </form>
    </div>
  );
}
