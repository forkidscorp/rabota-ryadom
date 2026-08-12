/* global document, fetch */
(() => {
  "use strict";
  const API_BASE = "https://rabota-ryadom-courier.alexandradin8.chatgpt.site";

  fetch(`${API_BASE}/api/public/config`)
    .then((response) => response.ok ? response.json() : Promise.reject(new Error("Config unavailable")))
    .then(({ legal }) => {
      Object.entries(legal || {}).forEach(([key, value]) => {
        if (!value) return;
        document.querySelectorAll(`[data-legal="${key}"]`).forEach((element) => {
          element.textContent = value;
          if (key === "email") element.setAttribute("href", `mailto:${value}`);
          if (key === "phone") element.setAttribute("href", `tel:${String(value).replace(/[^+\d]/g, "")}`);
        });
      });
    })
    .catch(() => { /* В разметке остаются актуальные резервные реквизиты. */ });
})();
