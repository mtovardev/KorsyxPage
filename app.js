(() => {
  "use strict";

  const SUPABASE_URL = "https://yopwrmnmzuuzpwdgemjx.supabase.co";
  const SUPABASE_ANON = "sb_publishable_Wlf0GifMQ5KUakT6pJcx5Q_jOXueRPZ";

  const PRESETS = {
    warthunder: {
      name: "War Thunder",
      before: { ping: 98, jitter: 18.4, loss: 4, score: 42, verdict: "Picos de lag al aparecer enemigos y descargas ocultas de Windows compitiendo por tu red." },
      after: { ping: 54, jitter: 1.6, loss: 0, score: 100, verdict: "Conexión estable: prioridad directa para War Thunder y cero descargas ocultas metiendo lag." },
      delta: "-44 ms",
    },
    tarkov: {
      name: "Escape from Tarkov",
      before: { ping: 116, jitter: 24.1, loss: 5, score: 38, verdict: "Desync frecuente en combates y micro-cortes que arruinan las raids." },
      after: { ping: 63, jitter: 2.1, loss: 0, score: 100, verdict: "Ruta afinada y paquetes estables: registro limpio sin tirones en pleno enfrentamiento." },
      delta: "-53 ms",
    },
    abi: {
      name: "Arena Breakout: Infinite",
      before: { ping: 108, jitter: 21.0, loss: 4, score: 45, verdict: "Subidas bruscas de latencia al disparar y avisos de inestabilidad de red." },
      after: { ping: 58, jitter: 1.8, loss: 0, score: 100, verdict: "Respuesta constante sin pérdida de paquetes y protección activa compatible con ACE." },
      delta: "-50 ms",
    },
    valorant: {
      name: "Valorant",
      before: { ping: 84, jitter: 15.2, loss: 3, score: 50, verdict: "Variaciones de ping que se sienten como balas que no registran a tiempo." },
      after: { ping: 41, jitter: 1.1, loss: 0, score: 100, verdict: "Latencia plana milisegundo a milisegundo y 100% compatible con Riot Vanguard." },
      delta: "-43 ms",
    },
    discord: {
      name: "Discord + Uso Diario",
      before: { ping: 92, jitter: 22.8, loss: 5, score: 46, verdict: "Voz entrecortada en Discord cuando alguien descarga o abres stream en segundo plano." },
      after: { ping: 44, jitter: 1.4, loss: 0, score: 100, verdict: "Voz cristalina en Discord, videollamadas estables y páginas abriendo al instante." },
      delta: "-48 ms",
    },
  };

  let activePresetKey = "warthunder";
  let isAfterMode = true;
  const waveBuffer = [];
  const MAX_POINTS = 56;

  const canvas = document.getElementById("demo-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const elPing = document.getElementById("sim-ping");
  const elJitter = document.getElementById("sim-jitter");
  const elLoss = document.getElementById("sim-loss");
  const elScore = document.getElementById("sim-score");
  const elLabel = document.getElementById("sim-label");
  const elModeTag = document.getElementById("sim-mode-tag");
  const elVerdict = document.getElementById("sim-verdict");
  const elVerdictText = document.getElementById("sim-verdict-text");
  const elDelta = document.getElementById("sim-delta");
  const elRx = document.getElementById("sim-rx");
  const elTx = document.getElementById("sim-tx");
  const btnBefore = document.getElementById("btn-before");
  const btnAfter = document.getElementById("btn-after");

  function samplePoint() {
    const p = PRESETS[activePresetKey][isAfterMode ? "after" : "before"];
    if (isAfterMode) {
      return Math.max(18, p.ping + (Math.random() - 0.5) * (p.jitter * 1.9));
    }

    const spike = Math.random() < 0.24 ? 22 + Math.random() * 44 : 0;
    return Math.max(30, p.ping + (Math.random() - 0.5) * p.jitter * 1.6 + spike);
  }

  function seedWave() {
    waveBuffer.length = 0;
    for (let i = 0; i < MAX_POINTS; i++) {
      waveBuffer.push(samplePoint());
    }
  }

  function renderMetrics() {
    const preset = PRESETS[activePresetKey];
    const data = isAfterMode ? preset.after : preset.before;

    if (elPing) {
      elPing.textContent = `${data.ping} ms`;
      elPing.className = `val ${isAfterMode ? "val-good" : "val-bad"}`;
    }
    if (elJitter) {
      elJitter.textContent = `±${data.jitter.toFixed(1)} ms`;
      elJitter.className = `val ${isAfterMode ? "val-good" : "val-warn"}`;
    }
    if (elLoss) {
      elLoss.textContent = `${data.loss}%`;
      elLoss.className = `val ${data.loss === 0 ? "val-good" : "val-bad"}`;
    }
    if (elScore) {
      elScore.textContent = `${data.score}%`;
      elScore.className = `val ${isAfterMode ? "val-sky" : "val-warn"}`;
    }
    if (elLabel) {
      elLabel.textContent = `Estabilidad en tiempo real · ${preset.name}`;
    }
    if (elModeTag) {
      elModeTag.textContent = isAfterMode ? "OPTIMIZADO" : "SIN OPTIMIZAR";
      elModeTag.style.color = isAfterMode ? "#22e58b" : "#f87171";
    }
    if (elVerdict) {
      elVerdict.className = `preview-verdict ${isAfterMode ? "is-after" : "is-before"}`;
    }
    if (elVerdictText) {
      elVerdictText.textContent = data.verdict;
    }
    if (elDelta) {
      elDelta.textContent = isAfterMode ? preset.delta : "Con tirones";
    }
    if (btnBefore && btnAfter) {
      btnBefore.className = `state-btn ${!isAfterMode ? "active-before" : ""}`;
      btnAfter.className = `state-btn ${isAfterMode ? "active-after" : ""}`;
    }
  }

  function drawWave() {
    if (!ctx || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth - 24 : 300;
    const cssW = Math.max(220, canvas.clientWidth || parentW);
    const cssH = canvas.clientHeight || 135;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const padLeft = 36;
    const padRight = 10;
    const padTop = 14;
    const padBottom = 18;
    const plotW = cssW - padLeft - padRight;
    const plotH = cssH - padTop - padBottom;
    const maxMs = 170;

    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = "#64748b";

    [0, 50, 100, 150].forEach((ms) => {
      const y = padTop + plotH - (ms / maxMs) * plotH;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(cssW - padRight, y);
      ctx.stroke();
      ctx.fillText(`${ms}ms`, 2, y + 3);
    });

    const yOpt = padTop + plotH - (60 / maxMs) * plotH;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(34, 229, 139, 0.35)";
    ctx.beginPath();
    ctx.moveTo(padLeft, yOpt);
    ctx.lineTo(cssW - padRight, yOpt);
    ctx.stroke();
    ctx.restore();

    if (waveBuffer.length < 2) return;

    const strokeColor = isAfterMode ? "#22E58B" : "#F04438";
    const fillTop = isAfterMode ? "rgba(34, 229, 139, 0.22)" : "rgba(240, 68, 56, 0.2)";

    const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, "rgba(8, 10, 14, 0)");

    ctx.beginPath();
    waveBuffer.forEach((v, idx) => {
      const x = padLeft + (idx / (MAX_POINTS - 1)) * plotW;
      const clamped = Math.min(maxMs, Math.max(0, v));
      const y = padTop + plotH - (clamped / maxMs) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.lineTo(padLeft + plotW, padTop + plotH);
    ctx.lineTo(padLeft, padTop + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    const lastVal = Math.min(maxMs, Math.max(0, waveBuffer[waveBuffer.length - 1]));
    const lastX = padLeft + plotW;
    const lastY = padTop + plotH - (lastVal / maxMs) * plotH;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isAfterMode ? "#E6FFF4" : "#FECACA";
    ctx.fill();
  }

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activePresetKey = btn.dataset.preset || "warthunder";
      seedWave();
      renderMetrics();
      drawWave();
    });
  });

  if (btnBefore) {
    btnBefore.addEventListener("click", () => {
      isAfterMode = false;
      seedWave();
      renderMetrics();
      drawWave();
    });
  }
  if (btnAfter) {
    btnAfter.addEventListener("click", () => {
      isAfterMode = true;
      seedWave();
      renderMetrics();
      drawWave();
    });
  }

  seedWave();
  renderMetrics();
  drawWave();

  window.setInterval(() => {
    if (document.hidden) return;
    waveBuffer.push(samplePoint());
    if (waveBuffer.length > MAX_POINTS) waveBuffer.shift();
    drawWave();

    if (elRx && elTx) {
      const rx = (isAfterMode ? 2.4 + Math.random() * 5.8 : 0.8 + Math.random() * 14.5).toFixed(1);
      const tx = (isAfterMode ? 0.8 + Math.random() * 1.4 : 0.2 + Math.random() * 4.8).toFixed(1);
      elRx.textContent = `↓ ${rx}`;
      elTx.textContent = `↑ ${tx} Mbps`;
    }
  }, 260);

  window.addEventListener("resize", drawWave);

  document.querySelectorAll(".feature-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.stage;
      document.querySelectorAll(".feature-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      document.querySelectorAll(".stage-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.dataset.panel === target);
      });
    });
  });

  document.querySelectorAll(".faq-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".faq-item");
      if (!item) return;
      const willOpen = !item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("open");
        const t = el.querySelector(".faq-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mainNav = document.getElementById("main-nav");
  if (mobileBtn && mainNav) {
    mobileBtn.addEventListener("click", () => {
      const open = mainNav.classList.toggle("mobile-open");
      mobileBtn.setAttribute("aria-expanded", String(open));
    });
    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("mobile-open");
        mobileBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  const dlToast = document.getElementById("dl-toast");
  const elDlNum = document.getElementById("dl-counter-num");
  const elDlLabel = document.getElementById("dl-counter-label");
  let toastTimer = null;
  let currentDownloads = null;

  function renderDownloadCounter(val) {
    if (!elDlNum || typeof val !== "number" || Number.isNaN(val)) return;
    currentDownloads = val;
    elDlNum.textContent = val.toLocaleString("es-VE");
    if (elDlLabel) {
      elDlLabel.textContent =
        val === 1
          ? "persona ya descargó Korsyx"
          : "personas ya descargaron Korsyx";
    }
  }

  async function fetchDownloadCount() {
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/site_metrics?key=eq.downloads&select=count`,
        {
          headers: {
            apikey: SUPABASE_ANON,
            Authorization: `Bearer ${SUPABASE_ANON}`,
          },
        }
      );
      if (r.ok) {
        const rows = await r.json();
        if (Array.isArray(rows) && rows[0] && typeof rows[0].count === "number") {
          renderDownloadCounter(rows[0].count);
          return;
        }
      }
    } catch {

    }
    const localVal = Number(localStorage.getItem("ws_dl_count") || "0");
    renderDownloadCounter(Number.isFinite(localVal) ? localVal : 0);
  }

  async function recordDownloadClick() {
    const alreadyCounted = sessionStorage.getItem("ws_dl_counted") === "1";
    if (alreadyCounted) return;
    sessionStorage.setItem("ws_dl_counted", "1");

    const optimistic = (currentDownloads ?? 0) + 1;
    renderDownloadCounter(optimistic);
    try {
      localStorage.setItem("ws_dl_count", String(optimistic));
    } catch {

    }

    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_download_count_rpc`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON,
          Authorization: `Bearer ${SUPABASE_ANON}`,
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      if (r.ok) {
        const serverVal = await r.json();
        if (typeof serverVal === "number") {
          renderDownloadCounter(serverVal);
        }
      }
    } catch {

    }
  }

  fetchDownloadCount();

  document.querySelectorAll(".js-download-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      recordDownloadClick();
      if (!dlToast) return;
      dlToast.classList.add("show");
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => dlToast.classList.remove("show"), 7500);
    });
  });

  const COUNTRY_MAP = {
    VE: { code: "VE", name: "Venezuela", currency: "VES", symbol: "Bs.", locale: "es-VE", decimals: 2, mode: "usd_plus_local", useBcv: true },
    US: { code: "US", name: "Estados Unidos", currency: "USD", symbol: "$", locale: "en-US", decimals: 2, mode: "direct_usd" },
    EU: { code: "EU", name: "Europa", currency: "EUR", symbol: "€", locale: "es-ES", decimals: 2, mode: "direct_eur" },
    MX: { code: "MX", name: "México", currency: "MXN", symbol: "MX$", locale: "es-MX", decimals: 2, mode: "usd_plus_local" },
    CO: { code: "CO", name: "Colombia", currency: "COP", symbol: "COP $", locale: "es-CO", decimals: 0, mode: "usd_plus_local" },
    PE: { code: "PE", name: "Perú", currency: "PEN", symbol: "S/", locale: "es-PE", decimals: 2, mode: "usd_plus_local" },
    AR: { code: "AR", name: "Argentina", currency: "ARS", symbol: "ARS $", locale: "es-AR", decimals: 0, mode: "usd_plus_local" },
    CL: { code: "CL", name: "Chile", currency: "CLP", symbol: "CLP $", locale: "es-CL", decimals: 0, mode: "usd_plus_local" },
    BR: { code: "BR", name: "Brasil", currency: "BRL", symbol: "R$", locale: "pt-BR", decimals: 2, mode: "usd_plus_local" },
    UY: { code: "UY", name: "Uruguay", currency: "UYU", symbol: "$U", locale: "es-UY", decimals: 2, mode: "usd_plus_local" },
    PY: { code: "PY", name: "Paraguay", currency: "PYG", symbol: "₲", locale: "es-PY", decimals: 0, mode: "usd_plus_local" },
    BO: { code: "BO", name: "Bolivia", currency: "BOB", symbol: "Bs.", locale: "es-BO", decimals: 2, mode: "usd_plus_local" },
    DO: { code: "DO", name: "República Dominicana", currency: "DOP", symbol: "RD$", locale: "es-DO", decimals: 2, mode: "usd_plus_local" },
    CR: { code: "CR", name: "Costa Rica", currency: "CRC", symbol: "₡", locale: "es-CR", decimals: 0, mode: "usd_plus_local" },
    GT: { code: "GT", name: "Guatemala", currency: "GTQ", symbol: "Q", locale: "es-GT", decimals: 2, mode: "usd_plus_local" },
    HN: { code: "HN", name: "Honduras", currency: "HNL", symbol: "L", locale: "es-HN", decimals: 2, mode: "usd_plus_local" },
    NI: { code: "NI", name: "Nicaragua", currency: "NIO", symbol: "C$", locale: "es-NI", decimals: 2, mode: "usd_plus_local" },
    EC: { code: "EC", name: "Ecuador", currency: "USD", symbol: "$", locale: "es-EC", decimals: 2, mode: "direct_usd" },
    PA: { code: "PA", name: "Panamá", currency: "USD", symbol: "$", locale: "es-PA", decimals: 2, mode: "direct_usd" },
    SV: { code: "SV", name: "El Salvador", currency: "USD", symbol: "$", locale: "es-SV", decimals: 2, mode: "direct_usd" },
    INTL: { code: "INTL", name: "Otro país", currency: "USD", symbol: "$", locale: "en-US", decimals: 2, mode: "direct_usd" },
  };

  const DEFAULT_FX = {
    USD: 1,
    EUR: 0.92,
    MXN: 20.1,
    COP: 4300,
    PEN: 3.75,
    ARS: 1050,
    CLP: 960,
    BRL: 5.8,
    UYU: 42.5,
    PYG: 7800,
    BOB: 6.91,
    DOP: 60.5,
    CRC: 510,
    GTQ: 7.72,
    HNL: 25.3,
    NIO: 36.8,
  };

  function detectInitialCountryCode() {
    const saved = localStorage.getItem("korsyx_country");
    if (saved && COUNTRY_MAP[saved]) return saved;
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz.includes("Caracas")) return "VE";
      if (tz.includes("Mexico") || tz.includes("Monterrey") || tz.includes("Tijuana")) return "MX";
      if (tz.includes("Bogota")) return "CO";
      if (tz.includes("Lima")) return "PE";
      if (tz.includes("Argentina") || tz.includes("Buenos_Aires")) return "AR";
      if (tz.includes("Santiago")) return "CL";
      if (tz.includes("Sao_Paulo") || tz.includes("Fortaleza")) return "BR";
      if (tz.includes("Montevideo")) return "UY";
      if (tz.includes("Asuncion")) return "PY";
      if (tz.includes("La_Paz")) return "BO";
      if (tz.includes("Santo_Domingo")) return "DO";
      if (tz.includes("Costa_Rica")) return "CR";
      if (tz.includes("Guatemala")) return "GT";
      if (tz.includes("Tegucigalpa")) return "HN";
      if (tz.includes("Managua")) return "NI";
      if (tz.includes("Guayaquil")) return "EC";
      if (tz.includes("Panama")) return "PA";
      if (tz.includes("El_Salvador")) return "SV";
      if (tz.startsWith("Europe/")) return "EU";
      if (tz.includes("New_York") || tz.includes("Chicago") || tz.includes("Los_Angeles")) return "US";
    } catch {
      return "VE";
    }
    return "VE";
  }

  function isVenezuelaOnlyMethod(name, subtitle) {
    const hay = `${name || ""} ${subtitle || ""}`;
    return /pago\s*m[oó]vil|kontigo|bol[ií]var|\bves\b/i.test(hay);
  }

  function formatCountryMoney(val, c) {
    const num = val.toLocaleString(c.locale, {
      minimumFractionDigits: c.decimals,
      maximumFractionDigits: c.decimals,
    });
    const noSpace = ["$", "MX$", "COP $", "ARS $", "CLP $", "€", "S/", "₡", "₲", "Q", "L", "R$", "C$", "$U", "RD$"];
    return noSpace.includes(c.symbol) ? `${c.symbol}${num}` : `${c.symbol} ${num}`;
  }

  let pricingState = {
    currency: "USD",
    currencySymbol: "$",
    monthlyPrice: 4.99,
    annualPrice: 39.99,
    promoActive: false,
    promoBadge: "OFERTA",
    promoTitle: "",
    promoDiscountPct: 0,
    promoStartsAt: null,
    promoEndsAt: null,
  };
  let selectedCycle = "annual";
  let selectedCountry = detectInitialCountryCode();
  let bcvRate = null;
  let fxRates = { ...DEFAULT_FX };
  let livePaymentMethods = [
    { name: "Pago Móvil (Tasa BCV)", subtitle: "Venezuela" },
    { name: "Binance Pay (USDT)", subtitle: "Global" },
    { name: "Kontigo", subtitle: "Venezuela" },
  ];

  const selectCountryEl = document.getElementById("country-currency-select");
  const btnCycleMonthly = document.getElementById("cycle-monthly");
  const btnCycleAnnual = document.getElementById("cycle-annual");
  const elFreePriceMain = document.getElementById("free-price-main");
  const elPriceOld = document.getElementById("price-old");
  const elPriceMain = document.getElementById("price-main");
  const elPriceUnit = document.getElementById("price-unit");
  const elProOfferPill = document.getElementById("pro-offer-pill");
  const elLocalFxBox = document.getElementById("local-fx-box");
  const elBcvLabel = document.getElementById("bcv-label");
  const elBcvAmount = document.getElementById("bcv-amount");
  const elBcvNote = document.getElementById("bcv-rate-note");
  const elPromoBar = document.getElementById("promo-bar");
  const elPromoBadge = document.getElementById("promo-badge");
  const elPromoText = document.getElementById("promo-text");
  const elPromoTimer = document.getElementById("promo-timer");
  const elPayMethods = document.getElementById("payment-methods-list");

  if (selectCountryEl) {
    selectCountryEl.value = selectedCountry;
    selectCountryEl.addEventListener("change", () => {
      const val = selectCountryEl.value;
      if (COUNTRY_MAP[val]) {
        selectedCountry = val;
        localStorage.setItem("korsyx_country", val);
        renderPricingAndPromo();
        renderPaymentMethods();
      }
    });
  }

  function renderPaymentMethods() {
    if (!elPayMethods) return;
    const isVe = selectedCountry === "VE";
    const visible = livePaymentMethods.filter(
      (m) => isVe || !isVenezuelaOnlyMethod(m.name, m.subtitle)
    );
    elPayMethods.innerHTML = "";
    visible.forEach((m) => {
      const span = document.createElement("span");
      span.className = "pay-pill";
      span.textContent = m.name;
      elPayMethods.appendChild(span);
    });
  }

  function isPromoLive(nowMs) {
    if (!pricingState.promoActive) return false;
    if (pricingState.promoStartsAt) {
      const start = new Date(pricingState.promoStartsAt).getTime();
      if (!Number.isNaN(start) && nowMs < start) return false;
    }
    if (pricingState.promoEndsAt) {
      const end = new Date(pricingState.promoEndsAt).getTime();
      if (!Number.isNaN(end) && nowMs > end) return false;
    }
    return true;
  }

  function formatCountdown(isoEnd, nowMs) {
    if (!isoEnd) return null;
    const end = new Date(isoEnd).getTime();
    if (Number.isNaN(end) || end <= nowMs) return null;
    const sec = Math.floor((end - nowMs) / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const hh = String(h).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return d > 0 ? `${d}d ${hh}h ${mm}m ${ss}s` : `${hh}h ${mm}m ${ss}s`;
  }

  function formatBs(val) {
    return `Bs. ${val.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function renderPricingAndPromo() {
    const now = Date.now();
    const promoLive = isPromoLive(now);
    const pct = promoLive ? Math.max(0, Math.min(90, Number(pricingState.promoDiscountPct) || 0)) : 0;

    if (elPromoBar) {
      if (promoLive && pricingState.promoTitle) {
        elPromoBar.classList.add("is-visible");
        if (elPromoBadge) elPromoBadge.textContent = pricingState.promoBadge || "OFERTA";
        if (elPromoText) elPromoText.textContent = pricingState.promoTitle;
        const cd = formatCountdown(pricingState.promoEndsAt, now);
        if (elPromoTimer) {
          if (cd) {
            elPromoTimer.style.display = "inline-block";
            elPromoTimer.textContent = `Termina en ${cd}`;
          } else {
            elPromoTimer.style.display = "none";
          }
        }
      } else {
        elPromoBar.classList.remove("is-visible");
      }
    }

    const country = COUNTRY_MAP[selectedCountry] || COUNTRY_MAP.VE;
    const raw = selectedCycle === "annual" ? pricingState.annualPrice : pricingState.monthlyPrice;
    const finalUsd = Math.round(raw * (1 - pct / 100) * 100) / 100;
    const isEur = country.mode === "direct_eur";
    const eurMult = isEur ? Number(fxRates.EUR) || 0.92 : 1;
    const sym = isEur ? "€" : pricingState.currencySymbol || "$";
    const mainCurrency = isEur ? "EUR" : pricingState.currency || "USD";
    const displayRaw = Math.round(raw * eurMult * 100) / 100;
    const displayMain = Math.round(finalUsd * eurMult * 100) / 100;

    if (elFreePriceMain) elFreePriceMain.textContent = `${sym}0`;
    if (elPriceMain) elPriceMain.textContent = `${sym}${displayMain.toFixed(2)}`;
    if (elPriceUnit) {
      elPriceUnit.textContent = `${mainCurrency} / ${
        selectedCycle === "annual" ? "año" : "mes"
      }`;
    }

    if (elPriceOld) {
      if (pct > 0 && finalUsd < raw) {
        elPriceOld.textContent = `${sym}${displayRaw.toFixed(2)}`;
        elPriceOld.classList.add("is-visible");
      } else {
        elPriceOld.classList.remove("is-visible");
      }
    }

    if (elProOfferPill) {
      elProOfferPill.textContent = pct > 0 ? `OFERTA -${pct}%` : "RECOMENDADO";
    }

    if (btnCycleMonthly && btnCycleAnnual) {
      btnCycleMonthly.classList.toggle("active", selectedCycle === "monthly");
      btnCycleAnnual.classList.toggle("active", selectedCycle === "annual");
    }

    if (elLocalFxBox) {
      if (country.mode !== "usd_plus_local") {
        elLocalFxBox.style.display = "none";
      } else {
        elLocalFxBox.style.display = "flex";
        if (country.useBcv) {
          if (elBcvLabel) elBcvLabel.textContent = "Referencia Pago Móvil (Tasa oficial BCV en vivo)";
          if (elBcvAmount && elBcvNote) {
            if (bcvRate && bcvRate > 0) {
              elBcvAmount.textContent = formatBs(finalUsd * bcvRate);
              elBcvNote.textContent = `Tasa oficial BCV del día: Bs. ${bcvRate.toFixed(2)} / USD`;
            } else {
              elBcvAmount.textContent = "Calculada en la app";
              elBcvNote.textContent = "Conversión automática a tasa oficial BCV al elegir Pago Móvil";
            }
          }
        } else {
          const rate = Number(fxRates[country.currency]) || 0;
          if (elBcvLabel) {
            elBcvLabel.textContent = `Conversión aproximada (${country.name} · ${country.currency})`;
          }
          if (elBcvAmount && elBcvNote) {
            if (rate > 0) {
              elBcvAmount.textContent = formatCountryMoney(finalUsd * rate, country);
              elBcvNote.textContent = `Referencia del día: 1 USD ≈ ${formatCountryMoney(rate, country)}`;
            } else {
              elBcvAmount.textContent = "--";
              elBcvNote.textContent = "Consultando tasa del día...";
            }
          }
        }
      }
    }
  }

  if (btnCycleMonthly) {
    btnCycleMonthly.addEventListener("click", () => {
      selectedCycle = "monthly";
      renderPricingAndPromo();
    });
  }
  if (btnCycleAnnual) {
    btnCycleAnnual.addEventListener("click", () => {
      selectedCycle = "annual";
      renderPricingAndPromo();
    });
  }

  async function fetchLiveStore() {
    const headers = {
      apikey: SUPABASE_ANON,
      Authorization: `Bearer ${SUPABASE_ANON}`,
    };
    try {
      const [priceRes, payRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/pricing_config?id=eq.1&select=*`, { headers }),
        fetch(`${SUPABASE_URL}/rest/v1/payment_methods?enabled=eq.true&order=sort_order.asc&select=name,subtitle`, {
          headers,
        }),
      ]);

      if (priceRes.ok) {
        const rows = await priceRes.json();
        if (Array.isArray(rows) && rows[0]) {
          const r = rows[0];
          pricingState = {
            currency: r.currency || "USD",
            currencySymbol: r.currency_symbol || "$",
            monthlyPrice: Number(r.monthly_price) || 4.99,
            annualPrice: Number(r.annual_price) || 39.99,
            promoActive: Boolean(r.promo_active),
            promoBadge: r.promo_badge || "OFERTA",
            promoTitle: r.promo_title || "",
            promoDiscountPct: Number(r.promo_discount_pct) || 0,
            promoStartsAt: r.promo_starts_at || null,
            promoEndsAt: r.promo_ends_at || null,
          };
          renderPricingAndPromo();
        }
      }

      if (payRes.ok && elPayMethods) {
        const methods = await payRes.json();
        if (Array.isArray(methods) && methods.length > 0) {
          livePaymentMethods = methods;
          renderPaymentMethods();
        }
      }
    } catch {
      renderPaymentMethods();
    }
  }

  async function fetchLiveRates() {
    try {
      const rFx = await fetch("https://open.er-api.com/v6/latest/USD");
      if (rFx.ok) {
        const dFx = await rFx.json();
        if (dFx && dFx.rates) {
          fxRates = { ...DEFAULT_FX, ...dFx.rates };
          const vesRate = Number(dFx.rates.VES);
          if (!bcvRate && vesRate > 1) {
            bcvRate = vesRate;
          }
          renderPricingAndPromo();
        }
      }
    } catch {
      renderPricingAndPromo();
    }
    try {
      const rBcv = await fetch("https://ve.dolarapi.com/v1/dolares/oficial");
      if (rBcv.ok) {
        const data = await rBcv.json();
        const rate = Number(data.promedio || data.venta);
        if (rate > 1) {
          bcvRate = rate;
          renderPricingAndPromo();
        }
      }
    } catch {
      renderPricingAndPromo();
    }
  }

  renderPricingAndPromo();
  renderPaymentMethods();
  fetchLiveStore();
  fetchLiveRates();
  window.setInterval(renderPricingAndPromo, 1000);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function fetchVerifiedReviews() {
    const section = document.getElementById("opiniones");
    const grid = document.getElementById("reviews-grid");
    const summarySub = document.getElementById("reviews-summary-sub");
    if (!section || !grid) return;

    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/user_feedback?is_public=eq.true&select=user_name,rating,comment,created_at&order=created_at.desc&limit=6`,
        {
          headers: {
            apikey: SUPABASE_ANON,
            Authorization: `Bearer ${SUPABASE_ANON}`,
          },
        }
      );
      if (!r.ok) return;
      const rows = await r.json();
      if (!Array.isArray(rows) || rows.length === 0) return;

      const avg =
        rows.reduce((acc, item) => acc + Number(item.rating || 5), 0) / rows.length;
      if (summarySub) {
        summarySub.textContent = `Promedio de ${avg.toFixed(1)}/5 basado en opiniones reales enviadas directamente desde Korsyx.`;
      }

      grid.innerHTML = rows
        .map((rev, idx) => {
          const starsCount = Math.max(1, Math.min(5, Math.round(Number(rev.rating || 5))));
          const stars = "★".repeat(starsCount) + "☆".repeat(5 - starsCount);
          const dateLabel = rev.created_at
            ? new Date(rev.created_at).toLocaleDateString("es-VE", {
                month: "short",
                year: "numeric",
              })
            : "";
          const body = rev.comment
            ? `"${escapeHtml(rev.comment)}"`
            : "Recomendado tras probar el rendimiento en Windows.";
          return `
            <article class="review-card reveal" style="transition-delay: ${Math.min(idx * 70, 350)}ms">
              <div>
                <div class="review-top">
                  <span class="review-stars" aria-label="${starsCount} de 5 estrellas">${stars}</span>
                  <span class="review-verified">VERIFICADO</span>
                </div>
                <p class="review-text" style="margin-top: 12px">${body}</p>
              </div>
              <div class="review-author">
                <strong>${escapeHtml(rev.user_name || "Usuario")}</strong>
                <span>${escapeHtml(dateLabel)}</span>
              </div>
            </article>
          `;
        })
        .join("");

      section.style.display = "block";
      observeReveals(grid.querySelectorAll(".reveal"));
    } catch {

    }
  }

  const scrollProgressEl = document.getElementById("scroll-progress");
  const timelineEl = document.getElementById("updates-timeline");
  const timelineFillEl = document.getElementById("timeline-rail-fill");

  let revealObserver = null;
  function observeReveals(nodes) {
    if (!nodes || !nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
      );
    }
    nodes.forEach((el) => revealObserver.observe(el));
  }

  const autoRevealGroups = [
    ".section-head",
    ".cards-3 .card",
    ".feature-layout",
    ".pricing-grid .plan-card",
    ".pay-methods-strip",
    ".install-grid .install-step",
    ".trust-box",
    ".timeline-item",
    ".faq-list .faq-item",
    ".closing-box",
  ];
  autoRevealGroups.forEach((selector) => {
    const els = document.querySelectorAll(selector);
    els.forEach((el, idx) => {
      if (!el.classList.contains("reveal")) {
        el.classList.add("reveal");
      }
      if (els.length > 1 && idx > 0) {
        el.style.transitionDelay = `${Math.min(idx * 65, 280)}ms`;
      }
    });
  });
  observeReveals(document.querySelectorAll(".reveal"));
  fetchVerifiedReviews();

  function updateScrollDecorations() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    if (scrollProgressEl) {
      scrollProgressEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (timelineEl && timelineFillEl) {
      const rect = timelineEl.getBoundingClientRect();
      const viewAnchor = window.innerHeight * 0.65;
      const progress = Math.min(
        1,
        Math.max(0, (viewAnchor - rect.top) / Math.max(1, rect.height))
      );
      timelineFillEl.style.height = `${(progress * 100).toFixed(1)}%`;
    }
  }

  window.addEventListener("scroll", updateScrollDecorations, { passive: true });
  window.addEventListener("resize", updateScrollDecorations, { passive: true });
  updateScrollDecorations();

  const snowCanvas = document.getElementById("snow-canvas");
  if (snowCanvas && new Date().getMonth() === 11) {
    const sctx = snowCanvas.getContext("2d");
    if (sctx) {
      let w = (snowCanvas.width = window.innerWidth);
      let h = (snowCanvas.height = window.innerHeight);
      const count = Math.min(34, Math.max(18, Math.floor(w / 46)));
      const flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 1.5,
        vy: 0.28 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.25,
        o: 0.14 + Math.random() * 0.24,
        p: Math.random() * Math.PI * 2,
      }));

      window.addEventListener("resize", () => {
        w = snowCanvas.width = window.innerWidth;
        h = snowCanvas.height = window.innerHeight;
      });

      let last = 0;
      const tickSnow = (now) => {
        if (!document.hidden && now - last >= 33) {
          last = now;
          sctx.clearRect(0, 0, w, h);
          for (const f of flakes) {
            f.p += 0.015;
            f.y += f.vy;
            f.x += f.vx + Math.sin(f.p) * 0.18;
            if (f.y > h + 6) {
              f.y = -6;
              f.x = Math.random() * w;
            }
            if (f.x < -6) f.x = w + 6;
            if (f.x > w + 6) f.x = -6;
            sctx.beginPath();
            sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            sctx.fillStyle = `rgba(226, 238, 255, ${f.o.toFixed(2)})`;
            sctx.fill();
          }
        }
        window.requestAnimationFrame(tickSnow);
      };
      window.requestAnimationFrame(tickSnow);
    }
  }
})();
