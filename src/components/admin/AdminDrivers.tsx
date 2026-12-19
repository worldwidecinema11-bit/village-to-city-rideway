import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, ExternalLink, Search, ShieldCheck, Wallet, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SheBadge } from "@/components/SheBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { DOCS, errorMessage, vehicleName, type Driver, type DriverStatus } from "@/lib/catalog";
import { driverDocsQuery, signedDocUrl } from "@/lib/queries";

const FILTERS: { id: DriverStatus | "all"; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

function DriverCard({ driver }: { driver: Driver }) {
  const { money } = useCurrency();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(driver.status === "pending");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const docs = useQuery({ ...driverDocsQuery(driver.user_id), enabled: open });
  const links = useQuery({
    queryKey: ["driver-doc-links", driver.user_id, docs.data?.map((d) => `${d.doc_type}:${d.created_at}`).join(",")],
    enabled: open && Boolean(docs.data?.length),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const entries = await Promise.all((docs.data ?? []).map(async (d) => ({ doc_type: d.doc_type, url: await signedDocUrl(d.file_path) })));
      return entries;
    },
  });
  const allDocs = Boolean(driver.submitted_at);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] }),
    ]);
  };

  const setStatus = useMutation({
    mutationFn: async (status: DriverStatus) => {
      const { error } = await supabase.rpc("admin_set_driver_status", { _driver: driver.user_id, _status: status });
      if (error) throw error;
      return status;
    },
    onSuccess: async (status) => {
      toast.success(status === "approved" ? `${driver.full_name} is approved.` : `${driver.full_name} is ${status}.`);
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const recharge = useMutation({
    mutationFn: async () => {
      const value = Number(amount);
      if (!Number.isFinite(value) || value <= 0) throw new Error("Enter a recharge amount above zero");
      const { error } = await supabase.rpc("admin_recharge_wallet", { _driver: driver.user_id, _amount: value, _note: note.trim() });
      if (error) throw error;
      return value;
    },
    onSuccess: async (value) => {
      toast.success(`₹${value.toLocaleString("en-US")} added to ${driver.full_name}'s wallet.`);
      setAmount("");
      setNote("");
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const submitRecharge = (event: FormEvent) => {
    event.preventDefault();
    recharge.mutate();
  };

  return (
    <li className="rounded-3xl border bg-card shadow-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 p-4 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate font-display text-base font-bold">{driver.full_name}</span>
          {driver.gender === "female" && <SheBadge className="my-0.5">{driver.status === "approved" ? "Verified Female Driver" : "Female · not yet verified"}</SheBadge>}
          <span className="block truncate text-xs text-muted-foreground">
            {vehicleName(driver.vehicle_type)} · {driver.vehicle_plate} · {driver.area_kind === "village" ? "Village" : "City"} · {driver.base_address}
          </span>
        </span>
        <StatusBadge status={driver.status} />
        <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="grid gap-4 border-t p-4">
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
            {[
              ["Gender", driver.gender === "female" ? "Female" : driver.gender === "male" ? "Male" : "Not given"],
              ["Women passengers only", driver.women_passengers_only ? "Yes" : "No"],
              ["Father's name", driver.father_name],
              ["Date of birth", driver.date_of_birth ?? ""],
              ["Address", [driver.village_city, driver.district, driver.state, driver.pincode].filter(Boolean).join(", ")],
              ["Emergency contact", driver.emergency_contact],
              ["UPI ID", driver.upi_id],
              ["Bank account", [driver.bank_account, driver.bank_ifsc].filter(Boolean).join(" · ")],
              ["Agreement signed", driver.agreement_signed_at ? new Date(driver.agreement_signed_at).toLocaleString() : "Not signed"],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            Phone {driver.phone}
            {driver.vehicle_model ? ` · ${driver.vehicle_model}` : ""} · joined {new Date(driver.created_at).toLocaleDateString()}
            {driver.is_online ? " · online now" : ""}
          </p>
          <div>
            <p className="text-sm font-semibold">
              Documents ({docs.data?.length ?? 0} of {DOCS.length})
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {DOCS.map((doc) => {
                const link = links.data?.find((l) => l.doc_type === doc.id);
                return (
                  <li key={doc.id}>
                    {link ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:underline"
                      >
                        {doc.name} <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="inline-flex rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
                        {doc.name}: {docs.data?.some((d) => d.doc_type === doc.id) ? "loading…" : "missing"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            {driver.status !== "approved" && (
              <Button
                disabled={!allDocs || setStatus.isPending}
                onClick={() => setStatus.mutate("approved")}
                className="h-10 rounded-full bg-success font-semibold text-success-foreground hover:bg-success/90"
              >
                <Check /> Approve driver
              </Button>
            )}
            {driver.status !== "rejected" && (
              <Button
                variant="outline"
                disabled={setStatus.isPending}
                onClick={() => setStatus.mutate("rejected")}
                className="h-10 rounded-full border-destructive font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <X /> {driver.status === "approved" ? "Suspend driver" : "Reject"}
              </Button>
            )}
            {!allDocs && driver.status !== "approved" && (
              <p className="basis-full text-xs text-muted-foreground">Approval unlocks once the driver uploads every document and signs the agreement.</p>
            )}
          </div>
          <form onSubmit={submitRecharge} className="rounded-2xl bg-secondary p-4">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Wallet className="size-4" aria-hidden="true" /> Wallet balance: {money(driver.wallet_balance)}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
              <Input
                type="number"
                inputMode="decimal"
                min="1"
                max="1000000"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount ₹"
                aria-label={`Recharge amount in rupees for ${driver.full_name}`}
                required
                className="h-10 bg-card"
              />
              <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Note (cash, UPI ref…)" aria-label="Recharge note" className="h-10 bg-card" />
              <Button type="submit" disabled={recharge.isPending} className="h-10 rounded-full font-semibold">
                {recharge.isPending ? "Adding…" : "Recharge wallet"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </li>
  );
}

export function AdminDrivers() {
  const [filter, setFilter] = useState<DriverStatus | "all">("pending");
  const [femaleOnly, setFemaleOnly] = useState(false);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(text.trim()), 300);
    return () => window.clearTimeout(handle);
  }, [text]);

  const drivers = useQuery({
    queryKey: ["admin-drivers", filter, search, femaleOnly],
    refetchInterval: 30_000,
    queryFn: async () => {
      let query = supabase.from("drivers").select("*").order("created_at", { ascending: false }).limit(50);
      if (filter !== "all") query = query.eq("status", filter);
      if (femaleOnly) query = query.eq("gender", "female");
      if (search) query = query.ilike("full_name", `%${search.replace(/[%_,()]/g, "")}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div role="tablist" aria-label="Driver status" className="flex gap-1 rounded-full bg-secondary p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`flex-1 rounded-full px-3 py-1.5 text-sm font-semibold ${filter === f.id ? "bg-night text-night-foreground" : "text-muted-foreground"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search driver name" aria-label="Search driver name" maxLength={60} className="h-10 rounded-full bg-card pl-9" />
        </div>
      </div>
      <button
        type="button"
        aria-pressed={femaleOnly}
        onClick={() => setFemaleOnly(!femaleOnly)}
        className={`inline-flex h-10 items-center gap-1.5 justify-self-start rounded-full border-2 border-she px-4 text-sm font-bold ${
          femaleOnly ? "bg-she-gradient text-she-foreground" : "bg-card text-she"
        }`}
      >
        <ShieldCheck className="size-4" aria-hidden="true" /> Female Drivers
      </button>
      {drivers.isPending && <div className="h-40 animate-pulse rounded-3xl bg-muted" />}
      {drivers.isError && <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">Could not load drivers.</p>}
      {drivers.data?.length === 0 && (
        <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {femaleOnly ? "No female drivers in this list." : filter === "pending" ? "No drivers are waiting for approval." : "No drivers found."}
        </p>
      )}
      <ul className="grid gap-3">{drivers.data?.map((driver) => <DriverCard key={driver.user_id} driver={driver} />)}</ul>
    </div>
  );
}
