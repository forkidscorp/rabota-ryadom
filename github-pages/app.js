/* global document, location, sessionStorage, crypto, fetch, window, URLSearchParams, setInterval, clearInterval */
(() => {
  "use strict";

  const API_BASE = "https://rabota-ryadom-courier.alexandradin8.chatgpt.site";
  const cities = [
    ["moscow", "Москва"], ["saint-petersburg", "Санкт-Петербург"], ["novosibirsk", "Новосибирск"],
    ["yekaterinburg", "Екатеринбург"], ["kazan", "Казань"], ["nizhny-novgorod", "Нижний Новгород"],
    ["krasnoyarsk", "Красноярск"], ["chelyabinsk", "Челябинск"], ["samara", "Самара"], ["ufa", "Уфа"],
    ["rostov-on-don", "Ростов-на-Дону"], ["krasnodar", "Краснодар"], ["omsk", "Омск"], ["voronezh", "Воронеж"],
    ["perm", "Пермь"], ["volgograd", "Волгоград"], ["tyumen", "Тюмень"], ["irkutsk", "Иркутск"],
    ["barnaul", "Барнаул"], ["tomsk", "Томск"], ["kemerovo", "Кемерово"], ["saratov", "Саратов"],
    ["vladivostok", "Владивосток"], ["khabarovsk", "Хабаровск"],
  ].map(([slug, name]) => ({ slug, name }));

  const form = document.querySelector("#application-form");
  const result = document.querySelector("#result");
  const stepOne = document.querySelector("#step-one");
  const stepTwo = document.querySelector("#step-two");
  const progressBar = document.querySelector("#progress-bar");
  const stepLabel = document.querySelector("#step-label");
  const progressPercent = document.querySelector("#progress-percent");
  const submitButton = document.querySelector("#submit-button");
  const serverError = document.querySelector("#server-error");
  const params = new URLSearchParams(location.search);
  const state = { transport: "", device: "", previousYandexActivity: "" };
  let started = false;
  let pollTimer = null;

  const tracking = {
    source: params.get("source") || "direct",
    vacancyExternalId: params.get("vacancy") || "",
    city: params.get("city") || "",
    utmSource: params.get("utm_source") || "",
    utmMedium: params.get("utm_medium") || "",
    utmCampaign: params.get("utm_campaign") || "",
    utmContent: params.get("utm_content") || "",
    utmTerm: params.get("utm_term") || "",
  };

  function resolveCity(value) {
    const normalized = String(value || "").trim().toLocaleLowerCase("ru");
    return cities.find((city) => city.slug.toLocaleLowerCase("ru") === normalized || city.name.toLocaleLowerCase("ru") === normalized);
  }

  const cityOptions = document.querySelector("#city-options");
  cities.forEach((city) => {
    const option = document.createElement("option");
    option.value = city.name;
    cityOptions.append(option);
  });
  const initialCity = resolveCity(tracking.city);
  if (initialCity) document.querySelector("#city").value = initialCity.name;

  function sessionId() {
    const key = "rr_session_id";
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = crypto.randomUUID();
      sessionStorage.setItem(key, value);
    }
    return value;
  }

  async function track(type) {
    try {
      await fetch(`${API_BASE}/api/analytics/events`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          sessionId: sessionId(),
          source: tracking.source,
          vacancyExternalId: tracking.vacancyExternalId || null,
          city: tracking.city || null,
        }),
        keepalive: true,
      });
    } catch { /* Аналитика не должна мешать анкете. */ }
  }

  function markStarted() {
    if (started) return;
    started = true;
    void track("form_start");
  }

  function setError(field, message) {
    const target = document.querySelector(`[data-error="${field}"]`);
    const input = document.querySelector(`#${field}`);
    if (target) target.textContent = message || "";
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function formatPhone(value) {
    let digits = value.replace(/\D/g, "");
    if (digits.startsWith("7") || digits.startsWith("8")) digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (!digits) return "+7 ";
    let formatted = `+7 (${digits.slice(0, 3)}`;
    if (digits.length >= 3) formatted += ") ";
    if (digits.length > 3) formatted += digits.slice(3, 6);
    if (digits.length > 6) formatted += `-${digits.slice(6, 8)}`;
    if (digits.length > 8) formatted += `-${digits.slice(8, 10)}`;
    return formatted;
  }

  document.querySelector("#phone").addEventListener("focus", (event) => {
    if (!event.currentTarget.value) event.currentTarget.value = "+7 ";
  });
  document.querySelector("#phone").addEventListener("input", (event) => {
    event.currentTarget.value = formatPhone(event.currentTarget.value);
    setError("phone", "");
    markStarted();
  });
  document.querySelectorAll("input").forEach((input) => input.addEventListener("input", () => {
    setError(input.name, "");
    markStarted();
  }));

  document.querySelectorAll(".choice").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const field = button.dataset.field;
      state[field] = button.dataset.value;
      document.querySelectorAll(`[data-field="${field}"]`).forEach((candidate) => candidate.setAttribute("aria-pressed", String(candidate === button)));
      setError(field, "");
      markStarted();
    });
  });

  function showStep(step) {
    const first = step === 1;
    stepOne.hidden = !first;
    stepTwo.hidden = first;
    stepLabel.textContent = `Шаг ${step} из 2`;
    progressPercent.textContent = `${step * 50}%`;
    progressBar.style.width = `${step * 50}%`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelector("#next-step").addEventListener("click", () => {
    const name = document.querySelector("#name").value.trim();
    const phone = document.querySelector("#phone").value;
    const city = document.querySelector("#city").value.trim();
    setError("name", name.length < 2 ? "Введите имя — минимум 2 символа" : "");
    setError("phone", phone.replace(/\D/g, "").length !== 11 ? "Введите телефон полностью" : "");
    setError("city", city ? "" : "Выберите город");
    if (name.length < 2 || phone.replace(/\D/g, "").length !== 11 || !city) return;
    showStep(2);
    void track("step_1_completed");
  });
  document.querySelector("#previous-step").addEventListener("click", () => showStep(1));

  async function continueRegistration(publicId, button) {
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Открываем регистрацию...";
    try {
      const response = await fetch(`${API_BASE}/api/leads/${encodeURIComponent(publicId)}/continue`, {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const payload = await response.json();
      if (!response.ok || !payload.url) throw new Error(payload.error || "Не удалось открыть регистрацию");
      window.location.assign(payload.url);
    } catch (error) {
      button.disabled = false;
      button.textContent = original;
      const note = document.querySelector("#result-note");
      if (note) note.textContent = error instanceof Error ? error.message : "Не удалось открыть регистрацию. Попробуйте ещё раз.";
    }
  }

  function renderQualified(publicId, ready) {
    result.innerHTML = `
      <div class="result-icon">✓</div>
      <h2>Анкета заполнена</h2>
      <p>Всё готово для следующего этапа. Завершите регистрацию на стороне партнёра — это займёт несколько минут.</p>
      ${ready ? '<button id="continue-button" class="primary-button" type="button">Продолжить регистрацию →</button>' : '<p id="result-note" class="status-note">Мы готовим ссылку для регистрации. Страница обновится автоматически.</p>'}
      <small>Переход откроет страницу партнёра сервиса.</small>`;
    const button = document.querySelector("#continue-button");
    if (button) button.addEventListener("click", () => void continueRegistration(publicId, button));
  }

  function startStatusPolling(publicId) {
    renderQualified(publicId, false);
    const check = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/leads/${encodeURIComponent(publicId)}/status`);
        const payload = await response.json();
        if (response.ok && payload.ready) {
          clearInterval(pollTimer);
          renderQualified(publicId, true);
        }
      } catch { /* Следующая попытка выполняется автоматически. */ }
    };
    void check();
    pollTimer = setInterval(check, 5000);
  }

  function showResult(payload) {
    form.hidden = true;
    result.hidden = false;
    if (payload.qualified) {
      if (payload.redirectMode === "manual") startStatusPolling(payload.publicId);
      else renderQualified(payload.publicId, true);
    } else {
      result.innerHTML = `
        <div class="result-icon alt">♡</div>
        <h2>Спасибо! Мы получили вашу анкету.</h2>
        <p>Этот вариант сотрудничества сейчас может вам не подойти. Мы сохранили заявку, чтобы в дальнейшем предложить другой подходящий вариант.</p>`;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const age = Number(document.querySelector("#age").value);
    const consent = document.querySelector("#consent").checked;
    setError("age", Number.isInteger(age) && age >= 16 && age <= 80 ? "" : "Укажите возраст от 16 до 80 лет");
    setError("transport", state.transport ? "" : "Выберите способ доставки");
    setError("device", state.device ? "" : "Выберите смартфон");
    setError("previousYandexActivity", state.previousYandexActivity ? "" : "Выберите вариант");
    setError("consent", consent ? "" : "Нужно принять условия обработки данных");
    if (!Number.isInteger(age) || age < 16 || age > 80 || !state.transport || !state.device || !state.previousYandexActivity || !consent) return;

    submitButton.disabled = true;
    submitButton.textContent = "Отправляем...";
    serverError.hidden = true;
    const cityValue = document.querySelector("#city").value.trim();
    const city = resolveCity(cityValue);
    try {
      const response = await fetch(`${API_BASE}/api/leads`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: document.querySelector("#name").value.trim(),
          phone: document.querySelector("#phone").value,
          city: city?.slug || tracking.city || cityValue,
          age,
          transport: state.transport,
          device: state.device,
          previousYandexActivity: state.previousYandexActivity,
          consent,
          website: document.querySelector("#website").value,
          source: tracking.source,
          vacancyExternalId: tracking.vacancyExternalId || null,
          utmSource: tracking.utmSource || null,
          utmMedium: tracking.utmMedium || null,
          utmCampaign: tracking.utmCampaign || null,
          utmContent: tracking.utmContent || null,
          utmTerm: tracking.utmTerm || null,
          sessionId: sessionId(),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Не удалось отправить анкету");
      showResult(payload);
    } catch (error) {
      serverError.textContent = error instanceof Error ? error.message : "Не удалось отправить анкету. Попробуйте ещё раз.";
      serverError.hidden = false;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Отправить анкету";
    }
  });

  void track("form_view");
})();
