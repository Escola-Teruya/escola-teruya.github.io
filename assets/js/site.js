(() => {
  if (window.__siteFailed) return;
  clearTimeout(window.__siteBoot);
  document.documentElement.classList.remove("no-js");
  document.documentElement.classList.add("js");
  try {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const SAVE_DATA = Boolean(
    conn && (conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || ""))
  );
  const WA = document.body.dataset.wa || "5511932806262";
  const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const norm = (value) =>
    String(value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const header = document.querySelector(".site-header");
  const heroArt = document.querySelector(".hero-art");
  if (header) {
    let curScroll = 0;
    let tgtScroll = 0;
    let curHeroY = 0;
    let tgtHeroY = 0;
    let rafId = 0;
    const step = () => {
      rafId = 0;
      const lerp = RM ? 1 : 0.14;
      curScroll += (tgtScroll - curScroll) * lerp;
      curHeroY += (tgtHeroY - curHeroY) * lerp;
      document.documentElement.style.setProperty("--scroll", curScroll.toFixed(4));
      if (heroArt && !RM && innerWidth > 760) {
        heroArt.style.setProperty("--hero-y", `${curHeroY.toFixed(2)}px`);
      }
      if (Math.abs(tgtScroll - curScroll) > 0.0004 || Math.abs(tgtHeroY - curHeroY) > 0.08) {
        rafId = requestAnimationFrame(step);
      } else {
        curScroll = tgtScroll;
        curHeroY = tgtHeroY;
        document.documentElement.style.setProperty("--scroll", curScroll.toFixed(4));
        if (heroArt && !RM && innerWidth > 760) {
          heroArt.style.setProperty("--hero-y", `${curHeroY.toFixed(2)}px`);
        }
      }
    };
    const onScroll = () => {
      header.classList.toggle("scrolled", scrollY > 8);
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      tgtScroll = Math.min(1, Math.max(0, scrollY / max));
      tgtHeroY = Math.min(36, Math.max(0, scrollY * 0.07));
      if (!rafId) rafId = requestAnimationFrame(step);
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  // Old prototype hash URLs (#/cursos/...) keep working if someone shares them.
  if (location.hash.startsWith("#/")) {
    const brand = document.querySelector(".brand");
    const brandHref = brand ? brand.getAttribute("href") : "index.html";
    const root = brandHref.endsWith("index.html") ? brandHref.slice(0, -10) : brandHref;
    const [path, query = ""] = location.hash.replace(/^#/, "").split("?");
    const parts = path.split("/").filter(Boolean);
    let target = null;
    if (parts[0] === "cursos" && parts[1]) target = `${root}cursos/${parts[1]}/index.html`;
    else if (parts[0] === "cursos") target = `${root}cursos/index.html${query ? `?${query}` : ""}`;
    else if (parts[0] === "sobre") target = `${brandHref}#sobre`;
    else if (parts[0] === "contato") target = `${brandHref}#contato`;
    else if (!parts[0]) target = brandHref;
    if (target) location.replace(target);
  }

  /* ---------- reveal on first sight ---------- */
  let revealIO = null;
  let revealPending = new Set();
  let revealCheck = null;
  function revealElement(el, immediate = false) {
    if (!revealPending.delete(el)) return;
    revealIO && revealIO.unobserve(el);
    if (immediate) {
      el.removeAttribute("data-reveal");
      el.classList.remove("in");
      return;
    }
    el.classList.add("in");
    const raw = el.style.getPropertyValue("--d").trim();
    const d = parseFloat(raw) || 0;
    const ms = /ms$/.test(raw) ? d : d * 1000;
    setTimeout(() => {
      el.removeAttribute("data-reveal");
      el.classList.remove("in");
    }, 950 + ms);
  }
  function observeReveals() {
    const elements = [...document.querySelectorAll("[data-reveal]")];
    if (!elements.length) return;
    revealPending = new Set(elements);
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => {
        el.classList.add("in");
        el.removeAttribute("data-reveal");
      });
      return;
    }
    revealIO && revealIO.disconnect();
    revealIO = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) revealElement(entry.target);
        }),
      { rootMargin: "0px 0px -2% 0px", threshold: 0.01 }
    );
    elements.forEach((el) => revealIO.observe(el));
    const check = () => {
      const vh = innerHeight || document.documentElement.clientHeight;
      [...revealPending].forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.height <= 0) return;
        if (r.bottom <= 0) revealElement(el, true);
        else if (r.top < vh * 0.98) revealElement(el);
      });
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        check();
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    revealCheck = check;
    requestAnimationFrame(() => requestAnimationFrame(check));
  }

  /* ---------- hero slideshow ---------- */
  let heroIO = null;
  function bindHero() {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    const slides = [...hero.querySelectorAll(".slide")];
    const blade = hero.querySelector(".blade");
    const pp = hero.querySelector(".pp");
    const choices = [...hero.querySelectorAll(".photo-choice")];
    const DUR = 6500;
    let cur = 0;
    let timer = null;

    const load = (index) => {
      const img = slides[index].querySelector("img");
      if (!img.getAttribute("src")) img.src = img.dataset.src;
    };
    const play = () => {
      clearTimeout(timer);
      timer = null;
      if (hero.classList.contains("paused") || hero.classList.contains("offscreen")) return;
      timer = setTimeout(() => show((cur + 1) % slides.length), DUR);
    };
    function show(index) {
      if (index === cur) return;
      hero.classList.remove("intro");
      load(index);
      slides.forEach((slide, i) => {
        if (i !== cur) slide.classList.remove("on", "prev", "cut", "fade");
      });
      slides[cur].classList.remove("on", "cut", "fade");
      slides[cur].classList.add("prev");
      const slide = slides[index];
      slide.classList.remove("tap");
      void slide.offsetWidth;
      slide.classList.add("on", RM ? "fade" : "cut");
      if (!RM) {
        blade.classList.remove("go", "tap");
        void blade.offsetWidth;
        blade.classList.add("go");
      }
      choices[cur].setAttribute("aria-pressed", "false");
      choices[index].setAttribute("aria-pressed", "true");
      cur = index;
      load((index + 1) % slides.length);
      play();
    }

    choices.forEach((choice, index) => {
      choice.addEventListener("click", () => {
        hero.classList.add("paused");
        pp.setAttribute("aria-label", "Continuar a troca de fotos");
        clearTimeout(timer);
        show(index);
      });
    });
    if (RM || SAVE_DATA) {
      hero.classList.add("paused");
      pp.setAttribute("aria-label", "Iniciar a troca de fotos");
    } else {
      load(1);
    }
    pp.addEventListener("click", () => {
      const paused = hero.classList.toggle("paused");
      pp.setAttribute("aria-label", paused ? "Continuar a troca de fotos" : "Pausar a troca de fotos");
      play();
    });
    if ("IntersectionObserver" in window) {
      heroIO = new IntersectionObserver(([entry]) => {
        hero.classList.toggle("offscreen", !entry.isIntersecting);
        play();
      });
      heroIO.observe(hero);
    }
    const seal = hero.querySelector(".school-seal");
    if (seal && !RM && matchMedia("(pointer: fine)").matches) {
      let sx = 0, sy = 0, tx = 0, ty = 0, sRaf = 0;
      const tickSeal = () => {
        sRaf = 0;
        sx += (tx - sx) * 0.1;
        sy += (ty - sy) * 0.1;
        seal.style.setProperty("--seal-x", `${sx.toFixed(2)}px`);
        seal.style.setProperty("--seal-y", `${sy.toFixed(2)}px`);
        if (Math.abs(tx - sx) > 0.05 || Math.abs(ty - sy) > 0.05) {
          sRaf = requestAnimationFrame(tickSeal);
        }
      };
      hero.addEventListener("pointermove", (ev) => {
        const rect = hero.getBoundingClientRect();
        tx = ((ev.clientX - rect.left) / rect.width - 0.5) * 18;
        ty = ((ev.clientY - rect.top) / rect.height - 0.5) * 14;
        if (!sRaf) sRaf = requestAnimationFrame(tickSeal);
      });
      hero.addEventListener("pointerleave", () => {
        tx = 0;
        ty = 0;
        if (!sRaf) sRaf = requestAnimationFrame(tickSeal);
      });
    }
    play();
  }

  /* ---------- story gallery ---------- */
  function bindGallery() {
    const buttons = [...document.querySelectorAll("[data-g]")];
    if (!buttons.length) return;
    const main = document.getElementById("g-main");
    const cap = document.getElementById("g-cap");
    let token = 0;
    buttons.forEach((button) =>
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-current") === "true") return;
        const my = ++token;
        const src = button.dataset.src;
        const caption = button.dataset.caption;
        const alt = button.dataset.alt;
        buttons.forEach((b) => b.setAttribute("aria-current", String(b === button)));
        const img = new Image();
        img.src = src;
        img.alt = alt;
        img.decode()
          .catch(() => {})
          .then(() => {
            if (my !== token) return;
            const previous = [...main.querySelectorAll("img")];
            if (!RM) img.className = "wipe";
            main.appendChild(img);
            const settle = () => {
              if (my !== token) return;
              previous.forEach((x) => x.remove());
              img.classList.remove("wipe");
            };
            if (RM) settle();
            else img.addEventListener("animationend", settle, { once: true });
            cap.textContent = caption;
            cap.classList.remove("swap");
            void cap.offsetWidth;
            cap.classList.add("swap");
          });
      })
    );
  }

  /* ---------- YouTube: load the player only on click ---------- */
  function bindVideo() {
    const button = document.querySelector("[data-video]");
    if (!button) return;
    button.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const frame = document.getElementById("video");
      const id = button.dataset.video;
      if (location.protocol === "file:") {
        if (!frame.querySelector(".vnote")) {
          frame.insertAdjacentHTML(
            "beforeend",
            `<div class="vnote" role="status"><b>O YouTube não toca vídeos numa página aberta direto do computador.</b>No site publicado o vídeo toca aqui mesmo. Para assistir agora, <a class="link-arrow" href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener">assista no YouTube</a>.</div>`
          );
        }
        return;
      }
      const title = button.textContent.trim().replace(/^Assista:\s*/, "") || "Vídeo da Escola Teruya";
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="${title.replace(/"/g, "&quot;")}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    });
  }

  /* ---------- contact form: validate, then open WhatsApp ---------- */
  function bindForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;
    const setInvalid = (id, invalid) => {
      const el = document.getElementById(id);
      const field = el.closest(".field");
      if (invalid) {
        field.removeAttribute("data-invalid");
        void field.offsetWidth;
        field.setAttribute("data-invalid", "");
        el.setAttribute("aria-invalid", "true");
      } else {
        field.removeAttribute("data-invalid");
        el.removeAttribute("aria-invalid");
      }
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const nome = form.nome.value.trim();
      const curso = form.curso.value;
      const mensagem = form.mensagem.value.trim();
      setInvalid("f-nome", !nome);
      setInvalid("f-curso", !curso);
      if (!nome) {
        form.nome.focus();
        return;
      }
      if (!curso) {
        form.curso.focus();
        return;
      }
      const text = `Olá! Meu nome é ${nome}.\nCurso de interesse: ${curso}.${mensagem ? `\n${mensagem}` : ""}`;
      const url = waLink(text);
      window.open(url, "_blank", "noopener");
      document.getElementById("sent-link").href = url;
      document.getElementById("sent-text").textContent = text;
      const sent = document.getElementById("sent");
      sent.classList.remove("show");
      void sent.offsetWidth;
      sent.classList.add("show");
    });
    ["f-nome", "f-curso"].forEach((id) => {
      const el = document.getElementById(id);
      const clear = () => {
        el.closest(".field").removeAttribute("data-invalid");
        el.removeAttribute("aria-invalid");
      };
      el.addEventListener("input", clear);
      el.addEventListener("change", clear);
    });
  }

  /* ---------- catalog: search + area filters ---------- */
  function bindCatalog() {
    const results = document.getElementById("results");
    if (!results) return;
    const input = document.getElementById("q");
    const filters = document.getElementById("filters");
    const chips = [...filters.querySelectorAll(".chip")];
    const cards = [...results.querySelectorAll(".card")];
    const empty = document.getElementById("empty");
    const emptyTitle = document.getElementById("empty-title");
    const emptyText = document.getElementById("empty-text");
    const askWa = document.getElementById("ask-wa");
    const clear = document.getElementById("clear");
    const validAreas = new Set(chips.map((chip) => chip.dataset.area));
    const initialArea = new URLSearchParams(location.search).get("area");
    let area = validAreas.has(initialArea) ? initialArea : "todos";

    const apply = (nextArea, query, animate) => {
      area = nextArea;
      const tokens = norm(query).split(/\s+/).filter(Boolean);
      const base = cards.filter(
        (card) => !tokens.length || tokens.every((token) => card.dataset.search.includes(token))
      );
      const counts = { todos: base.length };
      chips.forEach((chip) => {
        if (chip.dataset.area === "todos") return;
        counts[chip.dataset.area] = base.filter((card) =>
          card.dataset.areas.split(" ").includes(chip.dataset.area)
        ).length;
      });
      const update = () => {
        chips.forEach((chip) => {
          const active = chip.dataset.area === area;
          chip.setAttribute("aria-pressed", String(active));
          chip.querySelector(".count").textContent = counts[chip.dataset.area] ?? 0;
        });
        let visible = 0;
        cards.forEach((card) => {
          const matchesArea =
            area === "todos" || card.dataset.areas.split(" ").includes(area);
          const show = base.includes(card) && matchesArea;
          card.hidden = !show;
          if (show) visible++;
        });
        empty.hidden = visible !== 0;
        if (!visible) {
          const clean = query.trim();
          emptyTitle.textContent = `Nenhum curso encontrado${clean ? ` para “${clean}”` : ""}`;
          emptyText.textContent =
            "Tente outra palavra ou veja todos os cursos. Se preferir, pergunte direto para a escola.";
          askWa.href = waLink(
            clean
              ? `Olá! Procurei no site um curso de ${clean} e não encontrei. Vocês têm?`
              : "Olá! Procurei no site um curso e não encontrei. Vocês têm?"
          );
        }
        revealCheck && revealCheck();
      };
      if (animate && document.startViewTransition && !RM) {
        document.documentElement.dataset.vt = "filter";
        const transition = document.startViewTransition(update);
        transition.finished
          .catch(() => {})
          .finally(() => delete document.documentElement.dataset.vt);
      } else {
        update();
      }
      if (animate !== null) {
        const params = new URLSearchParams(location.search);
        if (area === "todos") params.delete("area");
        else params.set("area", area);
        const qs = params.toString();
        history.replaceState(null, "", location.pathname + (qs ? `?${qs}` : ""));
      }
    };

    filters.addEventListener("click", (event) => {
      const chip = event.target.closest(".chip");
      if (!chip) return;
      apply(chip.dataset.area, input.value, true);
    });
    input.addEventListener("input", () => apply(area, input.value, false));
    clear.addEventListener("click", () => {
      input.value = "";
      apply("todos", "", true);
      input.focus();
    });
    apply(area, input.value, null);
    if (area !== "todos") {
      const activeChip = chips.find((chip) => chip.dataset.area === area);
      if (activeChip && filters.scrollWidth > filters.clientWidth) {
        filters.scrollLeft = Math.max(
          0,
          activeChip.offsetLeft - (filters.clientWidth - activeChip.offsetWidth) / 2
        );
      }
    }
  }

  /* ---------- card photo travels into the course page ---------- */
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest("a.card, a.card-main");
      if (!link || RM) return;
      const match = link.getAttribute("href").match(/(?:^|\/)cursos\/([^/]+)\/(?:index\.html)?$/);
      const photo = link.querySelector(".ph");
      if (match && photo) photo.style.viewTransitionName = `ph-${match[1]}`;
    },
    true
  );

  /* ---------- social share sheet (WhatsApp, Facebook, Instagram, TikTok, X, E-mail, Copy, Native) ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3000);
  }
  async function copyText(str) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(str);
        return true;
      } catch {}
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = str;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
  function bindShare() {
    let sheet = null;
    let payload = null;
    let opener = null;

    function ensureSheet() {
      if (sheet) return sheet;
      const hasNative = typeof navigator.share === "function";
      sheet = document.createElement("div");
      sheet.className = "share-backdrop";
      sheet.id = "share-sheet";
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      sheet.setAttribute("aria-labelledby", "share-sheet-title");
      sheet.hidden = true;
      sheet.innerHTML = `<div class="share-card">
        <div class="share-head">
          <div>
            <h3 id="share-sheet-title">Compartilhar</h3>
            <p class="share-sub" id="share-sheet-sub"></p>
          </div>
          <button class="share-close" type="button" data-share-close aria-label="Fechar"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>
        </div>
        <div class="share-grid">
          <button class="share-net" type="button" data-share-net="whatsapp"><span class="share-ico net-wa"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg></span><span>WhatsApp</span></button>
          <button class="share-net" type="button" data-share-net="facebook"><span class="share-ico net-fb"><svg class="ico" aria-hidden="true"><use href="#i-fb"/></svg></span><span>Facebook</span></button>
          <button class="share-net" type="button" data-share-net="instagram"><span class="share-ico net-ig"><svg class="ico" aria-hidden="true"><use href="#i-ig"/></svg></span><span>Instagram</span></button>
          <button class="share-net" type="button" data-share-net="tiktok"><span class="share-ico net-tt"><svg class="ico" aria-hidden="true"><use href="#i-tiktok"/></svg></span><span>TikTok</span></button>
          <button class="share-net" type="button" data-share-net="x"><span class="share-ico net-x"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></span><span>X</span></button>
          <button class="share-net" type="button" data-share-net="email"><span class="share-ico net-mail"><svg class="ico" aria-hidden="true"><use href="#i-mail"/></svg></span><span>E-mail</span></button>
        </div>
        <div class="share-link-row">
          <span class="share-url" id="share-sheet-url"></span>
          <button class="btn btn-outline btn-sm" type="button" data-share-net="copy"><svg class="ico" aria-hidden="true"><use href="#i-link"/></svg>Copiar link</button>
        </div>${
          hasNative
            ? `<button class="btn btn-outline share-more" type="button" data-share-net="native"><svg class="ico" aria-hidden="true"><use href="#i-more"/></svg>Mais aplicativos…</button>`
            : ""
        }
      </div>`;
      document.body.appendChild(sheet);

      sheet.addEventListener("click", async (ev) => {
        if (ev.target === sheet || ev.target.closest("[data-share-close]")) {
          closeSheet();
          return;
        }
        const netBtn = ev.target.closest("[data-share-net]");
        if (!netBtn || !payload) return;
        const net = netBtn.dataset.shareNet;
        const { title, text, url } = payload;
        const fullMsg = `${text} ${url}`;
        if (net === "whatsapp") {
          window.open(`https://wa.me/?text=${encodeURIComponent(fullMsg)}`, "_blank", "noopener,noreferrer");
          closeSheet();
        } else if (net === "facebook") {
          window.open(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
          );
          closeSheet();
        } else if (net === "instagram") {
          const ok = await copyText(fullMsg);
          closeSheet();
          showToast(ok ? "Link copiado! Cole no Instagram (Stories ou Direct)." : "Copie o link para colar no Instagram.");
          window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
        } else if (net === "tiktok") {
          const ok = await copyText(fullMsg);
          closeSheet();
          showToast(ok ? "Link copiado! Cole no TikTok (Direct ou comentários)." : "Copie o link para colar no TikTok.");
          window.open("https://www.tiktok.com/", "_blank", "noopener,noreferrer");
        } else if (net === "x") {
          window.open(
            `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
            "_blank",
            "noopener,noreferrer"
          );
          closeSheet();
        } else if (net === "email") {
          location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`;
          closeSheet();
        } else if (net === "copy") {
          const ok = await copyText(url);
          closeSheet();
          showToast(ok ? "Link copiado!" : "Copie o link na barra do navegador");
        } else if (net === "native" && navigator.share) {
          closeSheet();
          try {
            await navigator.share({ title, text, url });
          } catch {}
        }
      });

      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && sheet && !sheet.hidden) closeSheet();
      });
      return sheet;
    }

    function openSheet(data, trigger) {
      const el = ensureSheet();
      payload = data;
      opener = trigger || null;
      const sub = el.querySelector("#share-sheet-sub");
      const urlEl = el.querySelector("#share-sheet-url");
      if (sub) sub.textContent = data.title;
      if (urlEl) urlEl.textContent = data.url.replace(/^https?:\/\//, "");
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add("open"));
      const closeBtn = el.querySelector("[data-share-close]");
      if (closeBtn) closeBtn.focus();
    }

    function closeSheet() {
      if (!sheet || sheet.hidden) return;
      sheet.classList.remove("open");
      sheet.hidden = true;
      if (opener && typeof opener.focus === "function") opener.focus();
      opener = null;
    }

    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-share-title]");
      if (!btn) return;
      event.preventDefault();
      event.stopPropagation();
      const title = btn.dataset.shareTitle || document.title;
      const text = btn.dataset.shareText || title;
      const rawUrl = btn.dataset.shareUrl;
      const url = rawUrl ? new URL(rawUrl, location.href).href : location.href;
      openSheet({ title, text, url }, btn);
    });
  }

  /* ---------- catalog full-screen vertical Reels mode ---------- */
  function bindReelsMode() {
    const results = document.getElementById("results");
    const hud = document.getElementById("reels-hud");
    const pos = document.getElementById("reels-pos");
    const exit = document.getElementById("reels-exit");
    const viewBtns = [...document.querySelectorAll("[data-view]")];
    if (!results || !hud || !viewBtns.length) return;

    const visibleCards = () => [...results.querySelectorAll(".card")].filter((c) => !c.hidden);
    const syncPos = () => {
      const list = visibleCards();
      if (!list.length) return;
      const h = results.clientHeight || innerHeight || 1;
      const idx = Math.min(list.length - 1, Math.max(0, Math.round(results.scrollTop / h)));
      pos.textContent = `${idx + 1} / ${list.length}`;
    };

    const setMode = (reels) => {
      const list = visibleCards();
      if (reels && !list.length) return;
      document.body.classList.toggle("in-reels", reels);
      results.classList.toggle("reels-feed", reels);
      hud.hidden = !reels;
      viewBtns.forEach((btn) =>
        btn.setAttribute("aria-pressed", String((btn.dataset.view === "reels") === reels))
      );
      if (reels) {
        results.scrollTop = 0;
        syncPos();
      }
    };

    viewBtns.forEach((btn) =>
      btn.addEventListener("click", () => setMode(btn.dataset.view === "reels"))
    );
    exit && exit.addEventListener("click", () => setMode(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && document.body.classList.contains("in-reels")) setMode(false);
    });
    let ticking = false;
    results.addEventListener(
      "scroll",
      () => {
        if (!results.classList.contains("reels-feed") || ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          syncPos();
        });
      },
      { passive: true }
    );
    if (new URLSearchParams(location.search).get("view") === "reels") {
      setMode(true);
    }
  }

  /* ---------- proof strip gentle number count-up ---------- */
  function bindProofCounters() {
    if (RM || !("IntersectionObserver" in window)) return;
    const proof = document.querySelector(".proof");
    if (!proof) return;
    const items = [...proof.querySelectorAll("b")]
      .map((el) => {
        const text = el.textContent;
        const m = text.match(/^(.*?)(\d+)(.*)$/);
        if (!m) return null;
        const target = parseInt(m[2], 10);
        const start = target > 1000 ? target - 40 : 1;
        return { el, pre: m[1], target, start, post: m[3] };
      })
      .filter(Boolean);
    if (!items.length) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const dur = 950;
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - t, 3);
          for (const item of items) {
            const val = Math.round(item.start + (item.target - item.start) * ease);
            item.el.textContent = `${item.pre}${val}${item.post}`;
          }
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );
    io.observe(proof);
  }

  /* ---------- subtle magnetic pull on primary CTAs ---------- */
  function bindMagneticButtons() {
    if (RM || !matchMedia("(pointer: fine)").matches) return;
    document.querySelectorAll(".course-link, .btn-wa").forEach((btn) => {
      btn.addEventListener("pointermove", (ev) => {
        const r = btn.getBoundingClientRect();
        const dx = ((ev.clientX - r.left) / r.width - 0.5) * 7;
        const dy = ((ev.clientY - r.top) / r.height - 0.5) * 5;
        btn.style.setProperty("--mx", `${dx.toFixed(2)}px`);
        btn.style.setProperty("--my", `${dy.toFixed(2)}px`);
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mx", "0px");
        btn.style.setProperty("--my", "0px");
      });
    });
  }

  /* ---------- about year drift only near the viewport ---------- */
  let nearIO = null;
  function bindAbout() {
    const about = document.querySelector(".about");
    if (!about || !("IntersectionObserver" in window)) return;
    const supportsViewTimeline =
      typeof CSS !== "undefined" && CSS.supports && CSS.supports("animation-timeline", "view()");
    const year = about.querySelector(".year");
    let active = false;
    let curY = 0;
    let tgtY = 0;
    let yRaf = 0;
    const stepYear = () => {
      yRaf = 0;
      if (!year) return;
      curY += (tgtY - curY) * 0.12;
      year.style.setProperty("--year-y", `${curY.toFixed(2)}px`);
      if (Math.abs(tgtY - curY) > 0.1) yRaf = requestAnimationFrame(stepYear);
    };
    const syncYear = () => {
      if (!active || !year) return;
      const r = about.getBoundingClientRect();
      const vh = innerHeight || 1;
      const progress = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      tgtY = 70 - progress * 160;
      if (!yRaf) yRaf = requestAnimationFrame(stepYear);
    };
    nearIO = new IntersectionObserver(
      ([entry]) => {
        active = entry.isIntersecting;
        about.classList.toggle("near", active);
        if (active && !RM && !supportsViewTimeline) syncYear();
      },
      { rootMargin: "200px 0px" }
    );
    nearIO.observe(about);
    if (!RM && !supportsViewTimeline) {
      addEventListener("scroll", syncYear, { passive: true });
    }
  }

  document.documentElement.classList.add("anim");
  observeReveals();
  const safe = (fn) => {
    try {
      fn();
    } catch (err) {
      console.error(err);
    }
  };
  safe(bindHero);
  safe(bindProofCounters);
  safe(bindMagneticButtons);
  safe(bindGallery);
  safe(bindVideo);
  safe(bindForm);
  safe(bindCatalog);
  safe(bindReelsMode);
  safe(bindShare);
  safe(bindAbout);
  } catch (err) {
    if (window.__siteFail) window.__siteFail();
    else {
      document.documentElement.classList.remove("js", "anim");
      document.documentElement.classList.add("no-js");
    }
    console.error(err);
  }
})();
