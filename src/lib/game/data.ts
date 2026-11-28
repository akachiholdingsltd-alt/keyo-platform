export type RoleCategory = "production" | "logistics" | "advisory";

export interface PlatformSettings {
  id: string;
  site_title: string;
  announcement_text: string;
  hero_badge: string;
  hero_headline: string;
  hero_subtext: string;
  community_fund_name: string;
  community_impact_pct: number;
  usd_exchange_rate: number;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  id: "default",
  site_title: "KEYO",
  announcement_text: "KEYO — Built in Kenya for Africa & the Global Agribusiness Value Chain.",
  hero_badge: "Harvest Your Freedom • Kenya • Africa • World",
  hero_headline: "Master the Agribusiness Value Chain. Escape the Subsistence Trap.",
  hero_subtext:
    "KEYO is a full-stack financial literacy platform and real-time multiplayer investing game built for every role along the agricultural value chain—from poultry, dairy, aquaculture, and floriculture farmers to aggregators, cold-chain operators, agronomists, farm architects, agri-lawyers, insurers, and agrovet owners.",
  community_fund_name: "KEYO Community Livelihoods Fund",
  community_impact_pct: 10,
  usd_exchange_rate: 129,
};

export interface Profession {
  id: string;
  name: string;
  cat: RoleCategory;
  code: string;
  salary: number;
  taxes: number;
  baseExp: number;
  debtName: string;
  debtBal: number;
  debtPay: number;
  savings: number;
  childCost: number;
  perk: string;
}

export interface Dream {
  id: string;
  name: string;
  cost: number;
  desc: string;
}

export interface DealCard {
  title: string;
  assetType: string;
  cost: number;
  down: number;
  cashflow: number;
  partner: string;
  desc: string;
}

export interface MarketCard {
  title: string;
  type: "sell_boost" | "dividend" | "shock";
  target?: string;
  multiplier?: number;
  amount?: number;
  desc: string;
}

export interface DoodadCard {
  title: string;
  cost: number;
  desc: string;
}

export interface FastTrackDeal {
  title: string;
  cost: number;
  cashflow: number;
  desc: string;
}

export interface BoardSpace {
  label: string;
  type: string;
  color: string;
  dreamId?: string;
}

export interface SponsorSlot {
  id: string;
  slotName: string;
  status: "open_for_bidding" | "active_sponsor";
  defaultBrand: string;
  activeBrand?: string | null;
  featuredProducts: string[];
  inGameMechanic: string;
  floorBidKes: number;
}

export const USD_RATE = 129;

export function formatMoney(
  kesAmount: number,
  currency: "KES" | "USD" = "KES",
  exchangeRate: number = USD_RATE
): string {
  const val = Number(kesAmount) || 0;
  if (currency === "USD") {
    const usd = Math.round(val / Math.max(1, exchangeRate));
    return `${usd < 0 ? "-$" : "$"}${Math.abs(usd).toLocaleString("en-US")}`;
  }
  return `${val < 0 ? "-KES " : "KES "}${Math.abs(Math.round(val)).toLocaleString("en-US")}`;
}

