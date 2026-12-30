// Index order matches the three solid rock groups in the cycle.
export const specimens = [
  {
    id: "880639445cec44d3b92dcb58f25debb9",
    preview:
      "https://media.sketchfab.com/models/880639445cec44d3b92dcb58f25debb9/thumbnails/0e9c6c06c5e54ecd8ae5ba619d344f29/720x405.jpeg",
    author: "nate_siddle",
    name: ["Granite", "Granito"],
    prompt: [
      "Rotate the sample to find interlocking crystals. Slow cooling underground gave them time to grow.",
      "Gira la muestra para ver los cristales entrelazados. El enfriamiento lento bajo tierra les dio tiempo para crecer.",
    ],
    action: ["Trace cooling", "Ver el enfriamiento"],
    step: 0,
  },
  {
    id: "aaaf6655e6234227a052379773da8aca",
    preview:
      "https://media.sketchfab.com/models/aaaf6655e6234227a052379773da8aca/thumbnails/b97d42a7985d4beda04b07a49053ef9f/blob.jpeg",
    author: "nate_siddle",
    name: ["Sandstone", "Arenisca"],
    prompt: [
      "Follow the inclined layers across two faces. Moving ripples or dunes left this cross-bedding before the sand turned to rock.",
      "Sigue las capas inclinadas en dos caras. Las ondulaciones o dunas dejaron esta estratificación cruzada antes de que la arena se convirtiera en roca.",
    ],
    action: ["Trace burial", "Ver el enterramiento"],
    step: 2,
  },
  {
    id: "c6334a7a3d0f41caaa297f60071ad6a0",
    preview:
      "https://media.sketchfab.com/models/c6334a7a3d0f41caaa297f60071ad6a0/thumbnails/05d3c5f286904c06846d93529a29e686/ad0676197f9543bba6793bef95c30b3a.jpeg",
    author: "Museum of Mineralogy and Petrography, UAIC",
    name: ["Epidote gneiss", "Gneis con epidota"],
    prompt: [
      "Find the light and dark mineral bands. Heat and deformation can reorganize minerals while the rock stays solid.",
      "Localiza las bandas claras y oscuras. El calor y la deformación pueden reorganizar los minerales sin fundir la roca.",
    ],
    action: ["Trace metamorphism", "Ver el metamorfismo"],
    step: 3,
  },
] as const;

export function relatedSpecimen(from: number, to: number) {
  return to < specimens.length ? to : from;
}
