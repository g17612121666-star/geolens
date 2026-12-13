/**
 * The Rocks and minerals page (/rocks): common minerals with the properties a student tests in
 * class, and common rocks of the three families. Property values follow the Mindat and USGS
 * mineral records and standard introductory geology texts; ranges are given where a mineral
 * varies. Text a reader sees is translated in src/lib/es/rocks.json, keyed by id; numbers, codes
 * and photo ids stay here.
 */

export type MineralGroup =
  "silicate" | "carbonate" | "halide" | "sulfate" | "sulfide" | "oxide" | "phosphate" | "native";

/** Streak color, in the groups a mineral key uses. */
export type Streak = "white" | "dark" | "red-brown" | "yellow";

/** Properties a classroom test can show, beyond hardness, luster, streak and cleavage. */
export type Special =
  "fizzes" | "magnetic" | "salty" | "soapy" | "heavy" | "glows" | "sheets" | "marks";

export type Mineral = {
  id: string;
  name: string;
  formula: string;
  group: MineralGroup;
  /** Mohs hardness, lowest and highest. */
  hardness: [number, number];
  /** Specific gravity (density compared with water), lowest and highest. */
  density: [number, number];
  metallic: boolean;
  luster: string;
  streak: Streak;
  streakText: string;
  /** Directions of cleavage; 0 means the mineral fractures instead. */
  cleavage: number;
  cleavageText: string;
  color: string;
  crystals: string;
  special: Special[];
  /** How to tell it from the minerals it is most often mistaken for. */
  tellApart: string;
  uses: string;
  /** A US place to see it first, where there is a well-known one. */
  where: string;
  /** Its place on the Mohs scale, for the ten reference minerals. */
  mohs?: number;
  /** One of the minerals that make up most common rocks. */
  rockForming?: boolean;
  /** A verified photo id (scripts/verified-photo-sources.json), and what that photo shows. */
  photo?: string;
  photoNote?: string;
};

export const MINERAL_GROUPS: Record<MineralGroup, { name: string; note: string }> = {
  silicate: {
    name: "Silicates",
    note: "Built from silicon and oxygen; about 90% of Earth's crust.",
  },
  carbonate: { name: "Carbonates", note: "Contain carbonate (CO₃); most fizz in dilute acid." },
  halide: { name: "Halides", note: "Contain chlorine or fluorine; many form as water evaporates." },
  sulfate: { name: "Sulfates", note: "Contain sulfate (SO₄); often left by evaporating water." },
  sulfide: { name: "Sulfides", note: "Metals joined to sulfur; the main ores of many metals." },
  oxide: { name: "Oxides", note: "Metals joined to oxygen, including the main iron ores." },
  phosphate: { name: "Phosphates", note: "Contain phosphate (PO₄); a source of fertilizer." },
  native: { name: "Native elements", note: "A single element on its own, such as gold or carbon." },
};

