/* =========================================================
   هوش‌یار — منطق صفحه (دو زبانه + فرم مشاوره)
   ========================================================= */
(function () {
  "use strict";

  const SITE = window.SITE || {};
  const CH = SITE.channels || {};
  const DATA = window.DATA || { fa: {}, en: {} };
  const UI_ALL = window.UI || { fa: {}, en: {} };
  const TITLES = window.TITLES || { fa: {}, en: {} };
  const FORM_CONF = SITE.form || {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  let lang = detectLang();
  let C = DATA[lang] || DATA.fa;
  let U = UI_ALL[lang] || UI_ALL.fa;
  let activeFilter = "all";
  let modalProjectId = null;

  function detectLang() {
    try {
      const q = new URLSearchParams(location.search).get("lang");
      if (q === "fa" || q === "en") return q;
      const saved = localStorage.getItem("hooshyar-lang");
      if (saved === "fa" || saved === "en") return saved;
    } catch (e) { /* ignore */ }
    return "fa";
  }

  function toFa(v) { return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]); }
  function digits(v) { return lang === "fa" ? toFa(v) : String(v); }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function indexLabel(i) { const s = pad2(i); return lang === "fa" ? toFa(s) : s; }
  function ui(key) {
    const dyn = (C && C.ui) || {};
    if (dyn[key] != null) return dyn[key];
    return (U && U[key]) || "";
  }
  function staticText(key) { return (UI_ALL[lang] && UI_ALL[lang][key]) || ""; }

  function escapeHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escapeAttr(v) {
    return escapeHtml(v).replace(/"/g, "&quot;");
  }

  /* ---------------- کانال‌ها ---------------- */
  function onlyDigits(v) { return String(v || "").replace(/[^\d]/g, ""); }

  function waUrl(msg) {
    return "https://wa.me/" + onlyDigits(CH.whatsapp && CH.whatsapp.phone) + "?text=" + encodeURIComponent(msg || "");
  }
  function tgUrl() {
    const c = CH.telegram || {};
    if (c.username) return "https://t.me/" + String(c.username).replace(/^@/, "");
    return "https://t.me/+" + onlyDigits(c.phone);
  }
  function baleUrl() {
    const c = CH.bale || {};
    if (c.username) return "https://ble.ir/" + String(c.username).replace(/^@/, "");
    return "https://ble.ir/+" + onlyDigits(c.phone);
  }
  function mailtoUrl(subject, body) {
    const addr = (CH.email && CH.email.address) || "";
    return "mailto:" + addr + "?subject=" + encodeURIComponent(subject || "") + "&body=" + encodeURIComponent(body || "");
  }
  function channelHref(ch, msg) {
    if (ch === "whatsapp") return waUrl(msg);
    if (ch === "telegram") return tgUrl();
    if (ch === "bale") return baleUrl();
    if (ch === "email") return mailtoUrl(lang === "fa" ? "پیام از سایت هوش‌یار" : "Message from the Hooshyar website", msg);
    return "#contact";
  }
  function generalMsg() { return (C.messages && C.messages.general) || ""; }

  function hydrateChannelLinks(root) {
    $$("[data-ch]", root || document).forEach(function (a) {
      const ch = a.getAttribute("data-ch");
      a.setAttribute("href", channelHref(ch, generalMsg()));
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }

  /* ---------------- ترجمه ---------------- */
  function applyI18n() {
    const dict = UI_ALL[lang] || {};
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";

    $$("[data-i18n]").forEach(function (el) {
      const k = el.getAttribute("data-i18n");
      if (dict[k] != null) el.innerHTML = dict[k];
    });
    $$("[data-i18n-aria]").forEach(function (el) {
      const k = el.getAttribute("data-i18n-aria");
      if (dict[k] != null) el.setAttribute("aria-label", dict[k]);
    });
    $$("[data-num]").forEach(function (el) {
      const v = el.getAttribute("data-num") || "";
      el.textContent = lang === "fa" ? toFa(v) : v;
    });
    $$(".lang-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });

    document.title = (TITLES[lang] && TITLES[lang].title) || document.title;
    const desc = (TITLES[lang] && TITLES[lang].desc) || "";
    $$('meta[name="description"], meta[property="og:description"]').forEach(function (m) {
      if (desc) m.setAttribute("content", desc);
    });
    $$('meta[property="og:title"]').forEach(function (m) {
      if (TITLES[lang] && TITLES[lang].title) m.setAttribute("content", TITLES[lang].title);
    });

    if (cd && cd.open) renderForm();
    syncMenuLabel();
  }

  /* ---------------- نمونه‌ها ---------------- */
  const IMGS = {
    gym: "assets/img/work-gym.jpg",
    chat: "assets/img/work-chat.jpg",
    agent: "assets/img/work-agent.jpg",
    restaurant: "assets/img/work-restaurant.jpg",
  };
  const grid = $("#portfolioGrid");
  const filterBar = $("#portfolioFilters");
  const countEl = $("#portfolioCount");

  function imageFor(p) { return IMGS[p.visual] || IMGS.gym; }
  function mediaFor(p) {
    return '<img src="' + imageFor(p) + '" alt="' + escapeAttr(p.title) + '" width="1280" height="800" loading="lazy" decoding="async">';
  }
  function metaFor(p) { return (C.serviceMeta && C.serviceMeta[p.category]) || { short: "" }; }

  function projectCard(p, i) {
    return (
      '<article class="case" data-category="' + p.category + '">' +
        '<button type="button" class="case-btn" data-open="' + p.id + '" aria-haspopup="dialog">' +
          '<span class="case-media">' + mediaFor(p) +
            '<span class="case-badge">' + ui("modal.badge") + "</span>" +
          "</span>" +
          '<span class="case-body">' +
            '<span class="case-kicker"><span class="case-num">' + indexLabel(i + 1) + "</span>" +
              metaFor(p).short + "</span>" +
            '<span class="case-title">' + p.title + "</span>" +
            '<span class="case-summary">' + p.summary + "</span>" +
            '<span class="case-foot">' +
              '<span class="case-cta">' + ui("caseMore") + ' <svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></span>' +
              '<span class="case-biz">' + p.business + "</span>" +
            "</span>" +
          "</span>" +
        "</button>" +
      "</article>"
    );
  }

  function renderFilters() {
    if (!filterBar) return;
    filterBar.innerHTML = (C.filters || []).map(function (f) {
      const on = f.id === "all";
      return '<button type="button" class="chip' + (on ? " is-active" : "") +
        '" data-filter="' + f.id + '" aria-pressed="' + on + '">' + f.label + "</button>";
    }).join("");
  }
  function countText(shown) {
    if (!shown) return ui("countNone");
    if (shown === 1) return ui("countOne");
    return ui("countMany")(digits(shown));
  }
  function applyFilter(id) {
    if (!filterBar || !grid) return;
    activeFilter = id;
    $$(".chip", filterBar).forEach(function (c) {
      const on = c.getAttribute("data-filter") === id;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-pressed", String(on));
    });
    grid.setAttribute("data-mode", id === "all" ? "all" : "filtered");
    let shown = 0;
    $$(".case", grid).forEach(function (card) {
      const match = id === "all" || card.getAttribute("data-category") === id;
      card.hidden = !match;
      if (match) shown += 1;
    });
    grid.setAttribute("data-count", String(shown));
    if (countEl) countEl.textContent = countText(shown);
  }
  function renderWork(keepFilter) {
    if (!grid) return;
    grid.innerHTML = (C.projects || []).map(projectCard).join("");
    renderFilters();
    applyFilter(keepFilter && activeFilter ? activeFilter : "all");
  }

  /* ---------------- مودال ---------------- */
  const modal = $("#projectModal");
  let lastFocus = null;

  function renderProject(id) {
    const p = (C.projects || []).filter(function (x) { return x.id === id; })[0];
    if (!p || !modal) return;
    modalProjectId = id;
    const t = $("#modalTitle"), b = $("#modalBiz"), v = $("#modalVisual"), body = $("#modalBody"), cta = $("#modalCta");
    if (t) t.textContent = p.title;
    if (b) b.textContent = p.business;
    if (v) v.innerHTML = mediaFor(p);
    if (body) {
      body.innerHTML =
        '<div class="modal-block"><h3>' + ui("problem") + "</h3><p>" + p.problem + "</p></div>" +
        '<div class="modal-block"><h3>' + ui("solution") + '</h3><ul class="checks">' +
          p.solution.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul></div>" +
        '<div class="modal-block"><h3>' + ui("outputs") + '</h3><ul class="checks">' +
          p.outputs.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul></div>" +
        '<div class="modal-block"><h3>' + ui("value") + '</h3><ul class="checks">' +
          p.value.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul></div>" +
        '<p class="modal-note">' + ui("demoNote") + "</p>";
    }
    if (cta) {
      cta.setAttribute("data-contact", p.category);
      cta.setAttribute("href", "#contact");
    }
  }
  function openProject(id) {
    renderProject(id);
    if (!modal) return;
    lastFocus = document.activeElement;
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
    document.documentElement.classList.add("no-scroll");
  }
  function closeProject(skipFocus) {
    if (!modal) return;
    if (typeof modal.close === "function" && modal.open) modal.close();
    else modal.removeAttribute("open");
    document.documentElement.classList.remove("no-scroll");
    if (!skipFocus && lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------------- انتخاب راهکار ---------------- */
  const chooserList = $("#chooserOptions");
  const chooserOut = $("#chooserResult");

  function renderChooser() {
    if (!chooserList || !chooserOut) return;
    chooserList.innerHTML = (C.scenarios || []).map(function (s, i) {
      return '<button type="button" class="scenario" data-scenario="' + i + '" aria-pressed="false">' +
        '<svg class="ico scenario-icon" aria-hidden="true"><use href="#' + s.icon + '"/></svg>' +
        '<span class="scenario-text">' + s.text + "</span>" +
        '<span class="scenario-check"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg></span>' +
      "</button>";
    }).join("");
    chooserOut.innerHTML = '<div class="chooser-empty">' + ui("empty") + "</div>";
  }
  function selectScenario(i) {
    const s = (C.scenarios || [])[i];
    if (!s || !chooserOut) return;
    $$(".scenario", chooserList).forEach(function (b) {
      const on = b.getAttribute("data-scenario") === String(i);
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const meta = (C.serviceMeta && C.serviceMeta[s.service]) || { title: "" };
    chooserOut.innerHTML =
      '<div class="chooser-card">' +
        '<p class="chooser-kicker">' + ui("resultKicker") + "</p>" +
        "<h3>" + meta.title + "</h3>" +
        "<p>" + s.why + "</p>" +
        '<ul class="checks">' + s.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" +
        '<div class="chooser-actions">' +
          '<button type="button" class="btn btn-sm btn-solid" data-contact="' + s.service + '">' + ui("resultCta") + "</button>" +
          '<button type="button" class="btn btn-sm btn-ghost" data-goto="' + s.service + '">' + ui("resultSee") + "</button>" +
        "</div>" +
      "</div>";
  }

  /* ---------------- پرسش‌ها ---------------- */
  function renderFaq() {
    const list = $("#faqList");
    if (!list) return;
    list.innerHTML = (C.faq || []).map(function (f, i) {
      return '<details class="faq-item"' + (i === 0 ? " open" : "") + ">" +
        "<summary><span>" + f.q + "</span>" +
          '<svg class="ico faq-chev" aria-hidden="true"><use href="#i-chevron"/></svg>' +
        "</summary>" +
        '<div class="faq-answer">' + f.a + "</div>" +
      "</details>";
    }).join("");
  }

  /* ---------------- فرم مشاوره ---------------- */
  const cd = $("#contactDialog");
  const formBody = $("#formBody");
  const formStepEl = $("#formStep");
  const formBar = $("#formBar");
  const formIntro = $("#formIntro");
  const formKicker = $("#cdKicker");
  const formTitle = $("#cdTitle");
  const formBack = $("#formBack");
  const formNext = $("#formNext");

  let answers = {};
  let stepIndex = 0;
  let resultMode = false;
  let summaryText = "";
  let formRef = "";
  let interestKey = "general";
  let preferredChannel = "";
  let lastTrigger = null;

  function F() { return (C && C.form) || (DATA.fa && DATA.fa.form) || {}; }
  function formGroups() { return F().groups || []; }

  function normalizePhone(v) {
    let s = String(v || "").replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); });
    s = s.replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
    s = s.replace(/[^\d+]/g, "");
    if (s.indexOf("+98") === 0) s = "0" + s.slice(3);
    else if (s.indexOf("0098") === 0) s = "0" + s.slice(4);
    else if (s.length === 12 && s.indexOf("98") === 0) s = "0" + s.slice(2);
    return s;
  }

  function fieldHTML(key) {
    const f = F();
    const q = (f.q || {})[key];
    if (!q) return "";
    const req = q.required ? ' <span class="req" aria-hidden="true">*</span>' : "";
    const val = answers[key];

    if (q.type === "radio" || q.type === "checkbox") {
      const opts = q.options.map(function (label, i) {
        let checked = false;
        if (q.type === "radio") checked = Number(val) === i;
        else checked = Array.isArray(val) && val.indexOf(i) > -1;
        return '<label class="fopt"><input type="' + q.type + '" name="' + key + '" value="' + i + '"' +
          (checked ? " checked" : "") + "><span>" + escapeHtml(label) + "</span></label>";
      }).join("");
      return '<fieldset class="fq" data-q="' + key + '">' +
        '<legend class="fq-label">' + escapeHtml(q.label) + req + "</legend>" +
        '<div class="fq-opts">' + opts + "</div>" +
        '<p class="fq-error" hidden></p>' +
      "</fieldset>";
    }

    const isTel = q.type === "tel";
    const attrs = isTel
      ? ' inputmode="tel" dir="ltr" autocomplete="tel"'
      : ' autocomplete="name"';
    return '<div class="fq" data-q="' + key + '">' +
      '<label class="fq-label" for="f-' + key + '">' + escapeHtml(q.label) + req + "</label>" +
      '<input class="f-input" id="f-' + key + '" name="' + key + '" type="' + (isTel ? "tel" : "text") + '"' +
        (q.placeholder ? ' placeholder="' + escapeAttr(q.placeholder) + '"' : "") + attrs +
        ' value="' + escapeAttr(val || "") + '">' +
      '<p class="fq-error" hidden></p>' +
    "</div>";
  }

  function renderStep() {
    const f = F();
    if (!formBody) return;
    resultMode = false;

    formBody.innerHTML = (formGroups()[stepIndex] || []).map(fieldHTML).join("");

    const total = formGroups().length || 1;
    if (formKicker) formKicker.textContent = f.kicker || "";
    if (formTitle) formTitle.textContent = f.title || "";
    if (formIntro) {
      formIntro.textContent = stepIndex === 0 ? (f.intro || "") : "";
      formIntro.hidden = stepIndex !== 0;
    }
    if (formStepEl) formStepEl.textContent = (f.stepOf ? f.stepOf(digits(stepIndex + 1), digits(total)) : "");
    if (formBar) formBar.style.width = ((stepIndex + 1) / total) * 100 + "%";
    $$(".cform-progress, .cform-foot", cd).forEach(function (el) { el.hidden = false; });

    if (formBack) {
      formBack.hidden = stepIndex === 0;
      formBack.textContent = f.back || "";
    }
    if (formNext) {
      const last = stepIndex === total - 1;
      formNext.textContent = last ? (f.submit || "") : (f.next || "");
      formNext.setAttribute("type", "button");
    }
  }

  function setError(fq, msg) {
    if (!fq) return;
    const err = fq.querySelector(".fq-error");
    const bad = !!msg;
    fq.classList.toggle("is-invalid", bad);
    if (err) {
      err.textContent = msg || "";
      err.hidden = !bad;
    }
  }

  function validateStep() {
    const f = F();
    const keys = formGroups()[stepIndex] || [];
    let firstBad = null;

    keys.forEach(function (key) {
      const q = (f.q || {})[key];
      const fq = formBody.querySelector('[data-q="' + key + '"]');
      if (!q || !fq) return;
      let msg = "";

      if (q.required) {
        const v = answers[key];
        const empty = v == null || v === "" || (Array.isArray(v) && v.length === 0);
        if (empty) msg = f.required || "";
      }
      if (!msg && q.type === "tel" && String(answers[key] || "").trim() !== "") {
        if (!/^09\d{9}$/.test(normalizePhone(answers[key]))) msg = f.phoneError || "";
      }

      setError(fq, msg);
      if (msg && !firstBad) firstBad = fq;
    });

    if (firstBad) {
      const input = firstBad.querySelector("input");
      if (input) input.focus();
      try { firstBad.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* ignore */ }
    }
    return !firstBad;
  }

  function buildSummary() {
    const f = F();
    const meta = C.serviceMeta || {};
    const lines = [];
    lines.push("[" + (f.newLabel || "") + "]");
    lines.push((f.ref || "") + ": " + formRef);
    if (interestKey && interestKey !== "general" && meta[interestKey]) {
      lines.push((f.interest || "") + ": " + meta[interestKey].title);
    }
    Object.keys(f.q || {}).forEach(function (key) {
      const q = f.q[key];
      const v = answers[key];
      if (v == null || v === "" || (Array.isArray(v) && v.length === 0)) return;
      let val;
      if (q.type === "radio") val = q.options[v];
      else if (q.type === "checkbox") val = v.map(function (i) { return q.options[i]; }).join(lang === "fa" ? "، " : ", ");
      else val = key === "phone" ? normalizePhone(v) : v;
      lines.push(q.label + ": " + val);
    });
    lines.push("—");
    lines.push(f.fromSite || "");
    return lines.join("\n");
  }

  function resultChannelRow(ch, icon, label, href, suggested) {
    return '<a class="fchan' + (suggested ? " is-suggested" : "") + '" data-send="' + ch + '" href="' + href + '" target="_blank" rel="noopener noreferrer">' +
      '<svg class="ico" aria-hidden="true"><use href="#' + icon + '"/></svg>' +
      "<b>" + escapeHtml(label) + "</b>" +
      (suggested ? '<em class="fchan-badge">' + escapeHtml(F().suggested || "") + "</em>" : "") +
    "</a>";
  }

  function renderResult() {
    const f = F();
    resultMode = true;
    summaryText = buildSummary();

    const links = {
      whatsapp: waUrl(summaryText),
      telegram: tgUrl(),
      bale: baleUrl(),
      email: mailtoUrl((f.emailSubject || "") + formRef, summaryText),
    };
    if (formKicker) formKicker.textContent = f.kicker || "";
    if (formTitle) formTitle.textContent = f.resultTitle || "";
    if (formIntro) formIntro.hidden = true;
    if (formStepEl) formStepEl.textContent = "";
    if (formBar) formBar.style.width = "100%";

    formBody.innerHTML =
      '<div class="fresult">' +
        '<div class="fsummary">' +
          '<div class="fsummary-head">' +
            "<span>" + escapeHtml(f.summaryTitle || "") + "</span>" +
            '<button type="button" class="btn btn-ghost btn-sm" id="fCopy">' +
              '<svg class="ico" aria-hidden="true"><use href="#i-copy"/></svg> <span>' + escapeHtml(f.copy || "") + "</span>" +
            "</button>" +
          "</div>" +
          '<pre class="fsummary-text" id="fSummaryText">' + escapeHtml(summaryText) + "</pre>" +
        "</div>" +
        '<p class="cform-result-note">' + escapeHtml(f.resultNote || "") + "</p>" +
        '<div class="fchannels">' +
          resultChannelRow("whatsapp", "i-wa", staticText("ch.wa"), links.whatsapp, preferredChannel === "whatsapp") +
          resultChannelRow("telegram", "i-tg", staticText("ch.tg"), links.telegram, preferredChannel === "telegram") +
          resultChannelRow("bale", "i-bale", staticText("ch.bale"), links.bale, preferredChannel === "bale") +
          resultChannelRow("email", "i-mail", staticText("ch.email"), links.email, preferredChannel === "email") +
        "</div>" +
        '<p class="fresult-toast" id="fToast" hidden>' + escapeHtml(f.copied || "") + "</p>" +
        '<button type="button" class="link-arrow frestart" id="fRestart">' + escapeHtml(f.restart || "") + "</button>" +
      "</div>";

    if (formBack) {
      formBack.hidden = true;
      formBack.textContent = f.back || "";
    }
    if (formNext) {
      formNext.textContent = f.close || "";
      formNext.setAttribute("type", "button");
    }
    if (formStepEl) formStepEl.textContent = "";
    if (formStepEl && formStepEl.parentElement) formStepEl.parentElement.hidden = true;
  }

  function renderForm() {
    if (!cd) return;
    const f = F();
    formRef = formRef || "MK-" + Date.now().toString(36).toUpperCase().slice(-6);

    if (resultMode) {
      renderResult();
      return;
    }
    const prog = formStepEl && formStepEl.parentElement;
    if (prog) prog.hidden = false;
    renderStep();
    void f;
  }

  function resetForm() {
    answers = {};
    stepIndex = 0;
    resultMode = false;
    summaryText = "";
    formRef = "";
    renderForm();
  }

  function openForm(interest, channel) {
    if (!cd) return;
    interestKey = interest || "general";
    preferredChannel = channel || "";
    answers = {};
    stepIndex = 0;
    resultMode = false;
    summaryText = "";
    formRef = "MK-" + Date.now().toString(36).toUpperCase().slice(-6);

    renderForm();
    lastTrigger = document.activeElement;
    if (typeof cd.showModal === "function") {
      if (!cd.open) cd.showModal();
    } else {
      cd.setAttribute("open", "");
    }
    document.documentElement.classList.add("no-scroll");
  }

  function closeForm() {
    if (!cd) return;
    if (typeof cd.close === "function" && cd.open) cd.close();
    else cd.removeAttribute("open");
    document.documentElement.classList.remove("no-scroll");
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (e) { reject(e); }
    });
  }

  function showToast() {
    const t = $("#fToast");
    if (!t) return;
    t.hidden = false;
    window.setTimeout(function () { t.hidden = true; }, 1600);
  }

  function submitForm() {
    formRef = formRef || "MK-" + Date.now().toString(36).toUpperCase().slice(-6);
    const payload = {
      ref: formRef,
      lang: lang,
      interest: interestKey,
      phone: normalizePhone(answers.phone || ""),
      name: answers.name || "",
      answers: {},
      page: location.href,
      ts: new Date().toISOString(),
    };
    Object.keys(F().q || {}).forEach(function (key) {
      const q = F().q[key];
      const v = answers[key];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) return;
      payload.answers[key] = q.type === "radio" ? q.options[v]
        : q.type === "checkbox" ? v.map(function (i) { return q.options[i]; })
        : v;
    });

    payload.message = buildSummary();
    payload.subject = (F().emailSubject || "") + formRef;
    payload._subject = payload.subject;
    payload._template = "table";
    payload._captcha = "false";

    try {
      const log = JSON.parse(localStorage.getItem("hooshyar-forms") || "[]");
      log.unshift({ ref: formRef, ts: payload.ts, name: payload.name, phone: payload.phone });
      localStorage.setItem("hooshyar-forms", JSON.stringify(log.slice(0, 20)));
    } catch (e) { /* ignore */ }

    if (FORM_CONF.endpoint) {
      try {
        fetch(FORM_CONF.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(function () { /* silent */ });
      } catch (e) { /* ignore */ }
    }

    resultMode = true;
    summaryText = buildSummary();
    renderResult();
  }

  function handleNext() {
    if (!cd) return;
    if (resultMode) { closeForm(); return; }
    if (!validateStep()) return;

    const total = formGroups().length;
    if (stepIndex >= total - 1) {
      submitForm();
    } else {
      stepIndex += 1;
      renderStep();
      if (formBody) formBody.scrollTop = 0;
    }
  }

  function handleBack() {
    if (resultMode) { resetForm(); return; }
    if (stepIndex > 0) {
      stepIndex -= 1;
      renderStep();
    }
  }

  /* ---------------- منو و هدر ---------------- */
  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");

  function syncMenuLabel() {
    if (!menuToggle || !mainNav) return;
    const open = mainNav.classList.contains("is-open");
    menuToggle.setAttribute("aria-label", open ? ui("menuClose") : ui("menuOpen"));
  }

  function initMenu() {
    if (!menuToggle || !mainNav) return;
    function setOpen(open) {
      mainNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
      document.documentElement.classList.toggle("menu-open", open);
      syncMenuLabel();
    }
    menuToggle.addEventListener("click", function () {
      setOpen(!mainNav.classList.contains("is-open"));
    });
    $$("a", mainNav).forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mainNav.classList.contains("is-open")) {
        setOpen(false);
        menuToggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && mainNav.classList.contains("is-open")) setOpen(false);
    });
  }

  function initHeader() {
    const header = $("#siteHeader");
    if (!header) return;
    function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 6); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = $$(".sec-head, .svc, .case, .steps li, .problems-copy, .pain-cards, .eco-board, .why-grid li");
    if (!els.length) return;
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    els.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 3) * 70 + "ms";
      io.observe(el);
    });
    window.setTimeout(function () {
      $$(".reveal:not(.is-in)").forEach(function (el) { el.classList.add("is-in"); });
    }, 2600);
  }

  function updateYear() {
    const el = $("#year");
    if (!el) return;
    try {
      el.textContent = lang === "fa"
        ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date())
        : String(new Date().getFullYear());
    } catch (e) {
      el.textContent = lang === "fa" ? "۱۴۰۴" : "2025";
    }
  }

  function setLang(next) {
    if (next !== "fa" && next !== "en") return;
    if (next === lang) return;
    lang = next;
    C = DATA[lang] || DATA.fa;
    U = UI_ALL[lang] || UI_ALL.fa;
    try { localStorage.setItem("hooshyar-lang", lang); } catch (e) { /* ignore */ }

    applyI18n();
    hydrateChannelLinks();
    updateYear();
    renderWork(false);
    renderChooser();
    renderFaq();
    if (modal && modal.open && modalProjectId) renderProject(modalProjectId);

    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url.toString());
    } catch (e) { /* ignore */ }
  }

  /* ---------------- رویدادها ---------------- */
  function bindEvents() {
    if (grid) {
      grid.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-open]");
        if (btn) openProject(btn.getAttribute("data-open"));
      });
    }
    if (filterBar) {
      filterBar.addEventListener("click", function (e) {
        const chip = e.target.closest("[data-filter]");
        if (chip) applyFilter(chip.getAttribute("data-filter"));
      });
    }
    if (chooserList) {
      chooserList.addEventListener("click", function (e) {
        const b = e.target.closest("[data-scenario]");
        if (b) selectScenario(Number(b.getAttribute("data-scenario")));
      });
    }
    if (chooserOut) {
      chooserOut.addEventListener("click", function (e) {
        const go = e.target.closest("[data-goto]");
        if (go) {
          applyFilter(go.getAttribute("data-goto"));
          const work = $("#work");
          if (work) work.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    $$("[data-view-project]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        const p = (C.projects || []).filter(function (x) { return x.id === a.getAttribute("data-view-project"); })[0];
        if (p) applyFilter(p.category);
        const work = $("#work");
        if (work) work.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    /* همه‌ی دکمه‌های تماس → فرم */
    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-contact]");
      if (!trigger) return;
      e.preventDefault();
      const interest = trigger.getAttribute("data-contact") || "general";
      const channel = trigger.getAttribute("data-channel") || "";
      if (trigger.id === "modalCta") {
        closeProject(true);
        window.setTimeout(function () { openForm(interest, channel); }, 80);
      } else {
        openForm(interest, channel);
      }
    });

    $$(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { setLang(btn.getAttribute("data-lang")); });
    });

    if (cd) {
      const closeBtn = $("#cdClose");
      if (closeBtn) closeBtn.addEventListener("click", closeForm);
      cd.addEventListener("close", function () {
        document.documentElement.classList.remove("no-scroll");
      });
      cd.addEventListener("click", function (e) {
        if (e.target === cd) closeForm();
      });
    }

    if (formBody) {
      formBody.addEventListener("change", function (e) {
        const el = e.target;
        const key = el.name;
        if (!key) return;
        if (el.type === "checkbox") {
          const arr = Array.isArray(answers[key]) ? answers[key].slice() : [];
          const v = Number(el.value);
          const idx = arr.indexOf(v);
          if (el.checked && idx === -1) arr.push(v);
          if (!el.checked && idx > -1) arr.splice(idx, 1);
          answers[key] = arr;
        } else if (el.type === "radio") {
          answers[key] = Number(el.value);
        } else {
          answers[key] = el.value;
        }
        const fq = el.closest(".fq");
        if (fq) setError(fq, "");
      });

      formBody.addEventListener("input", function (e) {
        const el = e.target;
        if (!el.name) return;
        if (el.type === "text" || el.type === "tel") answers[el.name] = el.value;
      });

      formBody.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && e.target.matches("input[type=text], input[type=tel]")) {
          e.preventDefault();
          handleNext();
        }
      });

      formBody.addEventListener("click", function (e) {
        if (e.target.closest("#fCopy")) {
          copyText(summaryText).then(showToast).catch(function () {});
          return;
        }
        if (e.target.closest("#fRestart")) {
          resetForm();
          return;
        }
        const send = e.target.closest("[data-send]");
        if (send && send.getAttribute("data-send") !== "whatsapp" && send.getAttribute("data-send") !== "email") {
          copyText(summaryText).then(showToast).catch(function () {});
        }
      });
    }

    if (formNext) formNext.addEventListener("click", handleNext);
    if (formBack) formBack.addEventListener("click", handleBack);

    if (modal) {
      const closeBtn = $("#modalClose");
      const dismissBtn = $("#modalDismiss");
      if (closeBtn) closeBtn.addEventListener("click", function () { closeProject(); });
      if (dismissBtn) dismissBtn.addEventListener("click", function () { closeProject(); });
      modal.addEventListener("close", function () {
        document.documentElement.classList.remove("no-scroll");
      });
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeProject();
      });
    }
  }

  function init() {
    applyI18n();
    renderWork(false);
    renderChooser();
    renderFaq();
    hydrateChannelLinks();
    initMenu();
    initHeader();
    updateYear();
    bindEvents();
    initReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
