"use strict";
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smooth = value => { value = clamp(value); return value * value * (3 - 2 * value); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const film = $("[data-hero-video]");
  const filmToggle = $("[data-film-toggle]");
  let filmPausedByUser = reduced.matches || Boolean(navigator.connection?.saveData);
  let filmVisible = true;
  const canPlayFilm = () => !filmPausedByUser && filmVisible && !document.hidden && !$(".art-viewer[open]");
  const updateFilmControl = () => {
    if (!film || !filmToggle) return;
    const paused = film.paused;
    filmToggle.dataset.paused = String(paused);
    filmToggle.setAttribute("aria-label", paused ? "Play background video" : "Pause background video");
    $("[data-film-label]", filmToggle).textContent = paused ? "Play video" : "Pause video";
  };
  const syncFilm = () => {
    if (!film) return;
    if (!canPlayFilm()) { film.pause(); return; }
    const source = $("source", film);
    if (!source.hasAttribute("src")) { source.src = source.dataset.src; film.load(); }
    const playback = film.play();
    if (playback) playback.then(() => { if (!canPlayFilm()) film.pause(); }).catch(updateFilmControl);
  };
  if (film && filmToggle) {
    film.muted = true;
    filmToggle.hidden = false;
    film.addEventListener("play", updateFilmControl);
    film.addEventListener("pause", updateFilmControl);
    film.addEventListener("error", () => { filmToggle.hidden = true; });
    filmToggle.addEventListener("click", () => { filmPausedByUser = !film.paused; syncFilm(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        filmVisible = entries[0].isIntersecting;
        syncFilm();
      }, { threshold: 0 }).observe(film.closest(".hero"));
    }
    document.addEventListener("visibilitychange", syncFilm);
    reduced.addEventListener("change", () => { filmPausedByUser = reduced.matches; syncFilm(); });
    syncFilm();
  }

  const menu = $("#mobile-nav");
  const menuToggle = $("[data-menu-toggle]");
  const closeMenu = () => {
    if (menu) menu.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open menu");
  };
  menuToggle?.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    if (menu) menu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$("a", menu || document.createElement("nav")).forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("click", event => {
    if (!menu?.contains(event.target) && !menuToggle?.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuToggle.focus();
    }
  });

  const works = [
    ["forest", "Forest & water"], ["woodland", "Among the trees"], ["branch", "A little blue sky"],
    ["tide", "Chasing the light"], ["starlight", "Under the stars"], ["year", "Every day counts"],
    ["clear", "A clear beginning"], ["fog", "A softer kind of day"], ["rain", "A change in the air"],
    ["snow", "A quieter world"], ["moon", "After the light fades"], ["storm", "An evening downpour"],
    ["alpine", "Outside, brought closer"], ["alpine-rain", "A different atmosphere"], ["editor", "Your personal composition"]
  ];
  const viewer = $(".art-viewer");
  if (viewer && typeof viewer.showModal === "function") {
    const image = $("[data-viewer-image]", viewer);
    const figure = $(".viewer-figure", viewer);
    let active = 0;
    let opener;
    let swipe;
    let suppressClick = false;
    const setZoom = value => {
      viewer.classList.toggle("is-zoomed", value);
      image.setAttribute("aria-pressed", String(value));
      image.setAttribute("aria-label", value ? "Zoom out of wallpaper" : "Zoom in on wallpaper");
      figure.scrollTop = 0;
      figure.scrollLeft = 0;
    };
    const show = index => {
      active = (index + works.length) % works.length;
      const [key, title] = works[active];
      image.src = `assets/screens/${key}.webp`;
      image.alt = title + " — ODODOCK wallpaper";
      image.width = key === "year" ? 1284 : 1179;
      image.height = key === "year" ? 2778 : 2556;
      $("[data-viewer-title]", viewer).textContent = title;
      $("[data-viewer-count]", viewer).textContent = `${active + 1} / ${works.length}`;
      setZoom(false);
    };
    $$("[data-view]").forEach(button => button.addEventListener("click", () => {
      opener = button;
      const index = works.findIndex(([key]) => key === button.dataset.view);
      show(index < 0 ? 0 : index);
      viewer.showModal();
      document.body.classList.add("viewer-open");
      syncFilm();
    }));
    $("[data-viewer-close]", viewer).addEventListener("click", () => viewer.close());
    $("[data-viewer-prev]", viewer).addEventListener("click", () => show(active - 1));
    $("[data-viewer-next]", viewer).addEventListener("click", () => show(active + 1));
    viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
    viewer.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        show(active + (event.key === "ArrowRight" ? 1 : -1));
      }
    });
    image.addEventListener("click", () => {
      if (suppressClick) { suppressClick = false; return; }
      setZoom(!viewer.classList.contains("is-zoomed"));
    });
    image.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setZoom(!viewer.classList.contains("is-zoomed"));
      }
    });
    image.addEventListener("touchstart", event => {
      suppressClick = false;
      swipe = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    image.addEventListener("touchend", event => {
      if (!swipe || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - swipe.x;
      const dy = event.changedTouches[0].clientY - swipe.y;
      suppressClick = Math.abs(dx) > 10 || Math.abs(dy) > 10;
      if (!viewer.classList.contains("is-zoomed") && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) show(active + (dx < 0 ? 1 : -1));
      swipe = null;
    }, { passive: true });
    viewer.addEventListener("close", () => {
      setZoom(false);
      document.body.classList.remove("viewer-open");
      syncFilm();
      opener?.focus({ preventScroll: true });
    });
  }

  const weatherTabs = $$("[data-weather]");
  const weatherCopy = {
    clear: ["Clear sky with weather and calendar", "Sunshine and current conditions."],
    fog: ["The same photograph softened by fog", "Fog softens the same photograph."],
    rain: ["Rain over a sky photograph with a precipitation graph", "Rain, with the precipitation forecast in view."],
    snow: ["Snow over a sky photograph with weather information", "Snow, with the temperature and forecast."]
  };
  const selectWeather = tab => {
    const key = tab.dataset.weather;
    weatherTabs.forEach(item => { item.setAttribute("aria-selected", String(item === tab)); item.tabIndex = item === tab ? 0 : -1; });
    $("[data-weather-section]").dataset.sky = key;
    const image = $("[data-weather-image]");
    image.src = `assets/screens/${key}-small.webp`;
    image.alt = weatherCopy[key][0];
    $("[data-weather-note]").textContent = weatherCopy[key][1];
    $("#weather-preview").setAttribute("aria-labelledby", tab.id);
    $("[data-weather-open]").dataset.view = key;
    if (!reduced.matches && image.animate) image.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
  };
  weatherTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectWeather(tab));
    tab.addEventListener("keydown", event => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % weatherTabs.length;
      if (event.key === "ArrowLeft") next = (index + weatherTabs.length - 1) % weatherTabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = weatherTabs.length - 1;
      if (next === undefined) return;
      event.preventDefault(); weatherTabs[next].focus(); selectWeather(weatherTabs[next]);
    });
  });

  const reveals = $$(".reveal");
  let observer;
  if ("IntersectionObserver" in window && !reduced.matches) {
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove("is-pending");
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }), { threshold: .06, rootMargin: "0px 0px -18px 0px" });
    reveals.forEach(element => { element.classList.add("is-pending"); observer.observe(element); });
    $$(".steps article").forEach((element, index) => element.style.setProperty("--reveal-delay", `${index * 90}ms`));
  }
  const header = $("[data-header]");
  const rhythm = $("[data-rhythm]");
  const links = $$(".desktop-nav a[href^='#']").map(link => ({ link, section: $(link.getAttribute("href")) })).filter(item => item.section);
  let frame = 0;
  const update = () => {
    frame = 0;
    const y = scrollY;
    const vh = innerHeight;
    header?.classList.toggle("is-scrolled", y > 20);
    if (rhythm) {
      const travel = Math.max(1, rhythm.offsetHeight - $(".rhythm-sticky", rhythm).offsetHeight);
      const phase = -rhythm.getBoundingClientRect().top / travel;
      rhythm.style.setProperty("--night", String(reduced.matches ? 1 : smooth((phase - .12) / .74)));
    }
    let active;
    for (const item of links) if (item.section.getBoundingClientRect().top < vh * .4) active = item;
    links.forEach(item => item.link.classList.toggle("is-active", item === active));
  };
  const requestUpdate = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(update); };
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", () => { if (innerWidth > 700) closeMenu(); requestUpdate(); }, { passive: true });
  addEventListener("load", requestUpdate);
  document.addEventListener("visibilitychange", requestUpdate);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      observer?.disconnect();
      reveals.forEach(element => { element.classList.remove("is-pending"); element.classList.add("is-visible"); });
    }
    requestUpdate();
  });
  requestUpdate();
})();