export const PROFESSIONS: Profession[] = [
  { id: "poultry", name: "Poultry Farmer", cat: "production", code: "PF", salary: 85000, taxes: 14000, baseExp: 34000, debtName: "Poultry House SACCO Loan", debtBal: 180000, debtPay: 14000, savings: 65000, childCost: 8500, perk: "+10% yield bonus on livestock & poultry deals" },
  { id: "livestock", name: "Livestock Rancher", cat: "production", code: "LR", salary: 120000, taxes: 24000, baseExp: 48000, debtName: "Grazing Land Mortgage", debtBal: 450000, debtPay: 24000, savings: 110000, childCost: 11000, perk: "Reduced veterinary shock costs" },
  { id: "aquaculture", name: "Aquaculture (Fish) Farmer", cat: "production", code: "AF", salary: 95000, taxes: 16000, baseExp: 38000, debtName: "Lake Cage Equipment Loan", debtBal: 220000, debtPay: 16000, savings: 85000, childCost: 9000, perk: "Tilapia & cold-chain synergy" },
  { id: "floriculture", name: "Floriculture Grower", cat: "production", code: "FG", salary: 145000, taxes: 32000, baseExp: 54000, debtName: "Greenhouse Structure Loan", debtBal: 520000, debtPay: 28000, savings: 130000, childCost: 12000, perk: "FX export revenue resilience" },
  { id: "beekeeper", name: "Beekeeper (Apiculture)", cat: "production", code: "BK", salary: 72000, taxes: 10000, baseExp: 29000, debtName: "Langstroth Hive Credit", debtBal: 95000, debtPay: 9000, savings: 55000, childCost: 7500, perk: "Low overhead & fast debt payoff" },
  { id: "dairy", name: "Dairy Farmer", cat: "production", code: "DF", salary: 110000, taxes: 20000, baseExp: 44000, debtName: "Keyo Bank Dairy Loan", debtBal: 300000, debtPay: 20000, savings: 90000, childCost: 10000, perk: "Steady monthly milk cooperative payouts" },
  { id: "vegetable", name: "Vegetable & Horticulture Farmer", cat: "production", code: "VF", salary: 88000, taxes: 15000, baseExp: 36000, debtName: "Solar Drip Irrigation Loan", debtBal: 170000, debtPay: 13000, savings: 70000, childCost: 8500, perk: "Fast 90-day harvest turnover" },
  { id: "aggregator", name: "Produce Aggregator", cat: "logistics", code: "PA", salary: 130000, taxes: 27000, baseExp: 50000, debtName: "Collection Center Lease Debt", debtBal: 340000, debtPay: 22000, savings: 120000, childCost: 11000, perk: "Higher resale offers on Market cards" },
  { id: "transporter", name: "Cold-Chain Transporter", cat: "logistics", code: "CT", salary: 140000, taxes: 30000, baseExp: 52000, debtName: "Reefer Truck Asset Finance", debtBal: 600000, debtPay: 32000, savings: 115000, childCost: 11500, perk: "Zero post-harvest spoilage penalty" },
  { id: "storage", name: "Cold Storage Operator", cat: "logistics", code: "CS", salary: 155000, taxes: 35000, baseExp: 56000, debtName: "Solar Cold-Room Loan", debtBal: 680000, debtPay: 34000, savings: 145000, childCost: 12500, perk: "Captures off-season price surges" },
  { id: "retailer", name: "Fresh Produce Retailer", cat: "logistics", code: "FR", salary: 68000, taxes: 9000, baseExp: 28000, debtName: "Stall Working Capital Loan", debtBal: 85000, debtPay: 8500, savings: 52000, childCost: 7000, perk: "Fastest Rat Race escape threshold" },
  { id: "wholesaler", name: "Wholesale Market Trader", cat: "logistics", code: "WT", salary: 135000, taxes: 28000, baseExp: 51000, debtName: "Warehouse Stock Credit", debtBal: 360000, debtPay: 23000, savings: 125000, childCost: 11000, perk: "Bulk trade access across county markets" },
  { id: "agrovet", name: "Agrovet Owner", cat: "logistics", code: "AO", salary: 150000, taxes: 33000, baseExp: 55000, debtName: "Certified Seed & Input Facility", debtBal: 420000, debtPay: 26000, savings: 140000, childCost: 12000, perk: "Earns repeat demand every planting season" },
  { id: "researcher", name: "Agricultural Researcher", cat: "advisory", code: "AR", salary: 165000, taxes: 39000, baseExp: 60000, debtName: "Graduate Research Loan", debtBal: 400000, debtPay: 24000, savings: 135000, childCost: 13000, perk: "Unlocks high-yield seed IP deals" },
  { id: "agronomist", name: "Agronomist", cat: "advisory", code: "AG", salary: 140000, taxes: 30000, baseExp: 52000, debtName: "Field Vehicle Finance", debtBal: 460000, debtPay: 25000, savings: 110000, childCost: 11000, perk: "Stronger cash flow on crop assets" },
  { id: "surveyor", name: "Agricultural Land Surveyor", cat: "advisory", code: "LS", salary: 160000, taxes: 37000, baseExp: 58000, debtName: "GNSS Survey Equipment Loan", debtBal: 480000, debtPay: 27000, savings: 130000, childCost: 12500, perk: "Spot undervalued farmland titles early" },
  { id: "architect", name: "Farm Architect", cat: "advisory", code: "FA", salary: 185000, taxes: 46000, baseExp: 68000, debtName: "Design Studio Mortgage", debtBal: 650000, debtPay: 35000, savings: 160000, childCost: 14000, perk: "10% discount on greenhouse & packhouse builds" },
  { id: "marketer", name: "Agricultural Marketer", cat: "advisory", code: "AM", salary: 145000, taxes: 32000, baseExp: 54000, debtName: "Digital Export Agency Loan", debtBal: 320000, debtPay: 21000, savings: 120000, childCost: 11500, perk: "Boosts export & branded food margins" },
  { id: "lawyer", name: "Agricultural Lawyer", cat: "advisory", code: "AL", salary: 210000, taxes: 55000, baseExp: 76000, debtName: "Law Practice & Home Mortgage", debtBal: 820000, debtPay: 42000, savings: 175000, childCost: 15000, perk: "Free protection against Land & Compliance Audits" },
  { id: "insurer", name: "Agricultural Insurance Underwriter", cat: "advisory", code: "AI", salary: 175000, taxes: 42000, baseExp: 64000, debtName: "Brokerage & Car Finance", debtBal: 580000, debtPay: 31000, savings: 150000, childCost: 13500, perk: "Free climate-shock insurance protection" },
];

