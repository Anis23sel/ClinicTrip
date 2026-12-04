"use client";

import { useCallback, useEffect, useState } from "react";

export function useAccommodationFavorites() {
  const [isPatient, setIsPatient] = useState(false);
  const [favoriteAccommodationIds, setFavoriteAccommodationIds] = useState<Set<string>>(() => new Set());
  const [pendingAccommodationIds, setPendingAccommodationIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadFavorites = async () => {
      try {
        const response = await fetch("/api/accommodation-favorites", { cache: "no-store" });
        if (response.status === 401 || response.status === 403) {
          if (!cancelled) {
            setIsPatient(false);
            setFavoriteAccommodationIds(new Set());
          }
          return;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "We couldn't load your saved accommodations.");
        if (!cancelled) {
          setIsPatient(true);
          setFavoriteAccommodationIds(new Set((result.favoriteAccommodationIds || []).map(String)));
        }
      } catch {
        if (!cancelled) setFavoriteAccommodationIds(new Set());
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadFavorites();
    return () => { cancelled = true; };
  }, []);

  const toggleFavorite = useCallback(async (accommodationId: string) => {
    if (!isPatient || pendingAccommodationIds.has(accommodationId)) return;
    const wasFavorite = favoriteAccommodationIds.has(accommodationId);
    setPendingAccommodationIds((current) => new Set(current).add(accommodationId));
    setFavoriteAccommodationIds((current) => {
      const next = new Set(current);
      if (wasFavorite) next.delete(accommodationId);
      else next.add(accommodationId);
      return next;
    });

    try {
      const response = await fetch("/api/accommodation-favorites", {
        method: wasFavorite ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accommodationId }),
      });
      if (!response.ok) throw new Error("Unable to update accommodation favorite.");
    } catch {
      setFavoriteAccommodationIds((current) => {
        const next = new Set(current);
        if (wasFavorite) next.add(accommodationId);
        else next.delete(accommodationId);
        return next;
      });
    } finally {
      setPendingAccommodationIds((current) => {
        const next = new Set(current);
        next.delete(accommodationId);
        return next;
      });
    }
  }, [favoriteAccommodationIds, isPatient, pendingAccommodationIds]);

  return { isPatient, favoriteAccommodationIds, pendingAccommodationIds, loading, toggleFavorite };
}
