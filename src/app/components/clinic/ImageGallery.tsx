"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type GalleryImage = {
  id: string;
  caption: string | null;
  publicUrl: string;
};

type Props = {
  images: GalleryImage[];
  imageLabel: string;
  overlay?: ReactNode;
  compact?: boolean;
};

export default function ImageGallery({ images, imageLabel, overlay, compact = false }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const selectedImage = images[selectedIndex];
  const canNavigate = images.length > 1;

  const selectPrevious = () => {
    setSelectedIndex((current) => Math.max(0, current - 1));
  };

  const selectNext = () => {
    setSelectedIndex((current) => Math.min(images.length - 1, current + 1));
  };

  return (
    <>
      <div className="space-y-3">
        <div className={`relative overflow-hidden rounded-xl border border-border bg-soft-clay shadow-md shadow-primary/10 ${compact ? "h-52 sm:h-56" : "h-80 sm:h-96"}`}>
          {selectedImage ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute inset-0 block h-full w-full cursor-zoom-in"
              aria-label={`Enlarge ${selectedImage.caption || imageLabel}`}
            >
              <Image
                src={selectedImage.publicUrl}
                alt={selectedImage.caption || imageLabel}
                fill
                unoptimized
                sizes={compact ? "(max-width: 1024px) 100vw, 420px" : "(max-width: 640px) 100vw, 672px"}
                className="object-cover"
              />
            </button>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No photos available
            </div>
          )}

          <button
            type="button"
            aria-label={`Previous photo for ${imageLabel}`}
            disabled={!canNavigate || selectedIndex === 0}
            onClick={selectPrevious}
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-primary shadow-md transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            aria-label={`Next photo for ${imageLabel}`}
            disabled={!canNavigate || selectedIndex === images.length - 1}
            onClick={selectNext}
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-primary shadow-md transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={22} />
          </button>

          {overlay}
          {selectedImage?.caption && (
            <span className="absolute bottom-3 left-3 max-w-[70%] truncate rounded-md bg-black/65 px-3 py-2 text-sm text-white">
              {selectedImage.caption}
            </span>
          )}
          <span aria-live="polite" className="absolute bottom-3 right-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
            {images.length > 0 ? selectedIndex + 1 : 0} / {images.length}
          </span>
        </div>

        {images.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label={`${imageLabel} photo carousel`}>
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`Show ${imageLabel} photo ${index + 1}`}
                aria-current={index === selectedIndex ? "true" : undefined}
                className={`relative shrink-0 overflow-hidden rounded-lg border-2 transition ${compact ? "h-12 w-16 sm:h-14 sm:w-20" : "h-16 w-24 sm:h-[4.5rem] sm:w-28"} ${
                  index === selectedIndex
                    ? "border-primary opacity-100"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={image.publicUrl}
                  alt={image.caption || `${imageLabel} photo ${index + 1}`}
                  fill
                  unoptimized
                  sizes="112px"
                  className="object-cover"
                />
                {index !== selectedIndex && (
                  <span className="pointer-events-none absolute inset-0 bg-slate-500/25" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {lightboxOpen && selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep-clay-brown/25 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`${imageLabel} photo viewer`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 z-10 rounded-full bg-deep-clay-brown/75 p-2 text-white shadow-lg transition hover:bg-deep-clay-brown"
            aria-label="Close photo viewer"
          >
            <X size={24} />
          </button>
          <figure className="w-full max-w-7xl" onClick={(event) => event.stopPropagation()}>
            <div className="relative h-[82vh] w-full">
              <Image
                src={selectedImage.publicUrl}
                alt={selectedImage.caption || imageLabel}
                fill
                unoptimized
                sizes="90vw"
                className="object-contain"
              />
              <button
                type="button"
                onClick={(event) => { event.stopPropagation(); selectPrevious(); }}
                disabled={!canNavigate || selectedIndex === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-deep-clay-brown/75 p-2.5 text-white shadow-lg transition hover:bg-deep-clay-brown disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Previous ${imageLabel} photo`}
              >
                <ChevronLeft size={26} />
              </button>
              <button
                type="button"
                onClick={(event) => { event.stopPropagation(); selectNext(); }}
                disabled={!canNavigate || selectedIndex === images.length - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-deep-clay-brown/75 p-2.5 text-white shadow-lg transition hover:bg-deep-clay-brown disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Next ${imageLabel} photo`}
              >
                <ChevronRight size={26} />
              </button>
            </div>
            {(selectedImage.caption || canNavigate) && (
              <figcaption className="mt-3 text-center text-sm font-medium text-deep-clay-brown">
                {selectedImage.caption || imageLabel}{canNavigate && ` - ${selectedIndex + 1} of ${images.length}`}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </>
  );
}
