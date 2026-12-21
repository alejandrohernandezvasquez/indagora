import { describe, expect, it } from "vitest";
import app from "./index";
import type { Bindings } from "./env";

describe("GET /api/salud", () => {
  it("responde ok y refleja el modo demostración", async () => {
    const res = await app.request("/api/salud", {}, { DEMO_MODE: "true" } as Bindings);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, nombre: "indagora", demo: true });
  });

  it("demo es false cuando DEMO_MODE no es 'true'", async () => {
    const res = await app.request("/api/salud", {}, { DEMO_MODE: "false" } as Bindings);
    expect(await res.json()).toMatchObject({ demo: false });
  });
});

describe("cabeceras de seguridad de la API", () => {
  it("toda respuesta de /api lleva CSP cerrada, nosniff y no se puede embeber", async () => {
    const res = await app.request("/api/salud", {}, { DEMO_MODE: "true" } as Bindings);
    expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });
});
