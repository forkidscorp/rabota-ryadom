import { describe, expect, it } from "vitest";
import { qualifyLead } from "@/services/qualification-service";

const offer = { minAge: 18, recentActivityExclusionDays: 60 };

describe("qualificationService", () => {
  it("rejects age below offer minimum", () => {
    expect(qualifyLead({ age: 17, previousYandexActivity: "never" }, offer)).toEqual({ qualified: false, reason: "age_below_minimum" });
  });
  it("rejects recent Yandex activity", () => {
    expect(qualifyLead({ age: 24, previousYandexActivity: "less_than_60_days" }, offer)).toEqual({ qualified: false, reason: "recent_yandex_activity" });
  });
  it("qualifies a valid candidate", () => {
    expect(qualifyLead({ age: 24, previousYandexActivity: "more_than_60_days" }, offer)).toEqual({ qualified: true, reason: null });
  });
});
