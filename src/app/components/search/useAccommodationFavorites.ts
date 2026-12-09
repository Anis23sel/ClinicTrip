"use client";

import { useCallback, useEffect, useState } from "react";

export function useAccommodationFavorites() {
  const [isPatient, setIsPatient] = useState(false);
  const [favoriteAccommodationIds, setFavoriteAccommodationIds] = useState<Set<string>>(() => new Set());
  const [pendingAccommodationIds, setPendingAccommodationIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadFavorites = async () => {
      setError("");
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
      } catch (loadError) {
        if (!cancelled) {
          setFavoriteAccommodationIds(new Set());
          setError(loadError instanceof Error ? loadError.message : "We couldn't load your saved accommodations.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadFavorites();
    return () => { cancelled = true; };
  }, []);

  const toggleFavorite = useCallback(async (accommodationId: string) => {
    if (!isPatient || pendingAccommodationIds.has(accommodationId)) return;
    setError("");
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
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "Unable to update accommodation favorite.");
      }
    } catch (toggleError) {
      setFavoriteAccommodationIds((current) => {
        const next = new Set(current);
        if (wasFavorite) next.add(accommodationId);
        else next.delete(accommodationId);
        return next;
      });
      setError(toggleError instanceof Error ? toggleError.message : "Unable to update accommodation favorite.");
    } finally {
      setPendingAccommodationIds((current) => {
        const next = new Set(current);
        next.delete(accommodationId);
        return next;
      });
    }
  }, [favoriteAccommodationIds, isPatient, pendingAccommodationIds]);

  return { isPatient, favoriteAccommodationIds, pendingAccommodationIds, loading, error, toggleFavorite };
}
