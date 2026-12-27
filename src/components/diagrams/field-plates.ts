import { msg } from "../../lib/i18n.ts";

type Credit = [author: string, link: string, license: string, terms: string];
export type Stop = {
  name: string;
  note: string;
  x: number;
  y: number;
  trace?: string;
  params: Record<string, number>;
};
type Plate = {
  title: string;
  file: string;
  width: number;
  height: number;
  credits: Credit[];
  stops: Stop[];
};
const commons = "https://commons.wikimedia.org/wiki/File:";
const cc = "https://creativecommons.org/licenses/";

export const plates: Record<string, Plate> = {
  groundwater: {
    title: msg("How high will the water rise?"),
    file: "wells.png",
    width: 500,
    height: 303,
    credits: [
      [
        "USGS",
        "https://www.usgs.gov/media/images/aquifers-and-wells",
        "Public domain",
        "https://www.usgs.gov/media/images/aquifers-and-wells",
      ],
    ],
    stops: [
      {
        name: msg("Shallow well"),
        note: msg(
          "Start at the hand pump on the right. The well reaches the water table. How far below the ground is the water in the model?",
        ),
        x: 77,
        y: 81,
        trace: "M387 263 L387 239",
        params: { head: 31, pump: 0, confined: 0 },
      },
      {
        name: msg("Artesian well"),
        note: msg(
          "Follow the pipe on the left through the clay. Pressure pushes water up the pipe. It stops below the rim.",
        ),
        x: 32,
        y: 66,
        trace: "M160 256 L160 179",
        params: { head: 31, pump: 0, confined: 1 },
      },
      {
        name: msg("Flowing well"),
        note: msg(
          "The middle well opens below the dashed line, so water spills out. Raise the pressure in the model. Does the water reach the top of its taller pipe?",
        ),
        x: 51,
        y: 55,
        trace: "M254 283 L254 187 Q254 145 232 160",
        params: { head: 37, pump: 0, confined: 1 },
      },
    ],
  },
  "water-cycle": {
    title: msg("Where does the rain go?"),
    file: "cycle.png",
    width: 800,
    height: 547,
    credits: [
      [
        "USGS",
        "https://www.usgs.gov/media/images/water-cycle",
        "Public domain",
        "https://www.usgs.gov/media/images/water-cycle",
      ],
    ],
    stops: [
      {
        name: msg("Ocean"),
        note: msg(
          "Start offshore. Sunlight warms the sea and some water evaporates. The salt stays behind.",
        ),
        x: 4,
        y: 46,
        trace: "M34 277 L34 239",
        params: { singlePath: 1, transfer: 0 },
      },
      {
        name: msg("Wind"),
        note: msg("Wind carries moist air inland. Follow the arrow from the sea to the hills."),
        x: 11,
        y: 22,
        trace: "M62 117 Q86 138 123 114",
        params: { singlePath: 1, transfer: 1 },
      },
      {
        name: msg("Rain"),
        note: msg(
          "Some of that moisture falls as rain. Find the stream below the cloud. How could water reach it?",
        ),
        x: 21,
        y: 26,
        trace: "M165 121 L165 161",
        params: { singlePath: 1, transfer: 2 },
      },
      {
        name: msg("Runoff"),
        note: msg("Water running downhill joins a stream. Trace its bends to the coast."),
        x: 36,
        y: 42,
        trace: "M330 223 Q305 225 300 232 Q314 236 291 239 Q281 245 289 252 Q250 274 216 281",
        params: { singlePath: 1, transfer: 3 },
      },
      {
        name: msg("Soil"),
        note: msg(
          "On the right, some rain seeps into the hillside. Look for the blue layer under the soil.",
        ),
        x: 88,
        y: 36,
        trace: "M706 188 L706 205",
        params: { singlePath: 1, transfer: 4 },
      },
      {
        name: msg("Underground"),
        note: msg(
          "Water moves through tiny openings in the rock. Here it reaches the coast underground. Where does it come out in the model?",
        ),
        x: 32,
        y: 73,
        trace: "M352 389 Q241 393 141 403",
        params: { singlePath: 1, transfer: 5 },
      },
      {
        name: msg("Plants"),
        note: msg(
          "Roots take up water. Leaves release some of it as vapor, returning moisture to the air.",
        ),
        x: 44,
        y: 29,
        trace: "M351 169 L351 141",
        params: { singlePath: 1, transfer: 6 },
      },
      {
        name: msg("Snowmelt"),
        note: msg(
          "Snow can hold water for months. Follow the meltwater from the mountains to the reservoir.",
        ),
        x: 71,
        y: 29,
        trace: "M540 141 Q540 163 574 165 L599 170",
        params: { singlePath: 1, transfer: 7 },
      },
    ],
  },

  rivers: {
    title: msg("Where will the river break through?"),
    file: "nowitna.jpg",
    width: 875,
    height: 380,
    credits: [
      ["Oliver Kurmis", commons + "Nowitna_river.jpg", "CC BY-SA 2.0 DE", cc + "by-sa/2.0/de/"],
      [
        "Maksim, Gregors",
        commons + "Meander_Oxbow_development.svg",
        "CC BY-SA 2.5",
        cc + "by-sa/2.5/",
      ],
    ],
    stops: [
      {
        name: msg("Bend"),
        x: 56,
        y: 42,
        trace: "M 360 257 C 312 187 560 189 490 148 Q 446 123 329 128",
        note: msg(
          "Find the pale sand on the inside of the Nowitna bend. Across the water, the outer bank retreats.",
        ),
        params: { bendStep: 0 },
      },
      {
        name: msg("Neck"),
        x: 40,
        y: 69,
        trace: "M 321 281 L 371 239",
        note: msg(
          "Only a narrow strip of land separates the channels here. A flood could open a shorter route.",
        ),
        params: { bendStep: 1 },
      },
      {
        name: msg("Old channel"),
        x: 58,
        y: 92,
        trace: "M 330 331 Q 500 381 687 324",
        note: msg(
          "Follow the isolated arc in the foreground. It records an earlier course of the river.",
        ),
        params: { bendStep: 2 },
      },
    ],
  },
  "folds-faults": {
    title: msg("Can an arch become a valley?"),
    file: "folds.png",
    width: 1233,
    height: 323,
    credits: [
      [
        "Steven Earle, Physical Geology 12.5 & 12.8",
        "https://opentextbc.ca/geology/chapter/12-2-folding/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Arch"),
        x: 19,
        y: 27,
        trace: "M 37 225 Q 245 41 433 242",
        note: msg(
          "Trace the first arch. The beds dip away from its center. Watch the top of the arch as erosion cuts down.",
        ),
        params: { structure: 0, erosionStep: 0 },
      },
      {
        name: msg("Valley"),
        x: 19,
        y: 30,
        note: msg(
          "The top of the arch is gone. Two resistant ridges frame a valley, but the beds still bend upward.",
        ),
        params: { structure: 0, erosionStep: 2 },
      },
      {
        name: msg("Trough"),
        x: 37,
        y: 48,
        note: msg(
          "Now trace the trough on the right. The beds dip inward. Compare their shape with the ridge above.",
        ),
        params: { structure: 1, erosionStep: 2 },
      },
    ],
  },
  aeolian: {
    title: msg("How does sand travel?"),
    file: "namib.jpg",
    width: 960,
    height: 609,
    credits: [
      ["LBM1948", commons + "Namib,_aéreas_(2006)_22.jpg", "CC BY-SA 4.0", cc + "by-sa/4.0/"],
      [
        "NPS and USGS",
        commons + "Saltation_on_sand_dune.png",
        "Public domain",
        commons + "Saltation_on_sand_dune.png#Licensing",
      ],
    ],
    stops: [
      {
        name: msg("Lift"),
        x: 64,
        y: 72,
        note: msg(
          "The photograph shows dunes in the Namib. In the close-up below, read the wind from right to left as a grain lifts off.",
        ),
        params: { feature: 0, shelter: 0 },
      },
      {
        name: msg("Hop"),
        x: 43,
        y: 32,
        note: msg(
          "A grain makes a short hop. Compare its path with the lower hops in the shelter of the fence in 3D.",
        ),
        params: { feature: 0, shelter: 1 },
      },
      {
        name: msg("Impact"),
        x: 36,
        y: 81,
        note: msg(
          "A landing grain can knock others loose. Switch to plant cover and watch where the hops shorten.",
        ),
        params: { feature: 0, shelter: 2 },
      },
    ],
  },
  "three-cell": {
    title: msg("Follow the northern wind belts"),
    file: "circulation.png",
    width: 960,
    height: 779,
    credits: [
      [
        "Kaidor, based on NASA",
        commons + "Earth_Global_Circulation_-_en.svg",
        "CC BY-SA 3.0",
        cc + "by-sa/3.0/",
      ],
    ],
    stops: [
      {
        name: msg("Hadley"),
        x: 87,
        y: 41,
        trace: "M 832 373 C 863 409 815 220 801 250 C 780 272 816 387 832 373",
        note: msg("Warm air rises near the equator. Aloft it moves north, then sinks near 30° N."),
        params: { three: 1, transect: -1, focusCell: 0 },
      },
      {
        name: msg("Ferrel"),
        x: 79,
        y: 21,
        trace: "M 796 214 C 818 201 720 78 707 111 C 696 131 774 235 796 214",
        note: msg(
          "Find the westerlies between 30° and 60° N. Weather systems help drive this middle cell.",
        ),
        params: { three: 1, transect: -1, focusCell: 1 },
      },
      {
        name: msg("Polar"),
        x: 66,
        y: 9,
        trace: "M 688 97 Q 738 61 586 45 Q 544 69 688 97",
        note: msg(
          "Cold air sinks near the pole. At the surface it spreads south toward the polar front.",
        ),
        params: { three: 1, transect: -1, focusCell: 2 },
      },
    ],
  },
  "climate-types": {
    title: msg("Find five climates on the map"),
    file: "climates.png",
    width: 1920,
    height: 1271,
    credits: [
      [
        "Beck et al., 1991–2020",
        commons + "Koppen-Geiger_Map_v2_World_1991–2020.svg",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Singapore"),
        x: 78.3,
        y: 47.1,
        note: msg(
          "Trace the equatorial belt west from Singapore. Where else do you find tropical rainforest?",
        ),
        params: { biome: 0 },
      },
      {
        name: msg("Cairo"),
        x: 58.5,
        y: 35.3,
        note: msg(
          "Follow the desert belt from Egypt across North Africa. How far does it reach into Asia?",
        ),
        params: { biome: 1 },
      },
      {
        name: msg("Washington, DC"),
        x: 29,
        y: 31.6,
        note: msg("Compare the east coasts of North America and Asia at this latitude."),
        params: { biome: 2 },
      },
      {
        name: msg("Saint Paul"),
        x: 24.6,
        y: 29.2,
        note: msg(
          "Look inland from the Great Lakes. Compare this belt of cold winters with northern Eurasia.",
        ),
        params: { biome: 3 },
      },
      {
        name: msg("Nuuk"),
        x: 35.9,
        y: 21.2,
        note: msg(
          "Zoom in on Greenland. Look for the narrow tundra fringe between the ice sheet and the sea.",
        ),
        params: { biome: 4 },
      },
    ],
  },
};
