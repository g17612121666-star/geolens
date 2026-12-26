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
