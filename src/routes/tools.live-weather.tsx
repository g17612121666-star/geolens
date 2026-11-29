import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  Cloud,
  Download,
  MapPin,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LoadingProgress } from "@/components/loading-progress";
import { LibreMap } from "@/components/map/libre-map";
import { fmtLatLon } from "@/lib/geo";
import { headFor } from "@/lib/seo";
import {
  compass,
  fetchWeather,
  inNwsArea,
  readingSummary,
  WEATHER_SOURCE,
  WeatherError,
  weatherCsv,
  type WeatherHour,
  type WeatherPoint,
  type WeatherResult,
} from "@/lib/weather";
import { usePreferences } from "@/lib/preferences";
import { convert, display, formatQuantity, type Quantity, type UnitSystem } from "@/lib/units";
import { msg, useLang, useT } from "@/lib/i18n";
import "@/components/atlas-weather.css";

export const Route = createFileRoute("/tools/live-weather")({
  component: LiveWeather,
  head: () =>
    headFor({
      title: "Live weather",
      description:
        "Compare weather in two places and follow the next 72 hours together. A free classroom tool connecting weather forecasts with Earth science.",
      path: "/tools/live-weather",
    }),
});
const PRESETS: WeatherPoint[] = [
  { name: "New York", lat: 40.71, lon: -74.01 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "Nairobi", lat: -1.29, lon: 36.82 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
  { name: "Reykjavík", lat: 64.15, lon: -21.94 },
  { name: "Cairo", lat: 30.04, lon: 31.24 },
  { name: "Shanghai", lat: 31.23, lon: 121.47 },
  { name: "Hong Kong", lat: 22.3, lon: 114.17 },
  { name: "Taipei", lat: 25.03, lon: 121.57 },
  { name: "Macau", lat: 22.2, lon: 113.54 },
  { name: "Singapore", lat: 1.35, lon: 103.82 },
];
type Layer = "temperature" | "precipitation" | "wind" | "cloud";
const LAYERS: { id: Layer; label: string; quantity: Quantity; note: string }[] = [
  {
    id: "temperature",
    label: msg("Temperature"),
    quantity: "temperature",
    note: msg("Air temperature is the model value 2 m (about 6 ft) above the ground."),
  },
  {
    id: "precipitation",
    label: msg("Precipitation"),
    quantity: "precipitation",
    note: msg(
      "Precipitation is the water equivalent of rain or snow accumulated in the preceding hour.",
    ),
  },
  {
    id: "wind",
    label: msg("Wind"),
    quantity: "speed",
    note: msg(
      "Wind speed is the model value 10 m (about 33 ft) above the ground; the direction is where the wind comes from.",
    ),
  },
  {
    id: "cloud",
    label: msg("Cloud cover"),
    quantity: "percent",
    note: msg("Cloud cover ranges from a clear sky at 0% to complete cover at 100%."),
  },
];
type ReadingState = {
  data: WeatherResult | null;
  busy: boolean;
  error: WeatherError | null;
  key?: string;
};
function useWeather(point: WeatherPoint) {
  const [state, setState] = useState<ReadingState>({ data: null, busy: true, error: null });
  const [version, reload] = useState(0);
  const key = `${point.lat},${point.lon}`;
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, busy: true, error: null, key });
    const timer = setTimeout(() => {
      void fetchWeather(point, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setState({ data, busy: false, error: null, key });
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setState({
              data: null,
              busy: false,
              error:
                error instanceof WeatherError
                  ? error
                  : new WeatherError(msg("Weather unavailable. Please try again.")),
              key,
            });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- point may be a fresh object each render; keyed on its lat and lon
  }, [point.lat, point.lon, key, version]);
  return {
    ...(state.key === key ? state : { data: null, busy: true, error: null }),
    retry: () => reload((v) => v + 1),
  };
}
const utc = (time: string) => `${time.replace("T", " ")} UTC`;
const samePoint = (a: WeatherPoint, b: WeatherPoint) =>
  Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005;