export const MINERALS: Mineral[] = [
  {
    id: "quartz",
    name: "Quartz",
    formula: "SiO₂",
    group: "silicate",
    hardness: [7, 7],
    density: [2.65, 2.65],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White (harder than the streak plate, so it leaves none)",
    cleavage: 0,
    cleavageText: "None: breaks with curved, shell-like (conchoidal) fracture",
    color: "Colorless or white; also pink (rose quartz), purple (amethyst) and smoky gray",
    crystals: "Six-sided columns ending in a point",
    special: [],
    tellApart:
      "Scratches glass and has no cleavage. Calcite looks similar but is much softer, fizzes in acid and breaks into rhombs.",
    uses: "Glass, sand for concrete, and the timing crystals in clocks, phones and computers",
    where: "Arkansas, around Hot Springs and Mount Ida, where quartz crystal is the state mineral",
    mohs: 7,
    rockForming: true,
    photo: "specimen-quartz",
    photoNote: "Six-sided quartz crystals from Sonora, Mexico, in the Smithsonian collection.",
  },
  {
    id: "orthoclase",
    name: "Potassium feldspar (orthoclase)",
    formula: "KAlSi₃O₈",
    group: "silicate",
    hardness: [6, 6.5],
    density: [2.55, 2.63],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 2,
    cleavageText: "Two directions at right angles, giving blocky, step-like broken faces",
    color: "Pink, salmon, cream or white",
    crystals: "Stubby blocks; often the pink grains in granite",
    special: [],
    tellApart:
      "Blocky cleavage tells it from quartz. Unlike plagioclase it has no fine parallel lines (striations) on its cleavage faces.",
    uses: "Ceramics, porcelain and glass",
    where: "Pegmatites of the Black Hills, South Dakota, where feldspar was once mined",
    mohs: 6,
    rockForming: true,
    photo: "specimen-orthoclase",
    photoNote: "White and pink potassium feldspar; the stepped faces are its blocky cleavage.",
  },
  {
    id: "plagioclase",
    name: "Plagioclase feldspar",
    formula: "NaAlSi₃O₈–CaAl₂Si₂O₈",
    group: "silicate",
    hardness: [6, 6.5],
    density: [2.62, 2.76],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 2,
    cleavageText: "Two directions at nearly right angles",
    color: "White to gray; some shimmer blue (labradorite)",
    crystals: "Flat tablets and lath-shaped grains",
    special: [],
    tellApart:
      "Look on a cleavage face for fine, perfectly straight parallel lines (striations): they are plagioclase's fingerprint.",
    uses: "Ceramics and, as labradorite, polished building stone",
    where: "The gabbro of the Duluth Complex, Minnesota, and almost every basalt",
    rockForming: true,
    photo: "specimen-plagioclase",
    photoNote: "Gray labradorite plagioclase from Nain, Labrador, Canada.",
  },
  {
    id: "muscovite",
    name: "Muscovite mica",
    formula: "KAl₂(AlSi₃O₁₀)(OH)₂",
    group: "silicate",
    hardness: [2, 2.5],
    density: [2.77, 2.88],
    metallic: false,
    luster: "Pearly to glassy",
    streak: "white",
    streakText: "White",
    cleavage: 1,
    cleavageText: "One perfect direction: peels into thin, clear, flexible sheets",
    color: "Colorless, silvery or pale brown",
    crystals: "Flat six-sided books of sheets",
    special: ["sheets"],
    tellApart:
      "Its thin sheets bend and spring back. Biotite peels the same way but is black or dark brown.",
    uses: "Electrical insulation and the shimmer in paint and cosmetics",
    where: "Pegmatites in the Spruce Pine district of North Carolina",
    rockForming: true,
    photo: "specimen-muscovite",
    photoNote: "A see-through sheet of muscovite peeled along its one perfect cleavage.",
  },
  {
    id: "biotite",
    name: "Biotite mica",
    formula: "K(Mg,Fe)₃(AlSi₃O₁₀)(OH)₂",
    group: "silicate",
    hardness: [2.5, 3],
    density: [2.7, 3.3],
    metallic: false,
    luster: "Pearly to glassy",
    streak: "white",
    streakText: "White to gray",
    cleavage: 1,
    cleavageText: "One perfect direction: peels into thin, flexible sheets",
    color: "Black or dark brown",
    crystals: "Flat six-sided books of sheets",
    special: ["sheets"],
    tellApart: "Peels into sheets, unlike hornblende, the other common black mineral in granite.",
    uses: "Little used; geologists date rocks from the potassium and argon in it",
    where: "The black flecks in most granite and in schist",
    rockForming: true,
    photo: "specimen-biotite",
    photoNote: "A dark sheet of biotite; its thin edges glow amber in the light.",
  },
  {
    id: "hornblende",
    name: "Hornblende (amphibole)",
    formula: "Ca₂(Mg,Fe,Al)₅(Al,Si)₈O₂₂(OH)₂",
    group: "silicate",
    hardness: [5, 6],
    density: [3.0, 3.4],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "Pale gray to greenish white",
    cleavage: 2,
    cleavageText: "Two directions meeting at about 56° and 124°, not right angles",
    color: "Black or very dark green",
    crystals: "Long, narrow columns",
    special: [],
    tellApart:
      "Its two cleavages meet at about 56° and 124°. Augite's meet at nearly 90°, and augite crystals are stubbier.",
    uses: "Little used on its own; a main mineral of the dark rock amphibolite",
    where: "The dark grains in diorite and in many andesites of the Cascade volcanoes",
    rockForming: true,
    photo: "specimen-hornblende",
    photoNote: "Stubby black hornblende crystals.",
  },
  {
    id: "augite",
    name: "Augite (pyroxene)",
    formula: "(Ca,Na)(Mg,Fe,Al)(Si,Al)₂O₆",
    group: "silicate",
    hardness: [5.5, 6],
    density: [3.2, 3.6],
    metallic: false,
    luster: "Glassy to dull",
    streak: "white",
    streakText: "Pale greenish gray",
    cleavage: 2,
    cleavageText: "Two directions at nearly right angles (about 87° and 93°)",
    color: "Dark green to black",
    crystals: "Short, stubby eight-sided columns",
    special: [],
    tellApart:
      "Cleavages at nearly 90° and stubby crystals tell it from hornblende, whose cleavages meet at about 56° and 124°.",
    uses: "Little used; a main mineral of basalt and gabbro",
    where: "The basalt of Hawaiʻi and the Columbia River lava plateau in Washington and Oregon",
    rockForming: true,
    photo: "specimen-augite",
    photoNote: "A stubby augite crystal with a reddish-brown coating.",
  },
  {
    id: "olivine",
    name: "Olivine",
    formula: "(Mg,Fe)₂SiO₄",
    group: "silicate",
    hardness: [6.5, 7],
    density: [3.2, 4.4],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 0,
    cleavageText: "None: conchoidal fracture",
    color: "Olive to bottle green",
    crystals: "Usually sugary grains; gem crystals are called peridot",
    special: [],
    tellApart:
      "Green, glassy grains with no cleavage, found in dark rocks like basalt and peridotite.",
    uses: "Gemstone (peridot) and sand for casting molds",
    where: "Peridot Mesa on the San Carlos Apache Reservation, Arizona",
    rockForming: true,
    photo: "mantle-xenolith",
    photoNote: "Green grains of olivine in a chunk of mantle peridotite, Peridot Mesa, Arizona.",
  },
  {
    id: "garnet",
    name: "Garnet (almandine)",
    formula: "Fe₃Al₂(SiO₄)₃",
    group: "silicate",
    hardness: [6.5, 7.5],
    density: [3.9, 4.3],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 0,
    cleavageText: "None: uneven to conchoidal fracture",
    color: "Deep red to reddish brown",
    crystals: "Ball-like crystals with 12 diamond-shaped faces",
    special: [],
    tellApart: "Round, many-faced red crystals that scratch glass, usually sitting in schist.",
    uses: "Sandpaper, waterjet cutting and gemstones",
    where: "Gore Mountain in the Adirondacks; garnet is the state gem of New York",
    photo: "specimen-garnet",
    photoNote: "A 12-sided almandine garnet crystal from Madison County, North Carolina, with a weathered coating.",
  },
  {
    id: "talc",
    name: "Talc",
    formula: "Mg₃Si₄O₁₀(OH)₂",
    group: "silicate",
    hardness: [1, 1],
    density: [2.7, 2.8],
    metallic: false,
    luster: "Pearly to greasy",
    streak: "white",
    streakText: "White",
    cleavage: 1,
    cleavageText: "One perfect direction, in flakes that do not spring back",
    color: "White, pale green or gray",
    crystals: "Usually soft, flaky or compact masses",
    special: ["soapy"],
    tellApart: "So soft a fingernail scratches it easily, and it feels soapy.",
    uses: "Ceramics, paint, paper and powders",
    where: "Mines in southwestern Montana and Vermont",
    mohs: 1,
    photo: "specimen-talc",
    photoNote: "Soapstone from Oregon, a rock made mostly of talc.",
  },
  {
    id: "calcite",
    name: "Calcite",
    formula: "CaCO₃",
    group: "carbonate",
    hardness: [3, 3],
    density: [2.71, 2.71],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 3,
    cleavageText: "Three directions not at right angles: breaks into slanted boxes (rhombs)",
    color: "Colorless or white; also yellow, orange or pale blue",
    crystals: "Rhombs, or pointed 'dogtooth' crystals",
    special: ["fizzes"],
    tellApart:
      "Fizzes in cold dilute acid and breaks into rhombs. Clear pieces show a double image of print seen through them.",
    uses: "Cement, lime for farms, chalk, and antacid tablets",
    where: "Mammoth Cave, Kentucky, where it forms flowstone such as Frozen Niagara",
    mohs: 3,
    rockForming: true,
    photo: "white-scar-straws",
    photoNote: "Thin straw stalactites of calcite in White Scar Cave, England.",
  },
  {
    id: "halite",
    name: "Halite (rock salt)",
    formula: "NaCl",
    group: "halide",
    hardness: [2, 2.5],
    density: [2.17, 2.17],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 3,
    cleavageText: "Three directions at right angles: breaks into cubes",
    color: "Colorless or white; sometimes pink or blue",
    crystals: "Cubes, sometimes with hollow, stepped faces",
    special: ["salty"],
    tellApart:
      "Cubic cleavage and soft. Geologists know it by its salty taste, but never taste specimens in class.",
    uses: "Table salt, road salt in winter and making chemicals",
    where:
      "The salt mine more than 300 meters beneath Detroit, Michigan, and Louisiana's salt domes",
    photo: "specimen-halite",
    photoNote: "Clear halite that broke into cubes along its three cleavages.",
  },
  {
    id: "gypsum",
    name: "Gypsum",
    formula: "CaSO₄·2H₂O",
    group: "sulfate",
    hardness: [2, 2],
    density: [2.3, 2.3],
    metallic: false,
    luster: "Glassy, pearly or silky",
    streak: "white",
    streakText: "White",
    cleavage: 1,
    cleavageText: "One perfect direction: splits into thin, slightly bendable plates",
    color: "Colorless (selenite), white or pale gray",
    crystals: "Flat plates, fibers (satin spar) or sand-sized grains",
    special: [],
    tellApart: "A fingernail scratches it, and it does not fizz in acid as calcite does.",
    uses: "Drywall, plaster of Paris and fertilizer",
    where: "White Sands National Park, New Mexico, whose dunes are gypsum sand",
    mohs: 2,
    photo: "specimen-gypsum",
    photoNote: "A clear selenite crystal from Willow Creek, Alberta.",
  },
  {
    id: "fluorite",
    name: "Fluorite",
    formula: "CaF₂",
    group: "halide",
    hardness: [4, 4],
    density: [3.18, 3.18],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 4,
    cleavageText: "Four directions: breaks into eight-sided shapes (octahedrons)",
    color: "Purple, green, yellow, blue or colorless, often in bands",
    crystals: "Cubes, often grown into one another",
    special: ["glows"],
    tellApart:
      "Cubic crystals like halite, but harder, not salty, and it splits into octahedrons. Many pieces glow under ultraviolet light.",
    uses: "Steelmaking, aluminum production and the fluoride in toothpaste",
    where: "Southern Illinois, where fluorite is the state mineral",
    mohs: 4,
    photo: "specimen-fluorite",
    photoNote: "A green fluorite crystal from New Hampshire in the Smithsonian collection.",
  },
  {
    id: "apatite",
    name: "Apatite",
    formula: "Ca₅(PO₄)₃(F,Cl,OH)",
    group: "phosphate",
    hardness: [5, 5],
    density: [3.1, 3.2],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White",
    cleavage: 0,
    cleavageText: "Poor: mostly uneven to conchoidal fracture",
    color: "Green, blue-green, brown or yellow",
    crystals: "Six-sided columns with flat ends",
    special: [],
    tellApart:
      "Six-sided like quartz but softer: a steel knife scratches it. The name comes from a Greek word for 'deceive', because it is so often mistaken for other minerals.",
    uses: "Phosphate fertilizer; your teeth and bones are built from a form of apatite",
    where: "The phosphate rock of central Florida",
    mohs: 5,
    photo: "specimen-apatite",
    photoNote: "A large brown apatite crystal in a university geology museum in Ohio.",
  },
  {
    id: "topaz",
    name: "Topaz",
    formula: "Al₂SiO₄(F,OH)₂",
    group: "silicate",
    hardness: [8, 8],
    density: [3.4, 3.6],
    metallic: false,
    luster: "Glassy",
    streak: "white",
    streakText: "White (harder than the streak plate, so it leaves none)",
    cleavage: 1,
    cleavageText: "One perfect direction, across the crystal",
    color: "Colorless, pale blue, golden brown or pink",
    crystals: "Columns with lengthwise grooves",
    special: [],
    tellApart: "Harder than quartz, and it has one perfect cleavage, which quartz lacks.",
    uses: "Gemstone",
    where: "Topaz Mountain, Utah; topaz is Utah's state gem",
    mohs: 8,
    photo: "specimen-topaz",
    photoNote: "Pale yellow topaz crystals from Brazil; the dark green needles are tourmaline.",
  },
  {
    id: "corundum",
    name: "Corundum (ruby and sapphire)",
    formula: "Al₂O₃",
    group: "oxide",
    hardness: [9, 9],
    density: [3.95, 4.1],
    metallic: false,
    luster: "Glassy to diamond-like",
    streak: "white",
    streakText: "White (harder than the streak plate)",
    cleavage: 0,
    cleavageText: "None, though it may split along flat partings",
    color: "Gray or brown; red as ruby and blue or other colors as sapphire",
    crystals: "Six-sided barrels and flat plates",
    special: [],
    tellApart: "Only diamond is harder. It is also heavy for a nonmetallic mineral.",
    uses: "Gemstones, and abrasives such as emery boards",
    where: "Yogo Gulch and other sapphire deposits in Montana",
    mohs: 9,
    photo: "specimen-corundum",
    photoNote: "A rough, barrel-shaped corundum crystal from Pennsylvania.",
  },
  {
    id: "diamond",
    name: "Diamond",
    formula: "C",
    group: "native",
    hardness: [10, 10],
    density: [3.52, 3.52],
    metallic: false,
    luster: "Brilliant (adamantine)",
    streak: "white",
    streakText: "None: too hard to leave a streak",
    cleavage: 4,
    cleavageText: "Four directions (octahedral), which gem cutters use",
    color: "Colorless, pale yellow or brown",
    crystals: "Eight-sided crystals (octahedrons) with rounded edges",
    special: [],
    tellApart:
      "Nothing natural scratches it. It is the same element, carbon, as graphite, with the atoms packed much more tightly.",
    uses: "Cutting, drilling and polishing tools, and gemstones",
    where: "Crater of Diamonds State Park, Arkansas, where visitors may keep what they find",
    mohs: 10,
    photo: "specimen-diamond",
    photoNote: "An uncut, eight-sided diamond crystal from South Africa.",
  },
  {
    id: "graphite",
    name: "Graphite",
    formula: "C",
    group: "native",
    hardness: [1, 2],
    density: [2.1, 2.3],
    metallic: true,
    luster: "Metallic to dull",
    streak: "dark",
    streakText: "Black to dark gray",
    cleavage: 1,
    cleavageText: "One perfect direction, in slippery flakes",
    color: "Dark gray to black",
    crystals: "Flat flakes and scaly masses",
    special: ["soapy", "marks"],
    tellApart:
      "Soft, greasy and leaves gray marks on paper, unlike its chemical twin, diamond, the hardest mineral.",
    uses: "Pencil 'lead', lithium-ion battery electrodes and lubricants",
    where:
      "Historic mines near Ticonderoga, in New York's Adirondacks, gave a pencil brand its name",
    photo: "specimen-graphite",
    photoNote: "Flaky, metallic graphite from Sri Lanka.",
  },
  {
    id: "pyrite",
    name: "Pyrite (fool's gold)",
    formula: "FeS₂",
    group: "sulfide",
    hardness: [6, 6.5],
    density: [4.95, 5.1],
    metallic: true,
    luster: "Metallic",
    streak: "dark",
    streakText: "Greenish black",
    cleavage: 0,
    cleavageText: "None: uneven fracture",
    color: "Pale brass yellow",
    crystals: "Cubes with fine grooves, and twelve-sided crystals",
    special: ["heavy"],
    tellApart:
      "Brassy like gold, but much harder, brittle, and its streak is greenish black, not gold.",
    uses: "Once a source of sulfur for sulfuric acid",
    where: "Coal-bearing rocks of Illinois and Ohio, often as cubes in shale",
    photo: "specimen-pyrite",
    photoNote: "Grooved, brassy pyrite cubes from the Huanzala Mine, Peru.",
  },
  {
    id: "gold",
    name: "Gold",
    formula: "Au",
    group: "native",
    hardness: [2.5, 3],
    density: [15.5, 19.3],
    metallic: true,
    luster: "Metallic",
    streak: "yellow",
    streakText: "Golden yellow",
    cleavage: 0,
    cleavageText: "None: it bends and flattens instead of breaking",
    color: "Gold yellow",
    crystals: "Flakes, grains, wires and nuggets",
    special: ["heavy"],
    tellApart:
      "Soft and bendable, with a gold streak and great weight. Pyrite is hard and brittle with a dark streak.",
    uses: "Jewelry, money, and electronics that need contacts that never corrode",
    where: "California's Mother Lode, where the 1848 discovery began the Gold Rush",
    photo: "specimen-gold",
    photoNote: "Crystallized gold from the Mockingbird Mine, Mariposa County, in California's Mother Lode.",
  },
  {
    id: "galena",
    name: "Galena",
    formula: "PbS",
    group: "sulfide",
    hardness: [2.5, 2.75],
    density: [7.4, 7.6],
    metallic: true,
    luster: "Metallic",
    streak: "dark",
    streakText: "Lead gray",
    cleavage: 3,
    cleavageText: "Three directions at right angles: breaks into cubes",
    color: "Lead gray, silvery when fresh",
    crystals: "Cubes",
    special: ["heavy"],
    tellApart:
      "Silvery cubes that feel surprisingly heavy, and soft enough to scratch with a coin.",
    uses: "The main ore of lead, used in car batteries",
    where: "Missouri's Lead Belt; galena is the state mineral of Missouri and Wisconsin",
    photo: "specimen-galena",
    photoNote: "Galena cubes, with a little yellow calcite, from Missouri in the Smithsonian collection.",
  },
  {
    id: "hematite",
    name: "Hematite",
    formula: "Fe₂O₃",
    group: "oxide",
    hardness: [5.5, 6.5],
    density: [4.9, 5.3],
    metallic: true,
    luster: "Metallic to earthy",
    streak: "red-brown",
    streakText: "Reddish brown",
    cleavage: 0,
    cleavageText: "None: uneven fracture",
    color: "Silver gray, black or rusty red",
    crystals: "Plates, rounded kidney shapes, or earthy red masses",
    special: ["heavy"],
    tellApart:
      "Whatever its color, it leaves a reddish-brown streak. Magnetite looks alike but streaks black and attracts a magnet.",
    uses: "A main ore of iron for steel, and red pigment",
    where: "The iron ranges of Minnesota and Michigan; hematite is Alabama's state mineral",
    photo: "specimen-hematite",
    photoNote: "Shiny hematite crystals from South Africa in the Smithsonian collection; they still leave a reddish brown streak.",
  },
  {
    id: "magnetite",
    name: "Magnetite",
    formula: "Fe₃O₄",
    group: "oxide",
    hardness: [5.5, 6.5],
    density: [5.1, 5.2],
    metallic: true,
    luster: "Metallic",
    streak: "dark",
    streakText: "Black",
    cleavage: 0,
    cleavageText: "None: uneven fracture",
    color: "Black",
    crystals: "Eight-sided crystals (octahedrons) or grains",
    special: ["magnetic", "heavy"],
    tellApart: "Strongly attracts a magnet; no other common mineral does.",
    uses: "A main ore of iron; the taconite mined in Minnesota is rich in it",
    where: "The Mesabi Range, Minnesota, the largest source of US iron ore",
    photo: "smithsonian-magnetite",
    photoNote: "Magnetite crystals from Switzerland in the Smithsonian collection.",
  },
];

