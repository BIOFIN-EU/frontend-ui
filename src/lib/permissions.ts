"use client";

import { useEffect, useState } from "react";
import { getAccessToken } from "@/lib/api";

/**
 * Platform permissions in the user's access token (from auth-api roles the
 * admin grants, e.g. intermediary_manager). Only for showing or hiding
 * controls: the API checks the permission itself.
 */
export function tokenPermissions(): string[] {
  const token = getAccessToken();
  const payload = token?.split(".")[1];
  if (!payload) return [];
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const permissions = JSON.parse(json).permissions;
    return Array.isArray(permissions) ? permissions : [];
  } catch {
    return [];
  }
}

/** null until read in the browser (avoids a flash of the wrong controls). */
export function useHasPermission(permission: string): boolean | null {
  const [has, setHas] = useState<boolean | null>(null);
  useEffect(() => {
    setHas(tokenPermissions().includes(permission));
  }, [permission]);
  return has;
}

export const INTERMEDIARIES_WRITE = "intermediaries:write";
