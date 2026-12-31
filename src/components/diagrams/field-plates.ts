import { msg } from "../../lib/i18n.ts";

type Credit = [author: string, link: string, license: string, terms: string];
export type Stop = {
  name: string;
  note: string;
  x: number;
  y: number;
  trace?: string;
  frame?: string;
  frameSize?: [width: number, height: number];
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
  contours: {
    title: msg("How steep is the climb?"),
    file: "/photos/verified/yosemite-topographic-sheet.jpg",
    width: 1280,
    height: 1011,
    credits: [
      [
        "USGS",
        "https://commons.wikimedia.org/wiki/File:Yosemite-creek-campground-topo.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Yosemite-creek-campground-topo.jpg",
      ],
    ],
    stops: [
      {
        name: msg("Close lines"),
        note: msg(
          "Look for the narrow strip of tightly packed contours on this Yosemite map. In the model, rotate the hill until its steep side faces you.",
        ),
        x: 59,
        y: 46,
        trace: "M704.0 444.8 L819.2 485.3",
        params: { place: 0, mode3d: 1, interval: 10 },
        frame: "/photos/verified/yosemite-topographic-sheet.jpg",
        frameSize: [1280, 1011],
      },
      {
        name: msg("Gentle slope"),
        note: msg(
          "Farther right the contours spread out. Flatten the model. Can you still pick out its steepest side without seeing the relief?",
        ),
        x: 83,
        y: 30,
        trace: "M972.8 242.6 L1177.6 353.9",
        params: { place: 0, mode3d: 0, interval: 10 },
        frame: "/photos/verified/yosemite-topographic-sheet.jpg",
        frameSize: [1280, 1011],
      },
      {
        name: msg("Contour interval"),
        note: msg(
          "The map stays fixed. In 3D double the height between contours. The hill keeps its shape even though fewer lines cross it.",
        ),
        x: 46,
        y: 54,
        trace: "M448.0 556.0 L691.2 556.0",
        params: { place: 0, mode3d: 1, interval: 20 },
        frame: "/photos/verified/yosemite-topographic-sheet.jpg",
        frameSize: [1280, 1011],
      },
    ],
  },
  "grid-references": {
    title: msg("Which number comes first?"),
    file: "/photos/verified/usgs-us-topo-utm-grid.jpg",
    width: 1440,
    height: 960,
    credits: [
      [
        "U.S. Geological Survey, US Topo 7.5-minute map for Covington, LA (2018)",
        "https://commons.wikimedia.org/wiki/File:USGS_Topo_Map_Covington,_LA_2018.pdf",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:USGS_Topo_Map_Covington,_LA_2018.pdf",
      ],
      [
        "Contains Ordnance Survey data © Crown copyright and database right",
        "https://commons.wikimedia.org/wiki/File:Ordnance_Survey_1-250000_-_NO.jpg",
        "Open Government Licence v3.0",
        "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
      ],
    ],
    stops: [
      {
        name: msg("Go east"),
        note: msg(
          "Find a vertical grid line on this map of Covington, Louisiana. Read its number at the top. In the practice grid, follow the easting first.",
        ),
        x: 40,
        y: 10,
        trace: "M100.8 86.4 L576.0 86.4 L576.0 518.4",
        params: { easting: 246, northing: 513, bng: 0 },
        frame: "/photos/verified/usgs-us-topo-utm-grid.jpg",
        frameSize: [1440, 960],
      },
      {
        name: msg("Then north"),
        note: msg(
          "Look along the left margin for northings. Raise the northing in the practice grid but keep the easting fixed. Which way does the marker move?",
        ),
        x: 7,
        y: 42,
        trace: "M100.8 777.6 L100.8 403.2 L576.0 403.2",
        params: { easting: 246, northing: 813, bng: 0 },
        frame: "/photos/verified/usgs-us-topo-utm-grid.jpg",
        frameSize: [1440, 960],
      },
      {
        name: msg("Another grid"),
        note: msg(
          "This map covers northeast Scotland. Switch to the British grid in the model. You still read east before north, but the reference belongs to another system.",
        ),
        x: 48,
        y: 51,
        trace: "M256.0 998.4 L614.4 998.4 L614.4 652.8",
        params: { easting: 246, northing: 813, bng: 1 },
        frame: "/photos/verified/os-northeast-scotland-grid.jpg",
        frameSize: [1280, 1280],
      },
    ],
  },
  graticule: {
    title: msg("Can two places share the same latitude?"),
    file: "/photos/verified/nasa-blue-marble-july.jpg",
    width: 1920,
    height: 960,
    credits: [
      [
        "Reto Stöckli, NASA Earth Observatory",
        "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/",
        "public domain",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("New York"),
        note: msg(
          "Start on the Atlantic coast of North America. Follow the parallel east from New York. Which part of Europe lies at about the same latitude?",
        ),
        x: 29.45,
        y: 27.4,
        trace: "M565.4 263.0 H940.8",
        params: { lat: 40.7, lon: -74 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
      {
        name: msg("Across the Atlantic"),
        note: msg(
          "Keep latitude fixed and move to central Spain. The globe turns through more than 70 degrees of longitude. Did you cross the equator?",
        ),
        x: 49,
        y: 27.4,
        trace: "M565.4 263.0 H940.8",
        params: { lat: 40.7, lon: -3.7 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
      {
        name: msg("Follow a meridian"),
        note: msg(
          "Stay on that longitude and head south. Find where the meridian crosses the equator in the Gulf of Guinea.",
        ),
        x: 49,
        y: 50,
        trace: "M940.8 263.0 V960.0",
        params: { lat: 0, lon: -3.7 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
    ],
  },
  "map-projections": {
    title: msg("How large is Greenland next to Africa?"),
    file: "/photos/verified/mercator-blue-marble.jpg",
    width: 1280,
    height: 992,
    credits: [
      [
        "Mdf",
        "https://commons.wikimedia.org/wiki/File:Mercator-projection.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Mercator-projection.jpg",
      ],
      [
        "Strebe",
        "https://commons.wikimedia.org/wiki/File:Mollweide_projection_SW.jpg",
        "CC BY-SA 3.0",
        "https://creativecommons.org/licenses/by-sa/3.0",
      ],
      [
        "Hondius, Jodocus; Rossi, Giuseppe Di.",
        "https://commons.wikimedia.org/wiki/File:Terrestrial_globe_gores._LOC_2008627640.tif",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Terrestrial_globe_gores._LOC_2008627640.tif",
      ],
    ],
    stops: [
      {
        name: msg("Mercator"),
        note: msg(
          "Compare Greenland with Africa on this Mercator map. Look at the circles in the model. Which ones grow most as the globe opens out?",
        ),
        x: 38,
        y: 17,
        trace: "M448.0 99.2 Q550.4 79.4 550.4 228.2 L473.6 277.8 Z",
        params: { projection: 0, morph: 1 },
        frame: "/photos/verified/mercator-blue-marble.jpg",
        frameSize: [1280, 992],
      },
      {
        name: msg("Equal area"),
        note: msg(
          "The photograph uses Mollweide. The model uses another equal-area projection with straight meridians. Compare the relative areas of Greenland and Africa again.",
        ),
        x: 54,
        y: 49,
        trace: "M601.6 219.0 Q768.0 206.1 819.2 347.8 L716.8 450.8 L665.6 347.8 Z",
        params: { projection: 1, morph: 1 },
        frame: "/photos/verified/mollweide-blue-marble.jpg",
        frameSize: [1280, 644],
      },
      {
        name: msg("Paper globe"),
        note: msg(
          "These tapered paper strips fit around a globe. Imagine joining their edges. Now fold the model halfway back toward a sphere and watch the gaps near the poles.",
        ),
        x: 31,
        y: 46,
        trace: "M396.8 72.2 Q332.8 301.0 396.8 529.8 Q460.8 301.0 396.8 72.2",
        params: { projection: 2, morph: 0.5 },
        frame: "/photos/verified/hondius-globe-gores-1615.jpg",
        frameSize: [1280, 602],
      },
    ],
  },
  "ocean-currents": {
    title: msg("Which way does water turn in each ocean?"),
    file: "/photos/verified/nasa-blue-marble-july.jpg",
    width: 1920,
    height: 960,
    credits: [
      [
        "Reto Stöckli, NASA Earth Observatory",
        "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/",
        "public domain",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("North Atlantic"),
        note: msg(
          "Start near Florida. Follow the Gulf Stream northeast, then trace the rest of the loop in 3D. The line on the satellite image is a sketch of the route.",
        ),
        x: 28,
        y: 35,
        trace:
          "M537.6 345.6 Q576.0 240.0 748.8 220.8 Q902.4 220.8 844.8 336.0 Q825.6 412.8 633.6 403.2 Q537.6 393.6 537.6 345.6",
        params: { basin: 0 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
      {
        name: msg("South Atlantic"),
        note: msg(
          "Cross the equator and follow the coast of Brazil south. Which way does the current turn as it heads toward southern Africa?",
        ),
        x: 39,
        y: 63,
        trace:
          "M748.8 576.0 Q710.4 691.2 883.2 691.2 Q1036.8 691.2 1017.6 614.4 Q1017.6 528.0 748.8 576.0",
        params: { basin: 1 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
      {
        name: msg("Indian Ocean"),
        note: msg(
          "Look east of Madagascar. Compare the sense of rotation with the South Atlantic. Use the moving markers to find the faster side.",
        ),
        x: 65,
        y: 63,
        trace:
          "M1248.0 595.2 Q1190.4 691.2 1420.8 691.2 Q1574.4 691.2 1555.2 595.2 Q1478.4 537.6 1248.0 595.2",
        params: { basin: 4 },
        frame: "/photos/verified/nasa-blue-marble-july.jpg",
        frameSize: [1920, 960],
      },
    ],
  },
  "cyclone-anticyclone": {
    title: msg("Where does air go near the ground?"),
    file: "/photos/verified/nws-surface-1998.jpg",
    width: 1247,
    height: 818,
    credits: [
      [
        "National Weather Service Office in Burlington, Vermont",
        "https://commons.wikimedia.org/wiki/File:NWS_Surface_map_1998-01-06.gif",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:NWS_Surface_map_1998-01-06.gif",
      ],
      [
        "NASA image courtesy Jeff Schmaltz, LANCE MODIS Rapid Response. Caption by Michon Scott.",
        "https://commons.wikimedia.org/wiki/File:Evan_Dec_16_2012_0135Z.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Evan_Dec_16_2012_0135Z.jpg",
      ],
    ],
    stops: [
      {
        name: msg("High pressure"),
        note: msg(
          "On this US weather chart the closed lines in the west surround a high. In the model, follow the air near the ground. Does it move inward or outward?",
        ),
        x: 24,
        y: 61,
        trace: "M286.8 490.8 Q324.2 458.1 349.2 507.2 T224.5 531.7",
        params: { anti: 1, sh: 0 },
        frame: "/photos/verified/nws-surface-1998.jpg",
        frameSize: [1247, 818],
      },
      {
        name: msg("Low pressure"),
        note: msg(
          "Find the low near the Gulf Coast. Keep the same hemisphere as you change pressure. Compare both the spin and the vertical motion.",
        ),
        x: 56,
        y: 79,
        trace: "M611.0 670.8 Q735.7 736.2 748.2 638.0 Q710.8 597.1 685.9 646.2",
        params: { anti: 0, sh: 0 },
        frame: "/photos/verified/nws-surface-1998.jpg",
        frameSize: [1247, 818],
      },
      {
        name: msg("Southern Hemisphere"),
        note: msg(
          "These clouds spiral around Cyclone Evan in the South Pacific. Switch hemispheres and watch the arrows. Does the rising air also change direction?",
        ),
        x: 48,
        y: 45,
        trace: "M235.2 448.0 Q509.6 281.6 646.8 627.2 Q637.0 832.0 470.4 716.8",
        params: { anti: 0, sh: 1 },
        frame: "/photos/verified/evan-2012-modis.jpg",
        frameSize: [980, 1280],
      },
    ],
  },
  "landform-types": {
    title: msg("What makes a landscape mountainous?"),
    file: "/photos/verified/himalaya-iss.jpg",
    width: 1280,
    height: 843,
    credits: [
      [
        "NASA",
        "https://commons.wikimedia.org/wiki/File:Himalayas.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Himalayas.jpg",
      ],
      [
        "Pseudopanax at English Wikipedia",
        "https://commons.wikimedia.org/wiki/File:Ahuriri_River_plain_in_autumn.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Ahuriri_River_plain_in_autumn.jpg",
      ],
    ],
    stops: [
      {
        name: msg("Mountain range"),
        note: msg(
          "Follow a snowy ridge in the Himalayas down to a neighboring valley. Compare that drop with the relief of a hill in the model.",
        ),
        x: 50,
        y: 36,
        trace: "M384.0 151.7 Q576.0 210.8 652.8 370.9 L729.6 522.7",
        params: { left: 0, right: 1 },
        frame: "/photos/verified/himalaya-iss.jpg",
        frameSize: [1280, 843],
      },
      {
        name: msg("River plain"),
        note: msg(
          "Trace the broad valley floor below the mountains. Compare the plain with a plateau. Which of the two can be high above sea level and still look flat?",
        ),
        x: 55,
        y: 68,
        trace: "M153.6 482.4 Q640.0 511.2 1126.4 468.0",
        params: { left: 3, right: 2 },
        frame: "/photos/verified/ahuriri-river-plain.jpg",
        frameSize: [1280, 720],
      },
      {
        name: msg("Basin or plain?"),
        note: msg(
          "The photo shows only part of the landscape. Turn both models and look for high ground around the edges. Where could water collect?",
        ),
        x: 30,
        y: 56,
        trace: "M128.0 309.6 Q384.0 525.6 755.2 417.6",
        params: { left: 4, right: 3 },
        frame: "/photos/verified/ahuriri-river-plain.jpg",
        frameSize: [1280, 720],
      },
    ],
  },
  "river-erosion": {
    title: msg("How can a waterfall move upstream?"),
    file: "/photos/verified/cwmorthin-plunge-pool.jpg",
    width: 1280,
    height: 854,
    credits: [
      [
        "Brian Deegan",
        "https://commons.wikimedia.org/wiki/File:Cwmorthin_Waterfall_and_Plunge_Pool_-_geograph.org.uk_-_6935615.jpg",
        "CC BY-SA 2.0",
        "https://creativecommons.org/licenses/by-sa/2.0",
      ],
      [
        "Karthoo",
        "https://commons.wikimedia.org/wiki/File:Wutachschlucht_Ausblick_Felsengalerie.jpg",
        "CC BY 4.0",
        "https://creativecommons.org/licenses/by/4.0",
      ],
    ],
    stops: [
      {
        name: msg("Plunge pool"),
        note: msg(
          "Follow the falling water to the dark pool. In the model, find the softer rock behind the falling water.",
        ),
        x: 49,
        y: 64,
        trace: "M640.0 316.0 L627.2 538.0 Q678.4 614.9 768.0 589.3",
        params: { feature: 0, retreat: 0.05 },
        frame: "/photos/verified/cwmorthin-plunge-pool.jpg",
        frameSize: [1280, 854],
      },
      {
        name: msg("Overhang"),
        note: msg(
          "Look at the lip of the fall. As the lower rock wears away, the ledge loses support. Advance the model and check where the new lip forms.",
        ),
        x: 49,
        y: 37,
        trace: "M550.4 307.4 L691.2 307.4",
        params: { feature: 0, retreat: 0.9 },
        frame: "/photos/verified/cwmorthin-plunge-pool.jpg",
        frameSize: [1280, 854],
      },
      {
        name: msg("Gorge walls"),
        note: msg(
          "Compare these steep walls with the sides of the valley in 3D. Which valley opens out more toward the top?",
        ),
        x: 54,
        y: 68,
        trace: "M201.6 358.4 L422.4 947.2 L566.4 947.2 L739.2 460.8",
        params: { feature: 2, retreat: 0.9 },
        frame: "/photos/verified/wutach-gorge.jpg",
        frameSize: [960, 1280],
      },
    ],
  },
  "river-capture": {
    title: msg("Why is this valley so wide for such a small stream?"),
    file: "/photos/verified/aitrach-valley.jpg",
    width: 1280,
    height: 853,
    credits: [
      [
        "Ustill",
        "https://commons.wikimedia.org/wiki/File:Trockental_Feldbergdonau-Aitrachtal_Schwaebische-Alb.jpg",
        "CC BY-SA 3.0 de",
        "https://creativecommons.org/licenses/by-sa/3.0/de/deed.en",
      ],
      [
        "DanHobley",
        "https://commons.wikimedia.org/wiki/File:Wind_gap_in_Karu_valley,_Ladakh.JPG",
        "CC BY-SA 3.0",
        "https://creativecommons.org/licenses/by-sa/3.0",
      ],
      [
        "Dave Fergusson",
        "https://commons.wikimedia.org/wiki/File:Misfit_stream.jpg",
        "CC BY-SA 2.0",
        "https://creativecommons.org/licenses/by-sa/2.0",
      ],
    ],
    stops: [
      {
        name: msg("Two outlets"),
        note: msg(
          "Start with the broad floor of the Aitrach valley. In the model, follow each stream to its own outlet before either changes course.",
        ),
        x: 44,
        y: 61,
        trace: "M192.0 528.9 L1126.4 477.7",
        params: { stage: 0 },
        frame: "/photos/verified/aitrach-valley.jpg",
        frameSize: [1280, 853],
      },
      {
        name: msg("Low pass"),
        note: msg(
          "Find the notch between the hills. A pass like this can mark a former river route. Watch the head of the lower stream approach the divide in 3D.",
        ),
        x: 50,
        y: 27,
        trace: "M320.0 192.0 L640.0 307.2 L947.2 153.6",
        params: { stage: 1 },
        frame: "/photos/verified/wind-gap-karu.jpg",
        frameSize: [1280, 960],
      },
      {
        name: msg("Small stream"),
        note: msg(
          "Follow the winding stream across this broad valley. In the model, trace the water that used to reach the eastern outlet. Where does it go now?",
        ),
        x: 43,
        y: 67,
        trace: "M332.8 244.8 Q192.0 259.2 307.2 288.0 T166.4 345.6",
        params: { stage: 2 },
        frame: "/photos/verified/misfit-gleann-nan-eun.jpg",
        frameSize: [640, 480],
      },
    ],
  },
  "soil-profile": {
    title: msg("Which layers stand out in a soil pit?"),
    file: "/photos/verified/karelian-podzolic-soil.jpg",
    width: 655,
    height: 1280,
    credits: [
      [
        "The original uploader was Michaila vnuk at Ukrainian Wikipedia.",
        "https://commons.wikimedia.org/wiki/File:Podzols.JPG",
        "CC BY-SA 3.0",
        "https://creativecommons.org/licenses/by-sa/3.0",
      ],
      [
        "Soil Science on Flickr",
        "https://commons.wikimedia.org/wiki/File:Aridic_Calciustoll_(coarse-loamy,_carbonatic,_isohyperthermic).jpg",
        "CC BY 2.0",
        "https://creativecommons.org/licenses/by/2.0",
      ],
      [
        "Samuel Rios, USDA NRCS",
        "https://commons.wikimedia.org/wiki/File:Soil_Survey_(20210204-SR-NRCS-001).jpg",
        "public domain",
        "https://commons.wikimedia.org/wiki/File:Soil_Survey_(20210204-SR-NRCS-001).jpg",
      ],
    ],
    stops: [
      {
        name: msg("A pale band"),
        note: msg(
          "This podzolic soil has a pale layer below the litter. Compare it with the brown soil in 3D. Which layers can you match by color alone?",
        ),
        x: 38,
        y: 19,
        trace: "M150.7 243.2 L497.8 243.2",
        params: { profile: 0 },
        frame: "/photos/verified/karelian-podzolic-soil.jpg",
        frameSize: [655, 1280],
      },
      {
        name: msg("Dark topsoil"),
        note: msg(
          "Start at the grass roots and move down the measuring tape. Compare the thickness of the surface horizon with the Mollisol example.",
        ),
        x: 44,
        y: 26,
        trace: "M563.2 60.5 L563.2 441.1",
        params: { profile: 1 },
        frame: "/photos/verified/ponce-calciustoll.jpg",
        frameSize: [1280, 865],
      },
      {
        name: msg("Red subsoil"),
        note: msg(
          "In this Oxisol the red color continues well below the roots. Look for the deepest weathered layer in the model.",
        ),
        x: 46,
        y: 65,
        trace: "M440.7 217.6 L440.7 1126.4",
        params: { profile: 2 },
        frame: "/photos/verified/nipe-oxisol.jpg",
        frameSize: [958, 1280],
      },
    ],
  },
  "soil-erosion": {
    title: msg("How does a grain of soil leave a field?"),
    file: "/photos/verified/nrcs-raindrop-soil-splash.jpg",
    width: 1280,
    height: 914,
    credits: [
      [
        "US Navy, USDA NRCS Photo Gallery, NRCSIA99138",
        "https://commons.wikimedia.org/wiki/File:NRCSIA99138_-_Iowa_(2977)(NRCS_Photo_Gallery).tif",
        "public domain",
        "https://commons.wikimedia.org/wiki/File:NRCSIA99138_-_Iowa_(2977)(NRCS_Photo_Gallery).tif",
      ],
      [
        "Till Niermann (User:Till.niermann)",
        "https://commons.wikimedia.org/wiki/File:Loess_landscape_china.jpg",
        "CC BY-SA 3.0",
        "https://creativecommons.org/licenses/by-sa/3.0/",
      ],
      [
        "Arthur Rothstein",
        "https://commons.wikimedia.org/wiki/File:Dust_bowl,_Texas_Panhandle,_TX_fsa.8b27276_edit.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Dust_bowl,_Texas_Panhandle,_TX_fsa.8b27276_edit.jpg",
      ],
    ],
    stops: [
      {
        name: msg("First splash"),
        note: msg(
          "Look for the tiny particles above the ground. A single drop can loosen them. Start with the bare plot and follow the first rain.",
        ),
        x: 67,
        y: 38,
        trace: "M550.4 658.1 Q665.6 109.7 960.0 466.1",
        params: { veg: 0, wind: 0 },
        frame: "/photos/verified/nrcs-raindrop-soil-splash.jpg",
        frameSize: [1280, 914],
        time: 0.15,
      },
      {
        name: msg("Runoff paths"),
        note: msg(
          "Follow a narrow channel downhill. Now add vegetation in the model. Compare the amount of soil that leaves each plot.",
        ),
        x: 43,
        y: 55,
        trace: "M409.6 316.0 Q614.4 478.2 678.4 674.7",
        params: { veg: 1, wind: 0 },
        frame: "/photos/verified/shanxi-loess-hills.jpg",
        frameSize: [1280, 854],
        time: 0.9,
      },
      {
        name: msg("Wind transport"),
        note: msg(
          "Find the leading edge of the dust cloud. Change the model to wind and watch the exposed grains. Which ones get past the vegetation?",
        ),
        x: 60,
        y: 50,
        trace: "M217.6 590.9 Q512.0 285.9 1088.0 524.1",
        params: { veg: 1, wind: 1 },
        frame: "/photos/verified/dustbowl-texas-rothstein.jpg",
        frameSize: [1280, 953],
        time: 0.75,
      },
    ],
  },
  volcanoes: {
    title: msg("Where does lava reach the surface?"),
    file: "/photos/verified/fuji-kawaguchiko.jpg",
    width: 1280,
    height: 857,
    credits: [
      [
        "Midori",
        "https://commons.wikimedia.org/wiki/File:Lake_Kawaguchiko_Sakura_Mount_Fuji_4.JPG",
        "CC BY 3.0",
        "https://creativecommons.org/licenses/by/3.0",
      ],
      [
        "United States Geological Survey",
        "https://commons.wikimedia.org/wiki/File:Kamoamoa_2011-03-05_Puu_Oo_background.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Kamoamoa_2011-03-05_Puu_Oo_background.jpg",
      ],
      [
        "USGS",
        "https://commons.wikimedia.org/wiki/File:Pinatubo91_marella_river_pyroclastic_flow_deposits_07-01-91.jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Pinatubo91_marella_river_pyroclastic_flow_deposits_07-01-91.jpg",
      ],
    ],
    stops: [
      {
        name: msg("Central vent"),
        note: msg(
          "Follow the skyline up Mount Fuji. In 3D, open the cone to see how a central vent feeds the summit.",
        ),
        x: 49,
        y: 40,
        trace: "M268.8 488.5 L614.4 291.4 L960.0 488.5",
        params: { real: 0, fissure: 0, visc: 0.8, gas: 0.35 },
        frame: "/photos/verified/fuji-kawaguchiko.jpg",
        frameSize: [1280, 857],
        slice: 0.58,
      },
      {
        name: msg("Fissure"),
        note: msg(
          "Look for the glowing line at Kamoamoa. Switch to a fissure eruption. How does the lava spread when it starts along a crack?",
        ),
        x: 55,
        y: 60,
        trace: "M504.0 576.0 L732.0 392.0",
        params: { real: 0, fissure: 1, visc: 0.1, gas: 0.25 },
        frame: "/photos/verified/kamoamoa-fissure-2011.jpg",
        frameSize: [1200, 800],
        slice: 0,
      },
      {
        name: msg("Valley deposits"),
        note: msg(
          "Pale deposits fill the valley at Pinatubo. Return to the central vent and raise the gas content. Follow the material that descends the flanks.",
        ),
        x: 47,
        y: 59,
        trace: "M806.4 366.8 Q563.2 426.5 345.6 648.3",
        params: { real: 0, fissure: 0, visc: 0.85, gas: 0.95 },
        frame: "/photos/verified/pinatubo-pyroclastic-deposits.jpg",
        frameSize: [1280, 853],
        time: 0.8,
        slice: 0,
      },
    ],
  },
  "soil-catena": {
    title: msg("Where does soil collect on a slope?"),
    file: "/photos/verified/berder-ranker.jpg",
    width: 1280,
    height: 960,
    credits: [
      [
        "CWALTER",
        "https://commons.wikimedia.org/wiki/File:2013-morbihan-ile-berder-rankosol-granite0109.jpg",
        "CC BY-SA 4.0",
        "https://creativecommons.org/licenses/by-sa/4.0",
      ],
      [
        "Plorpy2",
        "https://commons.wikimedia.org/wiki/File:GleyClay.jpg",
        "CC0",
        "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
      ],
    ],
    stops: [
      {
        name: msg("Shallow soil"),
        note: msg(
          "Find the rock close to the surface. Compare that thin cover with the soil on the crest in 3D. Begin with a gentle slope.",
        ),
        x: 35,
        y: 52,
        trace: "M448.0 211.2 L448.0 566.4",
        params: { slope: 0.2 },
        frame: "/photos/verified/berder-ranker.jpg",
        frameSize: [1280, 960],
      },
      {
        name: msg("Steeper slope"),
        note: msg(
          "Keep the photo for reference and steepen the model. Which profile loses the most thickness as material moves downhill?",
        ),
        x: 69,
        y: 55,
        trace: "M307.2 345.6 Q601.6 393.6 985.6 624.0",
        params: { slope: 0.8 },
        frame: "/photos/verified/berder-ranker.jpg",
        frameSize: [1280, 960],
      },
      {
        name: msg("Wet ground"),
        note: msg(
          "Compare the gray and rusty patches. They record changes in oxygen availability. Where would water linger longest along the model slope?",
        ),
        x: 38,
        y: 63,
        trace: "M300.3 780.8 L912.5 780.8",
        params: { slope: 1 },
        frame: "/photos/verified/gley-redox-samples.jpg",
        frameSize: [1155, 1280],
      },
    ],
  },
  periglacial: {
    title: msg("What lies under these polygons?"),
    file: "/photos/verified/noatak-patterned-ground.jpg",
    width: 1280,
    height: 854,
    credits: [
      [
        "NPS Photo",
        "https://commons.wikimedia.org/wiki/File:Polygon_patterns_on_the_tundra_develop_from_yearly_freeze-thaw_cycles._Wedges_of_ice_that_extend_vertically_into_the_ground_(c4f83de0-1dd8-b71c-07b5-b2f3b36bcc0e).jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Polygon_patterns_on_the_tundra_develop_from_yearly_freeze-thaw_cycles._Wedges_of_ice_that_extend_vertically_into_the_ground_(c4f83de0-1dd8-b71c-07b5-b2f3b36bcc0e).jpg",
      ],
    ],
    stops: [
      {
        name: msg("From above"),
        note: msg(
          "Find two adjacent polygons in this Alaska landscape. Look for the same shared edge in the overhead model.",
        ),
        x: 60,
        y: 56,
        trace: "M473.6 341.6 L614.4 247.7 L819.2 333.1 L742.4 520.9 L499.2 495.3 Z",
        params: { view: 1, cycles: 0.55 },
        frame: "/photos/verified/noatak-patterned-ground.jpg",
        frameSize: [1280, 854],
        time: 0.7,
      },
      {
        name: msg("Winter crack"),
        note: msg(
          "Imagine cutting across one edge. The winter section shows ice beneath the crack. How far down does the wedge reach?",
        ),
        x: 46,
        y: 45,
        trace: "M409.6 375.8 L819.2 367.2",
        params: { view: 0, cycles: 0.55 },
        frame: "/photos/verified/noatak-patterned-ground.jpg",
        frameSize: [1280, 854],
        time: 0.8,
      },
      {
        name: msg("Summer thaw"),
        note: msg(
          "Keep the wedge size fixed and move to summer. The shallow active layer thaws. How much ice remains below it?",
        ),
        x: 48,
        y: 64,
        trace: "M358.4 538.0 L883.2 538.0",
        params: { view: 0, cycles: 0.55 },
        frame: "/photos/verified/noatak-patterned-ground.jpg",
        frameSize: [1280, 854],
        time: 0.44,
      },
    ],
  },
  "storm-surge": {
    title: msg("Why does water pile up on a shallow shelf?"),
    file: "/photos/verified/place-us-la.jpg",
    width: 1280,
    height: 792,
    credits: [
      [
        "Jesse Allen, NASA Earth Observatory",
        "https://commons.wikimedia.org/wiki/File:Hurricane_Katrina_Erodes_the_U.S._Gulf_Coast,_Natural_Hazards_DVIDS762243.jpg",
        "public domain",
        "https://commons.wikimedia.org/wiki/File:Hurricane_Katrina_Erodes_the_U.S._Gulf_Coast,_Natural_Hazards_DVIDS762243.jpg",
      ],
      [
        "NOAA Photo Library",
        "https://commons.wikimedia.org/wiki/File:Wea04170_(9630442296).jpg",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Wea04170_(9630442296).jpg",
      ],
    ],
    stops: [
      {
        name: msg("Before the storm"),
        note: msg(
          "Find the Mississippi delta where the river meets the Gulf. Start the model with no onshore wind and no pressure drop. Note the waterline.",
        ),
        x: 58,
        y: 38,
        trace: "M499.2 198.0 Q640.0 269.3 832.0 332.6",
        params: { wind: 0, pressure: 0, depth: 60 },
        frame: "/photos/verified/place-us-la.jpg",
        frameSize: [1280, 792],
      },
      {
        name: msg("Onshore wind"),
        note: msg(
          "The road follows the coast on the Bolivar Peninsula. Trace the direction from sea to land. Apply wind in that direction over a deep shelf in 3D.",
        ),
        x: 56,
        y: 59,
        trace: "M1088.0 605.6 L576.0 460.6",
        params: { wind: 35, pressure: 0, depth: 60 },
        frame: "/photos/verified/ike-bolivar-surge.jpg",
        frameSize: [1280, 853],
      },
      {
        name: msg("Shallow shelf"),
        note: msg(
          "Keep wind speed fixed and reduce the depth to 10 m. Compare how far the water reaches inland. This experiment isolates depth and does not reconstruct Hurricane Ike.",
        ),
        x: 42,
        y: 56,
        trace: "M1088.0 605.6 L281.6 383.9",
        params: { wind: 35, pressure: 0, depth: 10 },
        frame: "/photos/verified/ike-bolivar-surge.jpg",
        frameSize: [1280, 853],
      },
    ],
  },

  tides: {
    title: msg("When do the Sun and Moon pull along the same line?"),
    file: "tidal300.png",
    width: 1024,
    height: 600,
    credits: [
      [
        "NASA, Vi Nguyen, stills from Lunar and Solar Tides",
        "https://science.nasa.gov/moon/tides/",
        "NASA media guidelines",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("New moon"),
        note: msg(
          "The Moon lies between Earth and the Sun. Their tidal effects line up. Check the range in the model before moving on.",
        ),
        x: 82,
        y: 50,
        trace: "M573.4 300.0 L1003.5 300.0",
        params: {},
        time: 0,
        frame: "tidal300.png",
      },
      {
        name: msg("First quarter"),
        note: msg(
          "The directions to the Sun and Moon now form a right angle. Compare the smaller tidal range with your first reading.",
        ),
        x: 55,
        y: 8,
        trace: "M563.2 36.0 L563.2 300.0 L1003.5 300.0",
        params: {},
        time: 0.25,
        frame: "tidal350.png",
      },
      {
        name: msg("Full moon"),
        note: msg(
          "The Moon is on the other side of Earth. The three bodies line up again. Is the range closer to the new moon or the first quarter value?",
        ),
        x: 29,
        y: 50,
        trace: "M297.0 300.0 L1003.5 300.0",
        params: {},
        time: 0.5,
        frame: "tidal50.png",
      },
      {
        name: msg("Last quarter"),
        note: msg(
          "Find the right angle again. In the model, follow one place on the rotating Earth. The monthly change in tidal range is slower than the rise and fall at that place.",
        ),
        x: 55,
        y: 92,
        trace: "M563.2 570.0 L563.2 300.0 L1003.5 300.0",
        params: {},
        time: 0.75,
        frame: "tidal150.png",
      },
    ],
  },
  eclipses: {
    title: msg("Why does a bright ring sometimes remain?"),
    file: "shadow40.jpg",
    width: 853,
    height: 285,
    credits: [
      [
        "NASA, Joseph Matus, Bill Dunford and Bill Ingalls",
        "https://science.nasa.gov/eclipses/types/",
        "NASA media guidelines",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("Total"),
        note: msg(
          "On the left the Moon covers the bright solar disk. In 3D, follow the narrow dark cone all the way to Earth.",
        ),
        x: 17,
        y: 50,
        trace: "M145.0 34.2 A106.6 106.9 0.0 2.9 8.5 48.2 102.4",
        params: { eclipse: 1, shadow: 1, align: 0, node: 0, distance: 356500 },
        time: 0.5,
      },
      {
        name: msg("Annular"),
        note: msg(
          "Keep the alignment but move the Moon farther away. Its apparent disk shrinks. Where does the tip of the dark cone end now?",
        ),
        x: 50,
        y: 50,
        trace: "M426.5 22.8 A119.4 119.7 0.0 2.9 8.5 142.2 68.2",
        params: { eclipse: 1, shadow: 1, align: 0, node: 0, distance: 406700 },
        time: 0.5,
      },
      {
        name: msg("Partial"),
        note: msg(
          "The photo on the right shows a bright crescent. In this example the central shadow misses Earth. Look for the wider, lighter part of the shadow that still reaches it.",
        ),
        x: 91,
        y: 50,
        trace: "M673.9 37.0 Q827.4 142.5 673.9 250.8",
        params: { eclipse: 1, shadow: 1, align: 0, node: 12, distance: 384400 },
        time: 0.5,
      },
    ],
  },
  "solar-system": {
    title: msg("How do you fit eight planets in one picture?"),
    file: "scales39.jpg",
    width: 2925,
    height: 2229,
    credits: [
      [
        "NASA, Solar System Scales",
        "https://science.nasa.gov/resource/solar-system-scales-artists-concept/",
        "NASA media guidelines",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("Inner planets"),
        note: msg(
          "Find Earth in the small cluster on the left. The artist enlarged all the planets relative to their orbits. Compare the four inner paths in 3D.",
        ),
        x: 15,
        y: 22,
        trace: "M175.5 468.1 L292.5 579.5 L438.8 490.4 L585.0 557.2",
        params: { view: 0, outer: 0, planet: 2, span: 2 },
      },
      {
        name: msg("Jupiter"),
        note: msg(
          "Jupiter dominates the picture. In the size comparison, estimate how many Earths would fit side by side across its diameter.",
        ),
        x: 38,
        y: 36,
        trace: "M614.2 802.4 L1579.5 802.4",
        params: { view: 1, outer: 1, planet: 4, span: 2 },
      },
      {
        name: msg("Outer orbits"),
        note: msg(
          "Look for blue Neptune above Saturn’s rings. Switch back to orbits and follow Neptune for 165 years. How many trips does Earth make in that time?",
        ),
        x: 81,
        y: 20,
        trace: "M2018.2 535.0 L2369.2 445.8",
        params: { view: 0, outer: 1, planet: 7, span: 165 },
        time: 0,
      },
    ],
  },
  "universe-scale": {
    title: msg("How long would a flash of light take?"),
    file: "sizes39.jpg",
    width: 2020,
    height: 660,
    credits: [
      [
        "NASA and Lunar and Planetary Institute, Solar System Sizes",
        "https://science.nasa.gov/resource/solar-system-sizes/",
        "NASA media guidelines",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("From Earth"),
        note: msg(
          "Find Earth, the third small planet from the left. The lineup compares sizes. Use the model to send a light signal from Earth to the Moon.",
        ),
        x: 18,
        y: 50,
        trace: "M181.8 330.0 L363.6 330.0",
        params: { zoom: 0 },
        time: 0,
      },
      {
        name: msg("Across one orbit radius"),
        note: msg(
          "The bright edge on the left belongs to the Sun. The gap in this picture is compressed. Read the light travel time for one astronomical unit in 3D.",
        ),
        x: 3,
        y: 50,
        trace: "M60.6 330.0 L363.6 330.0",
        params: { zoom: 1 },
        time: 0,
      },
      {
        name: msg("Beyond the picture"),
        note: msg(
          "The nearest star beyond the Sun lies far outside this frame. Watch the clock change units when you send the signal toward Proxima Centauri.",
        ),
        x: 96,
        y: 50,
        trace: "M1494.8 330.0 L1999.8 330.0",
        params: { zoom: 2 },
        time: 0,
      },
    ],
  },
  "continental-drift": {
    title: msg("How did the same fossils end up across an ocean?"),
    file: "fossil.png",
    width: 577,
    height: 443,
    credits: [
      [
        "USGS, fossil evidence on Gondwana",
        "https://commons.wikimedia.org/wiki/File:Snider-Pellegrini_Wegener_fossil_map-i18n.png",
        "Public domain",
        "https://commons.wikimedia.org/wiki/File:Snider-Pellegrini_Wegener_fossil_map-i18n.png",
      ],
    ],
    stops: [
      {
        name: msg("South America"),
        note: msg(
          "The blue band marks Mesosaurus fossils. Locate Brazil on the present globe. What separates its fossil sites from those in southern Africa?",
        ),
        x: 35,
        y: 74,
        trace: "M196.2 336.7 L225.0 305.7",
        params: { ageMa: 0, fossils: 1 },
      },
      {
        name: msg("South Atlantic"),
        note: msg(
          "Move back in time. Watch the Atlantic narrow between Brazil and Namibia. The map shows the older arrangement you are approaching.",
        ),
        x: 41,
        y: 66,
        trace: "M201.9 332.2 L265.4 261.4",
        params: { ageMa: 100, fossils: 1 },
      },
      {
        name: msg("Gondwana"),
        note: msg(
          "Now the ends of the blue band lie close together. Follow the green plant fossils from South America across Africa to Antarctica and Australia.",
        ),
        x: 65,
        y: 61,
        trace: "M173.1 310.1 L317.4 172.8 Q415.4 124.0 375.1 261.4 Q357.7 292.4 525.1 279.1",
        params: { ageMa: 250, fossils: 1 },
      },
    ],
  },
  "geologic-time": {
    title: msg("How much of Earth’s history fits at the right edge?"),
    file: "g8-1_1.png",
    width: 1283,
    height: 201,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 8.3",
        "https://opentextbc.ca/geology/chapter/8-1-the-geological-time-scale/",
        "CC BY 4.0",
        "https://creativecommons.org/licenses/by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Archean"),
        note: msg(
          "Start in the purple band. Find the 3,500 million year mark on the coil. The textbook rounds Earth’s age to 4,600 million years. The model uses 4,540 million.",
        ),
        x: 24,
        y: 53,
        trace: "M179.6 106.5 L577.4 106.5",
        params: { window: 0, position: 0.2290748898678414 },
      },
      {
        name: msg("Proterozoic"),
        note: msg(
          "Follow the long red band. Even a billion years before the present, Earth was already more than three billion years old.",
        ),
        x: 75,
        y: 53,
        trace: "M577.4 106.5 L1116.2 106.5",
        params: { window: 0, position: 0.7797356828193833 },
      },
      {
        name: msg("Phanerozoic"),
        note: msg(
          "The blue strip is only the last part of the timeline. Expand it to fill the coil. Can you find the boundary 66 million years ago?",
        ),
        x: 92,
        y: 53,
        trace: "M1116.2 106.5 L1270.2 106.5",
        params: { window: 1, position: 0.8775055679287305 },
      },
    ],
  },

  hydrograph: {
    title: msg("Which parts of this neighborhood shed rain fastest?"),
    file: "impervious.jpg",
    width: 1100,
    height: 712,
    credits: [
      [
        "USGS Water Science School",
        "https://www.usgs.gov/media/images/impervious-areas-affect-rainfall-runoff-flooding-and-water-quality",
        "Public domain",
        "https://www.usgs.gov/media/images/impervious-areas-affect-rainfall-runoff-flooding-and-water-quality",
      ],
    ],
    stops: [
      {
        name: msg("Woodland"),
        note: msg(
          "Start among the trees on the left. Leaves intercept rain and roots leave paths into the soil. Check when the river peaks in a mostly wooded basin.",
        ),
        x: 11,
        y: 65,
        trace: "M99.0 455.7 Q143.0 413.0 198.0 391.6",
        params: { urban: 0.05, rain: 1 },
      },
      {
        name: msg("New streets"),
        note: msg(
          "Find the new roofs and streets in the foreground. Keep the rain unchanged and increase the built area. What happens to the time between the rain peak and the river peak?",
        ),
        x: 55,
        y: 81,
        trace: "M550.0 640.8 L605.0 534.0 L473.0 469.9",
        params: { urban: 0.45, rain: 1 },
      },
      {
        name: msg("Parking lots"),
        note: msg(
          "Look across the highway at the parking lots. Compare a heavily paved basin with the first run. Which has the higher peak flow?",
        ),
        x: 34,
        y: 22,
        trace: "M539.0 128.2 L407.0 149.5 L319.0 213.6",
        params: { urban: 0.9, rain: 1 },
      },
    ],
  },
  "river-hydrology": {
    title: msg("Why does the river keep flowing after a storm?"),
    file: "melt.png",
    width: 1574,
    height: 1002,
    credits: [
      [
        "USGS, North Fork American River",
        "https://www.usgs.gov/media/images/snowmelt-can-contribute-a-lot-water-a-river-spring",
        "Public domain",
        "https://www.usgs.gov/media/images/snowmelt-can-contribute-a-lot-water-a-river-spring",
      ],
    ],
    stops: [
      {
        name: msg("Winter spikes"),
        note: msg(
          "The California gauge recorded several sharp winter peaks. Compare those with the broader spring rises. The model uses an invented year to separate rain from snowmelt.",
        ),
        x: 31,
        y: 46,
        trace: "M456.5 901.8 L503.7 400.8 L519.4 871.7",
        params: { dam: 0 },
        time: 0.06,
      },
      {
        name: msg("Spring melt"),
        note: msg(
          "After the spikes, look for weeks of sustained flow. In 3D, follow the snow-fed river through spring. Where was that water during winter?",
        ),
        x: 39,
        y: 80,
        trace: "M550.9 841.7 L598.1 791.6 L629.6 871.7 L676.8 811.6 L708.3 901.8",
        params: { dam: 0 },
        time: 0.38,
      },
      {
        name: msg("Reservoir"),
        note: msg(
          "Keep the same model date and add a reservoir. Compare the blue curve with its dashed counterpart. Which peak comes later? The gauge trace stays fixed.",
        ),
        x: 55,
        y: 32,
        trace: "M787.0 871.7 L865.7 320.6 L881.4 841.7",
        params: { dam: 1 },
        time: 0.38,
      },
    ],
  },
  karst: {
    title: msg("Where did the stream disappear?"),
    file: "g14-2_4.png",
    width: 1080,
    height: 518,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 14.9",
        "https://opentextbc.ca/geology/chapter/14-2-groundwater-flow/",
        "CC BY 4.0",
        "https://creativecommons.org/licenses/by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Open joints"),
        note: msg(
          "Look for the thin openings at the surface. Rainwater enters the limestone here. Find a similar gap between the blocks in 3D.",
        ),
        x: 6,
        y: 14,
        trace: "M43.2 41.4 L75.6 124.3 L140.4 191.7",
        params: { cutaway: 0, joint: 0.06 },
      },
      {
        name: msg("Cave passage"),
        note: msg(
          "Open the cutaway. Above the water table the stream can flow along a cave floor with air overhead. Follow the water down the steps.",
        ),
        x: 25,
        y: 65,
        trace: "M140.4 191.7 L162.0 284.9 L280.8 341.9 L324.0 378.1",
        params: { cutaway: 1, joint: 0.06 },
      },
      {
        name: msg("Spring"),
        note: msg(
          "Follow the passage to the valley floor. The water returns to daylight there. Widen the joints in 3D to see where the route starts.",
        ),
        x: 51,
        y: 78,
        trace: "M324.0 378.1 L486.0 404.0 L572.4 404.0",
        params: { cutaway: 1, joint: 0.12 },
      },
    ],
  },
  "river-deposition": {
    title: msg("Why is one bank steeper than the other?"),
    file: "g13-3_0.png",
    width: 1177,
    height: 432,
    credits: [
      [
        "Steven Earle, Physical Geology Fig. 13.14",
        "https://opentextbc.ca/geology/chapter/13-3-stream-erosion-and-deposition/",
        "CC BY 4.0",
        "https://creativecommons.org/licenses/by/4.0/",
      ],
    ],
    stops: [
      {
        name: msg("Outer bank"),
        note: msg(
          "Find B on the bend. The fastest flow lies near the outer bank. Turn the model to look at the steep bank across from the sand bar.",
        ),
        x: 29,
        y: 31,
        trace: "M188.3 30.2 Q435.5 121.0 247.2 259.2",
        params: { feature: 0, grain: 40, flood: 0 },
      },
      {
        name: msg("Point bar"),
        note: msg(
          "On the lower section, the left bank slopes gently into slower water. Compare the settling of a finer grain in the separate tube.",
        ),
        x: 55,
        y: 75,
        trace: "M459.0 254.9 Q553.2 276.5 623.8 341.3 L800.4 388.8",
        params: { feature: 0, grain: 15, flood: 0 },
      },
      {
        name: msg("Beyond the bank"),
        note: msg(
          "The sketch stops at the channel edge. In 3D, let water spill over it. Where does sand settle when the current spreads out across the floodplain?",
        ),
        x: 87,
        y: 60,
        trace: "M941.6 384.5 Q1024.0 367.2 1024.0 263.5 L1153.5 263.5",
        params: { feature: 1, grain: 40, flood: 1 },
      },
    ],
  },
  "soil-texture": {
    title: msg("Where do the three grain sizes meet?"),
    file: "texture.png",
    width: 916,
    height: 878,
    credits: [
      [
        "USDA, Soil texture triangle in Physical Geology Fig. 5.14",
        "https://opentextbc.ca/geology/chapter/5-4-weathering-and-the-formation-of-soil/",
        "Public domain",
        "https://opentextbc.ca/geology/chapter/5-4-weathering-and-the-formation-of-soil/",
      ],
    ],
    stops: [
      {
        name: msg("Loam"),
        note: msg(
          "Start with 40% sand and 20% clay. Silt makes up the remaining 40%. Trace the horizontal clay line until it meets the slanting sand line.",
        ),
        x: 47.93,
        y: 70.16,
        trace: "M92 616 H439 L526 766",
        params: { sand: 40, clay: 20 },
      },
      {
        name: msg("Sandy loam"),
        note: msg(
          "Keep only 10% clay and increase the sand to 65%. Watch the point move toward the lower left. How much silt remains?",
        ),
        x: 28.93,
        y: 78.7,
        trace: "M48 691 H265 L309 766",
        params: { sand: 65, clay: 10 },
      },
      {
        name: msg("Clay"),
        note: msg(
          "With 60% clay and 20% sand the point sits high in the triangle. Compare the shape of the clay particles with the sand grains in 3D.",
        ),
        x: 47.93,
        y: 36,
        trace: "M265 316 H439 L699 766",
        params: { sand: 20, clay: 60 },
      },
    ],
  },

  enso: {
    title: msg("Which side of the Pacific gets the rain?"),
    file: "enso27.png",
    width: 520,
    height: 362,
    credits: [
      [
        "NOAA JetStream, Effects of ENSO in the Pacific",
        "https://www.noaa.gov/jetstream/tropical/enso/enso-patterns",
        "US government imagery",
        "https://www.noaa.gov/disclaimer",
      ],
    ],
    stops: [
      {
        name: msg("Neutral"),
        note: msg(
          "Follow the trade winds west toward Indonesia. They pile warm water against the western shore. Where are the tallest clouds?",
        ),
        x: 24,
        y: 41,
        trace: "M405.6 191.9 L130.0 173.8 Q98.8 159.3 98.8 94.1",
        params: { enso: 0 },
        frame: "enso27.png",
      },
      {
        name: msg("El Niño"),
        note: msg(
          "As the trades weaken, warm water spreads east. Look for the cloud bank over the central Pacific. Compare the depth of the gold line at each end of the model.",
        ),
        x: 51,
        y: 46,
        trace: "M119.6 206.3 L265.2 217.2 Q270.4 130.3 228.8 43.4",
        params: { enso: 1 },
        frame: "enso28.png",
      },
      {
        name: msg("La Niña"),
        note: msg(
          "Stronger trades steepen the boundary between warm and cold water. On the right, cold water rises near South America. Check the temperature there in 3D.",
        ),
        x: 86,
        y: 65,
        trace: "M405.6 275.1 Q452.4 275.1 447.2 224.4",
        params: { enso: -1 },
        frame: "enso29.png",
      },
    ],
  },
  fronts: {
    title: msg("Which front lifts warm air more steeply?"),
    file: "front7.jpg",
    width: 275,
    height: 225,
    credits: [
      [
        "NOAA JetStream, Air Masses",
        "https://www.noaa.gov/jetstream/synoptic/air-masses",
        "US government imagery",
        "https://www.noaa.gov/disclaimer",
      ],
    ],
    stops: [
      {
        name: msg("Warm front"),
        note: msg(
          "Follow the green arrow. The warm air slides up a gentle slope over cooler air. Find the same shallow slope on the right of the model.",
        ),
        x: 44,
        y: 68,
        trace: "M68.8 173.2 Q134.8 137.2 203.5 101.2",
        params: {},
        time: 0.12,
        frame: "front7.jpg",
      },
      {
        name: msg("Cold front"),
        note: msg(
          "Now the blue wedge pushes under the warm air. Look for the tall cloud above its edge. How much ground still separates the two fronts in 3D?",
        ),
        x: 57,
        y: 57,
        trace: "M214.5 130.5 Q148.5 128.2 132.0 58.5",
        params: {},
        time: 0.56,
        frame: "front6.jpg",
      },
      {
        name: msg("Catch up"),
        note: msg(
          "Keep an eye on the foot of the cold front. In 3D it has now caught the warm front. Can you still find warm air touching the ground?",
        ),
        x: 38,
        y: 75,
        trace: "M38.5 153.0 L104.5 168.8",
        params: {},
        time: 0.91,
        frame: "front6.jpg",
      },
    ],
  },
  "energy-budget": {
    title: msg("Where does sunlight go after it reaches Earth?"),
    file: "budget55.png",
    width: 720,
    height: 480,
    credits: [
      [
        "NASA Earth Observatory, Robert Simmon, after Trenberth et al. (2009)",
        "https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/",
        "US government imagery",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("Reflection"),
        note: msg(
          "Start with the yellow arrows. In this estimate, 29 of every 100 units of sunlight go straight back to space. Set the model close to that share.",
        ),
        x: 13,
        y: 33,
        trace: "M244.8 9.6 L129.6 374.4 L21.6 4.8",
        params: { albedo: 0.3, greenhouse: 1 },
      },
      {
        name: msg("Brighter planet"),
        note: msg(
          "Imagine more bright cloud cover. Increase the reflected share to half in the model. How much sunlight is left to warm the planet?",
        ),
        x: 19,
        y: 76,
        trace: "M280.8 14.4 L136.8 369.6",
        params: { albedo: 0.5, greenhouse: 1 },
      },
      {
        name: msg("Infrared"),
        note: msg(
          "On the right, the atmosphere sends heat back down. Return to the original reflectivity and switch off the absorbing layer in 3D. Which arrow disappears?",
        ),
        x: 91,
        y: 65,
        trace: "M640.8 235.2 L640.8 379.2",
        params: { albedo: 0.3, greenhouse: 0 },
      },
    ],
  },
  "carbon-cycle": {
    title: msg("Where can carbon go after a leaf takes it in?"),
    file: "carbon41.jpg",
    width: 720,
    height: 480,
    credits: [
      [
        "NASA Earth Observatory, adapted from the US Department of Energy",
        "https://science.nasa.gov/earth/earth-observatory/the-carbon-cycle/",
        "US government imagery",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("Leaves"),
        note: msg(
          "Follow the arrow down into the canopy. Plants take carbon from the air as they make sugars. White numbers show stores. Colored numbers show yearly transfers in this historical estimate.",
        ),
        x: 18,
        y: 24,
        trace: "M79.2 24.0 Q57.6 120.0 165.6 254.4",
        params: { flux: 0, fossil: 0.2 },
      },
      {
        name: msg("Soil microbes"),
        note: msg(
          "A fallen leaf feeds microbes. Follow the arrow from the soil back to the air as they break it down and release carbon dioxide.",
        ),
        x: 34,
        y: 60,
        trace: "M259.2 302.4 Q216.0 220.8 280.8 192.0",
        params: { flux: 1, fossil: 0.2 },
      },
      {
        name: msg("Ocean uptake"),
        note: msg(
          "Some of that gas can dissolve in seawater. Compare the two arrows crossing the sea surface. In which direction is the larger transfer in the drawing?",
        ),
        x: 69,
        y: 47,
        trace: "M468.0 129.6 Q468.0 201.6 511.2 264.0",
        params: { flux: 2, fossil: 0.2 },
      },
      {
        name: msg("Fossil carbon"),
        note: msg(
          "Now look below the soil. Burning buried fuels moves carbon into the air much faster than those deposits formed. Try the higher emissions setting.",
        ),
        x: 46,
        y: 34,
        trace: "M331.2 211.2 L331.2 48.0",
        params: { flux: 7, fossil: 0.85 },
      },
    ],
  },
  "tropical-cyclone": {
    title: msg("Why is the sky clearer inside the eye?"),
    file: "tropical7.jpg",
    width: 544,
    height: 297,
    credits: [
      [
        "NOAA JetStream, Tropical Cyclone Structure",
        "https://www.noaa.gov/jetstream/tropical/tropical-cyclone-introduction/tropical-cyclone-structure",
        "US government imagery",
        "https://www.noaa.gov/disclaimer",
      ],
    ],
    stops: [
      {
        name: msg("Rainbands"),
        note: msg(
          "Start near the outer edge. Follow a curved band of clouds toward the center. Turn the model to see the gaps between bands.",
        ),
        x: 73,
        y: 69,
        trace: "M495.0 207.9 Q478.7 157.4 391.7 163.3 T282.9 133.7",
        params: { sh: 0, intensity: 0.7, satellite: 0 },
        slice: 0,
      },
      {
        name: msg("Eyewall"),
        note: msg(
          "Open the storm. The tallest ring of cloud surrounds the eye. Follow the rising air until it turns outward near the cloud top.",
        ),
        x: 39,
        y: 44,
        trace: "M212.2 163.3 L212.2 83.2 Q266.6 35.6 380.8 62.4",
        params: { sh: 0, intensity: 0.7, satellite: 0 },
        slice: 0.56,
      },
      {
        name: msg("Eye"),
        note: msg(
          "Look down the middle of the ring. Air sinks and warms here, so droplets evaporate. Where do you see the strongest winds in the model?",
        ),
        x: 32,
        y: 54,
        trace: "M185.0 95.0 L185.0 160.4",
        params: { sh: 0, intensity: 0.7, satellite: 0 },
        slice: 1,
      },
    ],
  },
  "atmosphere-layers": {
    title: msg("Does it always get colder as you climb?"),
    file: "layers6.jpg",
    width: 428,
    height: 531,
    credits: [
      [
        "NOAA JetStream, Layers of the Atmosphere",
        "https://www.noaa.gov/jetstream/atmosphere/layers-of-atmosphere",
        "US government imagery",
        "https://www.noaa.gov/disclaimer",
      ],
    ],
    stops: [
      {
        name: msg("Lower air"),
        note: msg(
          "Read the yellow curve from the bottom up. It heads left as the air cools. In 3D, compare the temperature at sea level with the temperature at 12 km.",
        ),
        x: 35,
        y: 86,
        trace: "M286.8 499.1 L149.8 456.7",
        params: { lapse: 6.5, heightKm: 12 },
        explode: 0,
      },
      {
        name: msg("Stratosphere"),
        note: msg(
          "Above the first bend the curve turns right. Ozone absorbs ultraviolet light and warms this layer. Separate the shells in the model to locate it.",
        ),
        x: 55,
        y: 60,
        trace: "M149.8 424.8 L171.2 387.6 L252.5 318.6",
        params: { lapse: 6.5, heightKm: 35 },
        explode: 0.45,
      },
      {
        name: msg("Cold boundary"),
        note: msg(
          "Trace the curve back to its coldest point near 85 km. Change the cooling rate near the ground. Which part of the model profile moves?",
        ),
        x: 19,
        y: 35,
        trace: "M252.5 318.6 L81.3 185.8",
        params: { lapse: 9, heightKm: 85 },
        explode: 0,
      },
    ],
  },
  thermohaline: {
    title: msg("What makes surface water sink in the North Atlantic?"),
    file: "ocean.jpg",
    width: 1280,
    height: 720,
    credits: [
      [
        "NASA Scientific Visualization Studio, The Great Ocean Conveyor Belt",
        "https://svs.gsfc.nasa.gov/3658/",
        "US government imagery",
        "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      ],
    ],
    stops: [
      {
        name: msg("Northbound flow"),
        note: msg(
          "Find the current leaving the east coast of North America. Follow it northeast across the Atlantic. In the section, look for the upper branch.",
        ),
        x: 30,
        y: 61,
        trace: "M268.8 489.6 Q384.0 446.4 460.8 424.8 T627.2 288.0",
        params: { view: 0 },
      },
      {
        name: msg("Cooling"),
        note: msg(
          "Farther north, the sea gives up heat to the air. Test a parcel at 4 °C with the same salinity as the surrounding water. Which way does it move?",
        ),
        x: 50,
        y: 38,
        trace: "M614.4 302.4 L691.2 194.4",
        params: { view: 1, temperature: 4, salinity: 35 },
      },
      {
        name: msg("Freshening"),
        note: msg(
          "Near Greenland, melting ice adds fresh water. Keep the parcel cold but lower its salinity. Compare its density with the reference water again.",
        ),
        x: 40,
        y: 23,
        trace: "M537.6 122.4 L512.0 230.4",
        params: { view: 1, temperature: 4, salinity: 32 },
      },
    ],
  },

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
          "Start at the star. Both types of wave travel through the solid mantle. The model bends the paths at changes in wave speed.",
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
        name: msg("Source"),
        note: msg(
          "Start at the southern headwater and trace the stream north to the tributary outlined in red.",
        ),
        x: 76.5,
        y: 95,
        trace: "M694 675 L694 623 L644 591 L626 534 L645 485 L625 422 L616 365 L607 304",
        time: 0,
        params: { overlay: 1, feature: 0 },
      },
      {
        name: msg("Tributary basin"),
        note: msg(
          "Start inside the red dashed line. Trace the small stream to the edge of its basin. The model shows a similar network in relief.",
        ),
        x: 90,
        y: 43,
        trace: "M843.5 309.3 Q825.4 281.2 780.0 309.3 L707.5 330.4 L644.0 309.3 L607 304",
        time: 0.2,
        params: { overlay: 1, feature: 1 },
      },
      {
        name: msg("Streams meet"),
        note: msg(
          "At the tip of the red outline, two channels meet. How many channels carry the water away from that point?",
        ),
        x: 67,
        y: 44,
        trace: "M607 304 L566 274 L534 230",
        time: 0.5,
        params: { overlay: 1, feature: 2 },
      },
      {
        name: msg("Basin outlet"),
        note: msg(
          "Follow the creek west to the Similkameen River. Water from every branch inside the blue line can leave here.",
        ),
        x: 9.2,
        y: 37.2,
        trace:
          "M534 230 L492 207 L460 166 Q338 90 251 145 Q240 243 230 229 L208 211 L180 209 L138 178 L159 221 L85 235 L84 261",
        time: 1,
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