/** Everyday objects for the scratch test, with their approximate Mohs hardness. */
export const SCRATCH_TOOLS: { name: string; hardness: number }[] = [
  { name: "Fingernail", hardness: 2.5 },
  { name: "Copper penny (made before 1982)", hardness: 3.5 },
  { name: "Steel nail or knife", hardness: 5.5 },
  { name: "Glass plate", hardness: 5.5 },
  { name: "Streak plate (unglazed porcelain)", hardness: 6.5 },
];

/** The ten minerals of the Mohs scale, softest first. */
export const MOHS_SCALE = MINERALS.filter((m) => m.mohs !== undefined).sort(
  (a, b) => (a.mohs ?? 0) - (b.mohs ?? 0),
);

export type HardnessBand = "soft" | "medium" | "hard";

/** Which classroom hardness bands a mineral falls in; one whose range spans a limit is in both. */
export function hardnessBands(m: Pick<Mineral, "hardness">): HardnessBand[] {
  const [lo, hi] = m.hardness;
  const bands: HardnessBand[] = [];
  if (lo < 2.5) bands.push("soft");
  if (lo <= 5.5 && hi >= 2.5) bands.push("medium");
  if (hi > 5.5) bands.push("hard");
  return bands;
}

export type MineralFilter = {
  metallic?: boolean;
  hardness?: HardnessBand;
  streak?: Streak;
  cleavage?: boolean;
  special?: Special;
};

