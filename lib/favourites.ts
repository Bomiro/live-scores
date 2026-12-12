"use client";

// Favourite teams, kept only in the visitor's browser (localStorage).
// No account, no server copy: starring a team just pins its matches
// first on Home / Matches and powers the Favourites filter.

import { useCallback, useEffect, useState } from "react";
import type { Match } from "./types";

export const FAVOURITES_STORAGE_KEY = "livescore-favourite-teams";
const CHANGED_EVENT = "livescore-favourites-changed";

export function parseFavourites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((v): v is string => typeof v === "string" && v !== ""))];
  } catch {
    return [];
  }
}

function readFavourites(): string[] {
  try {
    return parseFavourites(window.localStorage.getItem(FAVOURITES_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function toggleFavouriteId(favourites: string[], teamId: string): string[] {
  return favourites.includes(teamId)
    ? favourites.filter((id) => id !== teamId)
    : [...favourites, teamId];
}

export function useFavourites() {
  const [favourites, setFavourites] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setFavourites(readFavourites());
    sync();
    // Same-tab updates (every card / page shares the star state) and
    // cross-tab updates (storage event) both re-read localStorage.
    window.addEventListener(CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggleFavourite = useCallback((teamId: string) => {
    // Read fresh so two cards toggled in a row never overwrite each other.
    const next = toggleFavouriteId(readFavourites(), teamId);
    try {
      window.localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private mode / storage full: keep the in-memory state anyway.
    }
    setFavourites(next);
    window.dispatchEvent(new Event(CHANGED_EVENT));
  }, []);

  const isFavourite = useCallback(
    (teamId: string) => favourites.includes(teamId),
    [favourites],
  );

  return { favourites, isFavourite, toggleFavourite };
}

export function hasFavouriteTeam(match: Match, favourites: string[]): boolean {
  return favourites.includes(match.homeTeam.id) || favourites.includes(match.awayTeam.id);
}

/** Lowercase + strip accents, so "atletico" finds "Atlético". */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchMatchesQuery(match: Match, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const haystacks = [
    match.homeTeam.name,
    match.homeTeam.shortName,
    match.awayTeam.name,
    match.awayTeam.shortName,
    match.leagueName,
  ];
  return haystacks.some((h) => normalizeSearchText(h).includes(q));
}