export const DREAMS: Dream[] = [
  { id: "d1", name: "500-Acre Solar-Irrigated Export Farm", cost: 15000000, desc: "Climate-smart avocado, macadamia & herb estate exporting to EU & Middle East." },
  { id: "d2", name: "Lake Victoria Aquaculture & Cold-Chain Hub", cost: 18000000, desc: "Modern tilapia cage cluster, feed mill, and solar blast-freezers." },
  { id: "d3", name: "Pan-African Specialty Coffee & Floriculture Brand", cost: 20000000, desc: "Direct-trade roastery and highland flower brand selling across 4 continents." },
  { id: "d4", name: "East African Agro-Industrial Processing Park", cost: 25000000, desc: "Zero-waste value-addition hub for dairy, fruit puree, and grain milling." },
  { id: "d5", name: "Agricultural Innovation & Seed Research Institute", cost: 16000000, desc: "Drought-tolerant indigenous seed bank and soil-health lab for African farmers." },
  { id: "d6", name: "Regional Farmers Cooperative Bank & Insurance Guild", cost: 22000000, desc: "Member-owned agri-finance and climate insurance institution." },
];

export const DEFAULT_SPONSOR_SLOTS: SponsorSlot[] = [
  { id: "bank", slotName: "Banking & Agri-Finance (Keyo Bank)", status: "open_for_bidding", defaultBrand: "Keyo Bank", featuredProducts: ["Dairy Loan", "Smallholder Crop Loan", "Horticulture & Floriculture Loan", "Agri Mechanization (50% Dep = 0% Int)", "LPO Financing (60%)"], inGameMechanic: "Replaces Keyo Bank on the board center, Bank Desk, and Deal Card co-financing with the winning bank brand and products.", floorBidKes: 2500000 },
  { id: "insurance", slotName: "Agricultural Insurance", status: "open_for_bidding", defaultBrand: "Keyo Shield Insurance", featuredProducts: ["Index-Based Drought Cover", "Livestock Mortality Cover", "Greenhouse Storm Cover"], inGameMechanic: "Players activate your monthly policy to reduce Climate & Crop Failure shock penalties by 75%.", floorBidKes: 1200000 },
  { id: "agrovet", slotName: "Agrovet & Certified Inputs", status: "open_for_bidding", defaultBrand: "Keyo Certified Inputs", featuredProducts: ["Drought-Tolerant Seeds", "Bio-Fertilizers", "Poultry & Dairy Feeds"], inGameMechanic: "Boosts monthly cash flow yields on farm production opportunity cards.", floorBidKes: 1000000 },
  { id: "coldchain", slotName: "Cold-Chain & Logistics", status: "open_for_bidding", defaultBrand: "Keyo Cold-Chain", featuredProducts: ["Solar Cold Rooms", "Refrigerated Produce Trucks", "Packhouse Grading"], inGameMechanic: "Eliminates post-harvest spoilage penalties on Market & Transport events.", floorBidKes: 1200000 },
  { id: "legal", slotName: "Agri-Legal & Land Registry", status: "open_for_bidding", defaultBrand: "Keyo Agri-Legal", featuredProducts: ["Land Title Due Diligence", "Export Offtake Contracts", "Cooperative Governance"], inGameMechanic: "Protects players from Land Title Disputes and Fast Track Export Compliance Audits.", floorBidKes: 900000 },
  { id: "marketing", slotName: "Export & Agri-Marketing", status: "open_for_bidding", defaultBrand: "Keyo Export Desk", featuredProducts: ["AfCFTA Buyer Marketplace", "EU/Middle East Offtake", "Traceability Branding"], inGameMechanic: "Unlocks premium resale multipliers on Market Surge cards.", floorBidKes: 1000000 },
];

