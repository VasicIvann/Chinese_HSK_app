import { apiRequest } from "@/lib/api/client";

export type Referral = {
  code: string | null;
  /** Friends who really started: their coins were sent. */
  started: number;
  /** Friends who signed up and have not earned `start_xp` yet. */
  waiting: number;
  coins: number;
  start_xp: number;
  can_claim: boolean;
};

export const REFERRAL_KEY = ["referral"] as const;
export const getReferral = () => apiRequest<Referral>("/v1/referral");
export const createReferralCode = () => apiRequest<Referral>("/v1/referral/code", { method: "POST" });
export const claimReferral = (code: string) => apiRequest<Referral>("/v1/referral/claim", { method: "POST", body: { code } });
