{
  // Enquiries are sent to Formspree, which emails them to hello@yulr.uk.
  // The form ID is set on the form's data-formspree-id attribute. Until it is a
  // real ID, or when the page is opened anywhere other than yulr.uk (a local or
  // Claude preview), the form validates and shows a preview confirmation but
  // sends nothing.
  const formEl = document.getElementById("enquiry");
  const FS_ID = formEl ? formEl.dataset.formspreeId || "" : "";
  const LIVE = /(^|\.)yulr\.uk$|\.github\.io$/i.test(location.hostname);
  const FORM_ENDPOINT = LIVE && FS_ID && FS_ID !== "YOUR_FORM_ID" ? "https://formspree.io/f/" + FS_ID : "";

  // Mobile menu
  const nav = document.getElementById("nav");
  const openBtn = document.getElementById("menu-open");
  const closeBtn = document.getElementById("menu-close");
  const setMenu = (open) => {
    if (!nav) return;
    nav.classList.toggle("open", open);
    openBtn && openBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  };
  openBtn && openBtn.addEventListener("click", () => setMenu(true));
  closeBtn && closeBtn.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav && nav.classList.contains("open")) setMenu(false); });

  // Light and dark mode (the choice is remembered on this device)
  const themeBtn = document.getElementById("theme-btn");
  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
    const label = dark ? "Light mode" : "Dark mode";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
  };
  syncThemeBtn();
  themeBtn && themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncThemeBtn();
  });

  // Demo post carousel: swipe, arrows and dots
  const track = document.getElementById("pu-track");
  if (track) {
    const media = track.parentElement;
    const prev = media.querySelector(".prev");
    const next = media.querySelector(".next");
    const dots = [...document.querySelectorAll("#pu-dots i")];
    const count = track.children.length;
    const current = () => Math.round(track.scrollLeft / track.clientWidth);
    const update = () => {
      const i = current();
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
      prev.hidden = i <= 0;
      next.hidden = i >= count - 1;
    };
    const go = (i) => track.scrollTo({ left: i * track.clientWidth });
    prev.addEventListener("click", () => go(current() - 1));
    next.addEventListener("click", () => go(current() + 1));
    track.addEventListener("scroll", () => window.requestAnimationFrame(update), { passive: true });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
    });
    // drag with a mouse on desktop
    let startX = null, startLeft = 0;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      startX = e.clientX; startLeft = track.scrollLeft;
      track.style.scrollSnapType = "none"; track.style.scrollBehavior = "auto";
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener("pointermove", (e) => {
      if (startX !== null) track.scrollLeft = startLeft - (e.clientX - startX);
    });
    const endDrag = (e) => {
      if (startX === null) return;
      const moved = e.clientX - startX;
      startX = null;
      track.style.scrollSnapType = ""; track.style.scrollBehavior = "";
      const base = Math.round(startLeft / track.clientWidth);
      go(Math.abs(moved) > 40 ? base + (moved < 0 ? 1 : -1) : base);
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    update();
  }

  // Footer year
  const yr = document.getElementById("year");
  if (yr) yr.textContent = String(new Date().getFullYear());

  // Enquiry form
  const form = document.getElementById("enquiry");
  if (form) {
    const box = document.getElementById("form-box");
    const checks = [
      { id: "f-name", test: (v) => v.trim().length > 0 },
      { id: "f-business", test: (v) => v.trim().length > 0 },
      { id: "f-email", test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
      { id: "f-details", test: (v) => v.trim().length > 0 },
    ];
    const fieldOf = (el) => el.closest(".field, fieldset");
    const validateOne = (c) => {
      const el = document.getElementById(c.id);
      const ok = c.test(el.value);
      fieldOf(el).classList.toggle("invalid", !ok);
      el.setAttribute("aria-invalid", String(!ok));
      return ok;
    };
    const services = () => [...form.querySelectorAll('input[name="service"]:checked')].map((i) => i.value);
    const pkg = () => { const r = form.querySelector('input[name="package"]:checked'); return r ? r.value : ""; };
    // Preselect a package from the link, e.g. contact.html?package=growth
    const wanted = new URLSearchParams(location.search).get("package");
    if (wanted) {
      const r = form.querySelector('input[name="package"][data-key="' + wanted.toLowerCase().replace(/[^a-z]/g, "") + '"]');
      if (r) r.checked = true;
    }
    const validateServices = () => {
      const fs = document.getElementById("f-services");
      const ok = services().length > 0 || pkg() !== "";
      fs.classList.toggle("invalid", !ok);
      return ok;
    };
    checks.forEach((c) => {
      const el = document.getElementById(c.id);
      el.addEventListener("blur", () => { if (el.value) validateOne(c); });
      el.addEventListener("input", () => { if (fieldOf(el).classList.contains("invalid")) validateOne(c); });
    });
    form.querySelectorAll('input[name="service"], input[name="package"]').forEach((i) => i.addEventListener("change", () => {
      if (document.getElementById("f-services").classList.contains("invalid")) validateServices();
    }));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const results = checks.map(validateOne);
      const svcOk = validateServices();
      if (results.includes(false) || !svcOk) {
        const first = form.querySelector(".invalid input, .invalid textarea");
        first && first.focus();
        return;
      }
      if (form.querySelector('[name="_gotcha"]').value) return; // honeypot: likely spam

      const btn = form.querySelector('button[type="submit"]');
      const status = document.getElementById("form-status");
      const payload = {
        name: document.getElementById("f-name").value.trim(),
        business: document.getElementById("f-business").value.trim(),
        email: document.getElementById("f-email").value.trim(),
        package: pkg(),
        services: services(),
        details: document.getElementById("f-details").value.trim(),
      };

      if (!FORM_ENDPOINT) {
        document.getElementById("preview-note").hidden = false;
        box.classList.add("sent");
        document.getElementById("done-title").focus();
        return;
      }

      btn.disabled = true;
      btn.textContent = "Sending…";
      status.textContent = "";
      try {
        const body = new FormData();
        body.append("_subject", "New enquiry from yulr.uk");
        body.append("name", payload.name);
        body.append("business", payload.business);
        body.append("email", payload.email);
        body.append("package", payload.package || "None chosen");
        body.append("services", payload.services.join(", ") || "None chosen");
        body.append("details", payload.details);
        const res = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body,
        });
        if (!res.ok) throw new Error(String(res.status));
        box.classList.add("sent");
        document.getElementById("done-title").focus();
      } catch (err) {
        status.textContent = "Sorry, your enquiry couldn't be sent. Please try again, or email us directly.";
        btn.disabled = false;
        btn.textContent = "Send enquiry";
      }
    });
  }
}
