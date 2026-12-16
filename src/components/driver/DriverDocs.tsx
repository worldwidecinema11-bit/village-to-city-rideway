import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { DOCS, errorMessage, type DocType } from "@/lib/catalog";
import { driverDocsQuery } from "@/lib/queries";

const MAX_BYTES = 8 * 1024 * 1024;

export function DriverDocs({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const formId = useId();
  const docs = useQuery(driverDocsQuery(userId));
  const [uploading, setUploading] = useState<DocType | null>(null);

  const upload = useMutation({
    mutationFn: async ({ docType, file }: { docType: DocType; file: File }) => {
      const isImage = file.type.startsWith("image/");
      if (!isImage && file.type !== "application/pdf") throw new Error("Upload a photo or a PDF");
      if (docType === "selfie" && !isImage) throw new Error("Your selfie must be a photo");
      if (file.size > MAX_BYTES) throw new Error("That file is larger than 8 MB");
      const extension = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
      const path = `${userId}/${docType}.${extension}`;
      const stored = await supabase.storage.from("driver-docs").upload(path, file, { upsert: true, contentType: file.type });
      if (stored.error) throw stored.error;
      const { error } = await supabase
        .from("driver_documents")
        .upsert({ driver_id: userId, doc_type: docType, file_path: path, created_at: new Date().toISOString() }, { onConflict: "driver_id,doc_type" });
      if (error) throw error;
    },
    onMutate: ({ docType }) => setUploading(docType),
    onSettled: () => setUploading(null),
    onSuccess: async () => {
      toast.success("Document uploaded.");
      await queryClient.invalidateQueries({ queryKey: ["driver-docs", userId] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const done = docs.data?.length ?? 0;

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-xl font-bold">Your documents</h2>
        <p className="text-sm font-semibold text-muted-foreground">
          {done} of {DOCS.length} uploaded
        </p>
      </div>
      <ul className="mt-4 grid gap-2.5">
        {DOCS.map((doc) => {
          const uploaded = docs.data?.some((d) => d.doc_type === doc.id) ?? false;
          const busy = uploading === doc.id;
          const inputId = `${formId}-${doc.id}`;
          return (
            <li key={doc.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-secondary px-4 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  {uploaded && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Uploaded" />}
                  <span className="truncate">{doc.name}</span>
                </p>
                <p className="text-xs text-muted-foreground">{doc.hint}</p>
              </div>
              <div>
                <input
                  id={inputId}
                  type="file"
                  className="sr-only"
                  accept={doc.id === "selfie" ? "image/*" : "image/*,application/pdf"}
                  {...(doc.id === "selfie" ? { capture: "user" } : {})}
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) upload.mutate({ docType: doc.id, file });
                  }}
                />
                <label
                  htmlFor={inputId}
                  className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${
                    uploaded ? "border bg-card" : "bg-night text-night-foreground"
                  }`}
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" aria-hidden="true" />}
                  {busy ? "Uploading" : uploaded ? "Replace" : "Upload"}
                </label>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
