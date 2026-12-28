import { useEffect, useState } from "react";

let software = false;
export function usesSoftwareRenderer() {
  return software;
}

let webglSupport: boolean | undefined;
/** null = not yet tested (avoid a black canvas while we probe). */
export function useWebGL(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (webglSupport !== undefined) {
      setOk(webglSupport);
      return;
    }
    try {
      const c = document.createElement("canvas");
      // Three requires WebGL 2. Keep only the capability flag in this tab.
      const gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
      const debug = gl?.getExtension("WEBGL_debug_renderer_info");
      if (gl && debug) {
        software = /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
          gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        );
      }
      webglSupport = Boolean(gl);
      setOk(webglSupport);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setOk(false);
    }
  }, []);
  return ok;
}
