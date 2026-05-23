"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { Camera, Image as ImageIcon, X, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface UploadedImage {
  url: string;
  thumbnailUrl: string;
  cloudinaryPublicId: string;
  width?: number;
  height?: number;
  bytes?: number;
  format?: string;
}

export interface PendingImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface ImageUploaderProps {
  /** If provided, images are uploaded immediately and onUploaded is called per image */
  itemId?: string;
  /** Called when an upload completes (used in immediate-upload mode) */
  onUploaded?: (img: UploadedImage) => Promise<void> | void;
  /** Called whenever the local pending list changes (used in deferred mode) */
  onPendingChange?: (pending: PendingImage[]) => void;
  /** Existing pending images (for controlled use) */
  pending?: PendingImage[];
  /** Mode label tweaks */
  mode?: "deferred" | "immediate";
  maxFiles?: number;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export function ImageUploader({
  itemId,
  onUploaded,
  onPendingChange,
  pending: controlledPending,
  mode = itemId ? "immediate" : "deferred",
  maxFiles = 10,
}: ImageUploaderProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [internalPending, setInternalPending] = useState<PendingImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const pending = controlledPending ?? internalPending;

  const setPending = useCallback(
    (next: PendingImage[]) => {
      if (controlledPending === undefined) setInternalPending(next);
      onPendingChange?.(next);
    },
    [controlledPending, onPendingChange]
  );

  const uploadOne = useCallback(
    async (file: File): Promise<UploadedImage | null> => {
      const signRes = await fetch("/api/inventory/cloudinary-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemId ? { itemId } : {}),
      });
      if (!signRes.ok) {
        toast.error("Could not sign upload");
        return null;
      }
      const sign = await signRes.json();

      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", sign.apiKey);
      fd.append("timestamp", String(sign.timestamp));
      fd.append("signature", sign.signature);
      fd.append("folder", sign.folder);

      const upRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
        { method: "POST", body: fd }
      );
      if (!upRes.ok) {
        const err = await upRes.json().catch(() => null);
        toast.error(`Upload failed: ${err?.error?.message ?? upRes.statusText}`);
        return null;
      }
      const data = await upRes.json();
      return {
        url: data.secure_url,
        thumbnailUrl: data.secure_url.replace("/upload/", "/upload/c_fill,g_auto,w_400,h_400,q_auto,f_auto/"),
        cloudinaryPublicId: data.public_id,
        width: data.width,
        height: data.height,
        bytes: data.bytes,
        format: data.format,
      };
    },
    [itemId]
  );

  const handleFiles = useCallback(
    async (filesList: FileList | File[]) => {
      const files = Array.from(filesList);
      const valid: File[] = [];
      for (const f of files) {
        if (!ACCEPTED.includes(f.type) && !f.type.startsWith("image/")) {
          toast.error(`Unsupported file: ${f.name}`);
          continue;
        }
        if (f.size > MAX_BYTES) {
          toast.error(`${f.name} is over 10 MB`);
          continue;
        }
        valid.push(f);
      }
      if (!valid.length) return;
      if (pending.length + valid.length > maxFiles) {
        toast.error(`Max ${maxFiles} images at a time`);
        return;
      }

      if (mode === "immediate" && itemId) {
        setUploading(true);
        try {
          for (const file of valid) {
            const uploaded = await uploadOne(file);
            if (uploaded && onUploaded) await onUploaded(uploaded);
          }
        } finally {
          setUploading(false);
        }
      } else {
        const next: PendingImage[] = [
          ...pending,
          ...valid.map((f) => ({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file: f,
            previewUrl: URL.createObjectURL(f),
          })),
        ];
        setPending(next);
      }
    },
    [pending, mode, itemId, onUploaded, maxFiles, setPending, uploadOne]
  );

  function removePending(id: string) {
    const next = pending.filter((p) => p.id !== id);
    setPending(next);
  }

  return (
    <div className="space-y-3">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:bg-accent/50"
        )}
      >
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-2 text-sm font-medium">
          {uploading ? "Uploading…" : "Drop photos here, or"}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          >
            <ImageIcon className="h-4 w-4" /> Choose
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => cameraInput.current?.click()}
            className="sm:hidden"
          >
            <Camera className="h-4 w-4" /> Camera
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">PNG, JPG, WebP · up to 10 MB each</p>
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/60 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
      </div>

      {pending.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {pending.map((p) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl border">
              <Image
                src={p.previewUrl}
                alt=""
                fill
                sizes="120px"
                className="object-cover"
                unoptimized
              />
              <button
                type="button"
                onClick={() => removePending(p.id)}
                className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export async function uploadPendingImages(
  pending: PendingImage[],
  itemId: string
): Promise<UploadedImage[]> {
  const uploaded: UploadedImage[] = [];
  for (const p of pending) {
    const signRes = await fetch("/api/inventory/cloudinary-sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    if (!signRes.ok) continue;
    const sign = await signRes.json();

    const fd = new FormData();
    fd.append("file", p.file);
    fd.append("api_key", sign.apiKey);
    fd.append("timestamp", String(sign.timestamp));
    fd.append("signature", sign.signature);
    fd.append("folder", sign.folder);

    const upRes = await fetch(
      `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
      { method: "POST", body: fd }
    );
    if (!upRes.ok) continue;
    const data = await upRes.json();
    uploaded.push({
      url: data.secure_url,
      thumbnailUrl: data.secure_url.replace("/upload/", "/upload/c_fill,g_auto,w_400,h_400,q_auto,f_auto/"),
      cloudinaryPublicId: data.public_id,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
      format: data.format,
    });
  }
  return uploaded;
}
