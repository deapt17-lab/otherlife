import type { FreeIdentity, PremiumDossier } from "./schemas";

/**
 * The public example dossier shown on /example, so visitors can see exactly
 * what the premium unlock contains before paying. Fictional throughout.
 */

export const EXAMPLE_UNIVERSE_ID = "ancient-rome";

/** What "Daniel" told us in the questionnaire. */
export const EXAMPLE_ANSWERS = {
  firstName: "Daniel",
  interests: ["History", "Power", "Philosophy"],
  personality: ["Strategic", "Ambitious", "Loyal"],
  coreDrive: "Power",
  ambition: "To build something that outlasts me",
  mattersMost: "My younger brother",
  roadNotTaken: "Becoming an architect",
};

export const EXAMPLE_IDENTITY: FreeIdentity = {
  characterName: "Daniel Aurelius",
  characterTitle: "The Architect of Power",
  year: "172 AD",
  location: "Carnuntum, on the Danube frontier",
  occupation: "Imperial engineer and military strategist",
  socialPosition: "Equestrian, risen from the grain docks of Ostia",
  shortBiography:
    "Born to a grain clerk in the harbour town of Ostia, Daniel spent his childhood drawing aqueducts in the dust and asking who decided where they went. A builder took him on as an apprentice; a senator noticed the drawings.\n\nNow, at thirty-six, he designs the fortresses holding Rome's northern border, and his younger brother serves on the walls he built. Then the numbers in the ledgers stop adding up.",
  traits: ["Strategic", "Ambitious", "Loyal", "Patient", "Quietly ruthless"],
  motto: "Build the wall, and you decide who stands inside it.",
  pivotalDecision:
    "Your patron, the man who made you, has been selling the stone meant for the frontier forts. You can expose him, stay silent, or use what you know to take his place. Which do you choose?",
};

