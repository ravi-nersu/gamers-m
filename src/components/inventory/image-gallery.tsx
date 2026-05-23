"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, Trash2, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatRelativeDate } from "@/lib/utils";

export interface GalleryImage {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  capturedAt: Date | string;
  caption?: string | null;
  uploadedBy?: { id: string; name: string } | null;
}

interface ImageGalleryProps {
  images: GalleryImage[];
  onDelete?: (imageId: string) => Promise<void>;
}

export function ImageGallery({ images, onDelete }: ImageGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GalleryImage | null>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-dashed bg-muted/30 text-sm text-muted-foreground">
        No photos yet — add some below.
      </div>
    );
  }

  const current = openIndex !== null ? images[openIndex] : null;

  function prev() {
    if (openIndex === null) return;
    setOpenIndex((openIndex - 1 + images.length) % images.length);
  }
  function next() {
    if (openIndex === null) return;
    setOpenIndex((openIndex + 1) % images.length);
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {images.map((img, idx) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setOpenIndex(idx)}
            className="group relative aspect-square overflow-hidden rounded-xl border bg-muted transition-all hover:shadow-md active:scale-95"
          >
            <Image
              src={img.thumbnailUrl || img.url}
              alt={img.caption ?? ""}
              fill
              sizes="160px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              unoptimized
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Clock className="inline h-2.5 w-2.5 mr-0.5" />
              {formatRelativeDate(img.capturedAt)}
            </div>
          </button>
        ))}
      </div>

      <Dialog open={openIndex !== null} onOpenChange={(o) => !o && setOpenIndex(null)}>
        <DialogContent className="max-w-4xl border-0 bg-black/95 p-0 max-h-[95vh] overflow-hidden">
          <DialogTitle className="sr-only">Image viewer</DialogTitle>
          {current && (
            <div className="relative flex h-[90vh] flex-col">
              <div className="relative flex-1 flex items-center justify-center">
                <Image
                  src={current.url}
                  alt={current.caption ?? ""}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  unoptimized
                />
                {images.length > 1 && (
                  <>
                    <button
                      onClick={prev}
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white backdrop-blur hover:bg-white/20"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={next}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white backdrop-blur hover:bg-white/20"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setOpenIndex(null)}
                  className="absolute right-2 top-2 rounded-full bg-white/10 p-2 text-white backdrop-blur hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 bg-black/80 px-4 py-2 text-white">
                <div className="text-xs">
                  <p>
                    {formatRelativeDate(current.capturedAt)}
                    {current.uploadedBy && (
                      <span className="text-white/60"> · by {current.uploadedBy.name}</span>
                    )}
                  </p>
                  <p className="text-white/60">
                    {openIndex! + 1} / {images.length}
                  </p>
                </div>
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/10"
                    onClick={() => setPendingDelete(current)}
                  >
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {onDelete && (
        <ConfirmDialog
          open={!!pendingDelete}
          onOpenChange={(o) => !o && setPendingDelete(null)}
          title="Remove this photo?"
          description="The image will be deleted permanently from Cloudinary."
          confirmLabel="Remove"
          variant="destructive"
          onConfirm={async () => {
            if (!pendingDelete) return;
            await onDelete(pendingDelete.id);
            setPendingDelete(null);
            setOpenIndex(null);
          }}
        />
      )}
    </>
  );
}
