import { StudyButton } from "../shared/study-button";
import { ScienceStudio, ScienceReadout } from "../shared/science-kit";
import { useLabState } from "@/lib/store/lab-controls";
import { freezingJoint, calciteDissolution } from "@/lib/weathering-science";
import { useLabTick } from "../tick";
import { useLang, useT } from "@/lib/i18n";
import { Spring } from "./spring";
import { JointSite } from "./site";
export default function Weathering() {
  const { params, trueScale, setParam, setTrueScale } = useLabState(
    "params",
    "trueScale",
    "setParam",
    "setTrueScale",
  );
  const es = useLang() === "es",
    tr = useT();
  const mode = Math.round(params.method ?? 0),
    exposed = params.exposed === 1,
    reference = params.reference !== 0;
  useLabTick(1 / 18);
  const scale =
    mode === 0
      ? tr("Joint widening exaggerated ×10 · joint starts 20 mm wide · water mass fixed")
      : mode === 1
        ? es
          ? "Radio equivalente inicial de 30 cm · iones simbólicos"
          : "Initial equivalent radius 30 cm · ion symbols enlarged"
        : tr(
            "Root and tree growth in an existing joint are drawn, not calculated · 1 scene unit = 0.5 m",
          );
  return (
    <>
      <ScienceStudio
        horizon
        slug="weathering"
        fitKey={mode + ":" + exposed}
        camera={[0.82, 1.74, 6]}
        scale={scale}
        trueScale={
          mode === 0
            ? tr("Joint widening at true scale · 1 scene unit = 0.5 m · joint starts 20 mm wide")
            : scale
        }
      >
        <directionalLight position={[-3, 4, 3]} intensity={1.25} color="#fff3da" />
        {mode === 1 ? (
          <Spring reference={reference} />
        ) : (
          <group rotation-y={exposed ? -0.91 : 0}>
            <JointSite real={trueScale} root={mode === 2} inspect={exposed} />
          </group>
        )}
      </ScienceStudio>
      <ScienceReadout>
        <div className="flex flex-wrap justify-center gap-1 mb-1">
          {(es
            ? ["Congelación", "Disolución", "Raíces"]
            : ["Freezing", "Dissolution", "Roots"]
          ).map((name, i) => (
            <StudyButton key={name} aria-pressed={mode === i} onClick={() => setParam("method", i)}>
              {name}
            </StudyButton>
          ))}
          {mode === 1 ? (
            <StudyButton
              aria-pressed={reference}
              onClick={() => setParam("reference", +!reference)}
            >
              {es ? "Contorno inicial" : "Initial outline"}
            </StudyButton>
          ) : (
            <StudyButton aria-pressed={exposed} onClick={() => setParam("exposed", +!exposed)}>
              {es ? "Interior de la grieta" : "Inside crack"}
            </StudyButton>
          )}
          {mode === 0 && (
            <StudyButton aria-pressed={trueScale} onClick={() => setTrueScale(!trueScale)}>
              {es ? "Escala física" : "Physical width"}
            </StudyButton>
          )}
        </div>
        <Readings mode={mode} />
        <br />
        {tr(
          "Play shows the order of change, not elapsed years. Weathering changes rock in place; erosion carries the material away. The model does not predict when the rock breaks.",
        )}{" "}
        {mode === 0
          ? tr(
              "Freezing starts at the top of the joint, where it meets the cold air, so ice seals in the water below. The ice takes up about 9% more room than the water it came from.",
            )
          : mode === 1
            ? es
              ? "El contorno marca el tamaño inicial. El dióxido de carbono disuelto acidifica el agua. Los puntos representan iones, no burbujas."
              : "The outline marks the initial size. Dissolved carbon dioxide acidifies the water. Dots represent ions, not bubbles."
            : tr(
                "The root and the moving walls are drawn, not calculated from growth rates or forces. Roots, microbes and lichens also weather rock chemically.",
              )}
      </ScienceReadout>
    </>
  );
}
function Readings({ mode }: { mode: number }) {
  const { t, setT } = useLabState("t", "setT");
  const es = useLang() === "es",
    tr = useT(),
    ice = freezingJoint(t),
    d = calciteDissolution(t);
  return (
    <>
      <div className="flex flex-wrap justify-center gap-1 mb-1">
        {[0, 0.25, 0.5, 0.75, 1].map((x) => (
          <StudyButton key={x} aria-pressed={t === x} onClick={() => setT(x)}>
            {x * 100}%
          </StudyButton>
        ))}
      </div>
      {mode === 0 ? (
        <>
          {tr(
            "Actual joint {joint} mm · liquid {liquid} L + ice {ice} L = {total} L, from 7.00 kg water (7.00 L as liquid).",
            {
              joint: (ice.jointWidth * 1000).toFixed(2),
              liquid: (ice.liquidVolume * 1000).toFixed(2),
              ice: (ice.iceVolume * 1000).toFixed(2),
              total: ((ice.liquidVolume + ice.iceVolume) * 1000).toFixed(2),
            },
          )}{" "}
          {es ? "Azul oscuro = agua · celeste = hielo" : "Deep blue = water · pale blue = ice"}
        </>
      ) : mode === 1 ? (
        <>
          {tr("Solid calcite {solid} kg · dissolved calcite equivalent {dissolved} kg.", {
            solid: d.remainingMass.toFixed(1),
            dissolved: d.dissolvedMass.toFixed(1),
          })}{" "}
          <span className="formula">
            CaCO₃ + CO₂ + H₂O → <span style={{ color: "#eb8028" }}>●</span> Ca²⁺ + 2{" "}
            <span style={{ color: "#228da7" }}>●</span> HCO₃⁻
          </span>
        </>
      ) : es ? (
        "La raíz engrosa y separa las paredes sin cambiar los minerales. Observa las ramificaciones dentro de la grieta."
      ) : (
        "The thickening root pushes the walls apart without changing their minerals. Look inside the crack for branching roots."
      )}
    </>
  );
}
