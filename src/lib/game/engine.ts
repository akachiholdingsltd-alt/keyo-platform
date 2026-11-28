import { DREAMS, INNER_SPACES, OUTER_SPACES, PROFESSIONS, type DealCard, type Profession } from "./data";

export interface AssetItem {
  id: string;
  title: string;
  assetType: string;
  cost: number;
  cashflow: number;
}

export interface LiabilityItem {
  id: string;
  name: string;
  balance: number;
  monthly: number;
}

export interface PlayerState {
  id: string;
  displayName: string;
  professionId: string;
  dreamId: string;
  track: "inner" | "outer";
  boardPosition: number;
  cash: number;
  salary: number;
  taxes: number;
  baseExpenses: number;
  children: number;
  childCost: number;
  insured: boolean;
  legalRetainer: boolean;
  charityTurns: number;
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  ftBaseIncome: number;
  ftAddedIncome: number;
  isWinner: boolean;
}

export interface FinancialSummary {
  passiveIncome: number;
  debtPayments: number;
  childExpenses: number;
  insuranceCost: number;
  legalCost: number;
  totalIncome: number;
  totalExpenses: number;
  monthlyCashFlow: number;
  escapedRatRace: boolean;
}

export const FAST_TRACK_WIN_INCREMENT = 5000000;

export function createPlayerState(
  id: string,
  displayName: string,
  professionId: string,
  dreamId: string
): PlayerState {
  const prof: Profession = PROFESSIONS.find((p) => p.id === professionId) ?? PROFESSIONS[0];
  const dream = DREAMS.find((d) => d.id === dreamId) ?? DREAMS[0];
  const startingCashFlow = prof.salary - (prof.taxes + prof.baseExp + prof.debtPay);
  return {
    id,
    displayName,
    professionId: prof.id,
    dreamId: dream.id,
    track: "inner",
    boardPosition: 0,
    cash: prof.savings + startingCashFlow,
    salary: prof.salary,
    taxes: prof.taxes,
    baseExpenses: prof.baseExp,
    children: 0,
    childCost: prof.childCost,
    insured: prof.id === "insurer",
    legalRetainer: prof.id === "lawyer",
    charityTurns: 0,
    assets: [],
    liabilities: [
      { id: "init_debt", name: prof.debtName, balance: prof.debtBal, monthly: prof.debtPay },
    ],
    ftBaseIncome: 0,
    ftAddedIncome: 0,
    isWinner: false,
  };
}

export function computeFinances(player: PlayerState): FinancialSummary {
  const passiveIncome = player.assets.reduce((sum, a) => sum + a.cashflow, 0);
  const debtPayments = player.liabilities.reduce((sum, l) => sum + l.monthly, 0);
  const childExpenses = player.children * player.childCost;
  const insuranceCost = player.insured && player.professionId !== "insurer" ? 4500 : 0;
  const legalCost = player.legalRetainer && player.professionId !== "lawyer" ? 4000 : 0;
  const totalIncome = player.salary + passiveIncome;
  const totalExpenses =
    player.taxes + player.baseExpenses + debtPayments + childExpenses + insuranceCost + legalCost;
  const monthlyCashFlow = totalIncome - totalExpenses;
  return {
    passiveIncome,
    debtPayments,
    childExpenses,
    insuranceCost,
    legalCost,
    totalIncome,
    totalExpenses,
    monthlyCashFlow,
    escapedRatRace: passiveIncome > totalExpenses,
  };
}

export function applyRoll(player: PlayerState, diceCount: 1 | 2): {
  next: PlayerState;
  dice: number[];
  passedPayday: boolean;
  paydayAmount: number;
  landedSpace: (typeof INNER_SPACES)[number];
} {
  const useTwo = player.track === "outer" || diceCount === 2;
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = useTwo ? Math.floor(Math.random() * 6) + 1 : 0;
  const steps = d1 + d2;
  const spaces = player.track === "inner" ? INNER_SPACES : OUTER_SPACES;

  let passedPayday = false;
  for (let s = 1; s <= steps; s++) {
    const idx = (player.boardPosition + s) % spaces.length;
    if (
      (player.track === "inner" && spaces[idx].type === "paycheck") ||
      (player.track === "outer" && spaces[idx].type === "ft_payday")
    ) {
      passedPayday = true;
      break;
    }
  }

  const nextPos = (player.boardPosition + steps) % spaces.length;
  const fin = computeFinances(player);
  const paydayAmount = passedPayday
    ? player.track === "inner"
      ? fin.monthlyCashFlow
      : player.ftBaseIncome + player.ftAddedIncome
    : 0;

  const next: PlayerState = {
    ...player,
    boardPosition: nextPos,
    cash: player.cash + paydayAmount,
    charityTurns:
      player.track === "inner" && diceCount === 2 && player.charityTurns > 0
        ? player.charityTurns - 1
        : player.charityTurns,
  };

  return {
    next,
    dice: useTwo ? [d1, d2] : [d1],
    passedPayday,
    paydayAmount,
    landedSpace: spaces[nextPos],
  };
}

export function evaluateProgression(player: PlayerState): {
  next: PlayerState;
  promotedToFastTrack: boolean;
  wonByCashflow: boolean;
} {
  if (player.isWinner) {
    return { next: player, promotedToFastTrack: false, wonByCashflow: false };
  }
  const fin = computeFinances(player);
  if (player.track === "inner" && fin.escapedRatRace) {
    const ftBaseIncome = fin.passiveIncome * 100;
    return {
      next: {
        ...player,
        track: "outer",
        boardPosition: 0,
        ftBaseIncome,
        cash: player.cash + ftBaseIncome,
      },
      promotedToFastTrack: true,
      wonByCashflow: false,
    };
  }
  if (player.track === "outer" && player.ftAddedIncome >= FAST_TRACK_WIN_INCREMENT) {
    return {
      next: { ...player, isWinner: true },
      promotedToFastTrack: false,
      wonByCashflow: true,
    };
  }
  return { next: player, promotedToFastTrack: false, wonByCashflow: false };
}

export function buyDealWithOptionalLoan(
  player: PlayerState,
  deal: DealCard,
  bankBrand: string
): PlayerState {
  const discount = player.professionId === "architect" && deal.cost >= 1500000 ? 0.9 : 1;
  const down = Math.round(deal.down * discount);
  const cfBonus =
    (player.professionId === "poultry" && deal.assetType === "poultry") ||
    (player.professionId === "agronomist" && deal.assetType === "crop")
      ? 1.1
      : 1;
  const cf = Math.round(deal.cashflow * cfBonus);

  let cash = player.cash;
  const liabilities = [...player.liabilities];

  if (cash < down) {
    const shortfall = down - cash;
    const loanUnits = Math.ceil(shortfall / 50000) * 50000;
    cash += loanUnits;
    liabilities.push({
      id: `bank_${Date.now()}`,
      name: `${bankBrand} Agri Facility`,
      balance: loanUnits,
      monthly: Math.round(loanUnits * 0.1),
    });
  }

  cash -= down;
  const assets: AssetItem[] = [
    ...player.assets,
    {
      id: `asset_${Date.now()}`,
      title: deal.title,
      assetType: deal.assetType,
      cost: deal.cost,
      cashflow: cf,
    },
  ];

  return { ...player, cash, assets, liabilities };
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
