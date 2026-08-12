"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cities, resolveCity } from "@/config/cities";

type Tracking = {
  source: string;
  vacancyExternalId: string;
  city: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
};

type FormData = {
  name: string;
  phone: string;
  city: string;
  age: string;
  transport: "car" | "bike" | "walk" | "";
  device: "android" | "ios" | "";
  previousYandexActivity: "never" | "more_than_60_days" | "less_than_60_days" | "";
  consent: boolean;
  website: string;
};

const initialForm = (city: string): FormData => ({
  name: "", phone: "", city, age: "", transport: "", device: "",
  previousYandexActivity: "", consent: false, website: "",
});

function formatRussianPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("7") || digits.startsWith("8")) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return "+7 ";
  let result = `+7 (${digits.slice(0, 3)}`;
  if (digits.length >= 3) result += ") ";
  if (digits.length > 3) result += digits.slice(3, 6);
  if (digits.length > 6) result += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) result += `-${digits.slice(8, 10)}`;
  return result;
}

function createSessionId() {
  const key = "rr_session_id";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const value = crypto.randomUUID();
  sessionStorage.setItem(key, value);
  return value;
}

function ChoiceCard({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-14 rounded-2xl border px-3 py-3 text-left text-sm font-bold transition focus:outline-none focus:ring-4 focus:ring-brand-soft ${
        selected ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-white text-ink hover:border-emerald-400"
      }`}
    >
      {children}
    </button>
  );
}

async function track(type: string, sessionId: string, tracking: Tracking) {
  try {
    await fetch("/api/analytics/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type, sessionId, source: tracking.source, vacancyExternalId: tracking.vacancyExternalId || null, city: tracking.city || null }),
      keepalive: true,
    });
  } catch { /* analytics never blocks the form */ }
}

export function ApplyForm({ tracking, initialCityName, offerAvailable }: { tracking: Tracking; initialCityName: string; offerAvailable: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const hydrated = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const [data, setData] = useState<FormData>(() => initialForm(initialCityName));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState<{ publicId: string; qualified: boolean } | null>(null);
  const sessionId = useRef("");
  const started = useRef(false);

  useEffect(() => {
    sessionId.current = createSessionId();
    void track("form_view", sessionId.current, tracking);
  }, [tracking]);

  const filteredCities = useMemo(() => {
    const query = data.city.trim().toLocaleLowerCase("ru");
    if (!query) return cities.slice(0, 8);
    return cities.filter((city) => city.name.toLocaleLowerCase("ru").includes(query)).slice(0, 8);
  }, [data.city]);

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setData((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    if (!started.current) {
      started.current = true;
      void track("form_start", sessionId.current, tracking);
    }
  }

  function validateStepOne() {
    const next: Record<string, string> = {};
    if (data.name.trim().length < 2) next.name = "Введите имя — минимум 2 символа";
    if (data.phone.replace(/\D/g, "").length !== 11) next.phone = "Введите телефон полностью";
    if (!data.city.trim()) next.city = "Выберите город";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function nextStep() {
    if (!validateStepOne()) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void track("step_1_completed", sessionId.current, tracking);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    const age = Number(data.age);
    if (!Number.isInteger(age) || age < 16 || age > 80) next.age = "Укажите возраст от 16 до 80 лет";
    if (!data.transport) next.transport = "Выберите способ доставки";
    if (!data.device) next.device = "Выберите смартфон";
    if (!data.previousYandexActivity) next.previousYandexActivity = "Выберите вариант";
    if (!data.consent) next.consent = "Нужно принять условия обработки данных";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setServerError("");
    const city = resolveCity(data.city);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...data,
          age,
          city: city?.slug || tracking.city || data.city.trim(),
          source: tracking.source || "direct",
          vacancyExternalId: tracking.vacancyExternalId || null,
          utmSource: tracking.utmSource || null,
          utmMedium: tracking.utmMedium || null,
          utmCampaign: tracking.utmCampaign || null,
          utmContent: tracking.utmContent || null,
          utmTerm: tracking.utmTerm || null,
          sessionId: sessionId.current,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Не удалось отправить анкету");
      if (payload.qualified && payload.redirectMode === "manual") {
        router.push(`/status/${payload.publicId}`);
        return;
      }
      setResult({ publicId: payload.publicId, qualified: payload.qualified });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Не удалось отправить анкету. Попробуйте ещё раз.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!offerAvailable) {
    return (
      <div className="card text-center">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-amber-100 text-3xl">⏳</div>
        <h2 className="text-2xl font-black">Этот вариант временно недоступен</h2>
        <p className="mt-3 leading-6 text-muted">Попробуйте вернуться немного позже.</p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="card text-center" aria-live="polite">
        <div className={`mx-auto mb-5 grid size-20 place-items-center rounded-full text-4xl ${result.qualified ? "bg-brand-soft text-brand" : "bg-amber-100 text-amber-700"}`}>
          {result.qualified ? "✓" : "♡"}
        </div>
        <h2 className="text-3xl font-black tracking-tight">{result.qualified ? "Анкета заполнена" : "Спасибо! Мы получили вашу анкету."}</h2>
        <p className="mx-auto mt-4 max-w-md leading-7 text-muted">
          {result.qualified
            ? "Всё готово для следующего этапа. Завершите регистрацию на стороне партнёра — это займёт несколько минут."
            : "Этот вариант сотрудничества сейчас может вам не подойти. Мы сохранили заявку, чтобы в дальнейшем предложить другой подходящий вариант."}
        </p>
        {result.qualified ? (
          <>
            <a href={`/go/${result.publicId}`} className="primary-button mt-7" onClick={(event) => { event.currentTarget.textContent = "Открываем регистрацию..."; }}>
              Продолжить регистрацию →
            </a>
            <p className="mt-3 text-xs leading-5 text-muted">Вы будете перенаправлены на страницу партнёра сервиса.</p>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <form className="card relative" onSubmit={submit} noValidate>
      <div className="mb-7">
        <div className="mb-3 flex items-center justify-between text-xs font-bold text-muted">
          <span>Шаг {step} из 2</span><span>{step * 50}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${step * 50}%` }} /></div>
      </div>

      {step === 1 ? (
        <div className="space-y-5">
          <div><h2 className="text-2xl font-black tracking-tight sm:text-3xl">Давайте познакомимся</h2><p className="mt-2 text-sm leading-6 text-muted">Ответьте на несколько вопросов — это займёт около минуты.</p></div>
          <div><label htmlFor="name" className="label">Имя</label><input id="name" className="field" placeholder="Александр" autoComplete="given-name" value={data.name} disabled={!hydrated} onChange={(e) => update("name", e.target.value)} aria-invalid={Boolean(errors.name)} />{errors.name && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.name}</p>}</div>
          <div><label htmlFor="phone" className="label">Телефон</label><input id="phone" className="field" type="tel" inputMode="tel" placeholder="+7 (___) ___-__-__" autoComplete="tel" value={data.phone} disabled={!hydrated} onFocus={() => { if (!data.phone) update("phone", "+7 "); }} onChange={(e) => update("phone", formatRussianPhone(e.target.value))} aria-invalid={Boolean(errors.phone)} />{errors.phone && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.phone}</p>}</div>
          <div className="relative"><label htmlFor="city" className="label">Город</label><input id="city" className="field" placeholder="Начните вводить город" autoComplete="address-level2" value={data.city} disabled={!hydrated} onChange={(e) => update("city", e.target.value)} list="city-options" aria-invalid={Boolean(errors.city)} /><datalist id="city-options">{filteredCities.map((city) => <option key={city.slug} value={city.name} />)}</datalist>{errors.city && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.city}</p>}</div>
          <button type="button" className="primary-button mt-2" disabled={!hydrated} onClick={nextStep}>Продолжить →</button>
        </div>
      ) : (
        <div className="space-y-6">
          <div><button type="button" onClick={() => setStep(1)} className="mb-4 text-sm font-bold text-brand hover:text-brand-dark">← Назад</button><h2 className="text-2xl font-black tracking-tight sm:text-3xl">Ещё несколько вопросов</h2></div>
          <div><label htmlFor="age" className="label">Возраст</label><input id="age" className="field" type="number" inputMode="numeric" min={16} max={80} placeholder="25" value={data.age} onChange={(e) => update("age", e.target.value)} aria-invalid={Boolean(errors.age)} />{errors.age && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.age}</p>}</div>
          <fieldset><legend className="label">Как планируете выполнять доставки?</legend><div className="grid grid-cols-3 gap-2"><ChoiceCard selected={data.transport === "car"} onClick={() => update("transport", "car")}>🚗<span className="mt-1 block">На авто</span></ChoiceCard><ChoiceCard selected={data.transport === "bike"} onClick={() => update("transport", "bike")}>🚲<span className="mt-1 block">На велосипеде</span></ChoiceCard><ChoiceCard selected={data.transport === "walk"} onClick={() => update("transport", "walk")}>🚶<span className="mt-1 block">Пешком</span></ChoiceCard></div>{errors.transport && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.transport}</p>}</fieldset>
          <fieldset><legend className="label">Какой у вас смартфон?</legend><div className="grid grid-cols-2 gap-2"><ChoiceCard selected={data.device === "android"} onClick={() => update("device", "android")}>Android</ChoiceCard><ChoiceCard selected={data.device === "ios"} onClick={() => update("device", "ios")}>iPhone</ChoiceCard></div>{errors.device && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.device}</p>}</fieldset>
          <fieldset><legend className="label leading-5">Выполняли заказы через Яндекс Еду или Яндекс Лавку раньше?</legend><div className="grid gap-2"><ChoiceCard selected={data.previousYandexActivity === "never"} onClick={() => update("previousYandexActivity", "never")}>Никогда</ChoiceCard><ChoiceCard selected={data.previousYandexActivity === "more_than_60_days"} onClick={() => update("previousYandexActivity", "more_than_60_days")}>Да, но последний заказ был больше 60 дней назад</ChoiceCard><ChoiceCard selected={data.previousYandexActivity === "less_than_60_days"} onClick={() => update("previousYandexActivity", "less_than_60_days")}>Да, выполнял заказы в последние 60 дней</ChoiceCard></div>{errors.previousYandexActivity && <p className="mt-1.5 text-xs font-semibold text-red-600">{errors.previousYandexActivity}</p>}</fieldset>
          <div className="absolute left-[-9999px]" aria-hidden="true"><label htmlFor="website">Сайт</label><input id="website" tabIndex={-1} autoComplete="off" value={data.website} onChange={(e) => update("website", e.target.value)} /></div>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm leading-5"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand" checked={data.consent} onChange={(e) => update("consent", e.target.checked)} /><span>Я согласен на обработку персональных данных и принимаю условия <Link className="font-semibold text-brand underline" href="/privacy" target="_blank">политики конфиденциальности</Link> и <Link className="font-semibold text-brand underline" href="/consent" target="_blank">согласия</Link>.</span></label>
          {errors.consent && <p className="-mt-4 text-xs font-semibold text-red-600">{errors.consent}</p>}
          {serverError && <div role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{serverError}</div>}
          <div className="sticky bottom-0 -mx-2 bg-gradient-to-t from-white via-white pb-[calc(.5rem+var(--safe-bottom))] pt-3 sm:static sm:mx-0 sm:bg-none sm:p-0"><button type="submit" className="primary-button" disabled={submitting}>{submitting ? <span className="flex items-center gap-2"><span className="spinner" />Отправляем...</span> : "Отправить анкету"}</button></div>
        </div>
      )}
    </form>
  );
}
