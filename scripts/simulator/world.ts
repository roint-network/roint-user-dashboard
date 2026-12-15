// The simulated world: cities (with local daily rhythms) and what each kind of smell does to
// each MQ sensor. Ratios are multipliers on the sensor's raw reading over its clean-air level.

export type City = { city: string; country: string; countryCode: string; lat: number; lon: number; utcOffset: number; traffic: number; slug: string };

export const CITIES: City[] = [
  { city: "Kathmandu", country: "Nepal", countryCode: "NP", lat: 27.71, lon: 85.32, utcOffset: 5.75, traffic: 1.0, slug: "ktm" },
  { city: "Pokhara", country: "Nepal", countryCode: "NP", lat: 28.21, lon: 83.99, utcOffset: 5.75, traffic: 0.5, slug: "pokhara" },
  { city: "Lalitpur", country: "Nepal", countryCode: "NP", lat: 27.67, lon: 85.32, utcOffset: 5.75, traffic: 0.8, slug: "patan" },
  { city: "Delhi", country: "India", countryCode: "IN", lat: 28.61, lon: 77.21, utcOffset: 5.5, traffic: 1.3, slug: "delhi" },
  { city: "Bengaluru", country: "India", countryCode: "IN", lat: 12.97, lon: 77.59, utcOffset: 5.5, traffic: 1.1, slug: "blr" },
  { city: "Dhaka", country: "Bangladesh", countryCode: "BD", lat: 23.81, lon: 90.41, utcOffset: 6, traffic: 1.2, slug: "dhaka" },
  { city: "Bangkok", country: "Thailand", countryCode: "TH", lat: 13.76, lon: 100.5, utcOffset: 7, traffic: 1.0, slug: "bkk" },
  { city: "Tokyo", country: "Japan", countryCode: "JP", lat: 35.68, lon: 139.69, utcOffset: 9, traffic: 0.6, slug: "tokyo" },
  { city: "Nairobi", country: "Kenya", countryCode: "KE", lat: -1.29, lon: 36.82, utcOffset: 3, traffic: 0.9, slug: "nairobi" },
  { city: "Lagos", country: "Nigeria", countryCode: "NG", lat: 6.52, lon: 3.38, utcOffset: 1, traffic: 1.2, slug: "lagos" },
  { city: "Berlin", country: "Germany", countryCode: "DE", lat: 52.52, lon: 13.4, utcOffset: 1, traffic: 0.5, slug: "berlin" },
  { city: "London", country: "United Kingdom", countryCode: "GB", lat: 51.51, lon: -0.13, utcOffset: 0, traffic: 0.6, slug: "london" },
  { city: "São Paulo", country: "Brazil", countryCode: "BR", lat: -23.55, lon: -46.63, utcOffset: -3, traffic: 1.1, slug: "saopaulo" },
  { city: "Mexico City", country: "Mexico", countryCode: "MX", lat: 19.43, lon: -99.13, utcOffset: -6, traffic: 1.1, slug: "cdmx" },
  { city: "San Francisco", country: "United States", countryCode: "US", lat: 37.77, lon: -122.42, utcOffset: -7, traffic: 0.5, slug: "sf" },
  // The countries on the use-cases page (app/lib/use-cases.ts).
  { city: "Lahore", country: "Pakistan", countryCode: "PK", lat: 31.52, lon: 74.36, utcOffset: 5, traffic: 1.3, slug: "lahore" },
  { city: "Jakarta", country: "Indonesia", countryCode: "ID", lat: -6.21, lon: 106.85, utcOffset: 7, traffic: 1.2, slug: "jakarta" },
  { city: "Hanoi", country: "Vietnam", countryCode: "VN", lat: 21.03, lon: 105.85, utcOffset: 7, traffic: 1.1, slug: "hanoi" },
  { city: "Chiang Mai", country: "Thailand", countryCode: "TH", lat: 18.79, lon: 98.98, utcOffset: 7, traffic: 0.6, slug: "cnx" },
  { city: "Manila", country: "Philippines", countryCode: "PH", lat: 14.6, lon: 120.98, utcOffset: 8, traffic: 1.3, slug: "manila" },
  { city: "Seoul", country: "South Korea", countryCode: "KR", lat: 37.57, lon: 126.98, utcOffset: 9, traffic: 0.9, slug: "seoul" },
  { city: "Accra", country: "Ghana", countryCode: "GH", lat: 5.6, lon: -0.19, utcOffset: 0, traffic: 1.0, slug: "accra" },
  { city: "Addis Ababa", country: "Ethiopia", countryCode: "ET", lat: 9.03, lon: 38.74, utcOffset: 3, traffic: 0.9, slug: "addis" },
  { city: "Cairo", country: "Egypt", countryCode: "EG", lat: 30.04, lon: 31.24, utcOffset: 2, traffic: 1.3, slug: "cairo" },
  { city: "Istanbul", country: "Türkiye", countryCode: "TR", lat: 41.01, lon: 28.98, utcOffset: 3, traffic: 1.1, slug: "istanbul" },
  { city: "Amsterdam", country: "Netherlands", countryCode: "NL", lat: 52.37, lon: 4.9, utcOffset: 1, traffic: 0.5, slug: "ams" },
  { city: "Paris", country: "France", countryCode: "FR", lat: 48.86, lon: 2.35, utcOffset: 1, traffic: 0.7, slug: "paris" },
  { city: "Milan", country: "Italy", countryCode: "IT", lat: 45.46, lon: 9.19, utcOffset: 1, traffic: 0.8, slug: "milan" },
];

/** Smell labels the network uses (app/lib/knn.ts SMELL_LABELS) and their typical sensor response. */
export const EPISODES = [
  { label: "Cooking", weight: 4, minutes: [15, 45], gain: { "MQ-135": [1.4, 2.2], "MQ-3": [1.1, 1.4] }, meals: true },
  { label: "Smoke", weight: 2, minutes: [5, 25], gain: { "MQ-135": [1.8, 3.2], "MQ-3": [1.2, 1.6] }, meals: false },
  { label: "Alcohol / sanitizer", weight: 2, minutes: [4, 12], gain: { "MQ-135": [1.2, 1.5], "MQ-3": [2.0, 3.5] }, meals: false },
  { label: "Cleaning product", weight: 1.5, minutes: [8, 20], gain: { "MQ-135": [1.5, 2.4], "MQ-3": [1.2, 1.7] }, meals: false },
  { label: "Perfume / scent", weight: 1, minutes: [4, 10], gain: { "MQ-135": [1.3, 1.7], "MQ-3": [1.4, 2.0] }, meals: false },
  { label: "Fuel / solvent", weight: 1, minutes: [6, 18], gain: { "MQ-135": [1.6, 2.6], "MQ-3": [1.5, 2.2] }, meals: false },
  { label: "Outdoor / traffic air", weight: 2, minutes: [20, 60], gain: { "MQ-135": [1.35, 1.8], "MQ-3": [1.05, 1.2] }, meals: false },
] as const;

export type EpisodeLabel = (typeof EPISODES)[number]["label"];

/** Names owners type for their own samples (the "Something else" option). */
export const CUSTOM_SAMPLES = ["Rakshi", "Khukri Rum", "Masala chai", "Turmeric", "Incense", "Kimchi", "Durian", "Jackfruit"];
