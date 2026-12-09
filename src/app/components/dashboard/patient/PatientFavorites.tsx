"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import FavoriteButton from "@/app/components/search/FavoriteButton";
import { usePatientFavorites } from "@/app/components/search/usePatientFavorites";
import { useAccommodationFavorites } from "@/app/components/search/useAccommodationFavorites";
import { createClient } from "@/app/utils/supabase/client";
import { FavoritesGridSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

type SavedAccommodation = {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  image: string | null;
};

export default function PatientFavorites() {
  const { isPatient, favoriteClinicIds, pendingClinicIds, clinics: savedClinics, loading, error, toggleFavorite } = usePatientFavorites({ includeClinicDetails: true });
  const {
    isPatient: isAccommodationPatient,
    favoriteAccommodationIds,
    pendingAccommodationIds,
    loading: accommodationsLoading,
    error: accommodationsError,
    toggleFavorite: toggleAccommodationFavorite,
  } = useAccommodationFavorites();
  const [supabase] = useState(() => createClient());
  const [savedAccommodations, setSavedAccommodations] = useState<SavedAccommodation[]>([]);
  const [accommodationDetailsLoading, setAccommodationDetailsLoading] = useState(true);
  const [accommodationDetailsError, setAccommodationDetailsError] = useState("");
  const clinics = savedClinics.filter((clinic) => favoriteClinicIds.has(clinic.id));

  useEffect(() => {
    let cancelled = false;
    const loadSavedAccommodations = async () => {
      if (accommodationsLoading) return;
      setAccommodationDetailsLoading(true);
      setAccommodationDetailsError("");
      try {
        if (!isAccommodationPatient || favoriteAccommodationIds.size === 0) {
          if (!cancelled) setSavedAccommodations([]);
          return;
        }

        const accommodationIds = [...favoriteAccommodationIds];
        const { data: properties, error: propertiesError } = await supabase
          .from("accommodations")
          .select("id, name, city, address")
          .in("id", accommodationIds);
        if (propertiesError) throw propertiesError;

        const propertyIds = (properties ?? []).map((property) => String(property.id));
        const imagesByAccommodation = new Map<string, string>();
        if (propertyIds.length > 0) {
          const { data: images, error: imagesError } = await supabase
            .from("accommodation_images")
            .select("accommodation_id, storage_path")
            .in("accommodation_id", propertyIds)
            .order("display_order", { ascending: true })
            .order("created_at", { ascending: true });
          if (imagesError) throw imagesError;
          (images ?? []).forEach((image) => {
            if (!imagesByAccommodation.has(String(image.accommodation_id))) {
              imagesByAccommodation.set(
                String(image.accommodation_id),
                supabase.storage.from("accommodation-images").getPublicUrl(image.storage_path).data.publicUrl
              );
            }
          });
        }

        if (!cancelled) {
          setSavedAccommodations((properties ?? []).map((property) => ({
            id: String(property.id),
            name: property.name,
            city: property.city,
            address: property.address,
            image: imagesByAccommodation.get(String(property.id)) ?? null,
          })));
        }
      } catch (loadError) {
        if (!cancelled) {
          setSavedAccommodations([]);
          setAccommodationDetailsError(
            loadError instanceof Error ? loadError.message : "We couldn't load your saved accommodations."
          );
        }
      } finally {
        if (!cancelled && !accommodationsLoading) setAccommodationDetailsLoading(false);
      }
    };

    void loadSavedAccommodations();
    return () => { cancelled = true; };
  }, [accommodationsLoading, favoriteAccommodationIds, isAccommodationPatient, supabase]);

  if (loading || accommodationsLoading || accommodationDetailsLoading) {
    return <FavoritesGridSkeleton />;
  }

  if (!isPatient && !isAccommodationPatient) {
    return <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">Sign in with a patient account to view saved clinics.</div>;
  }

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
      {accommodationsError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{accommodationsError}</p>}
      {accommodationDetailsError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{accommodationDetailsError}</p>}

      <section aria-labelledby="favorites-heading">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 id="favorites-heading" className="text-xl font-semibold">Saved clinics</h2>
            <p className="mt-1 text-sm text-muted-foreground">{clinics.length} {clinics.length === 1 ? "clinic" : "clinics"} saved</p>
          </div>
          <Link href="/search" className="text-sm font-medium text-primary hover:underline">Find clinics</Link>
        </div>

        {clinics.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <h3 className="text-lg font-semibold">No saved clinics yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">Save a clinic from the search results and it will appear here.</p>
            <Link href="/search" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Explore clinics</Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clinics.map((clinic) => (
              <article key={clinic.id} className="relative overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
                <Link href={`/clinic/${clinic.id}`} className="block">
                  {clinic.image ? (
                    <div
                      role="img"
                      aria-label={`${clinic.name} clinic`}
                      className="h-44 w-full bg-cover bg-center"
                      style={{ backgroundImage: `url("${clinic.image}")` }}
                    />
                  ) : (
                    <div className="h-44 w-full bg-gradient-to-br from-primary/20 to-soft-clay" aria-hidden="true" />
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-foreground">{clinic.name}</h3>
                      <span className="flex shrink-0 items-center gap-1 rounded-md bg-yellow-50 px-2 py-1 text-xs font-medium text-foreground">
                        <Star size={13} className="fill-yellow-400 text-yellow-400" />
                        {clinic.rating === null ? "New" : clinic.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin size={14} /> {[clinic.city, clinic.country].filter(Boolean).join(", ") || "Location unavailable"}
                    </p>
                    {clinic.reviewCount > 0 && <p className="mt-1 text-xs text-muted-foreground">{clinic.reviewCount} {clinic.reviewCount === 1 ? "review" : "reviews"}</p>}
                    <span className="mt-4 inline-block text-sm font-medium text-primary">View clinic →</span>
                  </div>
                </Link>
                <div className="absolute right-3 top-3 z-10">
                  <FavoriteButton
                    clinicName={clinic.name}
                    isFavorite
                    isPending={pendingClinicIds.has(clinic.id)}
                    isPatient={isPatient}
                    onToggle={() => void toggleFavorite(clinic.id)}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="saved-accommodations-heading">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 id="saved-accommodations-heading" className="text-xl font-semibold">Saved accommodations</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {savedAccommodations.length} {savedAccommodations.length === 1 ? "accommodation" : "accommodations"} saved
            </p>
          </div>
          <Link href="/search" className="text-sm font-medium text-primary hover:underline">Explore accommodations</Link>
        </div>

        {savedAccommodations.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <h3 className="text-lg font-semibold">No saved accommodations yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">Save a hotel from a clinic&apos;s Trip tab and it will appear here.</p>
            <Link href="/search" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Explore accommodations</Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {savedAccommodations
              .filter((accommodation) => favoriteAccommodationIds.has(accommodation.id))
              .map((accommodation) => (
                <article key={accommodation.id} className="relative overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
                  {accommodation.image ? (
                    <div
                      role="img"
                      aria-label={`${accommodation.name} accommodation`}
                      className="h-44 w-full bg-cover bg-center"
                      style={{ backgroundImage: `url("${accommodation.image}")` }}
                    />
                  ) : (
                    <div className="h-44 w-full bg-gradient-to-br from-primary/20 to-soft-clay" aria-hidden="true" />
                  )}
                  <div className="p-4">
                    <h3 className="font-semibold text-foreground">{accommodation.name}</h3>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin size={14} /> {[accommodation.city, accommodation.address].filter(Boolean).join(", ") || "Location unavailable"}
                    </p>
                    <span className="mt-4 inline-block text-sm font-medium text-primary">Accommodation partner</span>
                  </div>
                  <div className="absolute right-3 top-3 z-10">
                    <FavoriteButton
                      clinicName={accommodation.name}
                      itemType="accommodation"
                      isFavorite
                      isPending={pendingAccommodationIds.has(accommodation.id)}
                      isPatient={isAccommodationPatient}
                      onToggle={() => void toggleAccommodationFavorite(accommodation.id)}
                    />
                  </div>
                </article>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
