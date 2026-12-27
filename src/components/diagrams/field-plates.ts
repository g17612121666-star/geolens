import { msg } from "../../lib/i18n.ts";

type Credit = [author: string, link: string, license: string, terms: string];
export type Stop = {
  name: string;
  note: string;
  x: number;
  y: number;
  trace?: string;
  time?: number;
  slice?: number;
  explode?: number;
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
  "rock-cycle": {
    title: msg("Can a rock change without melting?"),
    file: "rock-cycle.png",
    width: 914,
    height: 694,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 3.2",
        "https://opentextbc.ca/geology/chapter/3-1-the-rock-cycle/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Cooling"),
        note: msg(
          "Follow the blue arrow out of the magma. Crystals grow as the melt cools. Where would lava cool faster, at the surface or deep underground?",
        ),
        x: 18,
        y: 61,
        trace: "M219.4 499.7 L155.4 402.5",
        params: { view: 1, process: 0 },
      },
      {
        name: msg("Burial"),
        note: msg(
          "Now start with loose sediment on the right. Burial packs the grains together. Minerals can then cement them into rock.",
        ),
        x: 83,
        y: 69,
        trace: "M758.6 298.4 Q776.9 374.8 731.2 478.9",
        params: { view: 1, process: 4 },
      },
      {
        name: msg("Heat and pressure"),
        note: msg(
          "The lower arrow ends one step short of magma. Heat and pressure can change minerals while the rock stays solid.",
        ),
        x: 54,
        y: 88,
        trace: "M703.8 555.2 Q639.8 617.7 539.3 631.5",
        params: { view: 1, process: 6 },
      },
      {
        name: msg("Melting"),
        note: msg(
          "Follow the last arrow to the left. Once part of the rock melts, there is magma again. Which other arrows lead back to the surface?",
        ),
        x: 25,
        y: 78,
        trace: "M383.9 631.5 Q319.9 617.7 265.1 569.1",
        params: { view: 1, process: 9 },
      },
    ],
  },
  "earth-interior": {
    title: msg("What blocks an S wave?"),
    file: "earth-interior.png",
    width: 1024,
    height: 480,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 9.8",
        "https://opentextbc.ca/geology/chapter/9-1-understanding-earth-through-seismology/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Mantle paths"),
        note: msg(
          "Start at the star. Both types of wave travel through the solid mantle. The model uses straight paths so you can see which layers they enter.",
        ),
        x: 24,
        y: 7,
        trace: "M245.8 28.8 Q122.9 158.4 61.4 259.2",
        params: { waves: 1 },
        time: 0.12,
        slice: 0.52,
        explode: 0,
      },
      {
        name: msg("S wave shadow"),
        note: msg(
          "On the left, no direct S waves reach the red arc. Find the end of the amber line in the model. It stops where the liquid outer core begins.",
        ),
        x: 24,
        y: 89,
        trace: "M51.2 278.4 C102.4 484.8 399.4 484.8 450.6 278.4",
        params: { waves: 1 },
        time: 0.75,
        slice: 0.52,
        explode: 0,
      },
      {
        name: msg("P wave paths"),
        note: msg(
          "The blue pulse can cross the liquid. In the drawing on the right, the rays bend at the core boundary. That leaves a gap on either side of the far pole.",
        ),
        x: 74,
        y: 49,
        trace: "M757.8 28.8 L757.8 427.2",
        params: { waves: 1 },
        time: 0.82,
        slice: 0.52,
        explode: 0,
      },
    ],
  },
  earthquakes: {
    title: msg("Why does the ground spring back?"),
    file: "earthquakes.png",
    width: 1769,
    height: 918,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 11.2",
        "https://opentextbc.ca/geology/chapter/11-1-what-is-an-earthquake/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Before strain"),
        note: msg(
          "Look down on the two sides of a fault. The edge is straight here. The model clock starts later, at the instant the fault slips.",
        ),
        x: 16,
        y: 50,
        trace: "M17.7 468.2 L495.3 468.2",
        params: { depth: 20 },
        time: 0,
      },
      {
        name: msg("Locked fault"),
        note: msg(
          "In the middle panel the fault sticks while the edges keep moving. The rock bends and stores energy. In 3D, look for the first waves after release.",
        ),
        x: 45,
        y: 45,
        trace: "M530.7 119.3 C530.7 422.3 654.5 431.5 654.5 844.6",
        params: { depth: 20 },
        time: 0.09,
      },
      {
        name: msg("After slip"),
        note: msg(
          "The edges straighten but no longer line up. The blocks have shifted permanently. Watch the waves spread beyond the fault in the model.",
        ),
        x: 82,
        y: 52,
        trace: "M1662.9 449.8 L1344.4 449.8 M1344.4 504.9 L1662.9 504.9",
        params: { depth: 20 },
        time: 0.43,
      },
    ],
  },
  tsunami: {
    title: msg("How does a fault move the sea?"),
    file: "tsunami.png",
    width: 1046,
    height: 1330,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 11.24",
        "https://opentextbc.ca/geology/chapter/11-4-the-impacts-of-earthquakes/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Locked zone"),
        note: msg(
          "Find the dark seam below the seabed in A. The plates stick here. The model starts just as that contact breaks free.",
        ),
        x: 23,
        y: 12,
        trace: "M52.3 133.0 Q251.0 146.3 449.8 199.5",
        params: {},
        time: 0,
      },
      {
        name: msg("Bent plate"),
        note: msg(
          "In B the edge of the upper plate bends as the lower plate drags it down. Compare that dip with the first upward motion in the model.",
        ),
        x: 32,
        y: 45,
        trace: "M62.8 585.2 Q292.9 611.8 470.7 651.7",
        params: {},
        time: 0.08,
      },
      {
        name: msg("Rebound"),
        note: msg(
          "In C one part of the seabed rises and another drops. The water above moves with it. Press Play to follow the wave toward shore.",
        ),
        x: 19,
        y: 75,
        trace: "M104.6 1050.7 Q198.7 931.0 303.3 1024.1 T460.2 1024.1",
        params: {},
        time: 0.16,
      },
    ],
  },
  weathering: {
    title: msg("Where does ice push the rock apart?"),
    file: "weathering.png",
    width: 402,
    height: 398,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 5.5",
        "https://opentextbc.ca/geology/chapter/5-1-mechanical-weathering/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Water enters"),
        note: msg(
          "Find the blue seam beside the loose block. In the model the crack starts full of water.",
        ),
        x: 59,
        y: 39,
        trace: "M205.0 135.3 L245.2 210.9",
        params: { method: 0 },
        time: 0,
      },
      {
        name: msg("Ice grows"),
        note: msg(
          "Follow the crack down the slope. As the water freezes, the ice takes up more space. Watch the gap between the walls.",
        ),
        x: 71,
        y: 61,
        trace: "M245.2 210.9 L293.5 306.5",
        params: { method: 0 },
        time: 0.55,
      },
      {
        name: msg("Wider joint"),
        note: msg(
          "Compare the final gap with the first one. A block may take many freezes and thaws to come loose. Here you see just one freeze.",
        ),
        x: 84,
        y: 90,
        trace: "M293.5 306.5 L349.7 394.0",
        params: { method: 0 },
        time: 1,
      },
    ],
  },
  "mass-movement": {
    title: msg("Why does a slump leave a step?"),
    file: "mass-movement.png",
    width: 1024,
    height: 456,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 15.14",
        "https://opentextbc.ca/geology/chapter/15-2-classification-of-mass-wasting/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Before the slide"),
        note: msg(
          "Start with the intact slope in 3D. Compare its crest with the sharp drop at the top left of the drawing.",
        ),
        x: 15,
        y: 13,
        trace: "M20.5 41.0 L143.4 41.0 L174.1 100.3",
        params: { rain: 0.15 },
        time: 0,
      },
      {
        name: msg("Rotation"),
        note: msg(
          "Water raises the pressure in the pores. As the slope fails, the block rotates along a curved surface. Which way does its top tilt?",
        ),
        x: 41,
        y: 52,
        trace: "M266.2 141.4 Q307.2 269.0 686.1 346.6",
        params: { rain: 1 },
        time: 0.48,
      },
      {
        name: msg("Toe"),
        note: msg(
          "Look for the bulge at the foot of the slope. Match it to the hollow left uphill.",
        ),
        x: 90,
        y: 84,
        trace: "M532.5 205.2 Q665.6 296.4 942.1 392.2",
        params: { rain: 1 },
        time: 1,
      },
    ],
  },
  glaciers: {
    title: msg("Can ice flow downhill while the glacier retreats?"),
    file: "glaciers.png",
    width: 1120,
    height: 522,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 16.10",
        "https://opentextbc.ca/geology/chapter/16-2-how-glaciers-work/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("High basin"),
        note: msg(
          "Snow builds up on the right. Follow the arrows from the upper basin toward the glacier tongue. Start with the longest glacier in 3D.",
        ),
        x: 83,
        y: 26,
        trace: "M1052.8 67.9 Q985.6 161.8 683.2 245.3",
        params: { view: 0, extent: 1, ice: 1 },
      },
      {
        name: msg("Balance line"),
        note: msg(
          "At the red line, annual gains and losses balance. Now shorten the glacier. Which way do the moving specks still travel?",
        ),
        x: 36,
        y: 44,
        trace: "M403.2 146.2 L403.2 276.7",
        params: { view: 0, extent: 0.54, ice: 1 },
      },
      {
        name: msg("Ice front"),
        note: msg(
          "Ice still moves downhill. The front retreats when ice melts faster than flow replaces it. Compare the shorter tongue with the ridge of debris beyond it.",
        ),
        x: 8,
        y: 85,
        trace: "M425.6 339.3 Q257.6 355.0 33.6 475.0",
        params: { view: 0, extent: 0.18, ice: 1 },
      },
    ],
  },
  "drainage-basin": {
    title: msg("Which streams feed Cawston Creek?"),
    file: "drainage-basin.png",
    width: 907,
    height: 703,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 13.4",
        "https://opentextbc.ca/geology/chapter/13-2-drainage-basins/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Tributary basin"),
        note: msg(
          "Start inside the red dashed line. Trace the small stream to the edge of its basin. The model shows a similar network in relief.",
        ),
        x: 90,
        y: 43,
        trace: "M843.5 309.3 Q825.4 281.2 780.0 309.3 L707.5 330.4 L644.0 309.3",
        params: { overlay: 1, feature: 1 },
      },
      {
        name: msg("Streams meet"),
        note: msg(
          "At the tip of the red outline, two channels meet. How many channels carry the water away from that point?",
        ),
        x: 67,
        y: 44,
        trace: "M644.0 309.3 L607.7 309.3 L507.9 232.0",
        params: { overlay: 1, feature: 2 },
      },
      {
        name: msg("Basin outlet"),
        note: msg(
          "Follow the creek west to the Similkameen River. Water from every branch inside the blue line can leave here.",
        ),
        x: 15,
        y: 38,
        trace:
          "M507.9 232.0 Q390.0 98.4 299.3 140.6 L272.1 182.8 L254.0 232.0 L199.5 210.9 L181.4 239.0 L136.1 267.1",
        params: { overlay: 1, feature: 3 },
      },
    ],
  },
  coasts: {
    title: msg("What survives when a headland wears away?"),
    file: "coasts.png",
    width: 820,
    height: 555,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 17.15",
        "https://opentextbc.ca/geology/chapter/17-2-landforms-of-coastal-erosion/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Headland"),
        note: msg(
          "In A the rocky points reach far into the sea. Look at the foot of the cliff in 3D. A cave cuts into one side.",
        ),
        x: 8,
        y: 29,
        trace: "M24.6 77.7 Q65.6 99.9 65.6 199.8",
        params: { view: 0, stage: 0 },
      },
      {
        name: msg("Arch"),
        note: msg(
          "In B the headlands are narrower. Turn the model until you can see water through the opening. What holds up the roof?",
        ),
        x: 91,
        y: 32,
        trace: "M713.4 111.0 Q738.0 222.0 770.8 111.0",
        params: { view: 0, stage: 1 },
      },
      {
        name: msg("Stack"),
        note: msg(
          "Once the roof collapses, a pillar stands offshore. Find the strip of water between it and the cliff.",
        ),
        x: 39,
        y: 82,
        trace: "M319.8 377.4 L319.8 455.1",
        params: { view: 0, stage: 2 },
      },
      {
        name: msg("Stump"),
        note: msg(
          "In D the coast is straighter. Look just below the waterline in the model for the low remnant of the pillar.",
        ),
        x: 61,
        y: 74,
        trace: "M451.0 382.9 Q500.2 432.9 549.4 382.9",
        params: { view: 0, stage: 3 },
      },
    ],
  },
  "seafloor-spreading": {
    title: msg("How far can new crust travel?"),
    file: "seafloor-spreading.png",
    width: 1286,
    height: 510,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 10.12",
        "https://opentextbc.ca/geology/chapter/10-3-geological-renaissance-of-the-mid-20th-century/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Ridge axis"),
        note: msg(
          "Start at the central peak in this historical sketch by Hess, redrawn by Earle. Find the youngest band in the model.",
        ),
        x: 50,
        y: 21,
        trace: "M643.0 357.0 L643.0 102.0",
        params: { rate: 20 },
        time: 0,
      },
      {
        name: msg("One flank"),
        note: msg(
          "Follow one side for a million years. With a total spreading rate of 20 mm per year, each side moves 10 km from the axis.",
        ),
        x: 66,
        y: 31,
        trace: "M655.9 153.0 L900.2 153.0",
        params: { rate: 20 },
        time: 1,
      },
      {
        name: msg("Faster spreading"),
        note: msg(
          "Now triple the rate. Compare bands of the same age on both sides. How has their width changed?",
        ),
        x: 31,
        y: 31,
        trace: "M630.1 153.0 L321.5 153.0 M655.9 153.0 L964.5 153.0",
        params: { rate: 60 },
        time: 1,
      },
    ],
  },
  "plate-boundaries": {
    title: msg("Where do volcanoes form?"),
    file: "plate-boundaries.png",
    width: 1172,
    height: 517,
    credits: [
      [
        "Steven Earle, after USGS, Physical Geology Fig. 4.3",
        "https://opentextbc.ca/geology/chapter/4-1-plate-tectonics-and-volcanism/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Ocean ridge"),
        note: msg(
          "Find the narrow rise in the middle of the ocean. The plates pull apart here. Follow the new crust on either side in 3D.",
        ),
        x: 50,
        y: 51,
        trace: "M586.0 413.6 L586.0 263.7 M574.3 299.9 L492.2 299.9 M597.7 299.9 L679.8 299.9",
        params: { boundary: 0, hotspot: 0, section: 1, ageMa: 0 },
      },
      {
        name: msg("Continental arc"),
        note: msg(
          "On the right a slab dives beneath the continent. Look inland from the trench to find the chain of volcanoes.",
        ),
        x: 75,
        y: 43,
        trace: "M703.2 258.5 Q726.6 367.1 961.0 475.6",
        params: { boundary: 1, hotspot: 0, section: 1, ageMa: 0 },
      },
      {
        name: msg("Ocean island"),
        note: msg(
          "The broad volcano left of the ridge sits within a plate. Turn on the hot spot and compare its position with the plate edge.",
        ),
        x: 31,
        y: 49,
        trace: "M363.3 444.6 L363.3 253.3",
        params: { boundary: 0, hotspot: 1, section: 0, ageMa: 0 },
      },
    ],
  },
  "wilson-cycle": {
    title: msg("How can an ocean start to close?"),
    file: "wilson-cycle.png",
    width: 1425,
    height: 1253,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 10.26",
        "https://opentextbc.ca/geology/chapter/10-4-plates-plate-motions-and-plate-boundary-processes/",
        "CC BY 4.0",
        cc + "by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Open ocean"),
        note: msg(
          "In A the coast and the ocean floor belong to the same plate. Follow the green layer across the margin.",
        ),
        x: 50,
        y: 18,
        trace: "M342.0 238.1 L1140.0 238.1",
        params: { stage: 2 },
      },
      {
        name: msg("First bend"),
        note: msg(
          "Compare the yellow sediment wedge in B with the break in C. The model picks up at C, when a slab starts to sink.",
        ),
        x: 57,
        y: 73,
        trace: "M926.2 889.6 Q598.5 927.2 456.0 1240.5",
        params: { stage: 3 },
      },
      {
        name: msg("Closing ocean"),
        note: msg(
          "The arrows in C now point toward each other. Continue in 3D. What happens to the width of the ocean as more seafloor sinks?",
        ),
        x: 86,
        y: 81,
        trace: "M1339.5 1014.9 L1125.8 1014.9 M85.5 952.3 L256.5 952.3",
        params: { stage: 4 },
      },
    ],
  },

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