function LiveWeather() {
  const t = useT();
  const [a, setA] = useState<WeatherPoint>(PRESETS[0]),
    [b, setB] = useState<WeatherPoint>(PRESETS[11]);
  const [target, setTarget] = useState<"A" | "B">("A"),
    [layer, setLayer] = useState<Layer>("temperature");
  const [hour, setHour] = useState(0),
    [projector, setProjector] = useState(false),
    [share, setShare] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const wa = useWeather(a),
    wb = useWeather(b);
  const units = usePreferences((s) => s.units),
    setUnits = usePreferences((s) => s.setUnits);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const parse = (key: string): WeatherPoint | null => {
      const raw = params.get(key);
      if (!raw) return null;
      const pieces = raw.split(",");
      if (pieces.length !== 2 || pieces.some((piece) => !piece.trim())) return null;
      const coordinates = pieces.map(Number);
      const [lat, lon] = coordinates;
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 90 ||
        Math.abs(lon) > 180
      )
        return null;
      return {
        ...(PRESETS.find((p) => Math.abs(p.lat - lat) < 0.005 && Math.abs(p.lon - lon) < 0.005) ?? {
          name: msg("Map point"),
        }),
        lat,
        lon,
      };
    };
    const pa = parse("a"),
      pb = parse("b");
    if (pa) setA(pa);
    if (pb) setB(pb);
    const view = params.get("layer");
    if (LAYERS.some((l) => l.id === view)) setLayer(view as Layer);
  }, []);
  function choose(point: WeatherPoint, id = target) {
    const p = { ...point, lon: ((((point.lon + 180) % 360) + 360) % 360) - 180 };
    if (id === "B") setB(p);
    else setA(p);
    setHour(0);
  }
  const selected = LAYERS.find((l) => l.id === layer)!,
    shown = display(selected.quantity, units);
  const timeline = wa.data?.hours ?? wb.data?.hours ?? [];
  const selectedIndex = Math.min(hour, Math.max(0, timeline.length - 1));
  const selectedTime = timeline[selectedIndex]?.time;
  const ha = wa.data?.hours.find((h) => h.time === selectedTime),
    hb = wb.data?.hours.find((h) => h.time === selectedTime);
  const quantity = LAYERS.find((l) => l.id === layer)!.quantity;
  const forecast = useMemo(
    () =>
      timeline.map((h) => ({
        time: h.time,
        a: convert(wa.data?.hours.find((x) => x.time === h.time)?.[layer], quantity, units),
        b: convert(wb.data?.hours.find((x) => x.time === h.time)?.[layer], quantity, units),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- timeline is derived from wa.data and wb.data, which are listed (it is a fresh [] each render while neither has loaded)
    [wa.data, wb.data, layer, units],
  );
  const defaultPair = samePoint(a, PRESETS[0]) && samePoint(b, PRESETS[11]);
  async function copyView() {
    const url = new URL(location.href);
    url.search = "";
    url.searchParams.set("a", `${a.lat.toFixed(3)},${a.lon.toFixed(3)}`);
    url.searchParams.set("b", `${b.lat.toFixed(3)},${b.lon.toFixed(3)}`);
    url.searchParams.set("layer", layer);
    try {
      await navigator.clipboard.writeText(url.toString());
      setShare(msg("Comparison link copied. Weather values refresh when it is opened."));
    } catch {
      setShare(msg("Your browser could not copy the link. Select and copy it below."));
    }
    setShareUrl(url.toString());
  }
  return (
    <main
      id="main"
      className={`field-page weather-page ${projector ? "field-page--projector" : ""}`}
    >
      <header className="field-page-heading">
        <div>
          <h1>{t("Live weather")}</h1>
          <p className="field-intro">
            {t(
              "Compare the weather in two places, then follow the next three days together. Start with New York’s temperate setting and Singapore’s position near the equator.",
            )}
          </p>
        </div>
        <div className="field-actions">
          <div role="group" aria-label={t("Units")} className="weather-units">
            {(
              [
                ["metric", "°C"],
                ["us", "°F"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className="field-button"
                aria-pressed={units === value}
                onClick={() => setUnits(value)}
              >
                {label}
                <span className="sr-only">
                  {value === "us"
                    ? t(" and other US customary units")
                    : t(" and other metric units")}
                </span>
              </button>
            ))}
          </div>
          <button className="field-button" onClick={() => void copyView()}>
            {t("Share comparison")}
          </button>
          <button
            className="field-button"
            aria-pressed={projector}
            onClick={() => setProjector((v) => !v)}
          >
            {projector ? t("Projector on") : t("Projector off")}
          </button>
        </div>
      </header>
      {share && (
        <div className="field-notice" role="status">
          <p>{t(share)}</p>
          {shareUrl && (
            <input
              className="weather-share-link"
              aria-label={t("Comparison link")}
              value={shareUrl}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
        </div>
      )}
      <section className="weather-places" aria-label={t("Choose two places")}>
        <PlacePicker id="A" point={a} onChoose={(p) => choose(p, "A")} />
        <button
          className="field-button weather-swap"
          aria-label={t("Swap the two places")}
          onClick={() => {
            setA(b);
            setB(a);
            setHour(0);
          }}
        >
          <ArrowLeftRight size={18} aria-hidden="true" />
        </button>
        <PlacePicker id="B" point={b} onChoose={(p) => choose(p, "B")} />
      </section>
      <div className="weather-current-heading">
        <h2>{t("Current model conditions")}</h2>
        <p>
          {t(
            "These are forecast-model estimates, not readings from a weather station: from the National Weather Service for places in the United States, and from Open-Meteo elsewhere.",
          )}
        </p>
      </div>
      <div className="weather-current-grid">
        <WeatherCard id="A" point={a} state={wa} units={units} />
        <WeatherCard id="B" point={b} state={wb} units={units} />
      </div>
      <Comparison
        a={wa.data}
        b={wb.data}
        names={[t(a.name), t(b.name)]}
        defaultPair={defaultPair}
        sameLocation={samePoint(a, b)}
        units={units}
      />
      <section className="weather-forecast" aria-label={t("Compare the hourly forecast")}>
        <div className="weather-section-heading">
          <div>
            <h2>{t("The next 72 hours")}</h2>
          </div>
          <div className="weather-layer-buttons" role="group" aria-label={t("Weather variable")}>
            {LAYERS.map((l) => (
              <button
                key={l.id}
                className="field-button"
                aria-pressed={layer === l.id}
                onClick={() => setLayer(l.id)}
              >
                {t(l.label)}
              </button>
            ))}
          </div>
        </div>
        <div className="weather-forecast-legend">
          <span>
            <i className="weather-key-a" />
            A: {t(a.name)}
          </span>
          <span>
            <i className="weather-key-b" />
            B: {t(b.name)}
          </span>
          <span>{shown.unit}</span>
        </div>
        {forecast.length ? (
          <>
            <Forecast
              rows={forecast}
              layer={layer}
              names={[t(a.name), t(b.name)]}
              selectedTime={selectedTime}
              unit={shown.unit}
              digits={shown.digits}
            />
            <div className="weather-timeline">
              <label htmlFor="weather-hour">
                {t("Compare at")}{" "}
                <strong>{selectedTime ? utc(selectedTime) : t("the selected hour")}</strong>
              </label>
              <input
                id="weather-hour"
                aria-label={t("Forecast hour")}
                type="range"
                min={0}
                max={timeline.length - 1}
                value={selectedIndex}
                onChange={(e) => setHour(Number(e.target.value))}
              />
              <div className="weather-hour-values" aria-live="polite">
                <span>
                  <span className="field-letter">A</span>
                  {t(a.name)}
                  <strong>{formatQuantity(ha?.[layer], quantity, units)}</strong>
                </span>
                <span>
                  <span className="field-letter field-letter--b">B</span>
                  {t(b.name)}
                  <strong>{formatQuantity(hb?.[layer], quantity, units)}</strong>
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="weather-forecast-empty">
            {wa.busy || wb.busy ? (
              <LoadingProgress
                label={t("Loading the shared forecast")}
                detail={t("Both places will use the same UTC timeline.")}
              />
            ) : (
              <p>
                {t(
                  "The forecast didn’t load. Try either place again above; the map and related labs still work.",
                )}
              </p>
            )}
          </div>
        )}
        <p className="weather-chart-note">
          {t(selected.note)}{" "}
          {t("Both series use UTC, so the same hour can fall at different times of day locally.")}
        </p>
        {forecast.length > 0 && (
          <details className="weather-table">
            <summary>{t("Read or download the hourly values")}</summary>
            <div className="field-actions">
              {wa.data && (
                <button className="field-button" onClick={() => downloadCsv(wa.data!, a)}>
                  <Download size={15} aria-hidden="true" />
                  {t("{place} CSV", { place: t(a.name) })}
                </button>
              )}
              {wb.data && (
                <button className="field-button" onClick={() => downloadCsv(wb.data!, b)}>
                  <Download size={15} aria-hidden="true" />
                  {t("{place} CSV", { place: t(b.name) })}
                </button>
              )}
            </div>
            <div className="weather-table-scroll">
              <table>
                <caption>
                  {t(
                    "{variable} in {unit}; a dash means the provider supplied no value. Downloads keep the provider’s metric units.",
                    { variable: t(selected.label), unit: shown.unit },
                  )}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{t("Time (UTC)")}</th>
                    <th scope="col">A: {t(a.name)}</th>
                    <th scope="col">B: {t(b.name)}</th>
                  </tr>
                </thead>
                <tbody>
                  {forecast.map((r) => (
                    <tr key={r.time}>
                      <th scope="row">{r.time.replace("T", " ")}</th>
                      <td>{r.a?.toFixed(shown.digits) ?? "—"}</td>
                      <td>{r.b?.toFixed(shown.digits) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>
      <section className="weather-map-section" aria-label={t("Locate the comparison")}>
        <div className="weather-section-heading">
          <div>
            <h2>{t("On the map")}</h2>
          </div>
          <div className="field-actions" role="group" aria-label={t("Choose the place to move")}>
            {(["A", "B"] as const).map((id) => (
              <button
                key={id}
                className="field-button"
                aria-pressed={target === id}
                onClick={() => setTarget(id)}
              >
                {t("Move place {id}", { id })}
              </button>
            ))}
          </div>
        </div>
        <p className="weather-chart-note">
          {t(
            "Choose which place to move, then click the map. Pin readings follow the selected forecast hour above.",
          )}
        </p>
        <LibreMap
          center={[a.lon, a.lat]}
          zoom={3}
          marker={[a.lon, a.lat]}
          markerB={[b.lon, b.lat]}
          markerContent={<WeatherMapPin id="A" hour={ha} layer={layer} units={units} />}
          markerBContent={<WeatherMapPin id="B" hour={hb} layer={layer} units={units} />}
          draggableMarker
          fitMarkers
          onClick={(p) => choose({ ...p, name: msg("Map point") })}
          onMarkerDrag={(p) => choose({ ...p, name: msg("Map point") }, "A")}
          label={t("Live weather comparison map")}
          className="weather-comparison-map"
        />
      </section>
      <section className="weather-learning" aria-label={t("Connect the observations")}>
        <div>
          <h2>{t("What would you investigate next?")}</h2>
          <p>
            {t(
              "Choose a difference in the forecast and suggest a cause. Use a model to test your explanation, then decide what other evidence you would need.",
            )}
          </p>
        </div>
        <div className="weather-learning-links">
          <Link to="/lab/$slug" params={{ slug: "wind" }}>
            <Wind size={21} aria-hidden="true" />
            <span>
              <strong>{t("Why does the wind move?")}</strong>
              <small>{t("Explore pressure gradients and Earth’s rotation.")}</small>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/lab/$slug" params={{ slug: "fronts" }}>
            <Cloud size={21} aria-hidden="true" />
            <span>
              <strong>{t("What brings changing weather?")}</strong>
              <small>{t("Follow warm and cold air at a front.")}</small>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/lab/$slug" params={{ slug: "climate-types" }}>
            <Thermometer size={21} aria-hidden="true" />
            <span>
              <strong>{t("How is this different from climate?")}</strong>
              <small>{t("Compare long-term temperature and rainfall patterns.")}</small>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <details className="field-methods">
        <summary>{t("About the forecast data")}</summary>
        <p>
          {t(
            "For places in the United States, the forecast comes from the National Weather Service’s forecast grid, whose cells are about 2.5 km (1.5 mi) across. The NWS forecasts rain and snow as totals over several hours, so each hour shows an equal share of its total, and its grid has no air pressure. Everywhere else, and whenever the NWS does not answer, Open-Meteo supplies the forecast: it combines numerical weather models and chooses a suitable model grid cell near each pin.",
          )}
        </p>
        <p>
          {t(
            "The terrain height and location of a grid cell can differ from your selected coordinates. A dash means no value was supplied. Requests are cached for ten minutes in this tab.",
          )}
        </p>
        <p>
          {t(
            "Use these forecasts to investigate patterns in class. For decisions about severe weather, consult the relevant local weather service.",
          )}
        </p>
        <p>
          {t("Weather data by the ")}
          <a href={WEATHER_SOURCE.nws.href} target="_blank" rel="noreferrer">
            {t("National Weather Service")}
          </a>
          {t(" for US places and by ")}
          <a href={WEATHER_SOURCE["open-meteo"].href} target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
          {t(" elsewhere. ")}
          <Link to="/atlas">{t("Explore the Atlas")}</Link>
          {t(" to connect today’s weather with longer-term climate and landscapes.")}
        </p>
      </details>
    </main>
  );
}
function PlacePicker({
  id,
  point,
  onChoose,
}: {
  id: "A" | "B";
  point: WeatherPoint;
  onChoose: (p: WeatherPoint) => void;
}) {
  const t = useT();
  const lang = useLang();
  const selected = PRESETS.find((p) => samePoint(p, point));
  const name = id === "A" ? t("Place A") : t("Place B");
  return (
    <label className="field-label weather-place-picker">
      <span>
        <span className={`field-letter ${id === "B" ? "field-letter--b" : ""}`}>{id}</span>
        {name}
      </span>
      <select
        aria-label={name}
        value={selected?.name ?? "custom"}
        onChange={(e) => {
          const p = PRESETS.find((item) => item.name === e.target.value);
          if (p) onChoose(p);
        }}
      >
        {!selected && (
          <option value="custom">
            {t("Map point ({point})", { point: fmtLatLon(point.lat, point.lon, 2, lang) })}
          </option>
        )}
        {PRESETS.map((p) => (
          <option key={p.name} value={p.name}>
            {t(p.name)}
          </option>
        ))}
      </select>
    </label>
  );
}
function WeatherCard({
  id,
  point,
  state,
  units,
}: {
  id: "A" | "B";
  point: WeatherPoint;
  state: ReadingState & { retry: () => void };
  units: UnitSystem;
}) {
  const t = useT();
  const lang = useLang();
  const q = (value: number | null | undefined, quantity: Quantity) =>
    formatQuantity(value, quantity, units);
  const temperature = display("temperature", units);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (!state.error?.retryAt) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state.error?.retryAt]);
  const wait = Math.max(0, Math.ceil(((state.error?.retryAt ?? 0) - clock) / 1000));
  const data = state.data,
    c = data?.current;
  return (
    <section
      aria-label={t("Place {id} weather", { id })}
      aria-busy={state.busy}
      className={`weather-current-card ${id === "B" ? "weather-current-card--b" : ""}`}
    >
      <div className="weather-card-title">
        <h3>{t(point.name)}</h3>
        <span className={`field-letter ${id === "B" ? "field-letter--b" : ""}`}>{id}</span>
      </div>
      <p className="weather-coordinates">
        <MapPin size={13} aria-hidden="true" />
        {fmtLatLon(point.lat, point.lon, 2, lang)}
      </p>
      <div role="status">
        {state.busy && (
          <div className="weather-card-loading">
            <LoadingProgress
              label={t("Loading weather for {place}", { place: t(point.name) })}
              detail={
                inNwsArea(point)
                  ? t("Contacting the National Weather Service…")
                  : t("Contacting Open-Meteo…")
              }
            />
          </div>
        )}
        {state.error && (
          <div className="weather-card-error">
            <p>{t(state.error.message, state.error.vars)}</p>
            <button disabled={wait > 0} className="field-button" onClick={state.retry}>
              {wait > 0 ? t("Retry in {seconds} seconds", { seconds: wait }) : t("Retry weather")}
            </button>
          </div>
        )}
      </div>
      {c && data && (
        <>
          <div className="weather-primary-reading">
            <p>
              {c.temperature === null
                ? "—"
                : temperature.convert(c.temperature).toFixed(temperature.digits)}
              <span>{temperature.unit}</span>
            </p>
            <div>
              <span>{readingSummary(data.source, c, t)}</span>
              <small>{t("Feels like {value}", { value: q(c.apparent, "temperature") })}</small>
            </div>
          </div>
          <p className="weather-model-time">
            {t("Model time: {time} · {source}", {
              time: utc(c.time),
              source: t(WEATHER_SOURCE[data.source].name),
            })}
          </p>
          <dl className="weather-main-metrics">
            <Metric label={t("Wind at 10 m")} value={q(c.wind, "speed")} />
            <Metric label={t("Cloud cover")} value={q(c.cloud, "percent")} />
            <Metric
              label={t("Rain / snow in {minutes} min", { minutes: c.interval / 60 })}
              value={q(c.precip, "precipitation")}
            />
          </dl>
          <details className="weather-more-readings">
            <summary>{t("More readings and data source")}</summary>
            <dl className="weather-extra-metrics">
              <Metric label={t("Relative humidity")} value={q(c.humidity, "percent")} />
              {data.source !== "nws" && (
                <Metric label={t("Mean sea-level pressure")} value={q(c.pressure, "pressure")} />
              )}
              <Metric label={t("Wind gust at 10 m")} value={q(c.gust, "speed")} />
              <Metric
                label={t("Visibility")}
                value={q(c.visibility === null ? null : c.visibility / 1000, "distance")}
              />
            </dl>
            {c.wind !== null && c.windDir !== null && (
              <p className="weather-chart-note">
                {c.wind < 0.3
                  ? t("The wind is calm.")
                  : t("The wind comes from {direction} ({degrees}°).", {
                      direction: compass(c.windDir, lang),
                      degrees: c.windDir.toFixed(0),
                    })}
              </p>
            )}
            <p className="weather-chart-note">
              {t(
                data.source === "nws"
                  ? msg(
                      "The NWS forecast grid cell is at {point}, with an elevation of {height}. Retrieved at {time} UTC.",
                    )
                  : msg(
                      "The model grid cell is at {point}, with an elevation of {height}. Retrieved at {time} UTC.",
                    ),
                {
                  point: fmtLatLon(data.grid.lat, data.grid.lon, 3, lang),
                  height: q(data.grid.elevation, "height"),
                  time: new Date(data.fetchedAt).toISOString().replace("T", " ").slice(0, 19),
                },
              )}
            </p>
            <div className="field-actions">
              <a className="field-text-button" href={data.url} target="_blank" rel="noreferrer">
                {t("Open the data request")} <ArrowRight size={15} aria-hidden="true" />
              </a>
              <button className="field-text-button" onClick={() => downloadCsv(data, point)}>
                {t("Download CSV")}
              </button>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
function Comparison({
  a,
  b,
  names,
  defaultPair,
  sameLocation,
  units,
}: {
  a: WeatherResult | null;
  b: WeatherResult | null;
  names: string[];
  defaultPair: boolean;
  sameLocation: boolean;
  units: UnitSystem;
}) {
  const t = useT();
  const same = a && b && a.current.time === b.current.time;
  const delta =
    same && a.current.temperature !== null && b.current.temperature !== null
      ? b.current.temperature - a.current.temperature
      : null;
  const vars = {
    a: names[0],
    b: names[1],
    difference: delta === null ? "" : formatQuantity(Math.abs(delta), "temperatureChange", units),
  };
  const sentence =
    delta === null
      ? t(
          "Compare the temperature, cloud cover and wind, then look for changes along the forecast.",
        )
      : Math.abs(delta) < 0.05
        ? t("{a} and {b} have the same modeled temperature at this time.", {
            a: vars.a,
            b: vars.b,
          })
        : delta > 0
          ? t("{b} is {difference} warmer than {a} at the same model time.", vars)
          : t("{b} is {difference} cooler than {a} at the same model time.", vars);
  return (
    <aside className="weather-comparison-note" aria-label={t("Read the comparison")}>
      <p className="section-label">{t("Notice and explain")}</p>
      <p>
        {sameLocation
          ? t(
              "Both pins are at the same location. Choose a different second place to investigate a contrast.",
            )
          : sentence}
      </p>
      <p>
        {a && b && !same
          ? t(
              "The current model times differ; use the shared forecast timeline for a comparison at the same UTC hour.",
            )
          : defaultPair
            ? t(
                "New York and Singapore differ in latitude and local time. Follow their daily temperature cycles before deciding how much a single reading can tell you about climate.",
              )
            : t(
                "Consider latitude, elevation, distance from the sea and local time when proposing an explanation. One forecast does not establish a place’s climate.",
              )}
      </p>
    </aside>
  );
}
function WeatherMapPin({
  id,
  hour,
  layer,
  units,
}: {
  id: "A" | "B";
  hour: WeatherHour | undefined;
  layer: Layer;
  units: UnitSystem;
}) {
  const t = useT();
  const lang = useLang();
  const quantity = LAYERS.find((l) => l.id === layer)!.quantity;
  return (
    <div
      data-weather-pin={id}
      className={`weather-map-pin ${id === "B" ? "weather-map-pin--b" : ""}`}
    >
      <strong>{id}</strong>
      <span>{formatQuantity(hour?.[layer], quantity, units)}</span>
      {layer === "wind" && hour?.windDir != null && (
        <small>{t("From {direction}", { direction: compass(hour.windDir, lang) })}</small>
      )}
    </div>
  );
}
function Forecast({
  rows,
  layer,
  names,
  selectedTime,
  unit,
  digits,
}: {
  rows: { time: string; a: number | null; b: number | null }[];
  layer: Layer;
  names: string[];
  selectedTime: string | undefined;
  unit: string;
  digits: number;
}) {
  const t = useT();
  return (
    <div
      className="weather-chart"
      role="img"
      aria-label={t(
        "{variable} forecast for {a} and {b}. Both use the same UTC timeline. An accessible data table follows.",
        { variable: t(LAYERS.find((l) => l.id === layer)!.label), a: names[0], b: names[1] },
      )}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-glass-border)" />
          <XAxis
            dataKey="time"
            minTickGap={60}
            tickFormatter={(value) => String(value).slice(5).replace("T", " ")}
            stroke="var(--color-mist)"
            tick={{ fontSize: 11 }}
          />
          <YAxis
            width={42}
            stroke="var(--color-mist)"
            tick={{ fontSize: 11 }}
            domain={
              layer === "cloud"
                ? [0, 100]
                : layer === "temperature"
                  ? ["auto", "auto"]
                  : [0, "auto"]
            }
          />
          <Tooltip
            contentStyle={{
              background: "var(--color-basalt)",
              color: "var(--color-chalk)",
              border: "1px solid var(--color-glass-border)",
              borderRadius: 10,
              fontSize: 12,
            }}
            labelFormatter={(value) => utc(String(value))}
            formatter={(value: number, name: string) => [`${value.toFixed(digits)} ${unit}`, name]}
          />
          {layer === "precipitation" ? (
            <>
              <Bar
                dataKey="a"
                name={`A: ${names[0]}`}
                fill="var(--color-glacier)"
                isAnimationActive={false}
              />
              <Bar
                dataKey="b"
                name={`B: ${names[1]}`}
                fill="var(--color-sandstone)"
                isAnimationActive={false}
              />
            </>
          ) : (
            <>
              <Line
                dataKey="a"
                name={`A: ${names[0]}`}
                stroke="var(--color-glacier)"
                strokeWidth={2.5}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                dataKey="b"
                name={`B: ${names[1]}`}
                stroke="var(--color-sandstone)"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            </>
          )}
          {selectedTime && (
            <ReferenceLine x={selectedTime} stroke="var(--color-chalk)" strokeDasharray="3 4" />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
function downloadCsv(data: WeatherResult, point: WeatherPoint) {
  const url = URL.createObjectURL(
    new Blob([weatherCsv(data, point)], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `geolens-weather-${point.lat.toFixed(2)}-${point.lon.toFixed(2)}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