// ===================== 28 SMALL DEALS =====================
export const SMALL_DEALS: DealCard[] = [
  { title: "500-Bird Improved Kienyeji Poultry Unit", assetType: "poultry", cost: 160000, down: 80000, cashflow: 18000, partner: "Keyo Bank Digital Soko", desc: "High-demand indigenous poultry unit supplying urban hotels and supermarkets." },
  { title: "Solar Drip Irrigation Kit (2 Acres)", assetType: "crop", cost: 220000, down: 110000, cashflow: 22000, partner: "Keyo Bank Agri Mechanization", desc: "Year-round tomato and capsicum production immune to dry spells." },
  { title: "Lake Victoria Tilapia Aquaculture Cage", assetType: "fish", cost: 260000, down: 120000, cashflow: 26000, partner: "Keyo Bank Working Capital", desc: "High-density fish cage with guaranteed regional trader offtake." },
  { title: "20 Langstroth Beehives & Honey Press", assetType: "bees", cost: 120000, down: 60000, cashflow: 14000, partner: "Agrovet Inputs Slot", desc: "Low-labor organic honey and beeswax production for retail jars." },
  { title: "Supermarket Fresh Produce LPO Contract", assetType: "trade", cost: 180000, down: 72000, cashflow: 20000, partner: "Keyo Bank LPO Financing", desc: "Supply graded French beans & greens to regional supermarkets on 30-day cycle." },
  { title: "Sub-County Agrovet Retail Outlet Share", assetType: "agrovet", cost: 280000, down: 140000, cashflow: 28000, partner: "Agrovet Inputs Slot", desc: "Co-own a certified seed, fertilizer, and animal-health shop in a farming hub." },
  { title: "2 Pedigree Dairy Cows + Chaff Cutter", assetType: "dairy", cost: 320000, down: 150000, cashflow: 31000, partner: "Keyo Bank Dairy Loan", desc: "Consistent 38 liters/day delivered to local dairy cooperative with automated payouts." },
  { title: "Oyster Mushroom Climate Shed", assetType: "crop", cost: 140000, down: 65000, cashflow: 16500, partner: "Agri-Tech Partner", desc: "High-margin gourmet mushrooms grown on agricultural waste for restaurants." },
  { title: "Black Soldier Fly (BSF) Protein Unit", assetType: "poultry", cost: 190000, down: 85000, cashflow: 21000, partner: "Circular Agri Slot", desc: "Turns market organic waste into high-protein poultry & fish feed." },
  { title: "Certified Hass Avocado Nursery (5,000 Seedlings)", assetType: "crop", cost: 210000, down: 95000, cashflow: 23000, partner: "Agronomy Advisory", desc: "Grafted export-grade seedlings sold to commercial orchards across East Africa." },
  { title: "Hydroponic Fodder & Microgreens Rack", assetType: "crop", cost: 175000, down: 75000, cashflow: 18500, partner: "Farm Architect Design", desc: "Zero-soil 7-day dairy fodder and urban salad microgreens." },
  { title: "Cold-Box Motorbike Delivery Pair", assetType: "logistics", cost: 240000, down: 100000, cashflow: 24000, partner: "Cold-Chain Partner", desc: "Last-mile chilled fish, milk, and berry deliveries to urban estates." },
  { title: "15 Galla & Boer Breeding Goats", assetType: "livestock", cost: 270000, down: 120000, cashflow: 25000, partner: "Livestock Insurance Slot", desc: "Fast-maturing meat & dairy goat herd suited to semi-arid counties." },
  { title: "Solar Grain Moisture Meter & Shelling Service", assetType: "logistics", cost: 150000, down: 70000, cashflow: 16000, partner: "Keyo Bank Mechanization", desc: "Mobile aflatoxin-prevention & shelling service hired by maize cooperatives." },
  { title: "Cold-Pressed Sunflower & Avocado Oil Micro-Mill", assetType: "trade", cost: 340000, down: 160000, cashflow: 34000, partner: "Value Addition Slot", desc: "Extracts cooking oil and sells nutrient-rich seed cake to dairy farmers." },
  { title: "Organic Vermicompost & Bio-Fertilizer Yard", assetType: "agrovet", cost: 130000, down: 55000, cashflow: 15000, partner: "Soil Health Partner", desc: "Converts farm manure into bottled liquid organic fertilizer." },
  { title: "Specialty Coffee Wet-Mill Pulping Share", assetType: "export", cost: 310000, down: 145000, cashflow: 30000, partner: "Keyo Bank Coffee Loan", desc: "Earns processing margin per kilogram of AA specialty parchment." },
  { title: "Solar Milk ATM & Cooling Dispenser", assetType: "dairy", cost: 230000, down: 105000, cashflow: 24500, partner: "Keyo Bank Dairy Loan", desc: "Direct-to-consumer chilled pasteurized milk kiosk in a high-footfall town." },
  { title: "Export Herbs Outgrower Plot (1 Acre Basil & Chives)", assetType: "export", cost: 250000, down: 115000, cashflow: 27000, partner: "Export Marketing Slot", desc: "Weekly air-freighted culinary herbs under contract with packhouse exporter." },
  { title: "Egg Incubator & Day-Old Chick Hatchery (2,000 Eggs)", assetType: "poultry", cost: 200000, down: 90000, cashflow: 22500, partner: "Poultry Inputs Slot", desc: "Supplies vaccinated day-old chicks to smallholder poultry farmers." },
  { title: "Mobile Soil Testing & Drone Mapping Kit", assetType: "agrovet", cost: 290000, down: 135000, cashflow: 29000, partner: "Agronomist Network", desc: "Charges commercial farms per acre for precision NPK & NDVI crop reports." },
  { title: "Borehole Solar Pump Water-Sharing Cooperative", assetType: "crop", cost: 350000, down: 160000, cashflow: 33000, partner: "Keyo Bank Green Finance", desc: "Metered irrigation water subscription for 18 neighboring vegetable plots." },
  { title: "Commercial Rabbitry & Manure Unit (60 Does)", assetType: "livestock", cost: 145000, down: 65000, cashflow: 16000, partner: "Livestock Slot", desc: "Low-footprint lean protein supply for specialty butcheries and hotels." },
  { title: "Dried Mango & Pineapple Solar Tunnel Dryer", assetType: "export", cost: 265000, down: 120000, cashflow: 27500, partner: "Cold-Chain & Value Add", desc: "Turns surplus seasonal fruit into shelf-stable export snacks." },
  { title: "Farmgate Onion & Potato Grading Store", assetType: "storage", cost: 275000, down: 125000, cashflow: 28000, partner: "Aggregator Network", desc: "Cures and stores harvest for 8 weeks to capture off-season prices." },
  { title: "Tissue-Culture Banana Hardening Nursery", assetType: "crop", cost: 185000, down: 85000, cashflow: 19500, partner: "Seed Research Partner", desc: "Disease-free high-yield banana plantlets sold to regional growers." },
  { title: "Biogas Digester & Slurry Fertilizer Franchise", assetType: "dairy", cost: 215000, down: 95000, cashflow: 21500, partner: "Clean Energy Agri", desc: "Installs dairy-waste biogas units with monthly maintenance subscriptions." },
  { title: "Chili & Macadamia Outgrower Aggregation Stall", assetType: "trade", cost: 195000, down: 88000, cashflow: 21000, partner: "Export Desk", desc: "Buys, weighs, and grades dried bird's-eye chili for spice processors." },
];

