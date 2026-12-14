"use strict";
(() => {
  const tools = document.querySelector(".tools");
  const buttons = [...tools.querySelectorAll("button")];
  const search = tools.querySelector("input");
  const status = document.querySelector("#results");
  const empty = document.querySelector("#empty");
  const normalize = value => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const guides = [...document.querySelectorAll(".guides article")].map(card => ({
    card,
    text: normalize(card.textContent + " " + card.dataset.search)
  }));
  let category = "All";

  function applyFilters(save) {
    const terms = normalize(search.value).split(/\s+/);
    let visible = 0;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(category === button.textContent));
    }
    for (const {card, text} of guides) {
      card.hidden = (category !== "All" && category !== card.dataset.category)
        || !terms.every(term => text.includes(term));
      if (!card.hidden) visible++;
    }
    status.textContent = visible + (visible === 1 ? " guide" : " guides");
    empty.hidden = visible !== 0;
    if (save) {
      const url = new URL(location.href);
      for (const [key, value] of [["q", search.value.trim()], ["category", category === "All" ? "" : category]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      if (location.protocol !== "file:") history.replaceState(null, "", url);
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    category = buttons.find(button => button.textContent === params.get("category"))?.textContent || "All";
    search.value = params.get("q") || "";
    applyFilters(false);
  }
  buttons.forEach(button => button.addEventListener("click", () => {
    category = button.textContent;
    applyFilters(true);
  }));
  search.addEventListener("input", () => applyFilters(true));
  empty.querySelector("button").addEventListener("click", () => {
    category = "All";
    search.value = "";
    applyFilters(true);
    search.focus();
  });
  window.addEventListener("popstate", restore);
  restore();
  tools.hidden = false;
})();