export const EXAMPLE_DOSSIER: PremiumDossier = {
  fullBiography: [
    "Daniel Aurelius was born in 136 AD in Ostia, where the grain ships of Egypt fed an empire. His father counted sacks for a living and came home smelling of dust and river water. Daniel was the quiet child who sat on the docks with a stick, drawing arches in the dirt and then rubbing them out to draw better ones. When his mother died, he became the one who raised his brother Lucius, six years younger, and he never stopped feeling responsible for him.",
    "At fourteen he talked his way into the yard of Gaius Varro, a builder of warehouses, who found the boy could calculate a load-bearing span faster than his foremen. Daniel learned stone, timber and lime, and something more useful: that the men who paid for buildings rarely understood them. When the senator Titus Calvus came to inspect a new granary, Daniel corrected the senator's own engineer in front of him. Calvus laughed, and then he hired him.",
    "Under Calvus's patronage, Daniel rose faster than anyone from the docks had any right to. He rebuilt a collapsed bridge on the Via Flaminia in a single season and was granted equestrian rank at twenty-nine. When the Marcomanni crossed the Danube and the emperor himself went north to fight them, Calvus secured Daniel the commission of a lifetime: to design the chain of fortresses that would hold the frontier. Lucius, now a soldier, was posted to the walls his brother drew.",
    "In the winter of 172, Daniel noticed that the walls at Carnuntum were being built thinner than his plans. The quarry ledgers showed stone delivered that had never arrived. Following the numbers, he found Calvus at the end of them, selling the empire's stone to private villas while the frontier was built hollow. Exposing him would end Daniel's career and every protection his brother enjoyed. Staying silent would leave Lucius guarding a wall that might not hold.",
    "Daniel chose a third way. He took the ledgers not to the governor but to Calvus himself, and quietly made the senator an offer: resign the contract to Daniel, repay the stone, and the matter would die between them. Calvus accepted, and never forgave him. The forts were rebuilt properly; when the next assault came, the walls held and Lucius lived. Daniel went on to build roads, harbours and a basilica that would stand for three hundred years. He never again called anyone his patron, and he never quite trusted anyone who called him theirs.",
  ],
  personality:
    "Daniel is a builder in every sense: patient, exacting, always thinking three seasons ahead. He is warm with the few people he lets close and coolly courteous with everyone else, which makes him hard to read and easy to underestimate. He believes structures outlast intentions, so he puts his faith in systems rather than people, and he is privately ashamed of how well that has served him.",
  strengths: ["Sees the weak point in any structure", "Unshakeable patience", "Fierce loyalty to family", "Reads ledgers like others read faces"],
  flaws: ["Trusts systems more than people", "Keeps his own counsel too long", "Mistakes control for safety"],
  motivations: [
    "To build something that will still be standing in a thousand years",
    "To keep his brother safe, whatever it costs",
    "To prove that a clerk's son can shape an empire",
  ],
  relationships: [
    { name: "Lucius Aurelius", role: "Younger brother", description: "A soldier on the walls Daniel designed, and the one person who can still make him laugh. Everything Daniel risks, he risks for Lucius." },
    { name: "Titus Calvus", role: "Patron turned enemy", description: "The senator who lifted Daniel out of the docks, then betrayed the frontier for profit. Their silent bargain bound them together for life." },
    { name: "Gaius Varro", role: "First mentor", description: "A gruff warehouse builder who taught a dock boy that a wall is only as honest as its foundations." },
    { name: "Aemilia Sura", role: "Great love", description: "A shipowner's daughter who argued with him about bridges and never cared about his rank. She was the only person he told the truth about Calvus." },
  ],
  timeline: [
    { age: 8, year: "144 AD", title: "Arches in the dust", description: "On the docks of Ostia, Daniel draws his first aqueduct and decides he will build one someday." },
    { age: 11, year: "147 AD", title: "A brother to raise", description: "After his mother's death, Daniel becomes the one who looks after Lucius." },
    { age: 14, year: "150 AD", title: "The builder's yard", description: "Gaius Varro takes him on as an apprentice after he out-calculates the foremen." },
    { age: 22, year: "158 AD", title: "The senator's eye", description: "Daniel corrects a senator's engineer in public and is hired by Titus Calvus on the spot." },
    { age: 29, year: "165 AD", title: "The bridge in one season", description: "He rebuilds a fallen bridge on the Via Flaminia and is raised to equestrian rank." },
    { age: 36, year: "172 AD", title: "The hollow walls", description: "On the Danube frontier, Daniel discovers his patron has been selling the stone meant for the forts." },
    { age: 37, year: "173 AD", title: "The walls hold", description: "The rebuilt fortresses withstand the spring assault. Lucius comes home." },
    { age: 58, year: "194 AD", title: "The basilica", description: "Daniel completes the building he will be remembered for, and carves his brother's name into its foundation stone." },
  ],
  definingDecisions: [
    { title: "Raising his brother", description: "At eleven, he chose to become a parent to Lucius rather than a child himself.", consequence: "A bond that shaped every risk he would ever take." },
    { title: "Correcting the senator's engineer", description: "He risked humiliating a powerful man to be right in public.", consequence: "Rapid advancement, and a debt to Calvus that would one day come due." },
    { title: "The quiet bargain", description: "Instead of exposing Calvus or staying silent, he used the truth as leverage to take control of the frontier contract.", consequence: "The walls held and his brother lived, but he made an enemy for life and learned how easily power can be taken." },
  ],
  internalConflict:
    "Daniel wanted to build things that outlast him, and he did. But the moment that made his name was not a feat of engineering. It was a negotiation in a cold room, where he discovered he was as good at bending people as he was at shaping stone. He has never been sure whether he saved the frontier or simply learned to play Calvus's game better than Calvus did, and he is afraid of what the answer says about him.",
  lifePhilosophy:
    "Build the wall, and you decide who stands inside it. Build it honestly, and you can sleep at night.",
  philosophicalReflection:
    "Somewhere in the second century, a version of Daniel became the architect he once dreamed of being. He built roads and walls and a basilica, and he paid for them with compromises the present-day Daniel will never have to make. This life is fiction, but the question at its heart is real: what would you have built if you had followed the path you set aside, and what would it have cost you? Perhaps the instinct that drew him to arches is still there in you, in the way you plan, the way you protect the people you love, the way you want something of yours to last. The road not taken is not lost. It is a part of you that is still waiting for its materials.",
  imagePrompt:
    "Cinematic portrait of Daniel Aurelius, a Roman imperial engineer in 172 AD on the Danube frontier, an adult in his thirties, wearing a wool cloak over a tunic with a bronze brooch, holding rolled plans, stone fortress walls and winter sky behind him, golden-hour rim light, oil-painting realism, 85mm, shallow depth of field",
  initialScenario: {
    situation:
      "Carnuntum, winter 172 AD. Snow on the half-built walls. In your hands are the quarry ledgers proving Senator Calvus has been selling the frontier's stone. Your brother's watch begins at dawn.",
    choices: [
      "Take the ledgers to the governor tonight",
      "Burn them and say nothing",
      "Confront Calvus and make him an offer",
      "Warn Lucius first",
    ],
  },
};
