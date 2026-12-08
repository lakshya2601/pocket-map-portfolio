// All map content lives here: three regions, nine stops.
// Privacy rule: private places (home, family home, a neighbourhood) are pinned
// at city/town/area level only. Public places use their real location.

export type Precision = "exact" | "area" | "town" | "city";
export type RegionId = "home" | "himalayas" | "bengaluru";

export interface Stop {
  id: string;
  region: RegionId;
  name: string;
  place: string;
  /** [longitude, latitude] — already coarsened for private places */
  at: readonly [number, number];
  precision: Precision;
  /** When it happened, for captions like "last seen" (free text, e.g. "Oct 2021") */
  when?: string;
  /** One line for the scene caption */
  caption: string;
}

export interface Region {
  id: RegionId;
  name: string;
  state: string;
  /** Where the region pin stands on the full India map */
  anchor: readonly [number, number];
  blurb: string;
}

export const REGIONS: readonly Region[] = [
  {
    id: "home",
    name: "Home",
    state: "Madhya Pradesh",
    anchor: [75.6, 22.65],
    blurb: "Indore, where I work, and Dhar, where I'm from.",
  },
  {
    id: "himalayas",
    name: "Himalayas",
    state: "Himachal Pradesh",
    anchor: [77.25, 32.1],
    blurb: "Three trips up into the mountains.",
  },
  {
    id: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    anchor: [77.6, 12.95],
    blurb: "Streets I've walked in the south.",
  },
];

export const STOPS: readonly Stop[] = [
  {
    id: "home-desk",
    region: "home",
    name: "Home desk",
    place: "Indore",
    at: [75.858, 22.72],
    precision: "city",
    caption: "Laptop, lamp and a mug. Where the work happens.",
  },
  {
    id: "neighbourhood-cafe",
    region: "home",
    name: "neighbourhood café",
    place: "Saket Nagar, Indore",
    at: [75.8974, 22.7258],
    precision: "exact",
    caption: "Last brewed here.",
  },
  {
    id: "dhar",
    region: "home",
    name: "Dhar",
    place: "Dhar, Madhya Pradesh",
    at: [75.3, 22.6],
    precision: "town",
    caption: "My native place, and the family home.",
  },
  {
    id: "mandu",
    region: "home",
    name: "Mandu",
    place: "Mandav, near Dhar",
    at: [75.394, 22.355],
    precision: "exact",
    caption: "Old stone, monsoon green, a short ride from Dhar.",
  },
  {
    id: "manali-shinku-la",
    region: "himalayas",
    name: "Manali and Shinku La",
    place: "Himachal Pradesh",
    // Pin sits on Manali; Shinku La is drawn in the scene
    at: [77.189, 32.243],
    precision: "exact",
    when: "Oct 2021",
    caption: "The road up to Shinku La pass.",
  },
  {
    id: "sar-pass",
    region: "himalayas",
    name: "Sar Pass trek",
    place: "Kasol and Tosh, Parvati valley",
    // Pin sits on Kasol, the trek's base
    at: [77.315, 32.01],
    precision: "exact",
    when: "May 2023",
    caption: "Five days on foot, with Kasol and Tosh.",
  },
  {
    id: "kalga-sunset-cafe",
    region: "himalayas",
    name: "Sunset Cafe",
    place: "Kalga, Parvati valley",
    at: [77.4508, 31.9966],
    precision: "exact",
    when: "Mar 2025",
    caption: "The homestay I loved, and its sunset over the valley.",
  },
  {
    id: "hsr-layout",
    region: "bengaluru",
    name: "HSR Layout",
    place: "Sector 7, Bengaluru",
    at: [77.64, 12.91],
    precision: "area",
    caption: "A neighbourhood I got to know.",
  },
  {
    id: "church-street",
    region: "bengaluru",
    name: "Church Street",
    place: "Central Bengaluru",
    at: [77.6034, 12.9752],
    precision: "exact",
    caption: "Bookshops, cafés and a lot of walking.",
  },
];

export const stopsIn = (region: RegionId) => STOPS.filter((s) => s.region === region);