/** The minerals that fit every test result given so far. */
export function identify(filter: MineralFilter, minerals: Mineral[] = MINERALS): Mineral[] {
  return minerals.filter(
    (m) =>
      (filter.metallic === undefined || m.metallic === filter.metallic) &&
      (filter.hardness === undefined || hardnessBands(m).includes(filter.hardness)) &&
      (filter.streak === undefined || m.streak === filter.streak) &&
      (filter.cleavage === undefined || m.cleavage > 0 === filter.cleavage) &&
      (filter.special === undefined || m.special.includes(filter.special)),
  );
}

/** The scratch test between two things of known hardness. */
export function scratch(a: number, b: number): "a" | "b" | "even" {
  if (Math.abs(a - b) < 0.5) return "even";
  return a > b ? "a" : "b";
}

export type RockFamily = "igneous" | "sedimentary" | "metamorphic";

/** What you see first on a hand specimen. */
export type RockTexture =
  "crystals" | "fine" | "glassy" | "holes" | "pieces" | "shells" | "foliated";
export type RockColor = "light" | "medium" | "dark";
export type RockTest =
  "fizzes" | "fossils" | "floats" | "soft" | "sharp" | "sparkly" | "salty" | "smudges";

export type Rock = {
  id: string;
  name: string;
  family: RockFamily;
  /** Its place in the family's classification, such as "Intrusive · felsic". */
  kind: string;
  texture: string;
  minerals: string;
  forms: string;
  where: string;
  uses: string;
  /** Mineral ids that make up most of the rock. */
  madeOf: string[];
  /** What a hand specimen shows, for the rock identifier: every texture and color it often has. */
  textures: RockTexture[];
  colors: RockColor[];
  /** Simple tests that can pick it out: only the ones a typical specimen passes. */
  tests: RockTest[];
  /** For a metamorphic rock, the rock it most often forms from. */
  parent?: string;
  /** A verified photo id, and what that photo shows. */
  photo?: string;
  photoNote?: string;
};

