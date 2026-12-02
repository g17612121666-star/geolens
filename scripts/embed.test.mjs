import test from "node:test";
import assert from "node:assert/strict";
import { embedCode, embedUrl, linkedLang } from "../src/lib/embed.ts";

test("embed code frames the lab's embed page at full width, with fullscreen allowed", () => {
  const code = embedCode("https://geolens.example/", "earthquakes", "Earthquakes");
  assert.equal(
    code,
    '<iframe src="https://geolens.example/embed/earthquakes" title="Earthquakes · Geolens" ' +
      'width="100%" height="720" style="border:0;border-radius:12px;max-width:100%" ' +
      'allow="fullscreen; clipboard-write" loading="lazy"></iframe>',
  );
  assert.equal(
    embedUrl("https://geolens.example", "tides", "es"),
    "https://geolens.example/embed/tides?lang=es",
  );
});

test("titles cannot break out of the attribute", () => {
  const code = embedCode("https://g.example", "x", 'Quakes "&" <b>');
  assert.match(code, /title="Quakes &quot;&amp;&quot; &lt;b&gt; · Geolens"/);
});

test("only English and Spanish are taken from a link", () => {
  assert.equal(linkedLang("?lang=es"), "es");
  assert.equal(linkedLang("?t=0.2&lang=en"), "en");
  assert.equal(linkedLang("?lang=fr"), null);
  assert.equal(linkedLang(""), null);
});
