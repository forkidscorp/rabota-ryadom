export type QualificationLead = {
  age: number;
  previousYandexActivity: "never" | "more_than_60_days" | "less_than_60_days";
};

export type QualificationOffer = {
  minAge: number;
  recentActivityExclusionDays: number;
};

export type QualificationResult =
  | { qualified: true; reason: null }
  | { qualified: false; reason: "age_below_minimum" | "recent_yandex_activity" };

export function qualifyLead(
  lead: QualificationLead,
  offer: QualificationOffer,
): QualificationResult {
  if (lead.age < offer.minAge) {
    return { qualified: false, reason: "age_below_minimum" };
  }
  if (
    offer.recentActivityExclusionDays > 0 &&
    lead.previousYandexActivity === "less_than_60_days"
  ) {
    return { qualified: false, reason: "recent_yandex_activity" };
  }
  return { qualified: true, reason: null };
}
