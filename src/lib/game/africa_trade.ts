export type AfricaRegion = "East" | "West" | "Southern" | "North" | "Central";
export type RoadCorridorGroup =
  | "EAST_SOUTH_TAH4"
  | "WEST_ECOWAS_TAH7"
  | "NORTH_MAGHREB"
  | "CENTRAL_DISCONNECTED"
  | "ISLAND";

export interface AfricanCountry {
  code: string;
  name: string;
  region: AfricaRegion;
  bloc: string;
  currency: string;
  fxPerUsd: number;
  airport: string;
  seaport: string;
  isLandlocked: boolean;
  customs: string;
  spsAgency: string;
  localLevy: string;
  exports: string[];
  roadGroup: RoadCorridorGroup;
}

// Complete, verified registry of all 54 African sovereign states
export const AFRICAN_COUNTRIES: AfricanCountry[] = [
  // EAST AFRICA
  { code: "KE", name: "Kenya", region: "East", bloc: "EAC / COMESA", currency: "KES", fxPerUsd: 129, airport: "NBO (Jomo Kenyatta)", seaport: "Port of Mombasa (KEMBA)", isLandlocked: false, customs: "KRA Customs (iCMS)", spsAgency: "KEPHIS & AFA", localLevy: "County Cess & Single Business Permit", exports: ["Processed Tea", "Specialty Coffee", "Hass Avocado", "Cut Flowers", "Macadamia"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "TZ", name: "Tanzania", region: "East", bloc: "EAC / SADC", currency: "TZS", fxPerUsd: 2650, airport: "DAR (Julius Nyerere)", seaport: "Port of Dar es Salaam (TZDAR)", isLandlocked: false, customs: "TRA Customs (TANCIS)", spsAgency: "TPHPA & TBS", localLevy: "District Produce Cess", exports: ["Cashew Nuts", "Coffee", "Sesame", "Avocado", "Cloves"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "UG", name: "Uganda", region: "East", bloc: "EAC / COMESA", currency: "UGX", fxPerUsd: 3700, airport: "EBB (Entebbe)", seaport: "Via Mombasa / Dar es Salaam", isLandlocked: true, customs: "URA Customs", spsAgency: "MAAIF & UNBS", localLevy: "District Market Dues", exports: ["Robusta Coffee", "Dairy Products", "Fish Fillets", "Cocoa", "Maize"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "RW", name: "Rwanda", region: "East", bloc: "EAC / COMESA", currency: "RWF", fxPerUsd: 1360, airport: "KGL (Kigali)", seaport: "Via Mombasa / Dar es Salaam", isLandlocked: true, customs: "RRA Customs", spsAgency: "RICA & RSB", localLevy: "District Trading License", exports: ["Specialty Coffee", "Tea", "Horticulture", "Pyrethrum"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "BI", name: "Burundi", region: "East", bloc: "EAC / COMESA", currency: "BIF", fxPerUsd: 2900, airport: "BJM (Bujumbura)", seaport: "Via Dar es Salaam", isLandlocked: true, customs: "OBR Customs", spsAgency: "ISABU & BBN", localLevy: "Commune Market Levy", exports: ["Arabica Coffee", "Tea", "Bananas", "Palm Oil"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "ET", name: "Ethiopia", region: "East", bloc: "COMESA / IGAD", currency: "ETB", fxPerUsd: 125, airport: "ADD (Bole Intl)", seaport: "Via Port of Djibouti (DJJIB)", isLandlocked: true, customs: "Ethiopian Customs Commission", spsAgency: "Ethiopian Agricultural Authority", localLevy: "Regional Trade Permit", exports: ["Arabica Coffee", "Sesame Seeds", "Cut Flowers", "Pulses", "Livestock"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "SS", name: "South Sudan", region: "East", bloc: "EAC / IGAD", currency: "SSP", fxPerUsd: 3200, airport: "JUB (Juba)", seaport: "Via Port of Mombasa", isLandlocked: true, customs: "South Sudan Customs Service", spsAgency: "Ministry of Agriculture & SSNBS", localLevy: "State Revenue Permit", exports: ["Gum Arabic", "Sesame", "Livestock", "Honey"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "SO", name: "Somalia", region: "East", bloc: "EAC / IGAD", currency: "SOS", fxPerUsd: 570, airport: "MGQ (Aden Adde)", seaport: "Port of Mogadishu / Berbera", isLandlocked: false, customs: "Somali Customs", spsAgency: "Ministry of Livestock & Agriculture", localLevy: "Municipal Market Fee", exports: ["Live Goats & Camels", "Sesame", "Dried Lemon", "Frankincense"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "DJ", name: "Djibouti", region: "East", bloc: "COMESA / IGAD", currency: "DJF", fxPerUsd: 178, airport: "JIB (Djibouti-Ambouli)", seaport: "Port of Djibouti (DJJIB)", isLandlocked: false, customs: "Djibouti Customs", spsAgency: "Ministry of Agriculture & Livestock", localLevy: "Port Transit & Municipal Fee", exports: ["Livestock Transit", "Salt", "Fisheries"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "ER", name: "Eritrea", region: "East", bloc: "COMESA / IGAD", currency: "ERN", fxPerUsd: 15, airport: "ASM (Asmara)", seaport: "Port of Massawa (ERMSW)", isLandlocked: false, customs: "Eritrean Customs", spsAgency: "Ministry of Agriculture", localLevy: "Regional Trade License", exports: ["Sorghum", "Sesame", "Livestock", "Fisheries"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "KM", name: "Comoros", region: "East", bloc: "COMESA / SADC", currency: "KMF", fxPerUsd: 455, airport: "HAH (Prince Said Ibrahim)", seaport: "Port of Moroni (KMYVA)", isLandlocked: false, customs: "Comoros Customs", spsAgency: "INRAPE Plant Health", localLevy: "Island Municipal Permit", exports: ["Vanilla", "Cloves", "Ylang-Ylang Oil"], roadGroup: "ISLAND" },
  { code: "MG", name: "Madagascar", region: "East", bloc: "COMESA / SADC", currency: "MGA", fxPerUsd: 4600, airport: "TNR (Ivato)", seaport: "Port of Toamasina (MGTMM)", isLandlocked: false, customs: "Douanes Malagasy", spsAgency: "DPV Plant Protection", localLevy: "Commune Produce Levy", exports: ["Bourbon Vanilla", "Cloves", "Lychees", "Cocoa"], roadGroup: "ISLAND" },
  { code: "MU", name: "Mauritius", region: "East", bloc: "COMESA / SADC", currency: "MUR", fxPerUsd: 46, airport: "MRU (SSR Intl)", seaport: "Port Louis (MUPLU)", isLandlocked: false, customs: "MRA Customs", spsAgency: "NPPO Mauritius", localLevy: "Trade Fee & Port Clearance", exports: ["Specialty Sugar", "Tuna & Seafood", "Tea", "Pineapples"], roadGroup: "ISLAND" },
  { code: "SC", name: "Seychelles", region: "East", bloc: "COMESA / SADC", currency: "SCR", fxPerUsd: 14, airport: "SEZ (Seychelles Intl)", seaport: "Port Victoria (SCPOV)", isLandlocked: false, customs: "SRC Customs", spsAgency: "Seychelles Agricultural Agency", localLevy: "Island Import Permit", exports: ["Canned Tuna", "Cinnamon Bark", "Coconut Products"], roadGroup: "ISLAND" },

  // WEST AFRICA
  { code: "GH", name: "Ghana", region: "West", bloc: "ECOWAS", currency: "GHS", fxPerUsd: 15.5, airport: "ACC (Kotoka Intl)", seaport: "Port of Tema (GHTEM)", isLandlocked: false, customs: "GRA Customs (ICUMS)", spsAgency: "Ghana FDA, PPRSD & GSA", localLevy: "District Assembly Permit", exports: ["Cocoa Beans & Butter", "Cashew", "Shea Butter", "Pineapples", "Yams"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "NG", name: "Nigeria", region: "West", bloc: "ECOWAS", currency: "NGN", fxPerUsd: 1600, airport: "LOS (Murtala Muhammed)", seaport: "Apapa / Lekki Deep Sea Port (NGLOS)", isLandlocked: false, customs: "Nigeria Customs Service", spsAgency: "NAFDAC & NAQS", localLevy: "Interstate Produce & LGA Levy", exports: ["Cocoa", "Sesame Seeds", "Cashew", "Ginger", "Hibiscus"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "CI", name: "Côte d'Ivoire", region: "West", bloc: "ECOWAS", currency: "XOF", fxPerUsd: 605, airport: "ABJ (Félix-Houphouët-Boigny)", seaport: "Port of Abidjan (CIABJ)", isLandlocked: false, customs: "Douanes Ivoiriennes", spsAgency: "DPVCQ & CODINORM", localLevy: "Commune Market Tax", exports: ["Cocoa", "Raw Cashew", "Natural Rubber", "Palm Oil", "Mangoes"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "SN", name: "Senegal", region: "West", bloc: "ECOWAS", currency: "XOF", fxPerUsd: 605, airport: "DSS (Blaise Diagne)", seaport: "Port of Dakar (SNDKR)", isLandlocked: false, customs: "Douanes Sénégalaises", spsAgency: "DPV Senegal", localLevy: "Municipal Market Permit", exports: ["Groundnuts", "Mangoes", "Seafood", "Green Beans"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "BJ", name: "Benin", region: "West", bloc: "ECOWAS", currency: "XOF", fxPerUsd: 605, airport: "COO (Cadjehoun)", seaport: "Port of Cotonou (BJCOO)", isLandlocked: false, customs: "Douanes Béninoises", spsAgency: "ABSSA Food Safety", localLevy: "Commune Levy", exports: ["Cotton", "Cashew", "Pineapples", "Shea"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "TG", name: "Togo", region: "West", bloc: "ECOWAS", currency: "XOF", fxPerUsd: 605, airport: "LFW (Gnassingbé Eyadéma)", seaport: "Port of Lomé (TGLFW)", isLandlocked: false, customs: "OTR Customs", spsAgency: "DPV Togo", localLevy: "Municipal Permit", exports: ["Organic Soybeans", "Cotton", "Coffee", "Cocoa"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "BF", name: "Burkina Faso", region: "West", bloc: "AES / West Africa", currency: "XOF", fxPerUsd: 605, airport: "OUA (Ouagadougou)", seaport: "Via Tema / Abidjan / Lomé", isLandlocked: true, customs: "Douanes Burkina", spsAgency: "DPVC Plant Protection", localLevy: "Commune Transit Fee", exports: ["Cotton", "Sesame", "Shea Nuts", "Dried Mangoes"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "ML", name: "Mali", region: "West", bloc: "AES / West Africa", currency: "XOF", fxPerUsd: 605, airport: "BKO (Modibo Keita)", seaport: "Via Dakar / Abidjan", isLandlocked: true, customs: "Douanes du Mali", spsAgency: "OPV Plant Protection", localLevy: "Commune Market Tax", exports: ["Cotton", "Livestock", "Mangoes", "Shea Butter"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "NE", name: "Niger", region: "West", bloc: "AES / West Africa", currency: "XOF", fxPerUsd: 605, airport: "NIM (Diori Hamani)", seaport: "Via Cotonou / Lomé", isLandlocked: true, customs: "Douanes du Niger", spsAgency: "DGPV Niger", localLevy: "Commune Levy", exports: ["Onions", "Cowpeas", "Livestock", "Sesame"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "GN", name: "Guinea", region: "West", bloc: "ECOWAS", currency: "GNF", fxPerUsd: 8600, airport: "CKY (Ahmed Sékou Touré)", seaport: "Port of Conakry (GNCKY)", isLandlocked: false, customs: "Douanes Guinéennes", spsAgency: "DNPV Guinea", localLevy: "Prefecture Market Permit", exports: ["Cashew", "Cocoa", "Coffee", "Palm Oil"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "SL", name: "Sierra Leone", region: "West", bloc: "ECOWAS", currency: "SLE", fxPerUsd: 22.5, airport: "FNA (Lungi Intl)", seaport: "Port of Freetown (SLFNA)", isLandlocked: false, customs: "NRA Customs", spsAgency: "MAFS & SLBS", localLevy: "Local Council Permit", exports: ["Cocoa", "Coffee", "Palm Oil", "Ginger"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "LR", name: "Liberia", region: "West", bloc: "ECOWAS", currency: "LRD", fxPerUsd: 192, airport: "ROB (Roberts Intl)", seaport: "Freeport of Monrovia (LRMLW)", isLandlocked: false, customs: "LRA Customs", spsAgency: "Ministry of Agriculture", localLevy: "County Trade Permit", exports: ["Natural Rubber", "Cocoa", "Palm Oil", "Coffee"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "GM", name: "Gambia", region: "West", bloc: "ECOWAS", currency: "GMD", fxPerUsd: 70, airport: "BJL (Banjul Intl)", seaport: "Port of Banjul (GMBJL)", isLandlocked: false, customs: "GRA Gambia Customs", spsAgency: "FSQA & Plant Protection", localLevy: "Area Council Permit", exports: ["Groundnuts", "Cashew", "Seafood"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "GW", name: "Guinea-Bissau", region: "West", bloc: "ECOWAS", currency: "XOF", fxPerUsd: 605, airport: "OXB (Osvaldo Vieira)", seaport: "Port of Bissau (GWOXB)", isLandlocked: false, customs: "Alfândegas Guinea-Bissau", spsAgency: "Plant Protection Directorate", localLevy: "Municipal Levy", exports: ["Raw Cashew Nuts", "Seafood", "Palm Kernels"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "CV", name: "Cabo Verde", region: "West", bloc: "ECOWAS", currency: "CVE", fxPerUsd: 102, airport: "RAI (Nelson Mandela)", seaport: "Port of Praia / Mindelo", isLandlocked: false, customs: "Alfândegas Cabo Verde", spsAgency: "DGASP Plant Health", localLevy: "Island Port Clearance", exports: ["Tuna & Seafood", "Coffee (Fogo)", "Grogue"], roadGroup: "ISLAND" },
  { code: "MR", name: "Mauritania", region: "West", bloc: "AMU", currency: "MRU", fxPerUsd: 39.8, airport: "NKC (Nouakchott-Oumtounsy)", seaport: "Port of Nouakchott (MRNKC)", isLandlocked: false, customs: "Douanes Mauritaniennes", spsAgency: "Ministry of Agriculture & Fisheries", localLevy: "Commune Permit", exports: ["Pelagic Fish & Octopus", "Livestock", "Dates"], roadGroup: "NORTH_MAGHREB" },

  // SOUTHERN AFRICA
  { code: "ZA", name: "South Africa", region: "Southern", bloc: "SADC / SACU", currency: "ZAR", fxPerUsd: 18.2, airport: "JNB (O.R. Tambo)", seaport: "Port of Durban (ZADUR)", isLandlocked: false, customs: "SARS Customs", spsAgency: "DALRRD & PPECB", localLevy: "Municipal Market Permit", exports: ["Citrus", "Table Grapes & Wine", "Macadamia", "Beef", "Maize"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "ZM", name: "Zambia", region: "Southern", bloc: "SADC / COMESA", currency: "ZMW", fxPerUsd: 27, airport: "LUN (Kenneth Kaunda)", seaport: "Via Durban / Dar es Salaam / Beira", isLandlocked: true, customs: "ZRA Customs", spsAgency: "ZARI & PQPS", localLevy: "Council Grain Levy", exports: ["Maize", "Soybeans", "Sugar", "Honey", "Tobacco"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "ZW", name: "Zimbabwe", region: "Southern", bloc: "SADC / COMESA", currency: "ZWG", fxPerUsd: 26, airport: "HRE (R.G. Mugabe)", seaport: "Via Beira / Durban", isLandlocked: true, customs: "ZIMRA Customs", spsAgency: "Plant Quarantine Services Institute", localLevy: "Rural District Council Levy", exports: ["Tobacco", "Blueberries", "Citrus", "Macadamia", "Cotton"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "MW", name: "Malawi", region: "Southern", bloc: "SADC / COMESA", currency: "MWK", fxPerUsd: 1735, airport: "LLW (Kamuzu Intl)", seaport: "Via Beira / Nacala / Dar es Salaam", isLandlocked: true, customs: "MRA Malawi Customs", spsAgency: "DARS & MBS", localLevy: "District Market Fee", exports: ["Tea", "Macadamia", "Soybeans", "Groundnuts", "Sugar"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "MZ", name: "Mozambique", region: "Southern", bloc: "SADC", currency: "MZN", fxPerUsd: 64, airport: "MPM (Maputo Intl)", seaport: "Port of Maputo / Beira (MZMPM)", isLandlocked: false, customs: "AT Alfândegas", spsAgency: "DNSA Plant Health", localLevy: "Municipal Permit", exports: ["Cashew", "Pigeon Peas", "Sesame", "Prawns", "Sugar"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "BW", name: "Botswana", region: "Southern", bloc: "SADC / SACU", currency: "BWP", fxPerUsd: 13.6, airport: "GBE (Sir Seretse Khama)", seaport: "Via Durban / Walvis Bay", isLandlocked: true, customs: "BURS Customs", spsAgency: "Ministry of Agriculture (DVS)", localLevy: "Council Trading Permit", exports: ["Export Beef", "Hides", "Sorghum"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "NA", name: "Namibia", region: "Southern", bloc: "SADC / SACU", currency: "NAD", fxPerUsd: 18.2, airport: "WDH (Hosea Kutako)", seaport: "Port of Walvis Bay (NAWVB)", isLandlocked: false, customs: "NamRA Customs", spsAgency: "MAWLR & NAB", localLevy: "Agronomy Board Permit", exports: ["Table Grapes", "Dates", "Beef", "Marine Fish"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "AO", name: "Angola", region: "Southern", bloc: "SADC / ECCAS", currency: "AOA", fxPerUsd: 915, airport: "LAD (Luanda Intl)", seaport: "Port of Luanda (AOLAD)", isLandlocked: false, customs: "AGT Customs", spsAgency: "MINAGRIF Plant Health", localLevy: "Provincial Market Permit", exports: ["Coffee", "Bananas", "Timber", "Fisheries"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "LS", name: "Lesotho", region: "Southern", bloc: "SADC / SACU", currency: "LSL", fxPerUsd: 18.2, airport: "MSU (Moshoeshoe I)", seaport: "Via Port of Durban", isLandlocked: true, customs: "RSL Customs", spsAgency: "MAFS Lesotho", localLevy: "District Trade Permit", exports: ["Mohair & Wool", "Trout", "Highland Vegetables"], roadGroup: "EAST_SOUTH_TAH4" },
  { code: "SZ", name: "Eswatini", region: "Southern", bloc: "SADC / SACU", currency: "SZL", fxPerUsd: 18.2, airport: "SHO (King Mswati III)", seaport: "Via Maputo / Durban", isLandlocked: true, customs: "ERS Customs", spsAgency: "Ministry of Agriculture & NAMBoard", localLevy: "NAMBoard Permit", exports: ["Sugar", "Citrus", "Canned Pineapples", "Timber"], roadGroup: "EAST_SOUTH_TAH4" },

  // NORTH AFRICA
  { code: "EG", name: "Egypt", region: "North", bloc: "COMESA / GAFTA", currency: "EGP", fxPerUsd: 49.5, airport: "CAI (Cairo Intl)", seaport: "Port of Alexandria / Port Said (EGALY)", isLandlocked: false, customs: "Egyptian Customs Authority (NAFEZA)", spsAgency: "CAPQ & NFSA", localLevy: "Governorate Permit", exports: ["Oranges & Citrus", "Potatoes", "Frozen Strawberries", "Dates", "Olives"], roadGroup: "NORTH_MAGHREB" },
  { code: "MA", name: "Morocco", region: "North", bloc: "AMU", currency: "MAD", fxPerUsd: 9.9, airport: "CMN (Mohammed V)", seaport: "Tanger Med (MAPTM)", isLandlocked: false, customs: "ADII Customs", spsAgency: "ONSSA Food Safety", localLevy: "Commune Market Fee", exports: ["Tomatoes & Berries", "Citrus", "Olive Oil", "Argan Oil", "Sardines"], roadGroup: "NORTH_MAGHREB" },
  { code: "TN", name: "Tunisia", region: "North", bloc: "AMU / COMESA", currency: "TND", fxPerUsd: 3.1, airport: "TUN (Tunis-Carthage)", seaport: "Port of Radès (TNRDS)", isLandlocked: false, customs: "Douane Tunisienne", spsAgency: "DGSVC Plant Protection", localLevy: "Municipal Market Levy", exports: ["Extra-Virgin Olive Oil", "Deglet Nour Dates", "Citrus", "Seafood"], roadGroup: "NORTH_MAGHREB" },
  { code: "DZ", name: "Algeria", region: "North", bloc: "AMU", currency: "DZD", fxPerUsd: 134, airport: "ALG (Houari Boumediene)", seaport: "Port of Algiers (DZALG)", isLandlocked: false, customs: "Douanes Algériennes", spsAgency: "INPV Plant Protection", localLevy: "Wilaya Trade Permit", exports: ["Dates", "Olive Oil", "Early Vegetables", "Citrus"], roadGroup: "NORTH_MAGHREB" },
  { code: "LY", name: "Libya", region: "North", bloc: "AMU / COMESA", currency: "LYD", fxPerUsd: 4.85, airport: "MJI (Mitiga Intl)", seaport: "Port of Misrata / Tripoli", isLandlocked: false, customs: "Libyan Customs Authority", spsAgency: "National Center for Animal & Plant Health", localLevy: "Municipal Permit", exports: ["Dates", "Olive Oil", "Fisheries"], roadGroup: "NORTH_MAGHREB" },
  { code: "SD", name: "Sudan", region: "North", bloc: "COMESA / IGAD", currency: "SDG", fxPerUsd: 2400, airport: "PZU (Port Sudan)", seaport: "Port Sudan (SDPZU)", isLandlocked: false, customs: "Sudan Customs", spsAgency: "Plant Protection Directorate", localLevy: "State Transit Levy", exports: ["Gum Arabic", "Sesame", "Groundnuts", "Livestock"], roadGroup: "CENTRAL_DISCONNECTED" },

  // CENTRAL AFRICA
  { code: "CM", name: "Cameroon", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "DLA (Douala Intl)", seaport: "Port of Douala / Kribi (CMDLA)", isLandlocked: false, customs: "Douanes Camerounaises", spsAgency: "MINADER Plant Protection", localLevy: "Council Produce Permit", exports: ["Cocoa", "Bananas", "Coffee", "Cotton", "Plantain"], roadGroup: "WEST_ECOWAS_TAH7" },
  { code: "CD", name: "DR Congo", region: "Central", bloc: "EAC / SADC / ECCAS", currency: "CDF", fxPerUsd: 2850, airport: "FIH (N'djili)", seaport: "Port of Matadi (CDMAT)", isLandlocked: false, customs: "DGDA Customs", spsAgency: "OCC & SQAV", localLevy: "Provincial Market Tax", exports: ["Specialty Coffee", "Cocoa", "Timber", "Palm Oil"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "CG", name: "Republic of the Congo", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "BZV (Maya-Maya)", seaport: "Port of Pointe-Noire (CGPNR)", isLandlocked: false, customs: "Douanes Congolaises", spsAgency: "DGP Plant Protection", localLevy: "Municipal Fee", exports: ["Timber", "Cocoa", "Sugar", "Cassava"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "GA", name: "Gabon", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "LBV (Léon-Mba)", seaport: "Port of Owendo (GAOWE)", isLandlocked: false, customs: "Douanes Gabonaises", spsAgency: "AGASA Food Safety", localLevy: "Commune Permit", exports: ["Certified Timber", "Palm Oil", "Rubber"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "GQ", name: "Equatorial Guinea", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "SSG (Malabo)", seaport: "Port of Bata / Malabo", isLandlocked: false, customs: "Aduanas Equatorial Guinea", spsAgency: "Ministry of Agriculture", localLevy: "Municipal Permit", exports: ["Cocoa", "Timber", "Fisheries"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "TD", name: "Chad", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "NDJ (N'Djamena)", seaport: "Via Port of Douala / Kribi", isLandlocked: true, customs: "Douanes du Tchad", spsAgency: "DPVC Chad", localLevy: "Regional Livestock Levy", exports: ["Sesame", "Gum Arabic", "Cotton", "Livestock"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "CF", name: "Central African Republic", region: "Central", bloc: "ECCAS / CEMAC", currency: "XAF", fxPerUsd: 605, airport: "BGF (Bangui M'Poko)", seaport: "Via Port of Douala", isLandlocked: true, customs: "Douanes Centrafricaines", spsAgency: "Ministry of Agriculture", localLevy: "Commune Levy", exports: ["Timber", "Coffee", "Cotton", "Honey"], roadGroup: "CENTRAL_DISCONNECTED" },
  { code: "ST", name: "São Tomé and Príncipe", region: "Central", bloc: "ECCAS", currency: "STN", fxPerUsd: 22.6, airport: "TMS (São Tomé Intl)", seaport: "Port of Ana Chaves", isLandlocked: false, customs: "Alfândegas São Tomé", spsAgency: "CIAT Plant Health", localLevy: "Island Port Clearance", exports: ["Organic Fine Cocoa", "Coffee", "Pepper"], roadGroup: "ISLAND" },
];

export function getCountry(code: string): AfricanCountry {
  return AFRICAN_COUNTRIES.find((c) => c.code === code) ?? AFRICAN_COUNTRIES[0];
}

export interface LogisticsOption {
  mode: "air" | "sea" | "road";
  available: boolean;
  label: string;
  route: string;
  transitTurns: number;
  realTransitNote: string;
  freightCostKes: number;
  reasonIfUnavailable?: string;
}

export interface CorridorAnalysis {
  origin: AfricanCountry;
  dest: AfricanCountry;
  tariffFramework: string;
  paymentRail: string;
  exportDocs: string[];
  importDocs: string[];
  options: LogisticsOption[];
}

// Zero-fiction deterministic logistics & compliance resolver for ALL 2,862 African country pairs
export function resolveTradeCorridor(originCode: string, destCode: string): CorridorAnalysis {
  const origin = getCountry(originCode);
  const dest = getCountry(destCode);

  const sameBloc =
    origin.bloc.split("/").some((b) => dest.bloc.includes(b.trim()));
  const tariffFramework = sameBloc
    ? `${origin.bloc} Regional Preferential Tariff + AfCFTA Certificate of Origin`
    : "AfCFTA Preferential Tariff (AfCFTA Certificate of Origin via E-Tariff Book)";

  const paymentRail =
    "PAPSS (Pan-African Payment & Settlement System — local currency settlement across 30+ African countries) or USD Trade Finance Wire";

  const sameRegion = origin.region === dest.region;
  const airTurns = 1;
  const airCost = sameRegion ? 55000 : 95000;
  const seaTurns = sameRegion ? 1 : 2;
  const seaCost = sameRegion ? 28000 : 48000;

  // Real overland road eligibility: only enabled on contiguous paved Trans-African corridors
  const roadConnected =
    origin.roadGroup === dest.roadGroup &&
    origin.roadGroup !== "ISLAND" &&
    origin.roadGroup !== "CENTRAL_DISCONNECTED";

  let roadUnavailableReason = "";
  if (origin.roadGroup === "ISLAND" || dest.roadGroup === "ISLAND") {
    roadUnavailableReason = "Island geography requires Air Freight or Sea Container shipping.";
  } else if (!roadConnected) {
    roadUnavailableReason =
      "No continuous paved commercial highway end-to-end (e.g., Trans-African Highway 8 has unpaved missing links across the Congo Basin). Use Air or Sea Freight.";
  }

  const options: LogisticsOption[] = [
    {
      mode: "air",
      available: true,
      label: "Air Freight (Perishables & Express)",
      route: `${origin.airport} → ${dest.airport}`,
      transitTurns: airTurns,
      realTransitNote: sameRegion ? "1–4h direct/regional flight" : "5–12h direct or 1-stop via African hub (ADD/NBO/JNB/CMN/CAI)",
      freightCostKes: airCost,
    },
    {
      mode: "sea",
      available: true,
      label: origin.isLandlocked || dest.isLandlocked ? "Multimodal Sea + Port Corridor" : "Sea Container / Reefer Freight",
      route: `${origin.seaport} → ${dest.seaport}`,
      transitTurns: seaTurns,
      realTransitNote: sameRegion ? "5–14 days coastal shipping" : "25–40 days ocean container / transshipment",
      freightCostKes: seaCost,
    },
    {
      mode: "road",
      available: roadConnected,
      label: "Overland Road Freight",
      route: roadConnected
        ? `${origin.name} ↔ ${dest.name} Paved Regional Highway Corridor`
        : `${origin.name} → ${dest.name} (Missing Paved Links)`,
      transitTurns: 1,
      realTransitNote: roadConnected ? "2–7 days paved corridor + border clearance" : "Not commercially viable end-to-end",
      freightCostKes: 24000,
      reasonIfUnavailable: roadConnected ? undefined : roadUnavailableReason,
    },
  ];

  const exportDocs = [
    `AfCFTA Certificate of Origin (${origin.customs})`,
    `Phytosanitary / Veterinary Certificate (${origin.spsAgency})`,
    "Commercial Invoice, Packing List & Export Declaration",
  ];

  const importDocs = [
    `Customs Import Declaration & Risk Channel (${dest.customs})`,
    `Import Permit & Food/Plant Inspection (${dest.spsAgency})`,
    dest.code === "GH"
      ? "Ghana FDA 2/3 Remaining Shelf-Life Rule (Public Health Act 851)"
      : `National Standards & Shelf-Life Compliance (${dest.spsAgency})`,
  ];

  return { origin, dest, tariffFramework, paymentRail, exportDocs, importDocs, options };
}

// ===================== LIVE SEASON & MACRO WORLD ENGINE =====================
export interface MacroCycle {
  id: string;
  title: string;
  seasonLabel: string;
  fuelIndex: string;
  inputIndex: string;
  summary: string;
  cashflowMultiplier: (assetType: string, insured: boolean, coopMember: boolean) => number;
}

export const MACRO_CYCLES: MacroCycle[] = [
  {
    id: "long_rains",
    title: "Long Rains & Bumper Harvest",
    seasonLabel: "Bumper Season",
    fuelIndex: "Normal",
    inputIndex: "Normal",
    summary: "Crop yields jump, but farmgate gluts cut raw crop margins by 20% unless you own Cold Storage or Processing.",
    cashflowMultiplier: (t) => (t === "storage" || t === "export" ? 1.2 : t === "crop" ? 0.85 : 1),
  },
  {
    id: "drought",
    title: "Failed Rains & Regional Drought",
    seasonLabel: "Drought Alert",
    fuelIndex: "Elevated",
    inputIndex: "High",
    summary: "Rain-fed crops drop 40% cash flow; Agri-Insured & Storage/Export assets stay resilient.",
    cashflowMultiplier: (t, ins) => (t === "crop" || t === "livestock" ? (ins ? 0.9 : 0.6) : t === "storage" ? 1.15 : 1),
  },
  {
    id: "fuel_spike",
    title: "Global Crude Oil & Diesel Surge",
    seasonLabel: "Fuel Spike (+22%)",
    fuelIndex: "HIGH (+22%)",
    inputIndex: "Elevated",
    summary: "Global oil prices push local diesel up—logistics & tractor operating costs rise unless mitigated.",
    cashflowMultiplier: (t, _ins, coop) => (t === "logistics" || t === "trade" ? (coop ? 0.92 : 0.8) : 1),
  },
  {
    id: "fertilizer_crunch",
    title: "Fertilizer & Certified Seed Crunch",
    seasonLabel: "Input Shortage",
    fuelIndex: "Normal",
    inputIndex: "HIGH (+30%)",
    summary: "Global shipping & subsidy delays spike fertilizer/seed prices; Agrovet owners & Cooperative members thrive.",
    cashflowMultiplier: (t, _ins, coop) => (t === "agrovet" ? 1.25 : t === "crop" ? (coop ? 0.95 : 0.78) : 1),
  },
  {
    id: "fx_export_boom",
    title: "FX Volatility & AfCFTA Export Boom",
    seasonLabel: "Export Windfall",
    fuelIndex: "Elevated",
    inputIndex: "Elevated",
    summary: "Weaker local currency raises import costs but boosts USD/AfCFTA export revenues by +25%.",
    cashflowMultiplier: (t) => (t === "export" ? 1.25 : 0.95),
  },
];

// ===================== CHOICE-BASED AFRICAN REALISM CRISES =====================
export interface RealismCrisis {
  id: string;
  title: string;
  category: string;
  description: (country: AfricanCountry) => string;
  choices: {
    label: string;
    costKes: number;
    shieldRequired?: "insured" | "legal" | "agronomist" | "coop";
    outcomeNote: string;
  }[];
}

export const REALISM_CRISES: RealismCrisis[] = [
  {
    id: "pest_outbreak",
    title: "Fall Armyworm & Pest Outbreak",
    category: "Field & Biological Risk",
    description: (c) => `A rapid pest wave hits farms across ${c.name}. How do you protect your harvest?`,
    choices: [
      { label: "Buy Emergency Bio-Pesticides", costKes: 32000, outcomeNote: "Saved your crop yield immediately." },
      { label: "Deploy Certified Agrovet / Agronomist Plan", costKes: 10000, shieldRequired: "agronomist", outcomeNote: "Early scouting & certified inputs cut treatment cost by 70%!" },
    ],
  },
  {
    id: "council_permit",
    title: "County / Municipal Permit & Cess Audit",
    category: "Local Regulatory Compliance",
    description: (c) => `Inspectors request your updated ${c.localLevy} and produce movement clearance.`,
    choices: [
      { label: "Pay Full Official Permit & Late Fee", costKes: 28000, outcomeNote: "Cleared local compliance cleanly." },
      { label: "Clear via Agri-Lawyer Compliance Retainer", costKes: 0, shieldRequired: "legal", outcomeNote: "Your Agri-Lawyer had all permits filed—zero penalty!" },
    ],
  },
  {
    id: "police_checkpoint",
    title: "Highway Weighbridge & Police Inspection Delay",
    category: "Transit & Logistics Reality",
    description: (c) => `Your produce truck is held for 8 hours at a highway checkpoint in ${c.name}, risking perishable spoilage.`,
    choices: [
      { label: "Wait Out Inspection (Spoilage & Demurrage)", costKes: 35000, outcomeNote: "Delayed delivery caused perishable grade loss." },
      { label: "Present Cooperative Transit Pass & Legal Docs", costKes: 5000, shieldRequired: "coop", outcomeNote: "Cleared swiftly with verified cooperative waybills!" },
    ],
  },
  {
    id: "seed_scarcity",
    title: "Planting-Window Seed Scarcity & Counterfeit Alert",
    category: "Input Supply Chain",
    description: (c) => `Certified seeds are scarce in ${c.name} this week, and cheap unverified roadside packs are circulating.`,
    choices: [
      { label: "Pay 25% Scarcity Premium at Licensed Agrovet", costKes: 26000, outcomeNote: "Guaranteed germination and healthy harvest." },
      { label: "Use Cooperative Bulk-Buy Reserve", costKes: 12000, shieldRequired: "coop", outcomeNote: "Cooperative bulk procurement shielded you from price hikes!" },
    ],
  },
  {
    id: "fertilizer_fuel",
    title: "Fertilizer Shortage & Diesel Price Hike",
    category: "Global Macro Spillover",
    description: (c) => `Global crude oil and fertilizer shipping delays just raised input and ploughing bills in ${c.name}.`,
    choices: [
      { label: "Absorb Spot Diesel & Fertilizer Hike", costKes: 34000, outcomeNote: "Paid spot market rates to stay on planting schedule." },
      { label: "Activate Index Insurance / Co-op Bulk Credit", costKes: 14000, shieldRequired: "insured", outcomeNote: "Buffer protection cut your cost shock by more than half!" },
    ],
  },
];
