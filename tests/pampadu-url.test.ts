import { describe, expect, it } from "vitest";
import { buildPampaduUrl } from "@/services/pampadu-url-service";

describe("Pampadu URL builder", () => {
  it("preserves parameters and adds encoded sub1-sub5 without PII", () => {
    const result = buildPampaduUrl("https://trk.example/click/abc?offer=55&keep=yes", {
      publicId: "a412a66b-7e34-45fb-a904-acde12345678",
      source: "hh ads",
      vacancyExternalId: "133648891/тест",
      city: "нижний новгород",
      transport: "car",
    });
    const url = new URL(result);
    expect(url.searchParams.get("offer")).toBe("55");
    expect(url.searchParams.get("keep")).toBe("yes");
    expect(url.searchParams.get("sub1")).toBe("hh ads");
    expect(url.searchParams.get("sub2")).toBe("133648891/тест");
    expect(url.searchParams.get("sub3")).toBe("нижний новгород");
    expect(url.searchParams.get("sub4")).toBe("a412a66b-7e34-45fb-a904-acde12345678");
    expect(url.searchParams.get("sub5")).toBe("car");
    expect(result).not.toContain("Александр");
    expect(result).not.toContain("9991234567");
  });
});
