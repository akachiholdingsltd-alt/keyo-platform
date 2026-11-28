import { AFRICAN_COUNTRIES, getCountry } from "./africa_trade";

export type MarketTier = "TIER_A" | "TIER_B" | "TIER_C" | "PAN_AFRICA" | "CONTINENTAL_EXCLUSIVE";

const TIER_A_CODES = new Set(["ZA", "NG", "EG", "KE", "MA", "GH", "DZ", "CI", "ET", "TZ"]);
const TIER_B_CODES = new Set(["UG", "RW", "SN", "ZM", "AO", "CM", "TN", "MZ", "BW", "NA", "MU", "ZW", "BJ", "TG", "GA"]);

export const SLOT_BASE_USD_ANNUAL: Record<string, number> = {
  bank: 12000,
  insurance: 6500,
  coldchain: 6000,
  agrovet: 5000,
  marketing: 4500,
  legal: 3500,
};

export function getMarketTier(countryCode: string): { tier: MarketTier; multiplier: number; label: string; scopeSummary: string } {
  const code = (countryCode || "KE").toUpperCase();
  if (code === "CONTINENTAL_EXCLUSIVE") {
    return {
      tier: "CONTINENTAL_EXCLUSIVE",
      multiplier: 15.0,
      label: "Continental Exclusive (15.0x)",
      scopeSummary: "100% exclusive naming rights across all 54 African countries—locks out all national overrides.",
    };
  }
  if (code === "PAN_AFRICA") {
    return {
      tier: "PAN_AFRICA",
      multiplier: 6.0,
      label: "Pan-African Standard (6.0x)",
      scopeSummary: "Visible in your default/home country AND automatically across every other African country with an available slot.",
    };
  }
  if (TIER_A_CODES.has(code)) {
    return {
      tier: "TIER_A",
      multiplier: 1.0,
      label: "Tier A — Major Market (1.0x)",
      scopeSummary: "Geo-fenced exclusively to players in this country.",
    };
  }
  if (TIER_B_CODES.has(code)) {
    return {
      tier: "TIER_B",
      multiplier: 0.65,
      label: "Tier B — Regional Growth Market (0.65x)",
      scopeSummary: "Geo-fenced exclusively to players in this country.",
    };
  }
  return {
    tier: "TIER_C",
    multiplier: 0.4,
    label: "Tier C — Emerging / Accessible Market (0.40x)",
    scopeSummary: "Geo-fenced exclusively to players in this country.",
  };
}

export interface LocalizedSlotPrice {
  slotId: string;
  countryCode: string;
  countryName: string;
  currency: string;
  tierLabel: string;
  scopeSummary: string;
  oneYearUsd: number;
  threeYearUsd: number;
  oneYearLocal: number;
  threeYearLocal: number;
  formattedOneYearLocal: string;
  formattedThreeYearLocal: string;
}

export function getLocalizedSlotPrice(slotId: string, countryCode: string): LocalizedSlotPrice {
  const code = (countryCode || "KE").toUpperCase();
  const baseAnnualUsd = SLOT_BASE_USD_ANNUAL[slotId] ?? 5000;
  const { multiplier, label, scopeSummary } = getMarketTier(code);

  const oneYearUsd = Math.round(baseAnnualUsd * multiplier);
  // 3-Year lock-in saves 15% (2.55x of 1-year price instead of 3.0x)
  const threeYearUsd = Math.round(oneYearUsd * 2.55);

  if (code === "CONTINENTAL_EXCLUSIVE" || code === "PAN_AFRICA") {
    return {
      slotId,
      countryCode: code,
      countryName:
        code === "CONTINENTAL_EXCLUSIVE"
          ? "All 54 Countries (100% Exclusive)"
          : "Home Country + All Open African Countries",
      currency: "USD",
      tierLabel: label,
      scopeSummary,
      oneYearUsd,
      threeYearUsd,
      oneYearLocal: oneYearUsd,
      threeYearLocal: threeYearUsd,
      formattedOneYearLocal: `$${oneYearUsd.toLocaleString("en-US")}`,
      formattedThreeYearLocal: `$${threeYearUsd.toLocaleString("en-US")}`,
    };
  }

  const c = getCountry(code);
  const oneYearLocal = Math.round(oneYearUsd * c.fxPerUsd);
  const threeYearLocal = Math.round(threeYearUsd * c.fxPerUsd);

  return {
    slotId,
    countryCode: c.code,
    countryName: c.name,
    currency: c.currency,
    tierLabel: label,
    scopeSummary,
    oneYearUsd,
    threeYearUsd,
    oneYearLocal,
    threeYearLocal,
    formattedOneYearLocal: `${c.currency} ${oneYearLocal.toLocaleString("en-US")}`,
    formattedThreeYearLocal: `${c.currency} ${threeYearLocal.toLocaleString("en-US")}`,
  };
}

export function normalizeCountryCode(raw: string | null | undefined): string {
  if (!raw) return "KE";
  const up = raw.trim().toUpperCase();
  if (up === "PAN_AFRICA" || up === "CONTINENTAL_EXCLUSIVE") return up;
  const exists = AFRICAN_COUNTRIES.some((c) => c.code === up);
  return exists ? up : "KE";
}
