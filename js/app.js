"use strict";

const root = document.documentElement;
const themeButton = document.querySelector("#theme-toggle");
try {
  root.dataset.theme = localStorage.getItem("portfolio-theme") === "light" ? "light" : "dark";
} catch {
  root.dataset.theme = "dark";
}
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("portfolio-theme", root.dataset.theme);
  } catch {
    // The theme still works when browser storage is unavailable.
  }
});

const menuButton = document.querySelector("#mobile-menu-btn");
const navigation = document.querySelector("#nav-links");
function setMenu(open) {
  navigation.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
}
menuButton.addEventListener("click", () => setMenu(!navigation.classList.contains("is-open")));
navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

document.querySelectorAll("#print-resume-btn, #print-resume-btn-2").forEach(button => {
  button.addEventListener("click", () => window.print());
});
const personalButton = document.querySelector("#toggle-personal-btn");
const personalInfo = document.querySelector("#resume-personal-info");
personalButton.addEventListener("click", () => {
  personalInfo.hidden = !personalInfo.hidden;
  personalButton.setAttribute("aria-expanded", String(!personalInfo.hidden));
  personalButton.textContent = personalInfo.hidden ? "Show Personal Info" : "Hide Personal Info";
});

const contact = document.querySelector("#contact form");
contact.addEventListener("submit", event => {
  event.preventDefault();
  const fields = new FormData(contact);
  const subject = encodeURIComponent(fields.get("subject"));
  const body = encodeURIComponent(fields.get("message") + "\n\n" + fields.get("name"));
  location.href = "mailto:lordvillalon@gmail.com?subject=" + subject + "&body=" + body;
  document.querySelector("#form-feedback").textContent = "Your email draft is ready to open in your email app.";
});
document.querySelector("#footer-year").textContent = new Date().getFullYear();

const repoGrid = document.querySelector("#github-repos-grid");
const repoSearch = document.querySelector("#repo-search");
const repoToolbar = document.querySelector(".repo-toolbar");
const repoStatus = document.querySelector("#gh-sync-status");
const refreshButton = document.querySelector("#gh-refresh-btn");
const languageFilters = document.querySelector("#repo-lang-filters");
let repositories = [];
let languageFilter = "";

function renderRepositories() {
  const query = repoSearch.value.trim().toLowerCase();
  const matches = repositories.filter(repo => {
    const searchable = [repo.name, repo.description, repo.language].join(" ").toLowerCase();
    return searchable.includes(query) && (!languageFilter || repo.language === languageFilter);
  });
  repoGrid.replaceChildren();
  for (const repo of matches) {
    const card = document.createElement("article");
    card.className = "repo-card";
    const heading = document.createElement("h3");
    const link = document.createElement("a");
    link.className = "link-inline";
    link.href = "https://github.com/lordnolalliv/" + encodeURIComponent(repo.name);
    link.textContent = repo.name;
    heading.append(link);
    const description = document.createElement("p");
    description.textContent = repo.description || "";
    const language = document.createElement("p");
    language.className = "muted";
    language.textContent = repo.language || "";
    card.append(heading, description, language);
    repoGrid.append(card);
  }
  repoStatus.textContent = matches.length ? matches.length + " public repositories shown" : "No public repositories match.";
}

async function loadRepositories() {
  refreshButton.disabled = true;
  repoStatus.textContent = "Loading repositories…";
  try {
    const results = [];
    const signal = AbortSignal.timeout(10000);
    for (let page = 1; ; page += 1) {
      const url = "https://api.github.com/users/lordnolalliv/repos?sort=updated&per_page=100&page=" + page;
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error("GitHub returned " + response.status);
      const batch = await response.json();
      results.push(...batch);
      if (batch.length < 100) break;
    }
    repositories = results;
    languageFilter = "";
    const languages = [...new Set(repositories.map(repo => repo.language).filter(Boolean))].sort();
    languageFilters.replaceChildren();
    for (const language of ["", ...languages]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip";
      button.textContent = language || "All languages";
      button.setAttribute("aria-pressed", String(!language));
      button.classList.toggle("is-active", !language);
      button.addEventListener("click", () => {
        languageFilter = language;
        for (const filter of languageFilters.children) {
          filter.setAttribute("aria-pressed", String(filter === button));
          filter.classList.toggle("is-active", filter === button);
        }
        renderRepositories();
      });
      languageFilters.append(button);
    }
    repoToolbar.hidden = !repositories.length;
    renderRepositories();
    if (!repositories.length) repoStatus.textContent = "No public repositories found.";
  } catch {
    repoStatus.textContent = "GitHub data is unavailable. Open the profile above to browse repositories.";
  } finally {
    refreshButton.disabled = false;
  }
}
repoSearch.addEventListener("input", renderRepositories);
refreshButton.addEventListener("click", loadRepositories);
loadRepositories();
