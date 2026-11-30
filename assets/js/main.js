/* =========================================================
   هوش‌یار — منطق صفحه (دو زبانه)
   ========================================================= */
(function () {
  "use strict";

  const SITE = window.SITE || {};
  const CH = SITE.channels || {};
  const DATA = window.DATA || { fa: {}, en: {} };
  const UI_ALL = window.UI || { fa: {}, en: {} };
  const TITLES = window.TITLES || { fa: {}, en: {} };

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  let lang = detectLang();
  let C = DATA[lang] || DATA.fa;
  let U = UI_ALL[lang] || UI_ALL.fa;
  let activeFilter = "all";
  let contactKey = "general";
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

  function toFa(v) {
    return String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
  }
  function digits(v) {
    return lang === "fa" ? toFa(v) : String(v);
  }
  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }
  function indexLabel(i) {
    const s = pad2(i);
    return lang === "fa" ? toFa(s) : s;
  }
  function ui(key) {
    const dyn = (C && C.ui) || {};
    if (dyn[key] != null) return dyn[key];
    return (U && U[key]) || "";
  }

  /* ---------------- کانال‌ها ---------------- */
  function onlyDigits(v) {
    return String(v || "").replace(/[^\d]/g, "");
  }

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

  function channelHref(ch, msg) {
    if (ch === "whatsapp") return waUrl(msg);
    if (ch === "telegram") return tgUrl();
    if (ch === "bale") return baleUrl();
    return "#contact";
  }

  function generalMsg() {
    return (C.messages && C.messages.general) || "";
  }

  function hydrateChannelLinks(root) {
    $$("[data-ch]", root || document).forEach(function (a) {
      const ch = a.getAttribute("data-ch");
      a.setAttribute("href", channelHref(ch, generalMsg()));
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }

  /* ---------------- ترجمه‌ی متن‌های ثابت ---------------- */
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

    const copyText = $("#cdCopyText");
    if (copyText) copyText.textContent = ui("dlg.copy");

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

  function imageFor(p) {
    return IMGS[p.visual] || IMGS.gym;
  }

  function mediaFor(p) {
    return '<img src="' + imageFor(p) + '" alt="' + p.title + '" width="1280" height="800" loading="lazy" decoding="async">';
  }

  function metaFor(p) {
    return (C.serviceMeta && C.serviceMeta[p.category]) || { short: "" };
  }

  function projectCard(p, i) {
    const badge = ui("modal.badge");
    return (
      '<article class="case" data-category="' + p.category + '">' +
        '<button type="button" class="case-btn" data-open="' + p.id + '" aria-haspopup="dialog">' +
          '<span class="case-media">' + mediaFor(p) +
            '<span class="case-badge">' + badge + "</span>" +
          "</span>" +
          '<span class="case-body">' +
            '<span class="case-kicker"><span class="case-num">' + indexLabel(i + 1) + "</span>" +
              metaFor(p).short +
            "</span>" +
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

  /* ---------------- مودال پروژه ---------------- */
  const modal = $("#projectModal");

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
          p.solution.map(function (s) { return "<li>" + s + "</li>"; }).join("") +
        "</ul></div>" +
        '<div class="modal-block"><h3>' + ui("outputs") + '</h3><ul class="checks">' +
          p.outputs.map(function (s) { return "<li>" + s + "</li>"; }).join("") +
        "</ul></div>" +
        '<div class="modal-block"><h3>' + ui("value") + '</h3><ul class="checks">' +
          p.value.map(function (s) { return "<li>" + s + "</li>"; }).join("") +
        "</ul></div>" +
        '<p class="modal-note">' + ui("demoNote") + "</p>";
    }

    if (cta) {
      cta.setAttribute("data-contact", p.category);
      cta.setAttribute("href", "#contact");
    }
  }

  let lastFocus = null;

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

  /* ---------------- دیالوگ تماس ---------------- */
  const cd = $("#contactDialog");
  let lastTrigger = null;

  function fillContact(key) {
    if (!cd) return;
    contactKey = key;
    const msg = (C.messages && C.messages[key]) || generalMsg();
    const msgEl = $("#cdMsg");
    if (msgEl) msgEl.textContent = msg;

    const links = { whatsapp: waUrl(msg), telegram: tgUrl(), bale: baleUrl() };
    $$("[data-open-ch]", cd).forEach(function (a) {
      const ch = a.getAttribute("data-open-ch");
      a.setAttribute("href", links[ch] || "#");
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }

  function openContact(key) {
    if (!cd) return;
    fillContact(key || "general");
    lastTrigger = document.activeElement;
    if (typeof cd.showModal === "function") {
      if (!cd.open) cd.showModal();
    } else {
      cd.setAttribute("open", "");
    }
    document.documentElement.classList.add("no-scroll");
  }

  function closeContact() {
    if (!cd) return;
    if (typeof cd.close === "function" && cd.open) cd.close();
    else cd.removeAttribute("open");
    document.documentElement.classList.remove("no-scroll");
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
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
    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 6);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const els = $$(".sec-head, .svc, .case, .steps li, .problems-copy, .pain-cards, .eco-board, .why-grid li");
    if (!els.length) return;

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    els.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 3) * 70 + "ms";
      io.observe(el);
    });

    window.setTimeout(function () {
      $$(".reveal:not(.is-in)").forEach(function (el) {
        el.classList.add("is-in");
      });
    }, 2600);
  }

  /* ---------------- سال ---------------- */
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

  /* ---------------- تغییر زبان ---------------- */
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

    if (cd && cd.open) fillContact(contactKey);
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

    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-contact]");
      if (!trigger) return;
      e.preventDefault();
      const key = trigger.getAttribute("data-contact") || "general";
      if (trigger.id === "modalCta") {
        closeProject(true);
        window.setTimeout(function () { openContact(key); }, 80);
      } else {
        openContact(key);
      }
    });

    $$(".lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLang(btn.getAttribute("data-lang"));
      });
    });

    if (cd) {
      const closeBtn = $("#cdClose");
      if (closeBtn) closeBtn.addEventListener("click", closeContact);
      cd.addEventListener("close", function () {
        document.documentElement.classList.remove("no-scroll");
      });
      cd.addEventListener("click", function (e) {
        if (e.target === cd) closeContact();
      });
    }

    const cdCopy = $("#cdCopy");
    if (cdCopy) {
      cdCopy.addEventListener("click", function () {
        const label = $("#cdCopyText");
        const msg = ($("#cdMsg") && $("#cdMsg").textContent) || "";
        copyText(msg).then(function () {
          if (label) {
            label.textContent = ui("copied");
            window.setTimeout(function () { label.textContent = ui("dlg.copy"); }, 1800);
          }
        }).catch(function () {
          if (label) {
            label.textContent = ui("copyFail");
            window.setTimeout(function () { label.textContent = ui("dlg.copy"); }, 2200);
          }
        });
      });
    }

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