export const ROCK_FAMILIES: Record<
  RockFamily,
  { name: string; short: string; forms: string; clues: string }
> = {
  igneous: {
    name: "Igneous rocks",
    short: "Igneous",
    forms:
      "Igneous rocks form when melted rock cools and hardens. Magma that cools slowly underground grows large crystals; lava that cools quickly at the surface makes tiny crystals, or glass.",
    clues: "Interlocking crystals in no particular order, glassy surfaces, or gas holes.",
  },
  sedimentary: {
    name: "Sedimentary rocks",
    short: "Sedimentary",
    forms:
      "Sedimentary rocks form at Earth's surface from pieces of other rocks, from minerals that come out of water, or from the remains of living things. The sediment is buried, pressed together and cemented into layers.",
    clues: "Layers, rounded grains held by cement, fossils, or minerals that fizz in acid.",
  },
  metamorphic: {
    name: "Metamorphic rocks",
    short: "Metamorphic",
    forms:
      "Metamorphic rocks form when heat, pressure or hot fluids change an existing rock without melting it. New minerals grow, and pressure can line them up in bands or sheets (foliation).",
    clues:
      "Flat, shiny mineral flakes lined up, light and dark bands, or crystals that have grown together tightly.",
  },
};

export const ROCKS: Rock[] = [
  // Igneous, coarse-grained (intrusive): cooled slowly underground.
  {
    id: "granite",
    name: "Granite",
    family: "igneous",
    kind: "Intrusive · felsic",
    texture: "Coarse-grained: crystals large enough to see, interlocking",
    minerals: "Quartz, potassium feldspar and plagioclase, with a little biotite or hornblende",
    forms:
      "Felsic magma cools slowly, kilometers underground, often in huge bodies called batholiths",
    where:
      "Mount Rushmore, South Dakota; the walls of Yosemite Valley and the boulders of Joshua Tree, California",
    uses: "Countertops, monuments, curbs and building stone",
    madeOf: ["quartz", "orthoclase", "plagioclase", "biotite"],
    textures: ["crystals"],
    colors: ["light", "medium"],
    tests: [],
    photo: "joshua-tree-granite",
    photoNote: "Granite boulders in Joshua Tree National Park, California.",
  },
  {
    id: "diorite",
    name: "Diorite",
    family: "igneous",
    kind: "Intrusive · intermediate",
    texture: "Coarse-grained, with a salt-and-pepper look",
    minerals: "Plagioclase and hornblende, with little or no quartz",
    forms: "Intermediate magma cools slowly beneath volcanic arcs, often beside granite",
    where: "Parts of the Sierra Nevada and other batholiths in the western states",
    uses: "Building and ornamental stone",
    madeOf: ["plagioclase", "hornblende"],
    textures: ["crystals"],
    colors: ["medium"],
    tests: [],
    photo: "specimen-diorite",
    photoNote: "Salt-and-pepper diorite from near Salem, Massachusetts.",
  },
  {
    id: "gabbro",
    name: "Gabbro",
    family: "igneous",
    kind: "Intrusive · mafic",
    texture: "Coarse-grained, dark",
    minerals: "Plagioclase and augite, sometimes with olivine",
    forms: "Mafic magma cools slowly; gabbro makes up the lower part of the oceanic crust",
    where:
      "The Duluth Complex, Minnesota, formed as North America began to rift 1.1 billion years ago",
    uses: "Crushed stone and dark polished stone sold as 'black granite'",
    madeOf: ["plagioclase", "augite", "olivine"],
    textures: ["crystals"],
    colors: ["dark"],
    tests: [],
    photo: "specimen-gabbro",
    photoNote: "Coarse, dark gabbro of the Duluth Complex in a Minnesota roadcut.",
  },
  {
    id: "peridotite",
    name: "Peridotite",
    family: "igneous",
    kind: "Intrusive · ultramafic",
    texture: "Coarse-grained, green to dark green",
    minerals: "Mostly olivine, with some pyroxene",
    forms: "The main rock of Earth's upper mantle; pieces reach the surface carried up in magma",
    where: "Peridot Mesa, Arizona, where basalt brought up chunks of the mantle",
    uses: "A source of olivine and of gem peridot",
    madeOf: ["olivine", "augite"],
    textures: ["crystals"],
    colors: ["dark"],
    tests: [],
    photo: "mantle-xenolith",
    photoNote: "A chunk of green mantle peridotite carried up in basalt, Peridot Mesa, Arizona.",
  },
  // Igneous, fine-grained (extrusive): cooled quickly at the surface.
  {
    id: "rhyolite",
    name: "Rhyolite",
    family: "igneous",
    kind: "Extrusive · felsic",
    texture: "Fine-grained, often pale pink or gray, sometimes banded",
    minerals: "The same minerals as granite, in grains too small to see",
    forms:
      "Sticky, silica-rich lava cools quickly; it erupts in some of the most explosive volcanoes",
    where: "Yellowstone National Park, Wyoming, built largely of rhyolite lava and ash",
    uses: "Crushed stone; Native Americans shaped tools from it",
    madeOf: ["quartz", "orthoclase", "plagioclase"],
    textures: ["fine"],
    colors: ["light"],
    tests: [],
    photo: "specimen-rhyolite",
    photoNote: "Rhyolite lava from the Yellowstone volcano, Wyoming, with small crystals in a fine-grained rock.",
  },
  {
    id: "andesite",
    name: "Andesite",
    family: "igneous",
    kind: "Extrusive · intermediate",
    texture: "Fine-grained, gray, often with scattered larger crystals",
    minerals: "Plagioclase with hornblende or pyroxene",
    forms: "Lava from volcanoes above subduction zones; named after the Andes",
    where: "Mount Adams, Washington, Mount Hood, Oregon, and other Cascade volcanoes",
    uses: "Crushed stone for roads",
    madeOf: ["plagioclase", "hornblende", "augite"],
    textures: ["fine"],
    colors: ["medium"],
    tests: [],
    photo: "cascadia-mount-adams",
    photoNote: "Mount Adams, Washington, a Cascade volcano built mostly of andesite lava.",
  },
  {
    id: "basalt",
    name: "Basalt",
    family: "igneous",
    kind: "Extrusive · mafic",
    texture: "Fine-grained, dark gray to black, sometimes with gas holes",
    minerals: "Plagioclase and augite, often with olivine",
    forms: "Runny lava cools quickly; basalt makes the ocean floor and builds shield volcanoes",
    where:
      "Hawaiʻi, the Columbia River Plateau in Washington and Oregon, and the Rio Grande Gorge, New Mexico",
    uses: "Crushed stone, road surfaces and stone wool insulation",
    madeOf: ["plagioclase", "augite", "olivine"],
    textures: ["fine", "holes"],
    colors: ["dark"],
    tests: [],
    photo: "rio-grande-gorge",
    photoNote: "Dark basalt walls of the Rio Grande Gorge near Taos, New Mexico.",
  },
  {
    id: "obsidian",
    name: "Obsidian",
    family: "igneous",
    kind: "Extrusive · glassy",
    texture: "Glassy: no crystals at all; breaks with sharp, curved edges",
    minerals: "Volcanic glass, usually of felsic composition",
    forms: "Silica-rich lava cools so fast that crystals have no time to grow",
    where: "Big Obsidian Flow at Newberry Volcano, Oregon, and Obsidian Cliff, Yellowstone",
    uses: "Arrowheads and blades in the past; some surgical scalpels today",
    madeOf: [],
    textures: ["glassy"],
    colors: ["dark"],
    tests: ["sharp"],
    photo: "specimen-obsidian",
    photoNote: "Black volcanic glass at Obsidian Cliff in Yellowstone National Park.",
  },
  {
    id: "pumice",
    name: "Pumice",
    family: "igneous",
    kind: "Extrusive · vesicular",
    texture: "Frothy glass full of tiny gas bubbles; light enough to float",
    minerals: "Volcanic glass, usually felsic",
    forms: "Gas-rich lava froths as it erupts explosively and cools at once",
    where: "Crater Lake, Oregon, and the pumice plain north of Mount St. Helens, Washington",
    uses: "Pumice stones for skin, scouring powder and lightweight concrete",
    madeOf: [],
    textures: ["holes"],
    colors: ["light"],
    tests: ["floats"],
    photo: "specimen-pumice",
    photoNote: "Pale, bubbly pumice from the 1991 eruption of Mount Pinatubo, Philippines.",
  },
  {
    id: "scoria",
    name: "Scoria",
    family: "igneous",
    kind: "Extrusive · vesicular",
    texture: "Dark, with many large gas holes; heavier than pumice and sinks",
    minerals: "Basalt or andesite glass and small crystals",
    forms: "Blobs of gassy mafic lava thrown into the air cool as they fall around a vent",
    where: "Sunset Crater, Arizona, a cinder cone built of scoria",
    uses: "Landscaping rock and barbecue lava rock",
    madeOf: ["plagioclase", "augite"],
    textures: ["holes"],
    colors: ["dark"],
    tests: [],
    photo: "specimen-scoria",
    photoNote: "Dark, bubbly basalt scoria from Kilauea Volcano, Hawaii.",
  },
  {
    id: "tuff",
    name: "Tuff",
    family: "igneous",
    kind: "Pyroclastic",
    texture: "Fine ash and rock fragments pressed or welded together",
    minerals: "Volcanic glass, crystal fragments and pumice",
    forms: "Volcanic ash from an explosive eruption settles and hardens",
    where: "Bandelier National Monument, New Mexico, where homes were carved into soft tuff cliffs",
    uses: "Easy-to-carve building stone",
    madeOf: [],
    textures: ["fine", "pieces"],
    colors: ["light", "medium"],
    tests: [],
    photo: "cappadocia-fairy-chimneys",
    photoNote: "Soft tuff eroded into pillars in Cappadocia, Türkiye.",
  },
  // Sedimentary: clastic, then chemical, then biochemical.
  {
    id: "conglomerate",
    name: "Conglomerate",
    family: "sedimentary",
    kind: "Clastic · gravel",
    texture: "Rounded pebbles over 2 mm across, held in finer sand and cement",
    minerals: "Pebbles of any rock, often quartz",
    forms: "Fast rivers and beaches roll gravel round before it is buried and cemented",
    where: "The Fountain Formation of the Flatirons, Boulder, and Red Rocks, Colorado",
    uses: "Decorative stone",
    madeOf: ["quartz"],
    textures: ["pieces"],
    colors: ["light", "medium", "dark"],
    tests: [],
    photo: "specimen-conglomerate",
    photoNote: "Rounded quartz pebbles in the Black Hand Sandstone, Ohio.",
  },
  {
    id: "breccia",
    name: "Breccia",
    family: "sedimentary",
    kind: "Clastic · gravel",
    texture: "Sharp, angular pieces over 2 mm across in finer cement",
    minerals: "Fragments of any rock",
    forms:
      "Broken rock that traveled only a short way, such as rockfall below cliffs or rock crushed in a fault",
    where: "Death Valley, California, where landslides and faults left large bodies of breccia",
    uses: "Polished decorative stone",
    madeOf: [],
    textures: ["pieces"],
    colors: ["light", "medium", "dark"],
    tests: [],
    photo: "specimen-breccia",
    photoNote: "Angular chert pieces in a dark matrix, probably from southwestern Missouri.",
  },
  {
    id: "sandstone",
    name: "Sandstone",
    family: "sedimentary",
    kind: "Clastic · sand",
    texture: "Sand grains 1/16 to 2 mm across that feel gritty, often in layers",
    minerals: "Mostly quartz, often with feldspar; cemented by quartz, calcite or iron oxide",
    forms: "Sand from rivers, beaches or desert dunes is buried and cemented",
    where: "The Navajo Sandstone of Zion, Utah, made of ancient dunes, and Hocking Hills, Ohio",
    uses: "Building stone, paving and a source of pure quartz sand for glass",
    madeOf: ["quartz", "orthoclase"],
    textures: ["pieces"],
    colors: ["light", "medium"],
    tests: [],
    photo: "place-us-oh",
    photoNote: "Black Hand Sandstone at Old Man's Cave, Hocking Hills, Ohio.",
  },
  {
    id: "siltstone",
    name: "Siltstone",
    family: "sedimentary",
    kind: "Clastic · silt",
    texture: "Grains 1/256 to 1/16 mm: smooth to look at, faintly gritty against your teeth",
    minerals: "Quartz, feldspar and clay minerals",
    forms: "Silt settles from slow rivers, lakes and the sea",
    where:
      "The colorful layers of the Painted Desert, Arizona, which include siltstone and mudstone",
    uses: "Flagstone",
    madeOf: ["quartz"],
    textures: ["fine"],
    colors: ["medium", "dark"],
    tests: [],
    photo: "specimen-siltstone",
    photoNote: "Even, fine-grained brown siltstone.",
  },
  {
    id: "shale",
    name: "Shale",
    family: "sedimentary",
    kind: "Clastic · clay",
    texture: "Clay grains under 1/256 mm; splits into thin layers",
    minerals: "Clay minerals and fine quartz; dark shale holds organic matter",
    forms: "Mud settles in quiet water, such as lakes, lagoons and the deep sea",
    where: "The Marcellus Shale of Pennsylvania and New York, a source of natural gas",
    uses: "Bricks, cement, and the natural gas and oil some shales hold",
    madeOf: [],
    textures: ["fine"],
    colors: ["medium", "dark"],
    tests: ["fossils"],
    photo: "mount-stephen-trilobite",
    photoNote:
      "A trilobite fossil in Cambrian shale from the Mount Stephen beds, British Columbia, Canada.",
  },
  {
    id: "rock-salt",
    name: "Rock salt",
    family: "sedimentary",
    kind: "Chemical · evaporite",
    texture: "Interlocking crystals, often cubic; tastes salty",
    minerals: "Halite",
    forms: "Seawater or salty lake water evaporates and leaves its salt behind",
    where:
      "Beneath Detroit and Cleveland, and at the Great Salt Lake, Utah, where salt is still forming",
    uses: "Road salt, table salt and the chemical industry",
    madeOf: ["halite"],
    textures: ["crystals"],
    colors: ["light"],
    tests: ["salty", "soft"],
    photo: "specimen-rock-salt",
    photoNote: "A glassy chunk of rock salt, made almost entirely of halite.",
  },
  {
    id: "rock-gypsum",
    name: "Rock gypsum",
    family: "sedimentary",
    kind: "Chemical · evaporite",
    texture: "Crystals soft enough to scratch with a fingernail",
    minerals: "Gypsum",
    forms: "Gypsum comes out of evaporating seawater, usually before halite",
    where: "The Permian gypsum beds of New Mexico, source of White Sands' dunes",
    uses: "Drywall and plaster",
    madeOf: ["gypsum"],
    textures: ["crystals", "fine"],
    colors: ["light"],
    tests: ["soft"],
    photo: "specimen-rock-gypsum",
    photoNote: "A white lump of rock gypsum, soft enough to scratch with a fingernail.",
  },
  {
    id: "chert",
    name: "Chert (flint)",
    family: "sedimentary",
    kind: "Chemical or biochemical · silica",
    texture: "Very fine, hard and waxy; breaks with sharp curved edges",
    minerals: "Microscopic quartz crystals",
    forms:
      "Silica from water or from the shells of tiny sea creatures hardens into nodules and layers",
    where: "Flint Ridge, Ohio; flint is Ohio's state gemstone",
    uses: "Arrowheads and tools for thousands of years, and fire-starting flints",
    madeOf: ["quartz"],
    textures: ["fine"],
    colors: ["light", "medium", "dark"],
    tests: ["sharp"],
    photo: "specimen-chert",
    photoNote: "Gray Dover Chert from Tennessee, once quarried to make stone tools.",
  },
  {
    id: "limestone",
    name: "Limestone",
    family: "sedimentary",
    kind: "Biochemical · carbonate",
    texture: "Fine to coarse, often with shells and fossils; fizzes in acid",
    minerals: "Calcite",
    forms:
      "Shells and skeletons of sea creatures pile up in warm, shallow seas, or calcite comes out of the water",
    where: "Mammoth Cave, Kentucky, and the Indiana limestone that faces the Empire State Building",
    uses: "Cement, building stone, crushed stone and farm lime",
    madeOf: ["calcite"],
    textures: ["fine", "crystals", "shells"],
    colors: ["light", "medium"],
    tests: ["fizzes", "fossils"],
    photo: "mammoth-cave-broadway",
    photoNote: "A passage dissolved out of limestone in Mammoth Cave, Kentucky.",
  },
  {
    id: "chalk",
    name: "Chalk",
    family: "sedimentary",
    kind: "Biochemical · carbonate",
    texture: "Soft, white and powdery; fizzes in acid",
    minerals: "Calcite plates from microscopic algae (coccoliths)",
    forms: "Countless tiny algae plates settle on a calm sea floor",
    where:
      "Monument Rocks in the Niobrara Chalk of western Kansas; the White Cliffs of Dover in England",
    uses: "Farm lime and cement; much classroom 'chalk' today is made of gypsum instead",
    madeOf: ["calcite"],
    textures: ["fine"],
    colors: ["light"],
    tests: ["fizzes", "soft", "fossils"],
    photo: "seven-sisters-chalk",
    photoNote: "The Seven Sisters chalk cliffs, East Sussex, England.",
  },
  {
    id: "coquina",
    name: "Coquina",
    family: "sedimentary",
    kind: "Biochemical · carbonate",
    texture: "Shells and shell pieces loosely cemented together",
    minerals: "Calcite and aragonite from shells",
    forms: "Shells broken by waves pile up on a beach and are cemented",
    where: "St. Augustine, Florida, where the Castillo de San Marcos is built of coquina",
    uses: "Building stone",
    madeOf: ["calcite"],
    textures: ["shells", "pieces"],
    colors: ["light"],
    tests: ["fizzes", "fossils"],
    photo: "specimen-coquina",
    photoNote: "Shell-hash coquina from St. Augustine, Florida.",
  },
  {
    id: "coal",
    name: "Coal",
    family: "sedimentary",
    kind: "Organic",
    texture: "Black and layered; light for its size, and may leave black smudges",
    minerals: "Carbon from plant remains, not true minerals",
    forms: "Swamp plants are buried before they rot; heat and pressure turn peat into coal",
    where: "The Appalachian coalfields of West Virginia and the Powder River Basin, Wyoming",
    uses: "Electricity generation and steelmaking; burning it releases carbon dioxide",
    madeOf: [],
    textures: ["fine"],
    colors: ["dark"],
    tests: ["smudges"],
    photo: "bedford-coal-seam",
    photoNote:
      "A coal seam about 310 million years old between paler rock layers, Coshocton County, Ohio.",
  },
  // Metamorphic: foliated in order of grade, then nonfoliated.
  {
    id: "slate",
    name: "Slate",
    family: "metamorphic",
    kind: "Foliated · low grade",
    texture: "Very fine; splits into flat, smooth, ringing sheets",
    minerals: "Tiny mica and clay minerals, lined up, with quartz",
    forms: "Shale is squeezed and gently heated",
    where: "The slate belt along the Vermont and New York border",
    uses: "Roofing, floor tiles, and the blackboards of old classrooms",
    madeOf: ["muscovite", "quartz"],
    textures: ["foliated"],
    colors: ["medium", "dark"],
    tests: [],
    parent: "shale",
    photo: "specimen-slate",
    photoNote: "Black slate; the darker stripes are its original shale layers.",
  },
  {
    id: "phyllite",
    name: "Phyllite",
    family: "metamorphic",
    kind: "Foliated · low to medium grade",
    texture: "Fine-grained with a silky sheen, often wavy",
    minerals: "Fine mica, chlorite and quartz",
    forms: "Slate is heated further, and its mica grows larger",
    where: "The Green Mountains of Vermont and other parts of the Appalachians",
    uses: "Little used",
    madeOf: ["muscovite", "quartz"],
    textures: ["foliated"],
    colors: ["medium", "dark"],
    tests: ["sparkly"],
    parent: "shale",
    photo: "specimen-phyllite",
    photoNote: "Satiny, wavy-layered phyllite from the Medicine Bow Mountains, Wyoming.",
  },
  {
    id: "schist",
    name: "Schist",
    family: "metamorphic",
    kind: "Foliated · medium to high grade",
    texture: "Sparkly flakes of mica you can see, often with garnets",
    minerals: "Mica, quartz and often garnet",
    forms: "Shale or slate is heated and squeezed deep in a mountain belt",
    where: "The Manhattan Schist that holds up New York City's skyscrapers",
    uses: "Landscaping stone",
    madeOf: ["muscovite", "biotite", "quartz", "garnet"],
    textures: ["foliated"],
    colors: ["light", "medium", "dark"],
    tests: ["sparkly"],
    parent: "shale",
    photo: "specimen-schist",
    photoNote: "Mica-speckled schist from Manhattan, New York.",
  },
  {
    id: "gneiss",
    name: "Gneiss",
    family: "metamorphic",
    kind: "Foliated · high grade",
    texture: "Coarse, with light and dark minerals separated into bands",
    minerals: "Feldspar and quartz in light bands; biotite and hornblende in dark bands",
    forms: "Granite or shale is heated almost to melting deep in Earth's crust",
    where:
      "The Morton Gneiss of Minnesota, about 3.5 billion years old, one of the oldest rocks in the US",
    uses: "Building stone and countertops",
    madeOf: ["orthoclase", "plagioclase", "quartz", "biotite", "hornblende"],
    textures: ["foliated"],
    colors: ["light", "medium", "dark"],
    tests: [],
    parent: "granite",
    photo: "augen-gneiss",
    photoNote: "A specimen of augen gneiss: pale mineral 'eyes' wrapped by dark, folded bands.",
  },
  {
    id: "marble",
    name: "Marble",
    family: "metamorphic",
    kind: "Nonfoliated",
    texture: "Interlocking, sugary calcite crystals; fizzes in acid",
    minerals: "Calcite",
    forms: "Limestone is heated until its calcite recrystallizes",
    where:
      "Colorado's Yule Marble, used for the Lincoln Memorial, and the marble quarries of Vermont",
    uses: "Statues, monuments and polished building stone",
    madeOf: ["calcite"],
    textures: ["crystals"],
    colors: ["light"],
    tests: ["fizzes"],
    parent: "limestone",
    photo: "specimen-marble",
    photoNote: "Polished, veined white marble from Danby, Vermont.",
  },
  {
    id: "quartzite",
    name: "Quartzite",
    family: "metamorphic",
    kind: "Nonfoliated",
    texture: "Very hard, sugary; breaks through the grains, not around them",
    minerals: "Quartz",
    forms: "Quartz sandstone is heated until its grains fuse together",
    where:
      "The Baraboo Hills of Wisconsin and the pink Sioux Quartzite of South Dakota and Minnesota",
    uses: "Countertops, railroad ballast and crushed stone",
    madeOf: ["quartz"],
    textures: ["crystals"],
    colors: ["light", "medium"],
    tests: [],
    parent: "sandstone",
    photo: "specimen-quartzite",
    photoNote: "Pink Sioux Quartzite from the upper Midwest.",
  },
  {
    id: "anthracite",
    name: "Anthracite",
    family: "metamorphic",
    kind: "Nonfoliated",
    texture: "Hard, shiny black coal that does not leave smudges",
    minerals: "Almost pure carbon",
    forms: "Ordinary coal is heated and squeezed during mountain building",
    where: "Northeastern Pennsylvania, home of almost all US anthracite",
    uses: "A clean-burning fuel for heating, and a filter material for drinking water",
    madeOf: [],
    textures: ["fine"],
    colors: ["dark"],
    tests: ["sharp"],
    parent: "coal",
    photo: "specimen-anthracite",
    photoNote: "Glassy black anthracite from Hazleton, Pennsylvania.",
  },
];

