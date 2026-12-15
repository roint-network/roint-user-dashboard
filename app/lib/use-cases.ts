// Where an open network of low-cost electronic noses could help, country by country. Each entry is
// a short, honest sketch: the local situation, the most useful first use, and how ready it is.
// "today" works with current nodes and software; "pilot" needs a local partner and a protocol;
// "future" needs calibrated or additional sensors from the roadmap. Not a claim of deployments:
// live node counts come from the network itself.

export type Readiness = "today" | "pilot" | "future";
export type Sector = "City air" | "Fire and smoke" | "Food and farming" | "Odour nuisance" | "Indoor air" | "Education" | "Research and AI";
export type Region = "South Asia" | "Southeast Asia" | "East Asia" | "Oceania" | "Africa" | "Middle East" | "Europe" | "Americas";

export type UseCase = {
  code: string;
  country: string;
  region: Region;
  at: [number, number];
  situation: string;
  use: string;
  sector: Sector;
  readiness: Readiness;
};

export const READINESS: Record<Readiness, { label: string; detail: string }> = {
  today: { label: "Works today", detail: "With the nodes and software running now." },
  pilot: { label: "Pilot ready", detail: "Possible now with a local partner and a study protocol." },
  future: { label: "Needs new sensors", detail: "Needs calibrated or additional sensors from the roadmap." },
};

