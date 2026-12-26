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
  /** Scene, costume and palette for the portrait; the anime art style itself is added by the image provider. */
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
      "warm torchlight and golden sunset, marble columns and the Colosseum behind, Roman tunic and toga, amber and crimson palette",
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
      "soft volumetric light, iridescent futuristic clothing, orbital city and ringed planet through a window behind, teal and violet palette",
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
      "golden-hour window light, modern everyday clothing, city skyline at dusk behind, soft pastel and deep blue palette, slice-of-life mood",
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
      "cold neon rim light, rain, brutalist megacity behind, dark utilitarian clothing, desaturated with red neon accents, cyberpunk mood",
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
  {
    id: "elder-realm",
    name: "The Elder Realm",
    shortName: "Realm",
    tagline: "Crowns, sorcery and the last of the dragons.",
    era: "An age of legend",
    description:
      "A realm of rival crowns, ancient magic and dragons that remember the world before kings. Discover who you became when the old powers woke.",
    worldRules:
      "Original high-fantasy world (no existing franchise, places or characters). Feudal kingdoms, guilds and temples. Magic is real but rare, costly and feared; dragons are few, old and intelligent. Politics and loyalty matter as much as swords. Not gratuitously violent.",
    narrativeStyle: "Epic, mythic and intimate at once. Like a beloved fantasy saga told from inside one life.",
    imageStyle:
      "embroidered cloak, soft magical glow and drifting embers, castle on a cliff and a dragon in the sky behind, emerald and gold palette, epic fantasy mood",
    palette: ["#2f9e6b", "#1a1440"],
    glyph: "✶",
    stats: [
      { key: "renown", label: "Renown", description: "How far your name travels in song and rumour" },
      { key: "magic", label: "Magic", description: "Your command of the old powers, and their hold on you" },
      { key: "fealty", label: "Fealty", description: "Standing with the crown, the lords and your sworn allies" },
      { key: "heart", label: "Heart", description: "The kindness and courage that power hasn't burned away" },
    ],
    mock: {
      years: ["Year 412 of the Ember Crown", "The Third Winter of the Long Night", "Year 88 after the Sundering"],
      locations: ["Highmere", "The Thornwood", "Castle Varrow", "The Ashen Isles", "Silverford"],
      surnames: ["of Highmere", "Ashgrove", "Wyndham", "Blackwater", "Thornvale"],
      occupations: ["Royal spellwright", "Dragon-keeper of the old roost", "Knight of the Ember Order", "Master of the queen's spies", "Wandering healer"],
      positions: ["Sworn to the crown", "Exiled heir of a fallen house", "Guild-trained and ambitious", "Feared and quietly loved"],
      titles: ["The Dragon's Last Friend", "The Spellwright of Highmere", "The Uncrowned Heir", "The Keeper of the Old Flame"],
      mottos: ["Every spell is paid for.", "A crown is only as true as the hand beneath it.", "Even dragons remember kindness."],
      dilemma:
        "The last dragon offers you its power to end the war, but the magic will bind you to it for life. Do you accept, refuse, or bargain for something else?",
    },
  },
  {
    id: "victorian-london",
    name: "Victorian London",
    shortName: "London",
    tagline: "Gaslight, fog and secrets behind every door.",
    era: "1880s",
    description:
      "Inventors, detectives, scandal and steam. Step into the London of the 1880s, where fortunes are made in a night and reputations lost by morning.",
    worldRules:
      "Historically grounded London, 1870–1899. Real places, class divisions, industry, science and social reform. Real public figures may appear only distantly; the character is fictional. No magic or supernatural events. No existing fictional characters.",
    narrativeStyle: "Atmospheric, witty and suspenseful. Like a gaslit literary mystery with a sharp heart.",
    imageStyle:
      "gaslight and fog, dark wool coat and high collar, brass details, foggy London rooftops and a clock tower behind, sepia and teal palette",
    palette: ["#c9a25a", "#1d2d35"],
    glyph: "⚙",
    stats: [
      { key: "standing", label: "Standing", description: "Your place in society, and who will receive you" },
      { key: "wit", label: "Wit", description: "Your cleverness, knowledge and talent for discovery" },
      { key: "fortune", label: "Fortune", description: "Money, property and credit with the banks" },
      { key: "conscience", label: "Conscience", description: "How much you hold to what is right when no one is watching" },
    ],
    mock: {
      years: ["1879", "1884", "1887", "1891", "1896"],
      locations: ["Bloomsbury", "Whitechapel", "Mayfair", "The Royal Docks", "Covent Garden"],
      surnames: ["Ashcombe", "Pemberton", "Holloway", "Fairweather", "Blackwood"],
      occupations: ["Inventor of a new engine", "Private enquiry agent", "Surgeon at a teaching hospital", "Newspaper editor", "Shipping magnate's secret partner"],
      positions: ["Self-made and watched closely", "Old family, little money", "Celebrated in the papers", "Respected and privately in debt"],
      titles: ["The Inventor of Tomorrow", "The Detective of the Docks", "The Lady of Ink and Scandal", "The Engineer of Fog"],
      mottos: ["Every secret has a price, and a buyer.", "Progress waits for no one.", "Truth is a light most prefer to keep dim."],
      dilemma:
        "Your rival's invention would change the world, and you have proof it was stolen from a dead friend. Expose it, take it for yourself, or bury it?",
    },
  },
  {
    id: "age-of-pirates",
    name: "The Age of Pirates",
    shortName: "Pirates",
    tagline: "Salt, gold and freedom on the open sea.",
    era: "1710s",
    description:
      "The Caribbean at the height of the Golden Age of Piracy. Merchants, navies and outlaws fight over the sea — and you have a ship.",
    worldRules:
      "Historically grounded Caribbean and Atlantic, 1700–1730. Real ports, empires, trade and naval politics; real pirates may appear only as distant figures. The character is fictional. No curses, monsters or magic. Danger is real but not gratuitously violent.",
    narrativeStyle: "Swashbuckling, sun-scorched and bittersweet. Freedom, loyalty and the cost of both.",
    imageStyle:
      "weathered captain's coat and tricorn hat, salt spray, a tall sailing ship and Caribbean sunset behind, warm amber and turquoise palette, adventurous mood",
    palette: ["#e0913a", "#0f4c5c"],
    glyph: "⚓",
    stats: [
      { key: "infamy", label: "Infamy", description: "How feared and famous your name is across the sea" },
      { key: "crew", label: "Crew", description: "The loyalty of the people who sail with you" },
      { key: "plunder", label: "Plunder", description: "Gold, cargo and the means to keep sailing" },
      { key: "freedom", label: "Freedom", description: "How far you remain your own master" },
    ],
    mock: {
      years: ["1712", "1716", "1718", "1721", "1724"],
      locations: ["Nassau", "Port Royal", "Tortuga", "Havana", "The Spanish Main"],
      surnames: ["Drayke", "Morrow", "Calloway", "Reyes", "Blackthorne"],
      occupations: ["Captain of the Silver Gull", "Ship's navigator", "Privateer with a royal letter", "Smuggler of rum and secrets", "Quartermaster turned captain"],
      positions: ["Wanted in three empires", "Pardoned and restless", "Elected by the crew", "Respected merchant by day"],
      titles: ["The Captain Without a Flag", "The Navigator of Lost Charts", "The Terror of the Spanish Main", "The Pardoned Rogue"],
      mottos: ["The sea takes no sides.", "A free life is a short life, and worth it.", "Every crew is a kingdom."],
      dilemma:
        "The governor offers a full pardon for you and your crew, but only if you hunt down the captain who once saved your life. Do you take it?",
    },
  },
  {
    id: "feudal-japan",
    name: "Feudal Japan",
    shortName: "Japan",
    tagline: "Honour, duty and the price of both.",
    era: "Edo period, 1600s–1700s",
    description:
      "Castle towns, merchant guilds, tea houses and the code of the samurai. Discover the life you lived in an age of peace built on a blade.",
    worldRules:
      "Historically grounded Edo-period Japan (1603–1800). Real places, the class system (samurai, farmers, artisans, merchants), the shogunate and domain politics. Real historical figures may appear only distantly; the character is fictional. No magic, spirits or ninja fantasy. Respectful of the culture.",
    narrativeStyle: "Restrained, poetic and tense. Quiet scenes heavy with meaning, like classic Japanese cinema.",
    imageStyle:
      "paper lantern light, layered silk kimono, cherry blossoms and a Japanese castle behind, crimson and indigo palette, serene mood",
    palette: ["#d1495b", "#1b1e3d"],
    glyph: "⛩",
    stats: [
      { key: "honour", label: "Honour", description: "Your reputation for integrity and duty" },
      { key: "favour", label: "Favour", description: "Standing with your lord and the powerful" },
      { key: "mastery", label: "Mastery", description: "Skill in your art, craft or blade" },
      { key: "bonds", label: "Bonds", description: "The loyalty of family, friends and those who serve with you" },
    ],
    mock: {
      years: ["1634", "1673", "1702", "1745", "1782"],
      locations: ["Edo", "Kyoto", "Osaka", "Kanazawa", "Nagasaki"],
      surnames: ["Takeda", "Mori", "Hayashi", "Kuroda", "Fujiwara"],
      occupations: ["Retainer to a powerful daimyo", "Master swordsmith", "Rice merchant of Osaka", "Tea master to the court", "Physician trained in Dutch medicine"],
      positions: ["Samurai of modest rank", "Wealthy merchant without status", "Masterless and free", "Trusted adviser to a lord"],
      titles: ["The Blade That Waited", "The Merchant of Osaka", "The Tea Master's Secret", "The Ronin of the Northern Road"],
      mottos: ["The bamboo that bends does not break.", "Duty is heavier than a mountain.", "Patience is a sharper blade."],
      dilemma:
        "Your lord orders you to betray a friend accused of plotting against the shogunate. Obey, warn your friend, or find a third path that risks everything?",
    },
  },
  {
    id: "anime-realm",
    name: "The Anime Realm",
    shortName: "Anime",
    tagline: "Every legend starts with someone ordinary.",
    era: "An anime life",
    description:
      "A hidden ninja clan, an elite magic academy, the cockpit of a giant mecha, a café where strange things happen. Discover which anime life would have been yours.",
    worldRules:
      "An original anime-style world built from classic anime genres, never from any existing series. Choose the ONE life that best fits the person's answers: a chosen hero with a hidden power and a rival; a shadow ninja of a secret clan; a prodigy at an elite magic academy; a mecha pilot in a war among the stars; someone reborn into a fantasy world with a second chance; a spirit hunter protecting a cursed city; the owner of a small-town café full of quiet magic and found family; or a captain of a sky-ship crew among floating islands. Use only invented names, places, schools, clans and techniques. Never use or imitate the characters, names, places, techniques, catchphrases or plots of any real anime, manga or game. Classic anime feelings are welcome: training arcs, rivals who become friends, found family, power that costs something. Not gratuitously violent.",
    narrativeStyle:
      "Like the first arc of a beloved anime series: vivid, heartfelt and full of momentum, with big emotions, a rival, a turning point and a quiet moment that hits hard.",
    imageStyle:
      "dynamic heroic pose, glowing energy aura and drifting cherry blossoms, an outfit that fits their anime role, dramatic sunset sky with floating islands behind, vivid pink, violet and gold palette, iconic anime protagonist mood",
    palette: ["#ff5fa2", "#2b1b6b"],
    glyph: "❀",
    stats: [
      { key: "power", label: "Power", description: "Your strength, and the techniques you've fought to master" },
      { key: "bonds", label: "Bonds", description: "Your friends, your rivals and the family you found" },
      { key: "resolve", label: "Resolve", description: "How far you'll go when everything is on the line" },
      { key: "legend", label: "Legend", description: "The name the world whispers when you walk past" },
    ],
    mock: {
      years: ["The Spring of the Grand Tournament", "Year 7 of the Starfall Era", "The Summer the Gate Opened"],
      locations: ["Sakuragawa Academy", "The Floating Isles of Aster", "Neo-Kyoto, Ward 9", "The Kurogane District", "Tsukishiro, a town by the sea"],
      surnames: ["Amano", "Kurose", "Hoshino", "Shirogane", "Tachibana"],
      occupations: ["First-year student at an elite magic academy", "Test pilot of an experimental mecha", "Spirit hunter of the night patrol", "Shadow of a hidden clan", "Captain of a sky-ship crew", "Owner of a little café where strange things happen"],
      positions: ["Underestimated by everyone", "The rival everyone fears", "Carrying a power they don't understand", "Reborn in a world they don't know"],
      titles: ["The One Who Wasn't Chosen", "The Last Pilot of Squadron Zero", "The Café at the Edge of Magic", "The Shadow Who Kept Her Promise"],
      mottos: ["I'm not done yet.", "Power means nothing without someone to protect.", "Even a small light can cut through the dark."],
      dilemma:
        "Your rival offers to teach you the forbidden technique that could win the final battle, but using it will erase your memories of the people you're fighting for. Do you take it?",
    },
  },
];

export function getUniverse(id: string): Universe | undefined {
  return UNIVERSES.find((u) => u.id === id);
}

export const UNIVERSE_IDS = UNIVERSES.map((u) => u.id) as [string, ...string[]];
