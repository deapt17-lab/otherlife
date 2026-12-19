/**
 * Universe catalogue. Narrative rules live in code (versioned with prompts);
 * the database only stores operational overrides such as `active`.
 */
export interface Universe {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  era: string;
  description: string;
  worldRules: string;
  narrativeStyle: string;
  imageStyle: string;
  /** Two CSS colours used for the universe's gradient art. */
  palette: [string, string];
  glyph: string;
  /** The four measures an interactive life is tracked by. */
  stats: { key: string; label: string; description: string }[];
  /** Pools used by the mock generator. */
  mock: {
    years: string[];
    locations: string[];
    surnames: string[];
    occupations: string[];
    positions: string[];
    titles: string[];
    mottos: string[];
    dilemma: string;
  };
}

export const UNIVERSES: Universe[] = [
  {
    id: "ancient-rome",
    name: "Ancient Rome",
    shortName: "Rome",
    tagline: "Marble, ambition and the weight of empire.",
    era: "1st–3rd century AD",
    description:
      "Walk the forums of the Eternal City, where senators scheme, legions march and a single word in the right ear can change the fate of an empire.",
    worldRules:
      "Historically grounded Roman Empire (27 BC – 235 AD). Real places, customs, social classes (slaves, freedmen, plebeians, equites, senators). Real emperors may appear only as distant figures; the character is fictional. No magic.",
    narrativeStyle: "Grand, political, sensory. Echoes of Plutarch and prestige historical drama.",
    imageStyle:
      "cinematic oil-painting realism, warm torchlight, marble columns, deep shadows, Roman attire, shallow depth of field, 85mm portrait",
    palette: ["#b8862f", "#5a1f1a"],
    glyph: "Ⅻ",
    stats: [
      { key: "influence", label: "Influence", description: "Standing with senators, patrons and the powerful" },
      { key: "honour", label: "Honour", description: "Reputation for integrity, courage and keeping one's word" },
      { key: "wealth", label: "Wealth", description: "Coin, land and the means to act" },
      { key: "loyalty", label: "Loyalty", description: "How firmly friends, family and followers stand by you" },
    ],
    mock: {
      years: ["79 AD", "117 AD", "161 AD", "172 AD", "193 AD", "212 AD"],
      locations: ["Rome", "Ostia", "Pompeii", "Alexandria", "Londinium", "Carthage"],
      surnames: ["Aurelius", "Varro", "Cassius", "Flavius", "Severus", "Valerius"],
      occupations: [
        "Imperial strategist and political adviser",
        "Architect of public works",
        "Merchant prince of the grain fleet",
        "Advocate in the Basilica Julia",
        "Physician to the Senate",
      ],
      positions: ["Equestrian order", "Rising senatorial family", "Freedman made wealthy", "Client of a powerful patron"],
      titles: ["The Architect of Power", "The Voice Behind the Throne", "The Keeper of Secrets", "The Merchant of Empires"],
      mottos: [
        "Power reveals the one who seeks it.",
        "Rome was built by those who refused to wait.",
        "Every alliance is a debt that comes due.",
      ],
      dilemma:
        "A close ally has been accused of conspiring against the emperor. You hold information that could decide their fate. Do you protect them, reveal the truth, stay silent — or use it to rise?",
    },
  },
  {
    id: "distant-future",
    name: "The Distant Future",
    shortName: "Future",
    tagline: "Earth, 2186. Humanity has outgrown one world.",
    era: "22nd century",
    description:
      "Orbital cities, terraformed deserts and minds linked across the solar system. Discover who you became when the future finally arrived.",
    worldRules:
      "Plausible hard-ish science fiction set 2150–2250. Humanity spans Earth, the Moon, Mars and orbital habitats. Advanced AI, longevity treatments and climate restoration exist but have costs and politics. No aliens, no faster-than-light travel.",
    narrativeStyle: "Awe-struck, humane, quietly philosophical. Think literary science fiction rather than action.",
    imageStyle:
      "cinematic science-fiction portrait, soft volumetric light, iridescent fabrics, orbital habitat window behind, teal and violet palette, 85mm, film grain",
    palette: ["#3aa7c9", "#3b1d79"],
    glyph: "∞",
    stats: [
      { key: "reputation", label: "Reputation", description: "Standing across the colonies and among the crews" },
      { key: "knowledge", label: "Knowledge", description: "Understanding of the technology, the void and its secrets" },
      { key: "resources", label: "Resources", description: "Ships, credits, fuel and the means to act" },
      { key: "humanity", label: "Humanity", description: "How much of your compassion survives the stars" },
    ],
    mock: {
      years: ["2131", "2164", "2186", "2209", "2240"],
      locations: ["Lagrange Station Aurora", "New Kyoto Arcology", "Olympus Terrace, Mars", "Tycho City, Luna", "The Sahara Greenbelt"],
      surnames: ["Okafor-Lind", "Vasquez-Rhee", "Halden", "Mirov", "Sato-Quinn"],
      occupations: [
        "AI ethics architect",
        "Terraforming ecologist",
        "Orbital habitat designer",
        "Memory archivist",
        "Interplanetary diplomat",
      ],
      positions: ["Council-appointed specialist", "Independent founder", "Celebrated public figure", "Quiet expert behind major decisions"],
      titles: ["The Cartographer of Worlds", "The Conscience of the Machine", "The Gardener of Mars", "The Bridge Between Planets"],
      mottos: [
        "The future is a choice made every morning.",
        "Build what your grandchildren will thank you for.",
        "We crossed the void to find out who we were.",
      ],
      dilemma:
        "The governing AI offers you a seat on the council that decides which colonies receive water this decade. Accepting means losing your independence. Do you take it?",
    },
  },
  {
    id: "parallel-present",
    name: "A Parallel Present",
    shortName: "Parallel",
    tagline: "Same world. Different choices. Another you.",
    era: "Today, elsewhere",
    description:
      "The life you would be living right now if a single decision had gone the other way — another city, another career, another version of you.",
    worldRules:
      "The present-day real world. The character is the same age as the user but made different choices at key moments (a different city, a passion pursued, a risk taken). Grounded and realistic. Must not reference real private individuals.",
    narrativeStyle: "Intimate, bittersweet, literary realism. Like a quietly devastating indie film.",
    imageStyle:
      "cinematic contemporary portrait, natural window light, 35mm film look, muted tones, shallow depth of field, editorial photography",
    palette: ["#c98a6b", "#1f3a5a"],
    glyph: "⟷",
    stats: [
      { key: "fulfilment", label: "Fulfilment", description: "How true this life feels to who you are" },
      { key: "recognition", label: "Recognition", description: "How widely your work is known and admired" },
      { key: "security", label: "Security", description: "Money, stability and a roof that stays put" },
      { key: "connection", label: "Connection", description: "The depth of your relationships" },
    ],
    mock: {
      years: ["Present day"],
      locations: ["Lisbon", "Kyoto", "Buenos Aires", "Reykjavík", "Cape Town", "Montréal", "Marseille"],
      surnames: ["Hart", "Moreau", "Lindqvist", "Ferreira", "Okoye", "Calloway"],
      occupations: [
        "Independent film-maker",
        "Owner of a small seaside restaurant",
        "Touring musician",
        "Wildlife photographer",
        "Founder of a design studio",
      ],
      positions: ["Respected in a small, passionate community", "Locally famous", "Quietly successful", "Still chasing the breakthrough"],
      titles: ["The One Who Took the Leap", "The Road Not Taken", "The Life Unrehearsed", "The Other Door"],
      mottos: [
        "I would rather regret what I did than what I didn't.",
        "Home is the place you finally choose.",
        "Every road was the right road eventually.",
      ],
      dilemma:
        "An offer arrives that would bring you back to the city — and the life — you left behind. The other you is waiting to hear your answer.",
    },
  },
  {
    id: "dystopia",
    name: "The Algorithm State",
    shortName: "Dystopia",
    tagline: "Every choice is scored. Every score is watched.",
    era: "An unnamed near future",
    description:
      "A civilisation governed by an all-seeing algorithm, where individuality is a risk and memories can be bought. Who did you become to survive — or to resist?",
    worldRules:
      "Fictional near-future society run by 'The Index', an algorithm that scores every citizen. Memories can be traded, dissent is quietly erased, a resistance exists. Tense and morally grey but not gratuitously violent.",
    narrativeStyle: "Tense, noir, morally complex. Orwell meets modern prestige television.",
    imageStyle:
      "cinematic dystopian portrait, cold neon rim light, rain, brutalist architecture, desaturated with red accents, anamorphic lens, film grain",
    palette: ["#c2233c", "#141a2a"],
    glyph: "◎",
    stats: [
      { key: "index", label: "Index score", description: "Your standing with the system that rates everyone" },
      { key: "defiance", label: "Defiance", description: "How much of yourself you refuse to surrender" },
      { key: "trust", label: "Trust", description: "Whether the people around you will risk anything for you" },
      { key: "safety", label: "Safety", description: "How close the watchers are to your door" },
    ],
    mock: {
      years: ["Year 41 of the Index", "Cycle 2079", "The 9th Quiet Year"],
      locations: ["Sector 7, The Grid", "The Lower Arcades", "Meridian Tower", "The Archive Quarter"],
      surnames: ["Kade", "Voss", "Arden", "Thorne", "Rook"],
      occupations: [
        "Memory broker",
        "Index auditor",
        "Underground archivist",
        "Compliance officer with a secret",
        "Signal engineer for the resistance",
      ],
      positions: ["Score: 812 — trusted citizen", "Score: 403 — under review", "Officially erased", "High-ranking and quietly doubting"],
      titles: ["The Ghost in the Index", "The Last Honest Auditor", "The Keeper of Forbidden Memories", "The Spark in the Grid"],
      mottos: [
        "They can score my choices, not my reasons.",
        "A remembered truth is the last free thing.",
        "Silence is also a decision.",
      ],
      dilemma:
        "You are offered a perfect score — and a life of safety — in exchange for the memory of the person you love most. Do you sell it?",
    },
  },
];

export function getUniverse(id: string): Universe | undefined {
  return UNIVERSES.find((u) => u.id === id);
}

export const UNIVERSE_IDS = UNIVERSES.map((u) => u.id) as [string, ...string[]];
