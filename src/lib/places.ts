import type { Place } from "./geo";

// Built-in places for instant search with no network: villages, mandals and towns of north Telangana,
// big Indian cities and major world cities. Positions come from OpenStreetMap. [name, label, lat, lng]
const ROWS: [string, string, number, number][] = [
  ["Thallakothapet", "Thallakothapet, Jagtial, Telangana, India", 18.82685, 79.2427],
  ["Velgatur", "Velgatur, Jagtial, Telangana, India", 18.80763, 79.21408],
  ["Jagtial", "Jagtial, Telangana, India", 18.82136, 78.91507],
  ["Dharmapuri", "Dharmapuri, Jagtial, Telangana, India", 18.94928, 79.09547],
  ["Korutla", "Korutla, Jagtial, Telangana, India", 18.82574, 78.71157],
  ["Metpally", "Metpally, Jagtial, Telangana, India", 18.84754, 78.6336],
  ["Gollapalli", "Gollapalli, Jagtial, Telangana, India", 18.79117, 79.05794],
  ["Dharmaram", "Dharmaram, Peddapalli, Telangana, India", 18.73411, 79.19134],
  ["Mancherial", "Mancherial, Telangana, India", 18.8792, 79.44909],
  ["Luxettipet", "Luxettipet, Mancherial, Telangana, India", 18.91923, 79.23281],
  ["Chennur", "Chennur, Mancherial, Telangana, India", 18.84921, 79.7645],
  ["Huzurabad", "Huzurabad, Karimnagar, Telangana, India", 18.20185, 79.3957],
  ["Peddapalli", "Peddapalli, Telangana, India", 18.62065, 79.49502],
];

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Instant matches from the built-in list: names that start with the text first, then names and regions that contain it. */
export function searchLocalPlaces(text: string, limit = 6): Place[] {
  const term = plain(text);
  if (term.length < 2) return [];
  const starts: Place[] = [];
  const contains: Place[] = [];
  for (const [name, label, lat, lng] of ROWS) {
    const place = { label, lat, lng };
    if (plain(name).startsWith(term)) starts.push(place);
    else if (plain(label).includes(term)) contains.push(place);
  }
  return [...starts, ...contains].slice(0, limit);
}
