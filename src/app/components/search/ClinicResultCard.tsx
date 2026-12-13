"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Camera, DollarSign, MapPin, Star } from "lucide-react";
import type { ClinicResult } from "./searchTypes";
import FavoriteButton from "./FavoriteButton";

interface ClinicResultCardProps {
  clinic: ClinicResult;
  selectedProcedures?: string[];
  isFavorite?: boolean;
  isFavoritePending?: boolean;
  isCheckingFavoriteAccess?: boolean;
  isPatient?: boolean;
  onToggleFavorite?: () => void;
}

export default function ClinicResultCard({
  clinic,
  selectedProcedures = [],
  isFavorite = false,
  isFavoritePending = false,
  isCheckingFavoriteAccess = false,
  isPatient = false,
  onToggleFavorite = () => {},
}: ClinicResultCardProps) {
  const router = useRouter();
  /*
   * Only add procedures to the clinic URL when the patient
   * actually selected procedure filters in the search page.
   *
   * IMPORTANT:
   * Do NOT automatically use clinic.procedures[0].
   *
   * If there are no selected procedures, the clinic page will
   * receive no "procedures" query parameter and will therefore
   * show ALL procedures offered by the clinic.
   */
  const query =
    selectedProcedures.length > 0
      ? `?procedures=${encodeURIComponent(
          selectedProcedures.join(",")
        )}`
      : "";

  return (
    <article className="relative overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
      <Link href={`/clinic/${clinic.id}${query}`} className="block">
      <div className="flex flex-col gap-4 p-4 sm:gap-5 md:flex-row md:items-stretch">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg border border-border bg-gradient-to-br from-primary/20 to-blush-terracotta md:aspect-[5/4] md:w-72">
          {clinic.images.length > 0 ? (
            <img
              src={clinic.images[0].publicUrl}
              alt={clinic.images[0].caption || `${clinic.name} clinic`}
              className="absolute inset-0 block h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full" aria-hidden="true" />
          )}
          {clinic.images.length > 0 && (
            <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
              <Camera size={13} />
              {clinic.images.length} {clinic.images.length === 1 ? "photo" : "photos"}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 p-1 sm:p-2">
          {/* Clinic name + rating */}
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-xl font-semibold">
              {clinic.name}
            </h3>

            <div className="flex items-center gap-1.5 bg-yellow-50 px-2.5 py-1 rounded-lg shrink-0 border border-yellow-100">
              <Star
                size={14}
                className="fill-yellow-400 text-yellow-400"
              />

              <span className="font-semibold text-sm text-foreground">
                {clinic.rating ? clinic.rating.toFixed(1) : "Not rated"}
              </span>

              {clinic.reviewCount !== undefined && clinic.reviewCount > 0 && (
                <span className="text-xs text-muted-foreground">
                  ({clinic.reviewCount})
                </span>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center gap-2 text-muted-foreground mb-3 text-sm">
            <MapPin size={14} />

            <span>
              {clinic.city}, {clinic.country}
            </span>
          </div>

          {/* Procedures offered by the clinic */}
          <div className="flex flex-wrap gap-2 mb-4">
            {clinic.procedures.slice(0, 3).map((procedure) => (
              <span
                key={procedure}
                className="px-2.5 py-1 bg-soft-clay text-primary rounded-full text-xs font-medium"
              >
                {procedure}
              </span>
            ))}
          </div>

          {/* Doctors */}
          <div className="mb-4 border-t border-border pt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              DOCTORS AT THIS CLINIC
            </p>

            {clinic.doctors.length > 0 ? (
              <div className="space-y-2">
                {clinic.doctors.slice(0, 3).map((doctor) => (
                  <div
                    key={doctor.id}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {doctor.name}
                      </p>

                      {doctor.speciality && (
                        <p className="text-xs text-muted-foreground">
                          {doctor.speciality}
                        </p>
                      )}
                    </div>

                    {doctor.procedures.length > 0 && (
                      <span className="text-right text-xs text-muted-foreground">
                        {doctor.procedures
                          .slice(0, 2)
                          .join(", ")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mb-4 text-xs text-muted-foreground italic">
                Medical team details upon request
              </p>
            )}
          </div>

          {/* Price + details */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <DollarSign
                size={14}
                className="text-muted-foreground"
              />

              <span className="text-xs text-muted-foreground">
                Starting from
              </span>

              <span className="font-semibold">
                ${clinic.startingPrice.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/clinic/${clinic.id}${query}`);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <ArrowRight size={14} />
              View Details
            </button>
          </div>
        </div>
      </div>
      </Link>
      <div className="absolute right-7 top-7 z-10 md:left-64 md:right-auto">
        <FavoriteButton
          clinicName={clinic.name}
          isFavorite={isFavorite}
          isPending={isFavoritePending}
          isCheckingAccount={isCheckingFavoriteAccess}
          isPatient={isPatient}
          onToggle={onToggleFavorite}
        />
      </div>
    </article>
  );
}
