import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { hasValidOrigin, publicCorsHeaders } from "@/lib/request-security";

const previousPublicOrigin = process.env.PUBLIC_SITE_ORIGIN;

afterEach(() => {
  if (previousPublicOrigin === undefined) delete process.env.PUBLIC_SITE_ORIGIN;
  else process.env.PUBLIC_SITE_ORIGIN = previousPublicOrigin;
});

describe("public frontend origin", () => {
  it("allows the configured GitHub Pages origin and returns CORS headers", () => {
    process.env.PUBLIC_SITE_ORIGIN = "https://forkidscorp.github.io/rabota-ryadom/";
    const request = new NextRequest("https://backend.example/api/leads", {
      headers: { origin: "https://forkidscorp.github.io" },
    });

    expect(hasValidOrigin(request)).toBe(true);
    expect(publicCorsHeaders(request)).toMatchObject({
      "Access-Control-Allow-Origin": "https://forkidscorp.github.io",
      Vary: "Origin",
    });
  });

  it("rejects an unrelated origin", () => {
    process.env.PUBLIC_SITE_ORIGIN = "https://forkidscorp.github.io";
    const request = new NextRequest("https://backend.example/api/leads", {
      headers: { origin: "https://attacker.example" },
    });

    expect(hasValidOrigin(request)).toBe(false);
    expect(publicCorsHeaders(request)).toEqual({});
  });
});
