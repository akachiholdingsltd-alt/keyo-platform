import { getCountry, type AfricaRegion } from "./africa_trade";

export interface CountryPiece {
  id: string;
  name: string;
  icon: string;
  note: string;
}

const COUNTRY_SPECIFIC_PIECES: Record<string, CountryPiece[]> = {
  KE: [
    { id: "ke_lion", name: "Maasai Mara Lion", icon: "🦁", note: "Icon of Kenya's savannahs and wildlife heritage." },
    { id: "ke_elephant", name: "Amboseli Elephant", icon: "🐘", note: "Majestic tuskers beneath Mount Kilimanjaro." },
    { id: "ke_rhino", name: "Black Rhino", icon: "🦏", note: "Protected Big Five emblem of Kenyan conservation." },
    { id: "ke_giraffe", name: "Reticulated Giraffe", icon: "🦒", note: "Distinctive northern Kenya wildlife icon." },
    { id: "ke_buffalo", name: "Cape Buffalo", icon: "🐃", note: "Symbol of strength and herd resilience." },
    { id: "ke_leopard", name: "Savannah Leopard", icon: "🐆", note: "Agile, strategic hunter of Kenya's parks." },
  ],
  GH: [
    { id: "gh_stool", name: "Golden Stool Crest", icon: "👑", note: "Sacred Ashanti symbol of unity and leadership." },
    { id: "gh_eagle", name: "West African Eagle", icon: "🦅", note: "Soaring emblem of Ghana's strength and vision." },
    { id: "gh_elephant", name: "Mole Forest Elephant", icon: "🐘", note: "Icon of Ghana's northern Mole National Park." },
    { id: "gh_cocoa", name: "Golden Cocoa Pod", icon: "🍫", note: "Cornerstone of Ghana's world-famous agricultural heritage." },
    { id: "gh_turtle", name: "Atlantic Sea Turtle", icon: "🐢", note: "Coastal heritage along Ghana's golden shoreline." },
    { id: "gh_butterfly", name: "Kakum Forest Butterfly", icon: "🦋", note: "Vibrant wildlife of Kakum National Park's canopy." },
  ],
  NG: [
    { id: "ng_eagle", name: "Nigerian Crowned Eagle", icon: "🦅", note: "National crest symbol of pride and resilience." },
    { id: "ng_leopard", name: "Benin Bronze Leopard", icon: "🐆", note: "Historic royal emblem of artistry and courage." },
    { id: "ng_crane", name: "Black Crowned Crane", icon: "🦩", note: "Graceful bird of Nigeria's wetlands." },
    { id: "ng_drum", name: "Talking Drum", icon: "🥁", note: "Iconic West African heritage of communication." },
    { id: "ng_horse", name: "Durbar Royal Stallion", icon: "🐎", note: "Celebrated equestrian heritage of northern Nigeria." },
    { id: "ng_gorilla", name: "Cross River Gorilla", icon: "🦍", note: "Rare protected primate of Nigeria's rainforests." },
  ],
  ZA: [
    { id: "za_springbok", name: "Karoo Springbok", icon: "🦌", note: "South Africa's iconic leaping national animal." },
    { id: "za_rhino", name: "Kruger White Rhino", icon: "🦏", note: "Flagship conservation giant of Kruger Park." },
    { id: "za_penguin", name: "Cape African Penguin", icon: "🐧", note: "Beloved coastal wildlife of Boulders Beach." },
    { id: "za_protea", name: "King Protea", icon: "🌺", note: "South Africa's regal national flower." },
    { id: "za_lion", name: "Kalahari Lion", icon: "🦁", note: "Apex icon of Southern African reserves." },
    { id: "za_whale", name: "Southern Right Whale", icon: "🐋", note: "Seasonal marvel along the Hermanus coast." },
  ],
  EG: [
    { id: "eg_falcon", name: "Horus Falcon", icon: "🦅", note: "Timeless Nile symbol of vision and protection." },
    { id: "eg_croc", name: "Nile Crocodile", icon: "🐊", note: "Ancient guardian of the fertile Nile riverbanks." },
    { id: "eg_lotus", name: "Nile Blue Lotus", icon: "🪷", note: "Symbol of rebirth and agricultural abundance." },
    { id: "eg_horse", name: "Arabian Stallion", icon: "🐎", note: "Prized equestrian heritage of Egypt." },
    { id: "eg_camel", name: "Sinai Camel", icon: "🐪", note: "Historic caravan backbone of North African trade." },
    { id: "eg_scarab", name: "Golden Scarab", icon: "🪲", note: "Ancient emblem of prosperity and renewal." },
  ],
  TZ: [
    { id: "tz_giraffe", name: "Serengeti Giraffe", icon: "🦒", note: "Tanzania's graceful national animal." },
    { id: "tz_wildebeest", name: "Great Migration Gnu", icon: "🐃", note: "Star of the world-famous Serengeti migration." },
    { id: "tz_lion", name: "Ngorongoro Lion", icon: "🦁", note: "King of the Ngorongoro Crater highlands." },
    { id: "tz_elephant", name: "Tarangire Elephant", icon: "🐘", note: "Iconic herds among ancient baobab trees." },
    { id: "tz_zebra", name: "Plains Zebra", icon: "🦓", note: "Striking emblem of East African grasslands." },
    { id: "tz_turtle", name: "Zanzibar Sea Turtle", icon: "🐢", note: "Marine jewel of the Spice Islands." },
  ],
  UG: [
    { id: "ug_crane", name: "Grey Crowned Crane", icon: "🦩", note: "Uganda's beloved national bird on the flag." },
    { id: "ug_gorilla", name: "Bwindi Mountain Gorilla", icon: "🦍", note: "World-renowned treasure of Bwindi Forest." },
    { id: "ug_shoebill", name: "Mabamba Shoebill", icon: "🦤", note: "Rare prehistoric bird of Lake Victoria wetlands." },
    { id: "ug_chimp", name: "Kibale Chimpanzee", icon: "🐒", note: "Icon of Uganda's primate capital." },
    { id: "ug_lion", name: "Tree-Climbing Lion", icon: "🦁", note: "Famous lions of Queen Elizabeth National Park." },
    { id: "ug_kob", name: "Uganda Kob", icon: "🦌", note: "Graceful antelope on Uganda's Coat of Arms." },
  ],
  RW: [
    { id: "rw_gorilla", name: "Virunga Silverback", icon: "🦍", note: "Iconic mountain gorilla of Volcanoes National Park." },
    { id: "rw_monkey", name: "Golden Monkey", icon: "🐒", note: "Vibrant bamboo-forest primate of Rwanda." },
    { id: "rw_crane", name: "Crowned Crane", icon: "🦩", note: "Symbol of grace across Rwanda's thousand hills." },
    { id: "rw_leopard", name: "Akagera Leopard", icon: "🐆", note: "Big Five wildlife of Akagera savannahs." },
    { id: "rw_rhino", name: "Akagera Black Rhino", icon: "🦏", note: "Conservation triumph in eastern Rwanda." },
    { id: "rw_sunbird", name: "Nyungwe Sunbird", icon: "🐦", note: "Jewel of Nyungwe ancient rainforest." },
  ],
  ET: [
    { id: "et_lion", name: "Abyssinian Lion", icon: "🦁", note: "Historic dark-maned lion of Ethiopia." },
    { id: "et_ibex", name: "Walia Ibex", icon: "🐐", note: "Rare mountain goat of the Simien Mountains." },
    { id: "et_wolf", name: "Ethiopian Wolf", icon: "🦊", note: "Endemic highland guardian of Bale Mountains." },
    { id: "et_coffee", name: "Kaffa Coffee Cherry", icon: "☕", note: "Birthplace of Arabica coffee for the world." },
    { id: "et_baboon", name: "Gelada Highlands", icon: "🐒", note: "Unique highland primate of northern Ethiopia." },
    { id: "et_eagle", name: "Rift Valley Eagle", icon: "🦅", note: "Soaring raptor above Ethiopia's lakes." },
  ],
  MA: [
    { id: "ma_lion", name: "Atlas Barbary Lion", icon: "🦁", note: "Morocco's proud royal symbol." },
    { id: "ma_camel", name: "Sahara Dromedary", icon: "🐪", note: "Historic trade icon of Erg Chebbi dunes." },
    { id: "ma_horse", name: "Barb Stallion", icon: "🐎", note: "Renowned North African cavalry horse." },
    { id: "ma_goat", name: "Argan Tree Goat", icon: "🐐", note: "Famous tree-climbing goats of argan groves." },
    { id: "ma_falcon", name: "Atlas Falcon", icon: "🦅", note: "Symbol of precision over the Atlas peaks." },
    { id: "ma_olive", name: "Mediterranean Olive", icon: "🫒", note: "Centuries-old symbol of Moroccan harvest." },
  ],
};

