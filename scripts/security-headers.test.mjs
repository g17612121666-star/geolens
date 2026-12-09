import test from "node:test";
import assert from "node:assert/strict";
import middleware, { isEmbedPath } from "../server/middleware/security-headers.ts";

const headersFor = async (path) => {
  const url = new URL(`https://geolens.example${path}`);
  const response = await middleware(
    { url, req: { headers: new Headers({ host: url.host }) } },
    () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } }),
  );
  return response.headers;
};

test("pages may be framed only by Geolens itself", async () => {
  for (const path of ["/", "/lab/earthquakes", "/embed/earthquakes/extra", "/embedded/x"]) {
    const h = await headersFor(path);
    assert.equal(h.get("X-Frame-Options"), "SAMEORIGIN", path);
    assert.match(h.get("Content-Security-Policy"), /frame-ancestors 'self'(;|$)/, path);
  }
});

test("an embedded lab may be shown inside any site, and is not indexed", async () => {
  for (const path of ["/embed/earthquakes", "/embed/plate-boundaries/"]) {
    assert.ok(isEmbedPath(path), path);
    const h = await headersFor(path);
    assert.equal(h.get("X-Frame-Options"), null, path);
    assert.match(h.get("Content-Security-Policy"), /frame-ancestors \*(;|$)/, path);
    assert.equal(h.get("X-Robots-Tag"), "noindex, nofollow", path);
    // The rest of the policy is unchanged.
    assert.match(h.get("Content-Security-Policy"), /default-src 'self'/);
    assert.match(
      h.get("Content-Security-Policy"),
      /connect-src [^;]*https:\/\/earthquake\.usgs\.gov/,
    );
  }
});