export type RockFilter = { texture?: RockTexture; color?: RockColor; test?: RockTest };

/** The rocks that fit everything seen on a specimen so far. */
export function identifyRock(filter: RockFilter, rocks: Rock[] = ROCKS): Rock[] {
  return rocks.filter(
    (r) =>
      (filter.texture === undefined || r.textures.includes(filter.texture)) &&
      (filter.color === undefined || r.colors.includes(filter.color)) &&
      (filter.test === undefined || r.tests.includes(filter.test)),
  );
}

export const ROCK_BY_ID: Record<string, Rock> = Object.fromEntries(ROCKS.map((r) => [r.id, r]));
export const MINERAL_BY_ID: Record<string, Mineral> = Object.fromEntries(
  MINERALS.map((m) => [m.id, m]),
);

/** The igneous chart: rows are textures, columns compositions, from light to dark. */
export const IGNEOUS_CHART: {
  compositions: { name: string; note: string }[];
  rows: { texture: string; note: string; rocks: (string | null)[] }[];
} = {
  compositions: [
    { name: "Felsic", note: "Light-colored; rich in quartz and feldspar" },
    { name: "Intermediate", note: "Medium gray; plagioclase and hornblende" },
    { name: "Mafic", note: "Dark; plagioclase, pyroxene and olivine" },
    { name: "Ultramafic", note: "Green to black; mostly olivine" },
  ],
  rows: [
    {
      texture: "Coarse-grained",
      note: "Cooled slowly underground",
      rocks: ["granite", "diorite", "gabbro", "peridotite"],
    },
    {
      texture: "Fine-grained",
      note: "Cooled quickly at the surface",
      rocks: ["rhyolite", "andesite", "basalt", null],
    },
    { texture: "Glassy", note: "Cooled almost at once", rocks: ["obsidian", null, null, null] },
    {
      texture: "Gas holes",
      note: "Frothy, gas-rich lava",
      rocks: ["pumice", null, "scoria", null],
    },
  ],
};