// ===================== 22 BIG DEALS =====================
export const BIG_DEALS: DealCard[] = [
  { title: "10-Acre Hass Avocado Export Block", assetType: "export", cost: 1600000, down: 480000, cashflow: 95000, partner: "Keyo Bank Horticulture Loan", desc: "GlobalG.A.P.-certified orchard with direct European & Middle East export contracts." },
  { title: "Solar-Powered Community Cold Storage Hub", assetType: "storage", cost: 1850000, down: 550000, cashflow: 115000, partner: "Cold-Chain Partner Slot", desc: "Rent pallet space to 120 smallholder farmers—cutting spoilage and earning recurring storage fees." },
  { title: "Half-Acre Automated Floriculture Greenhouse", assetType: "export", cost: 2200000, down: 650000, cashflow: 135000, partner: "Keyo Bank Floriculture Loan", desc: "High-value rose stems exported to Amsterdam auction with USD inflows." },
  { title: "Refrigerated Produce Transport Truck", assetType: "logistics", cost: 2400000, down: 700000, cashflow: 145000, partner: "Keyo Bank Asset Finance", desc: "Contracted daily cold-chain route moving fish, dairy, and vegetables to major cities." },
  { title: "Mini Dairy Chilling & Yogurt Plant", assetType: "dairy", cost: 1950000, down: 600000, cashflow: 120000, partner: "Keyo Bank Cooperative Finance", desc: "Value-added pasteurized milk and yogurt sold across county supermarkets." },
  { title: "Regional Seed & Fertilizer Distribution Depot", assetType: "agrovet", cost: 1700000, down: 520000, cashflow: 105000, partner: "Agrovet Inputs Slot", desc: "Wholesale supplier to 35 rural agrovets across key agricultural corridors." },
  { title: "Commercial Tilapia Cage Cluster (12 Cages)", assetType: "fish", cost: 2600000, down: 780000, cashflow: 160000, partner: "Aquaculture Finance", desc: "Staggered monthly fish harvests supplying regional fillet processors." },
  { title: "Macadamia Cracking & Vacuum-Pack Line", assetType: "export", cost: 2900000, down: 850000, cashflow: 180000, partner: "Export Marketing Slot", desc: "Turns raw nut-in-shell into export-ready vacuum-packed kernels." },
  { title: "10,000-Layer Automated Battery-Free Poultry Barn", assetType: "poultry", cost: 2500000, down: 750000, cashflow: 155000, partner: "Farm Architect & Bank", desc: "Produces 8,500+ eggs/day under supermarket supply contract." },
  { title: "Tractor & Combine Harvester Hire Fleet (2 Units)", assetType: "logistics", cost: 3100000, down: 900000, cashflow: 190000, partner: "Keyo Bank Agri Mechanization", desc: "Ploughing, planting, and harvesting-as-a-service for 400 wheat & maize farms." },
  { title: "Export Packhouse & Cold-Chain Grading Facility", assetType: "storage", cost: 3400000, down: 1000000, cashflow: 210000, partner: "Cold-Chain & Legal Slot", desc: "Phytosanitary-certified packhouse charging per-kilogram export handling fees." },
  { title: "20-Acre Commercial Alfalfa & Hay Baling Ranch", assetType: "livestock", cost: 1800000, down: 540000, cashflow: 110000, partner: "Dairy Value Chain", desc: "Irrigated high-protein fodder sold to zero-grazing dairy farms year-round." },
  { title: "Grain Silo & Warehouse Receipt Hub (500 Tons)", assetType: "storage", cost: 3200000, down: 950000, cashflow: 195000, partner: "Keyo Bank Warehouse Finance", desc: "Farmers store grain for collateral receipts while you earn monthly storage & drying fees." },
  { title: "Specialty Coffee Roastery & Subscription Brand", assetType: "export", cost: 2100000, down: 620000, cashflow: 130000, partner: "Agri-Marketing Slot", desc: "Direct-from-cooperative roasted beans sold online in Kenya, Europe & North America." },
  { title: "Commercial Beef Feedlot (80 Steers)", assetType: "livestock", cost: 2800000, down: 840000, cashflow: 170000, partner: "Livestock Insurance Slot", desc: "90-day high-gain finishing program supplying premium butcheries and export abattoirs." },
  { title: "Poultry & Fish Pellet Feed Mill (2 Tons/Hr)", assetType: "agrovet", cost: 2700000, down: 800000, cashflow: 165000, partner: "Inputs & Bank Partner", desc: "Produces floating tilapia pellets and layers mash for regional farmers." },
  { title: "25-Acre Drip-Irrigated French Bean & Snow Pea Block", assetType: "export", cost: 2300000, down: 690000, cashflow: 142000, partner: "Horticulture Export", desc: "Weekly European supermarket shipments with FX hedging." },
  { title: "Solar Irrigation-as-a-Service Franchise (30 Pumps)", assetType: "crop", cost: 2050000, down: 610000, cashflow: 128000, partner: "Green Agri-Finance", desc: "Pay-as-you-go solar pumps leased to smallholder cooperatives via mobile money." },
  { title: "Cashew & Sesame Cold-Press Processing Plant", assetType: "export", cost: 3000000, down: 880000, cashflow: 185000, partner: "Coastal Value Chain", desc: "Value-added tahini, sesame oil, and roasted cashews for regional retail." },
  { title: "Commercial Potato Cold-Store & Crisp Line", assetType: "storage", cost: 2450000, down: 720000, cashflow: 150000, partner: "Cold-Chain Partner", desc: "Supplies consistent-grade chipping potatoes to fast-food chains all year." },
  { title: "Organic Tea & Botanical Infusion Factory", assetType: "export", cost: 2650000, down: 790000, cashflow: 162000, partner: "Keyo Bank Tea Loan", desc: "Specialty purple tea, hibiscus, and lemongrass blends packaged at source." },
  { title: "Agri-Input E-Commerce & Last-Mile Hub", assetType: "agrovet", cost: 1900000, down: 570000, cashflow: 118000, partner: "Digital Soko Partner", desc: "Connects 1,200 farmers to verified seeds, agro-chemicals, and agronomist chat." },
];