const REGION_FALLBACK_PIECES: Record<AfricaRegion, CountryPiece[]> = {
  East: [
    { id: "ea_lion", name: "Savannah Lion", icon: "🦁", note: "Icon of East Africa's wildlife reserves." },
    { id: "ea_elephant", name: "African Elephant", icon: "🐘", note: "Symbol of wisdom and community strength." },
    { id: "ea_giraffe", name: "Highland Giraffe", icon: "🦒", note: "Graceful silhouette of East African plains." },
    { id: "ea_rhino", name: "Black Rhino", icon: "🦏", note: "Protected guardian of East African parks." },
    { id: "ea_zebra", name: "Plains Zebra", icon: "🦓", note: "Emblem of unity and movement." },
    { id: "ea_crane", name: "Crowned Crane", icon: "🦩", note: "Beloved bird of East African wetlands." },
  ],
  West: [
    { id: "wa_eagle", name: "West African Eagle", icon: "🦅", note: "Symbol of vision and continental ambition." },
    { id: "wa_elephant", name: "Forest Elephant", icon: "🐘", note: "Guardian of West African forests." },
    { id: "wa_leopard", name: "Royal Leopard", icon: "🐆", note: "Historic emblem of West African kingdoms." },
    { id: "wa_drum", name: "Heritage Drum", icon: "🥁", note: "Voice of community and trade gatherings." },
    { id: "wa_turtle", name: "Atlantic Turtle", icon: "🐢", note: "Coastal wildlife along West Africa's shores." },
    { id: "wa_horse", name: "Sahel Stallion", icon: "🐎", note: "Noble heritage of West African horsemen." },
  ],
  Southern: [
    { id: "sa_rhino", name: "Southern White Rhino", icon: "🦏", note: "Conservation flagship of Southern Africa." },
    { id: "sa_springbok", name: "Plains Antelope", icon: "🦌", note: "Agile icon of Southern African velds." },
    { id: "sa_lion", name: "Kalahari Lion", icon: "🦁", note: "Symbol of bold leadership." },
    { id: "sa_elephant", name: "Okavango Elephant", icon: "🐘", note: "Great herds of Southern African deltas." },
    { id: "sa_whale", name: "Southern Whale", icon: "🐋", note: "Oceanic marvel of Southern African coasts." },
    { id: "sa_eagle", name: "African Fish Eagle", icon: "🦅", note: "Iconic call across Southern African rivers." },
  ],
  North: [
    { id: "na_falcon", name: "Desert Falcon", icon: "🦅", note: "Timeless North African emblem of focus." },
    { id: "na_camel", name: "Sahara Caravan Camel", icon: "🐪", note: "Historic connector of trans-Saharan commerce." },
    { id: "na_horse", name: "Arabian-Barb Horse", icon: "🐎", note: "Celebrated North African equestrian pride." },
    { id: "na_olive", name: "Golden Olive Branch", icon: "🫒", note: "Ancient symbol of Mediterranean harvest." },
    { id: "na_lion", name: "Atlas Lion", icon: "🦁", note: "Legendary guardian of the Maghreb." },
    { id: "na_gazelle", name: "Dorcas Gazelle", icon: "🦌", note: "Swift desert wildlife of North Africa." },
  ],
  Central: [
    { id: "ca_gorilla", name: "Congo Basin Gorilla", icon: "🦍", note: "Majestic guardian of Central African forests." },
    { id: "ca_elephant", name: "Rainforest Elephant", icon: "🐘", note: "Keystone species of the Congo Basin." },
    { id: "ca_parrot", name: "African Grey Parrot", icon: "🦜", note: "Intelligent icon of Central African canopies." },
    { id: "ca_leopard", name: "Forest Leopard", icon: "🐆", note: "Symbol of agility and quiet strength." },
    { id: "ca_buffalo", name: "Forest Buffalo", icon: "🐃", note: "Resilient wildlife of Central African rivers." },
    { id: "ca_turtle", name: "River Terrapin", icon: "🐢", note: "Freshwater emblem of Central African basins." },
  ],
};

export function getPiecesForCountry(countryCode: string): CountryPiece[] {
  const code = (countryCode || "KE").toUpperCase();
  if (COUNTRY_SPECIFIC_PIECES[code]) return COUNTRY_SPECIFIC_PIECES[code];
  const country = getCountry(code);
  return REGION_FALLBACK_PIECES[country.region];
}
