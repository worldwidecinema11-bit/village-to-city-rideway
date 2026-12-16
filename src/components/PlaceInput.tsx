import { useQuery } from "@tanstack/react-query";
import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/catalog";
import { currentPosition, reversePlace, searchPlaces, type Place } from "@/lib/geo";

interface PlaceInputProps {
  label: string;
  placeholder: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  tone?: "pickup" | "drop";
  allowCurrentLocation?: boolean;
}

/** Address box that searches villages, towns and cities worldwide as you type. */
export function PlaceInput({ label, placeholder, value, onChange, tone = "pickup", allowCurrentLocation = false }: PlaceInputProps) {
  const id = useId();
  const [text, setText] = useState(value?.label ?? "");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setText(value?.label ?? "");
  }, [value]);

  useEffect(() => {
    const handle = window.setTimeout(() => setTerm(text.trim()), 350);
    return () => window.clearTimeout(handle);
  }, [text]);

  const searching = open && term.length >= 3 && term !== value?.label;
  const results = useQuery({
    queryKey: ["places", term],
    queryFn: ({ signal }) => searchPlaces(term, signal),
    enabled: searching,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const place = await reversePlace(await currentPosition());
      onChange(place);
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className={`absolute left-3.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full ${tone === "pickup" ? "bg-success" : "bg-destructive"}`}
        />
        <Input
          id={id}
          value={text}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={120}
          role="combobox"
          aria-expanded={searching}
          aria-controls={`${id}-list`}
          className={`h-12 rounded-xl bg-card pl-9 text-base ${allowCurrentLocation ? "pr-12" : ""}`}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
            if (value) onChange(null);
          }}
        />
        {allowCurrentLocation && (
          <button
            type="button"
            onClick={() => void useMyLocation()}
            disabled={locating}
            aria-label="Use my current location"
            className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-accent-foreground hover:bg-accent"
          >
            {locating ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          </button>
        )}
      </div>
      {searching && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border bg-popover p-1 shadow-card"
        >
          {results.isPending && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Searching places…
            </li>
          )}
          {results.isError && (
            <li className="px-3 py-2.5 text-sm text-destructive">Place search is unavailable. Try again in a moment.</li>
          )}
          {results.data?.length === 0 && (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">
              No place found. Try a nearby village, town or landmark.
            </li>
          )}
          {results.data?.map((place) => (
            <li key={`${place.lat},${place.lng}`} role="option" aria-selected="false">
              <button
                type="button"
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-accent"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(place);
                  setOpen(false);
                }}
              >
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{place.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
