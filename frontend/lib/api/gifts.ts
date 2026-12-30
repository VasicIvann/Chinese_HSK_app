"use client";

import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";
import type { RankInfo } from "@/lib/api/progress";

export type Gift = {
  id: number;
  coins: number;
  message: string;
  created_at: string;
  /** From the site's own bank. */
  from_site: boolean;
  /** null: the site, or an account that is gone. */
  sender: { nickname: string; avatar_url: string | null; rank: RankInfo } | null;
};
export type GiftBox = {
  inbox: Gift[];
  /** Still possible over 24 hours. */
  left: { gifts: number; coins: number };
  can_send: boolean;
  accept: boolean;
};

export const GIFTS_KEY = ["gifts"] as const;
/** Same limits as the server (app/services/gift_service.py). */
export const MIN_GIFT = 5;
export const MAX_GIFT = 500;
export const GIFT_MESSAGE_MAX = 140;
export const GIFT_XP = 200;

export function useGifts(enabled = true) {
  return useQuery({ queryKey: GIFTS_KEY, queryFn: () => apiRequest<GiftBox>("/v1/gifts"), enabled, staleTime: 0 });
}
export const sendGift = (body: { to: string; coins: number; message: string }) =>
  apiRequest<{ coins: number; left: GiftBox["left"] }>("/v1/gifts", { method: "POST", body });
export const openGift = (id: number) => apiRequest<{ coins: number }>(`/v1/gifts/${id}/open`, { method: "POST" });
export const reportGift = (id: number) => apiRequest<void>(`/v1/gifts/${id}/report`, { method: "POST" });
export const putGiftSettings = (accept: boolean) => apiRequest<{ accept: boolean }>("/v1/gifts/settings", { method: "PUT", body: { accept } });

// --- admin -------------------------------------------------------------------------------

export type SiteGiftRow = {
  id: number;
  to: string;
  from: string | null;
  coins: number;
  message: string;
  created_at: string;
  opened_at: string | null;
  reported_at: string | null;
};
export const ADMIN_GIFTS_KEY = ["admin-gifts"] as const;
export const getSiteGifts = () => apiRequest<{ site: SiteGiftRow[]; reported: SiteGiftRow[] }>("/v1/admin/gifts");
export const sendSiteGift = (body: { user_id: number; coins: number; message: string }) =>
  apiRequest<{ id: number }>("/v1/admin/gifts", { method: "POST", body });