// ===================== 18 MARKET CARDS & SHOCKS =====================
export const MARKET_CARDS: MarketCard[] = [
  { title: "AfCFTA Tariff-Free Export Surge!", type: "sell_boost", target: "export", multiplier: 1.85, desc: "Continental buyers are bidding up certified export blocks! Sell matching export assets at 1.85x cost." },
  { title: "Off-Season Cold-Chain Premium", type: "sell_boost", target: "storage", multiplier: 1.75, desc: "Agri-funds are acquiring solar cold rooms & silos at 1.75x valuation." },
  { title: "Urban Protein Demand Spike", type: "sell_boost", target: "poultry", multiplier: 1.9, desc: "Hotel chains want turnkey poultry & aquaculture units! Sell matching units at 1.9x cost." },
  { title: "Valentine's & Mother's Day Floriculture Boom", type: "sell_boost", target: "export", multiplier: 2.0, desc: "European flower auction prices hit record highs—sell floriculture/export assets at 2.0x!" },
  { title: "Dairy Processor Acquisition Offer", type: "sell_boost", target: "dairy", multiplier: 1.8, desc: "A regional dairy group wants your milk chilling or pedigree herd asset at 1.8x cost." },
  { title: "Agrovet Chain Roll-Up Offer", type: "sell_boost", target: "agrovet", multiplier: 1.75, desc: "A national agri-retailer offers 1.75x cost for your agrovet/input distribution business." },
  { title: "Cold-Chain Fleet Buyout", type: "sell_boost", target: "logistics", multiplier: 1.8, desc: "A regional logistics operator bids 1.8x cost for your refrigerated transport assets." },
  { title: "Aquaculture Investor Buy-In", type: "sell_boost", target: "fish", multiplier: 1.85, desc: "Impact investors bid 1.85x cost for operational Lake Victoria aquaculture cages." },
  { title: "Dairy Cooperative Bonus Dividend", type: "dividend", amount: 45000, desc: "Strong regional milk demand triggers a cooperative cash bonus for all value-chain participants." },
  { title: "County Climate-Smart Agriculture Grant", type: "dividend", amount: 65000, desc: "Your documented financial statements qualify you for a climate-smart matching grant!" },
  { title: "Carbon-Credit Agroforestry Payout", type: "dividend", amount: 55000, desc: "Verified tree-planting and regenerative soil practices earn you a carbon credit dividend." },
  { title: "FX Dollar Export Windfall", type: "dividend", amount: 75000, desc: "Stronger export settlement rates deliver an unexpected FX surplus to your account." },
  { title: "Fertilizer Subsidy Rebate", type: "dividend", amount: 40000, desc: "Government and cooperative bulk procurement rebates lower your seasonal input costs." },
  { title: "Agri-Innovation Pitch Award", type: "dividend", amount: 85000, desc: "Your value-chain model wins a regional agribusiness innovation prize!" },
  { title: "El Niño Heavy Rain Road Disruption", type: "shock", amount: 32000, desc: "Flooded rural feeder roads force emergency rerouting and cold-chain fuel costs." },
  { title: "Fall Armyworm & Pest Outbreak Alert", type: "shock", amount: 28000, desc: "Emergency bio-pesticide spraying and agronomist intervention required across plots." },
  { title: "Port & Air-Freight Clearance Delay", type: "shock", amount: 38000, desc: "Customs backlog adds cold-storage demurrage charges on outbound shipments." },
  { title: "Regional Feed & Fuel Price Spike", type: "shock", amount: 30000, desc: "Global grain and diesel volatility temporarily raises transport and feed bills." },
];

