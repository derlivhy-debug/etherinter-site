(function () {
  const cfg = window.ETHER_CONFIG || {};
  const dict = window.ETHER_I18N || {};
  const email = cfg.contactEmail || "pj@etherinter.com";

  // 1. Sticky Header Transition Over Hero
  const header = document.getElementById("siteHeader");
  function syncHeaderState() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", syncHeaderState, { passive: true });
  syncHeaderState();

  // 2. Bilingual Engine (Default EN, 1-click switch to 中文, persists in localStorage)
  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get("lang") || "").toLowerCase();
    if (urlLang === "zh" || urlLang === "en") return urlLang;
    try {
      const saved = localStorage.getItem("ether_lang");
      if (saved === "zh" || saved === "en") return saved;
    } catch {
      // Ignore storage access restrictions on file://
    }
    return "en";
  }

  let currentLang = detectInitialLang();

  function t(key, vars) {
    const pack = dict[currentLang] || dict.en || {};
    let str = pack[key] ?? (dict.en && dict.en[key]) ?? key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replaceAll(`{${k}}`, vars[k]);
      });
    }
    return str;
  }

  function applyLanguage(lang) {
    currentLang = lang === "zh" ? "zh" : "en";
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
    document.body.setAttribute("data-lang", currentLang);
    document.title = t("metaTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const active = btn.getAttribute("data-set-lang") === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const yearSpan = document.getElementById("yearSpan");
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();

    const menuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
      menuBtn.textContent = navLinks.classList.contains("open") ? t("menuClose") : t("menuOpen");
    }

    try {
      localStorage.setItem("ether_lang", currentLang);
    } catch {
      // Ignore storage access errors
    }
  }

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-set-lang");
      if (target) applyLanguage(target);
    });
  });

  // 3. Contact Links
  ["displayEmailLink", "footerEmailLink"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = email;
      el.href = `mailto:${email}`;
    }
  });

  if (cfg.whatsappNumber) {
    const waWrap = document.getElementById("whatsappMeta");
    const waLink = document.getElementById("displayWhatsappLink");
    if (waWrap && waLink) {
      waWrap.style.display = "grid";
      const cleanNum = cfg.whatsappNumber.replace(/[^\d]/g, "");
      waLink.href = `https://wa.me/${cleanNum}`;
      waLink.textContent = `+${cleanNum}`;
    }
  }

  // 4. Mobile Menu
  const menuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
      menuBtn.textContent = isOpen ? t("menuClose") : t("menuOpen");
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.textContent = t("menuOpen");
      });
    });
  }

  // 5. Inquiry Form (Web3Forms / Formspree / Direct Email Fallback)
  const form = document.getElementById("rfqForm");
  const statusEl = document.getElementById("formStatus");
  const submitBtn = document.getElementById("submitBtn");
  const copyBriefBtn = document.getElementById("copyBriefBtn");

  function showStatus(message, type) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = `form-status show ${type}`;
  }

  function collectData() {
    return {
      name: (document.getElementById("buyerName")?.value || "").trim(),
      email: (document.getElementById("buyerEmail")?.value || "").trim(),
      company: (document.getElementById("buyerCompany")?.value || "").trim() || "-",
      destination: (document.getElementById("destination")?.value || "").trim(),
      brief: (document.getElementById("brief")?.value || "").trim(),
    };
  }

  function formatBody(d) {
    return [
      "Sourcing Inquiry — Ether International Limited",
      "----------------------------------------------",
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      `Company / Website: ${d.company}`,
      `Destination: ${d.destination}`,
      "",
      "Product Brief:",
      d.brief,
    ].join("\n");
  }

  function validate(d) {
    if (!d.name || !d.email || !d.destination || !d.brief) {
      showStatus(t("msgMissingFields"), "info");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
      showStatus(t("msgInvalidEmail"), "info");
      return false;
    }
    return true;
  }

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener("click", async () => {
      const d = collectData();
      if (!validate(d)) return;
      const body = formatBody(d);
      try {
        await navigator.clipboard.writeText(body);
        showStatus(t("msgCopied", { email }), "success");
      } catch {
        const subj = encodeURIComponent(`[Inquiry] ${d.name} (${d.destination})`);
        window.location.href = `mailto:${email}?subject=${subj}&body=${encodeURIComponent(body)}`;
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = collectData();
      if (!validate(d)) return;
      const body = formatBody(d);

      if (cfg.web3formsAccessKey) {
        submitBtn.disabled = true;
        submitBtn.textContent = t("formSending");
        try {
          const resp = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: cfg.web3formsAccessKey,
              subject: `[Ether RFQ] ${d.name} (${d.destination})`,
              from_name: "Ether International Website",
              replyto: d.email,
              ...d,
            }),
          });
          const res = await resp.json();
          if (resp.ok && res.success) {
            showStatus(t("msgSuccess"), "success");
            form.reset();
          } else {
            throw new Error("Submit failed");
          }
        } catch {
          showStatus(t("msgFallbackRelay", { email }), "info");
          const subj = encodeURIComponent(`[Inquiry] ${d.name} (${d.destination})`);
          window.location.href = `mailto:${email}?subject=${subj}&body=${encodeURIComponent(body)}`;
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = t("formSubmit");
        }
        return;
      }

      if (cfg.formspreeEndpoint) {
        submitBtn.disabled = true;
        submitBtn.textContent = t("formSending");
        try {
          const resp = await fetch(cfg.formspreeEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(d),
          });
          if (resp.ok) {
            showStatus(t("msgSuccess"), "success");
            form.reset();
          } else {
            throw new Error("Formspree failed");
          }
        } catch {
          showStatus(t("msgFallbackRelay", { email }), "info");
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = t("formSubmit");
        }
        return;
      }

      const subj = encodeURIComponent(`[Inquiry] ${d.name} (${d.destination})`);
      try {
        await navigator.clipboard.writeText(body);
        showStatus(t("msgMailtoCopied", { email }), "success");
      } catch {
        showStatus(t("msgMailtoOnly", { email }), "success");
      }
      window.location.href = `mailto:${email}?subject=${subj}&body=${encodeURIComponent(body)}`;
    });
  }

  applyLanguage(currentLang);
})();
