import { AFRICAN_COUNTRIES, getCountry } from "./africa_trade";

export type MarketTier = "TIER_A" | "TIER_B" | "TIER_C" | "PAN_AFRICA" | "CONTINENTAL_EXCLUSIVE";

const TIER_A_CODES = new Set(["ZA", "NG", "EG", "KE", "MA", "GH", "DZ", "CI", "ET", "TZ"]);
const TIER_B_CODES = new Set(["UG", "RW", "SN", "ZM", "AO", "CM", "TN", "MZ", "BW", "NA", "MU", "ZW", "BJ", "TG", "GA"]);

export const SLOT_BASE_USD_MONTHLY: Record<string, number> = {
  bank: 1200,
  insurance: 650,
  coldchain: 600,
  agrovet: 500,
  marketing: 450,
  legal: 350,
};

export function getMarketTier(countryCode: string): { tier: MarketTier; multiplier: number; label: string } {
  const code = (countryCode || "KE").toUpperCase();
  if (code === "CONTINENTAL_EXCLUSIVE") {
    return {
      tier: "CONTINENTAL_EXCLUSIVE",
      multiplier: 15.0,
      label: "Continental Exclusive — 100% Lockout Across All 54 Countries (15.0x)",
    };
  }
  if (code === "PAN_AFRICA") {
    return {
      tier: "PAN_AFRICA",
      multiplier: 6.0,
      label: "Pan-African Standard — All 54 Countries Fallback (6.0x)",
    };
  }
  if (TIER_A_CODES.has(code)) {
    return { tier: "TIER_A", multiplier: 1.0, label: "Tier A — Major Market (1.0x)" };
  }
  if (TIER_B_CODES.has(code)) {
    return { tier: "TIER_B", multiplier: 0.65, label: "Tier B — Regional Growth Market (0.65x)" };
  }
  return { tier: "TIER_C", multiplier: 0.4, label: "Tier C — Emerging / Accessible Market (0.40x)" };
}

export interface LocalizedSlotPrice {
  slotId: string;
  countryCode: string;
  countryName: string;
  currency: string;
  tierLabel: string;
  monthlyUsd: number;
  annualUsd: number;
  monthlyLocal: number;
  annualLocal: number;
  formattedMonthlyLocal: string;
  formattedAnnualLocal: string;
}

export function getLocalizedSlotPrice(slotId: string, countryCode: string): LocalizedSlotPrice {
  const code = (countryCode || "KE").toUpperCase();
  const baseUsd = SLOT_BASE_USD_MONTHLY[slotId] ?? 500;
  const { multiplier, label } = getMarketTier(code);

  const monthlyUsd = Math.round(baseUsd * multiplier);
  const annualUsd = Math.round(monthlyUsd * 10);

  if (code === "CONTINENTAL_EXCLUSIVE" || code === "PAN_AFRICA") {
    return {
      slotId,
      countryCode: code,
      countryName:
        code === "CONTINENTAL_EXCLUSIVE"
          ? "All 54 Countries (100% Exclusive)"
          : "All 54 Countries (Standard Fallback)",
      currency: "USD",
      tierLabel: label,
      monthlyUsd,
      annualUsd,
      monthlyLocal: monthlyUsd,
      annualLocal: annualUsd,
      formattedMonthlyLocal: `$${monthlyUsd.toLocaleString("en-US")}`,
      formattedAnnualLocal: `$${annualUsd.toLocaleString("en-US")}`,
    };
  }

  const c = getCountry(code);
  const monthlyLocal = Math.round(monthlyUsd * c.fxPerUsd);
  const annualLocal = Math.round(annualUsd * c.fxPerUsd);

  return {
    slotId,
    countryCode: c.code,
    countryName: c.name,
    currency: c.currency,
    tierLabel: label,
    monthlyUsd,
    annualUsd,
    monthlyLocal,
    annualLocal,
    formattedMonthlyLocal: `${c.currency} ${monthlyLocal.toLocaleString("en-US")}`,
    formattedAnnualLocal: `${c.currency} ${annualLocal.toLocaleString("en-US")}`,
  };
}

export function normalizeCountryCode(raw: string | null | undefined): string {
  if (!raw) return "KE";
  const up = raw.trim().toUpperCase();
  if (up === "PAN_AFRICA" || up === "CONTINENTAL_EXCLUSIVE") return up;
  const exists = AFRICAN_COUNTRIES.some((c) => c.code === up);
  return exists ? up : "KE";
}