// ===================== 12 DOODADS =====================
export const DOODADS: DoodadCard[] = [
  { title: "Impulsive Pickup Chrome Upgrade", cost: 35000, desc: "Bought luxury rims instead of an insulated cold box." },
  { title: "Unbudgeted Weekend Feast", cost: 22000, desc: "Hosted an extravagant celebration without a sinking fund." },
  { title: "Broker Spoilage Loss", cost: 28000, desc: "Unplanned transit delay spoiled an ungraded consignment." },
  { title: "Latest Flagship Smartphone", cost: 45000, desc: "Purchased on impulse rather than investing in cash-flowing inputs." },
  { title: "Unverified Seed Batch Loss", cost: 26000, desc: "Bought cheap uncertified seeds from a roadside vendor instead of a licensed agrovet." },
  { title: "Last-Minute Luxury Resort Getaway", cost: 48000, desc: "Charged a spontaneous coastal trip before building passive reserves." },
  { title: "Idle Land Fencing Overrun", cost: 32000, desc: "Fenced speculative non-producing land without a cash-flow plan." },
  { title: "Borehole Repair Without Maintenance Reserve", cost: 30000, desc: "Skipped preventive pump servicing and paid emergency technician rates." },
  { title: "Designer Wardrobe Spree", cost: 24000, desc: "Retail therapy after a single good harvest month." },
  { title: "Uninsured Farm Gate Theft", cost: 36000, desc: "Lost tools and fuel drums due to missing storage security." },
  { title: "High-Interest Informal Shylock Penalty", cost: 40000, desc: "Borrowed informally in a rush instead of using structured agri-credit." },
  { title: "Overpriced Imported Gadget", cost: 29000, desc: "Bought a trendy gadget that produces zero monthly cash flow." },
];

