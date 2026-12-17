import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eraser, PenLine } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { DOCS, errorMessage } from "@/lib/catalog";
import { DRIVER_AGREEMENT, DRIVER_AGREEMENT_VERSION, missingDocs } from "@/lib/legal";
import { driverDocsQuery } from "@/lib/queries";

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not save your signature"))), "image/png");
  });

const point = (event: PointerEvent<HTMLCanvasElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * event.currentTarget.width,
    y: ((event.clientY - box.top) / box.height) * event.currentTarget.height,
  };
};

export function DriverAgreement({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const docs = useQuery(driverDocsQuery(userId));
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [signed, setSigned] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const missing = missingDocs(docs.data?.map((d) => d.doc_type) ?? []);
  const missingNames = missing.required.map((id) => DOCS.find((doc) => doc.id === id)?.name ?? id);
  const docsReady = docs.isSuccess && missing.required.length === 0 && !missing.needsExtraId;

  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    const { x, y } = point(event);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#111827";
    context.beginPath();
    context.moveTo(x, y);
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const { x, y } = point(event);
    context.lineTo(x, y);
    context.stroke();
    setSigned(true);
  };
  const up = () => {
    drawing.current = false;
  };
  const clear = () => {
    const element = canvas.current;
    element?.getContext("2d")?.clearRect(0, 0, element.width, element.height);
    setSigned(false);
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!canvas.current || !signed) throw new Error("Sign the agreement with your finger first");
      const path = `${userId}/signature.png`;
      const stored = await supabase.storage.from("driver-docs").upload(path, await toBlob(canvas.current), { upsert: true, contentType: "image/png" });
      if (stored.error) throw stored.error;
      const { error } = await supabase.rpc("submit_driver_application", { _signature_path: path, _agreement_version: DRIVER_AGREEMENT_VERSION });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Application submitted. We will review it and approve your account.");
      await queryClient.invalidateQueries({ queryKey: ["driver"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card">
      <h2 className="text-xl font-bold">Driver Legal &amp; Safety Agreement</h2>
      <ol className="mt-3 grid max-h-64 list-decimal gap-2 overflow-auto rounded-2xl bg-secondary p-4 pl-8 text-sm">
        {DRIVER_AGREEMENT.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
          <PenLine className="size-4" aria-hidden="true" /> Sign here with your finger
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={clear} disabled={!signed}>
          <Eraser /> Clear
        </Button>
      </div>
      <canvas
        ref={canvas}
        width={600}
        height={200}
        aria-label="Signature pad"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="mt-2 h-40 w-full touch-none rounded-2xl border-2 border-dashed bg-white"
      />
      <label className="mt-4 grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 text-sm font-medium">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5 accent-primary" />
        <span>I Agree. I have read the Driver Legal &amp; Safety Agreement and this is my signature.</span>
      </label>
      {docs.isSuccess && !docsReady && (
        <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {missingNames.length > 0 && <>Still missing: {missingNames.join(", ")}. </>}
          {missing.needsExtraId && "Upload at least one of PAN Card, Ration Card or Passport."}
        </p>
      )}
      <Button
        disabled={!docsReady || !signed || !agreed || submit.isPending}
        onClick={() => submit.mutate()}
        className="mt-4 h-12 w-full rounded-full bg-sunrise text-base font-bold text-primary-foreground shadow-glow hover:opacity-90"
      >
        {submit.isPending ? "Submitting…" : "Submit for verification"}
      </Button>
    </section>
  );
}
