"use client";

import { Images } from "lucide-react";
import ImageGallery, { type GalleryImage } from "./ImageGallery";

export type ClinicGalleryImage = GalleryImage;

export default function ClinicGallery({ images }: { images: ClinicGalleryImage[] }) {
  return (
    <section className="border-t border-border pt-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Images size={20} className="text-primary" />
          <h3 className="text-xl font-semibold">Clinic Photos</h3>
        </div>
        {images.length > 0 && (
          <span className="text-sm text-muted-foreground">
            {images.length} {images.length === 1 ? "photo" : "photos"}
          </span>
        )}
      </div>

      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          No photos are available for this clinic yet.
        </p>
      ) : (
        <ImageGallery images={images} imageLabel="Clinic" />
      )}
    </section>
  );
}