// ===================== 10 FAST TRACK MEGA DEALS =====================
export const FAST_TRACK_DEALS: FastTrackDeal[] = [
  { title: "Pan-African Grain Silo & Warehouse Receipt Network", cost: 4500000, cashflow: 1400000, desc: "Earn storage & collateral fees across 3 East African borders." },
  { title: "Lake Victoria Solar Fish Feed & Processing Complex", cost: 6000000, cashflow: 1850000, desc: "Vertically integrated aquaculture supply chain serving East & Central Africa." },
  { title: "Highland Specialty Coffee & Macadamia Export House", cost: 5200000, cashflow: 1600000, desc: "Direct specialty contracts in Tokyo, Berlin, and Dubai." },
  { title: "Automated Greenhouse Farm Park (50 Hectares)", cost: 7500000, cashflow: 2200000, desc: "Leased to commercial growers with shared irrigation & packhouse." },
  { title: "Agri-Fintech & Digital Soko Marketplace", cost: 5800000, cashflow: 1750000, desc: "Transaction fees across 200,000 connected smallholder farmers." },
  { title: "Continental Cold-Chain Air Cargo & Sea Reefer Hub", cost: 8200000, cashflow: 2500000, desc: "Temperature-controlled horticulture corridor linking East Africa to Europe & Gulf." },
  { title: "Regional UHT Dairy & Infant Nutrition Factory", cost: 6800000, cashflow: 2050000, desc: "Sources from 15,000 cooperative farmers with long-shelf-life distribution." },
  { title: "Climate-Resilient Hybrid Seed & Biotech Lab", cost: 5500000, cashflow: 1680000, desc: "Royalties on drought-tolerant maize, sorghum, and bean varieties." },
  { title: "Avocado Oil & Bio-Cosmetics Export Refinery", cost: 6400000, cashflow: 1920000, desc: "Zero-waste processing turning grade-2 avocados into high-margin export oils." },
  { title: "Pan-African Agricultural Index Insurance Pool", cost: 7000000, cashflow: 2150000, desc: "Satellite-triggered drought & flood underwriting for 500,000 farms." },
];

export const INNER_SPACES: BoardSpace[] = [
  { label: "Payday", type: "paycheck", color: "#059669" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Market", type: "market", color: "#0284c7" },
  { label: "Doodad", type: "doodad", color: "#e11d48" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Harambee", type: "charity", color: "#7c3aed" },
  { label: "Payday", type: "paycheck", color: "#059669" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Climate Shock", type: "downsized", color: "#dc2626" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Market", type: "market", color: "#0284c7" },
  { label: "Doodad", type: "doodad", color: "#e11d48" },
  { label: "Payday", type: "paycheck", color: "#059669" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "New Baby", type: "baby", color: "#db2777" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Market", type: "market", color: "#0284c7" },
  { label: "Doodad", type: "doodad", color: "#e11d48" },
  { label: "Payday", type: "paycheck", color: "#059669" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Land Audit", type: "audit", color: "#ea580c" },
  { label: "Opportunity", type: "opportunity", color: "#10b981" },
  { label: "Market", type: "market", color: "#0284c7" },
  { label: "Doodad", type: "doodad", color: "#e11d48" },
];

export const OUTER_SPACES: BoardSpace[] = [
  { label: "KEYO Day", type: "ft_payday", color: "#047857" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Dream: Export", type: "ft_dream", dreamId: "d1", color: "#d97706" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Export Audit", type: "ft_audit", color: "#dc2626" },
  { label: "Dream: Lake Hub", type: "ft_dream", dreamId: "d2", color: "#d97706" },
  { label: "KEYO Day", type: "ft_payday", color: "#047857" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Dream: Coffee", type: "ft_dream", dreamId: "d3", color: "#d97706" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Harambee Fund", type: "ft_charity", color: "#7c3aed" },
  { label: "Dream: Park", type: "ft_dream", dreamId: "d4", color: "#d97706" },
  { label: "KEYO Day", type: "ft_payday", color: "#047857" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Dream: Seeds", type: "ft_dream", dreamId: "d5", color: "#d97706" },
  { label: "Mega Deal", type: "ft_deal", color: "#0d9488" },
  { label: "Contract Suit", type: "ft_audit", color: "#dc2626" },
  { label: "Dream: Guild", type: "ft_dream", dreamId: "d6", color: "#d97706" },
];