export const USE_CASES: UseCase[] = [
  { code: "NP", country: "Nepal", region: "South Asia", at: [85.3, 27.7], situation: "Kathmandu valley traffic, brick kilns, and open burning; home fermentation in the hills.", use: "A community map of air changes and named smell events across Kathmandu and Pokhara.", sector: "City air", readiness: "today" },
  { code: "IN", country: "India", region: "South Asia", at: [78.9, 21.5], situation: "Winter smog in northern cities and official stations far apart.", use: "Dense community grids that show where and when the air changes between stations.", sector: "City air", readiness: "pilot" },
  { code: "BD", country: "Bangladesh", region: "South Asia", at: [90.4, 23.8], situation: "Dhaka's brick kilns and traffic, and humid food storage.", use: "Time-stamped smoke and odour episodes around kiln belts, sealed on-chain.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "PK", country: "Pakistan", region: "South Asia", at: [74.3, 31.5], situation: "Lahore's winter smog season and crop-residue burning.", use: "Dating burning episodes across many towns at once from low-cost nodes.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "ID", country: "Indonesia", region: "Southeast Asia", at: [113.9, -0.8], situation: "Seasonal haze from peat and land-clearing fires.", use: "Haze episode detection and timelines from many towns.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "VN", country: "Vietnam", region: "Southeast Asia", at: [105.8, 21.0], situation: "Hanoi's winter pollution; fermentation is everyday food culture.", use: "Learning the smell signatures of fish sauce, markets, and fermentation.", sector: "Research and AI", readiness: "pilot" },
  { code: "TH", country: "Thailand", region: "Southeast Asia", at: [98.98, 18.8], situation: "Chiang Mai's burning season, February to April.", use: "Community smoke-event maps during the burning season.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "PH", country: "Philippines", region: "Southeast Asia", at: [121.0, 14.6], situation: "Dense Metro Manila traffic and informal waste burning.", use: "Neighbourhood maps of air changes, built with schools and barangays.", sector: "Education", readiness: "today" },
  { code: "KR", country: "South Korea", region: "East Asia", at: [127.0, 37.5], situation: "Strong public concern about fine dust and indoor air.", use: "Indoor and outdoor air research with particle and climate sensors.", sector: "Indoor air", readiness: "future" },
  { code: "JP", country: "Japan", region: "East Asia", at: [139.7, 35.7], situation: "Leading electronic-nose research and attention to indoor air quality.", use: "Open, multi-device smell data for machine-olfaction labs to test on.", sector: "Research and AI", readiness: "today" },
  { code: "KE", country: "Kenya", region: "Africa", at: [37.9, 0.0], situation: "Post-harvest losses in humid grain and produce storage.", use: "Early signs of spoilage from rising alcohol and VOC readings in stores.", sector: "Food and farming", readiness: "pilot" },
  { code: "NG", country: "Nigeria", region: "Africa", at: [8.7, 9.1], situation: "Gas flaring in the Niger Delta and fast-growing cities.", use: "Community records of flaring odour events, verifiable by anyone.", sector: "Odour nuisance", readiness: "pilot" },
  { code: "GH", country: "Ghana", region: "Africa", at: [-0.2, 5.6], situation: "Open burning of electronic waste near Accra.", use: "Time-stamped smoke-event evidence from community nodes.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "ET", country: "Ethiopia", region: "Africa", at: [38.7, 9.0], situation: "Coffee's birthplace; roasting and processing at every scale.", use: "Smell signatures of coffee processing for the open dataset.", sector: "Research and AI", readiness: "pilot" },
  { code: "EG", country: "Egypt", region: "Middle East", at: [31.2, 30.0], situation: "Cairo's traffic and seasonal rice-straw burning in the Delta.", use: "Seasonal smoke timelines across the Nile Delta.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "TR", country: "Türkiye", region: "Middle East", at: [29.0, 41.0], situation: "Large food markets, spice trade, and fast-growing cities.", use: "Open smell data from markets for model training.", sector: "Research and AI", readiness: "pilot" },
  { code: "NL", country: "Netherlands", region: "Europe", at: [5.3, 52.1], situation: "Long-running odour nuisance near intensive livestock farms.", use: "Verifiable odour-event records from many nodes around farms.", sector: "Odour nuisance", readiness: "pilot" },
  { code: "DE", country: "Germany", region: "Europe", at: [10.4, 51.2], situation: "Strict indoor-air guidance and a strong maker community.", use: "School and university projects building and studying nodes.", sector: "Education", readiness: "today" },
  { code: "FR", country: "France", region: "Europe", at: [2.3, 46.6], situation: "A perfume industry and wastewater odour complaints.", use: "Research on smell recognition across many cheap devices.", sector: "Research and AI", readiness: "today" },
  { code: "IT", country: "Italy", region: "Europe", at: [12.5, 42.5], situation: "Wine and cheese fermentation in small producers.", use: "Watching fermentation with MQ-3 alcohol sensors.", sector: "Food and farming", readiness: "pilot" },
  { code: "US", country: "United States", region: "Americas", at: [-98, 39], situation: "Western wildfire smoke and refinery-adjacent communities.", use: "Verifiable smoke and odour timelines for residents and researchers.", sector: "Fire and smoke", readiness: "today" },
  { code: "BR", country: "Brazil", region: "Americas", at: [-52, -10], situation: "Amazon fire season and large agricultural storage.", use: "Fire-season smoke maps from community nodes.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "CN", country: "China", region: "East Asia", at: [116.4, 39.9], situation: "Winter heating smog in northern cities and a rich fermented-food culture.", use: "Open smell data from markets and fermentation for training models on many devices.", sector: "Research and AI", readiness: "pilot" },
  { code: "SG", country: "Singapore", region: "Southeast Asia", at: [103.8, 1.35], situation: "A dense city with seasonal haze and strong university research.", use: "University studies comparing many cheap noses side by side.", sector: "Research and AI", readiness: "pilot" },
  { code: "MY", country: "Malaysia", region: "Southeast Asia", at: [101.7, 3.1], situation: "Seasonal haze from peat fires and odour around palm-oil mills.", use: "Haze and mill-odour episode timelines from many towns.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "LK", country: "Sri Lanka", region: "South Asia", at: [80.7, 7.3], situation: "Tea withering and processing in the hills; Colombo's traffic.", use: "Smell signatures of tea processing, from leaf to drying.", sector: "Food and farming", readiness: "pilot" },
  { code: "AU", country: "Australia", region: "Oceania", at: [149.1, -35.3], situation: "Bushfire smoke and planned hazard-reduction burns.", use: "Smoke-arrival timelines for towns near burn areas.", sector: "Fire and smoke", readiness: "today" },
  { code: "GB", country: "United Kingdom", region: "Europe", at: [-1.5, 52.5], situation: "Odour complaints near landfills and sewage works; active citizen science.", use: "Neighbour-run odour logs near landfill and treatment sites, time-stamped on-chain.", sector: "Odour nuisance", readiness: "pilot" },
  { code: "ES", country: "Spain", region: "Europe", at: [-3.7, 40.4], situation: "Olive-oil mills, large pig farms, and summer wildfires.", use: "Odour and smoke event records around farms and fire-prone areas.", sector: "Odour nuisance", readiness: "pilot" },
  { code: "PT", country: "Portugal", region: "Europe", at: [-8.2, 39.6], situation: "Summer forest fires across the centre and north.", use: "Smoke-event timelines from village nodes.", sector: "Fire and smoke", readiness: "pilot" },
  { code: "CA", country: "Canada", region: "Americas", at: [-79.4, 43.7], situation: "Wildfire smoke that drifts across provinces every summer.", use: "Smoke-arrival timelines from community nodes far from official monitors.", sector: "Fire and smoke", readiness: "today" },
  { code: "MX", country: "Mexico", region: "Americas", at: [-99.1, 19.4], situation: "Mexico City's traffic and ozone episodes; spring crop burning.", use: "Neighbourhood maps of air changes across a very large city.", sector: "City air", readiness: "pilot" },
  { code: "CO", country: "Colombia", region: "Americas", at: [-75.6, 4.6], situation: "Coffee grown and processed on small Andean farms.", use: "Smell signatures of coffee fermentation and drying.", sector: "Food and farming", readiness: "pilot" },
  { code: "AR", country: "Argentina", region: "Americas", at: [-64.2, -31.4], situation: "Wine regions, large grain stores, and cattle feedlots.", use: "Watching wine fermentation and stored grain with MQ-3 and MQ-135 nodes.", sector: "Food and farming", readiness: "pilot" },
  { code: "ZA", country: "South Africa", region: "Africa", at: [28.0, -26.2], situation: "Coal power and industry on the Highveld; wine in the Cape.", use: "Community smoke and odour records near industrial areas, verifiable by anyone.", sector: "Odour nuisance", readiness: "pilot" },
  { code: "MA", country: "Morocco", region: "Africa", at: [-5.0, 34.0], situation: "Spice markets, Fez's tanneries, and olive processing.", use: "Open smell data from markets and tanneries for model training.", sector: "Research and AI", readiness: "pilot" },
  { code: "SA", country: "Saudi Arabia", region: "Middle East", at: [46.7, 24.7], situation: "Hot climate and large date stores.", use: "Early signs of spoilage in stored dates and food.", sector: "Food and farming", readiness: "pilot" },
  { code: "AE", country: "United Arab Emirates", region: "Middle East", at: [55.3, 25.2], situation: "Most of the year spent in sealed, air-conditioned buildings.", use: "Indoor-air change logs for offices, homes, and schools.", sector: "Indoor air", readiness: "today" },
];

/** "NP" → 🇳🇵 (systems without flag emoji show the two letters). */
export const flag = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