/** Clastic sedimentary rocks by grain size (Wentworth scale), coarsest first. */
export const GRAIN_SIZES: { name: string; size: string; rocks: string[] }[] = [
  { name: "Gravel", size: "Over 2 mm", rocks: ["conglomerate", "breccia"] },
  { name: "Sand", size: "1/16 to 2 mm", rocks: ["sandstone"] },
  { name: "Silt", size: "1/256 to 1/16 mm", rocks: ["siltstone"] },
  { name: "Clay", size: "Under 1/256 mm", rocks: ["shale"] },
];

/** Shale's path as heat and pressure rise. */
export const METAMORPHIC_GRADE = ["shale", "slate", "phyllite", "schist", "gneiss"];

/** Labs that explore what this page describes. */
export const ROCK_LABS = [
  "rock-cycle",
  "weathering",
  "volcanoes",
  "plate-boundaries",
  "earth-interior",
  "folds-faults",
  "karst",
  "geologic-time",
];

/** Where the facts on the page come from. */
export const ROCK_SOURCES: { title: string; url: string }[] = [
  {
    title: "USGS: Mineral Resources Program",
    url: "https://www.usgs.gov/programs/mineral-resources-program",
  },
  {
    title: "Mindat.org mineral database (Hudson Institute of Mineralogy)",
    url: "https://www.mindat.org/",
  },
  {
    title: "National Park Service: Rocks and Minerals",
    url: "https://www.nps.gov/subjects/geology/rocks-and-minerals.htm",
  },
  {
    title: "Smithsonian National Museum of Natural History: Geogallery",
    url: "https://geogallery.si.edu/",
  },
  {
    title: "USGS: State minerals, gems and rocks (Mineral Resources On-Line)",
    url: "https://mrdata.usgs.gov/",
  },
];
