const qs = (selector) => document.querySelector(selector);
const menu = qs("#menu");
menu.addEventListener("click", () => {
  const open = qs("#nav").classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    qs("#nav").classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
  }
});
const projects = window.projects;
const gallery = qs("#projects");
const featured = qs("#featured");
const dialog = qs("#screening");
const video = dialog?.querySelector("video");
let opener;
function screen(project, button) {
  opener = button;
  qs("#screen-title").textContent = project.title;
  qs("#screen-error").textContent = "";
  video.poster = project.thumbnail || "";
  video.src = project.video;
  dialog.showModal();
  video.play().catch(() => {});
}
if (dialog) {
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
    opener?.focus();
  });
  video.addEventListener("error", () => {
    if (dialog.open) qs("#screen-error").textContent = "The video could not load. Close the player and try again.";
  });
}
function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text) item.textContent = text;
  return item;
}
function render(container, rows, emptyMessage) {
  const cards = rows.map((project) => {
    const card = node("article", "project");
    const button = node("button");
    button.type = "button";
    button.setAttribute("aria-label", "Play " + project.title);
    const still = node("span", "still");
    still.style.setProperty("--ratio", project.aspectRatio);
    const thumbnail = node("img");
    thumbnail.src = project.thumbnail;
    thumbnail.alt = "";
    thumbnail.loading = "lazy";
    thumbnail.decoding = "async";
    const play = node("span", "play", "▶");
    play.setAttribute("aria-hidden", "true");
    still.append(thumbnail, play);
    const meta = node("span", "project-meta");
    meta.append(node("strong", "", project.title), node("small", "", project.categories.join(" / ")));
    if (project.description) meta.append(node("span", "", project.description));
    button.append(still, meta);
    button.addEventListener("click", () => screen(project, button));
    card.append(button);
    return card;
  });
  container.replaceChildren(...(cards.length ? cards : [node("p", "empty", emptyMessage)]));
}
if (featured) render(featured, projects.filter((project) => project.featured), "Selected projects will appear here.");
if (gallery) {
  let category = "All Work";
  const search = qs("#project-search");
  const clear = qs("#clear-search");
  const filters = qs("#filters");
  const aliases = {
    "All Work": ["all", "all projects", "all videos"],
    "Talking Head": ["talkinghead", "talking head editing", "talking head videos"],
    "Real Estate": ["realestate", "real estate video editing", "property videos"],
    Storytelling: ["narrative editing", "story telling", "storytelling videos"],
    "Retail & Commercial": ["retail and commercial", "commercial videos", "brand content", "product showcase"],
    GRWM: ["get ready with me", "get ready with me videos", "beauty reels"],
    Music: ["music video", "music videos", "music video editing", "lyric video"],
    Cinematic: ["cinematic videos", "cinematic video editing"],
    Travel: ["travel videos", "travel reels", "travel video editing"],
    "Short-Form": ["short form content", "shortform", "reels", "shorts", "reels and short form content"],
    "Motion Graphics": ["motion graphic", "animation", "visual effects"],
  };
  const categories = new Set([...Object.keys(aliases), ...projects.flatMap((project) => project.categories)]);
  const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
  const categoryByQuery = new Map([...categories].flatMap((label) =>
    [label, ...(aliases[label] || [])].map((term) => [normalize(term), label])
  ));
  const searchIndex = projects.map((project) => [
    project,
    normalize([project.title, project.description, ...(project.tags || []),
      ...project.categories.flatMap((label) => [label, ...(aliases[label] || [])])].join(" ")),
  ]);
  const searchAll = node("button", "button outline", "Search All Work");
  searchAll.type = "button";
  searchAll.hidden = true;
  filters.after(searchAll);
  searchAll.addEventListener("click", () => {
    category = "All Work";
    update();
    search.focus();
  });
  function update() {
    const query = normalize(search.value);
    const searchedCategory = categoryByQuery.get(query);
    const words = query.split(" ").filter(Boolean);
    const matchingSearch = searchIndex.filter(([project, index]) => {
      if (searchedCategory === "All Work") return true;
      if (searchedCategory) return project.categories.includes(searchedCategory);
      return words.every((word) => index.includes(word));
    }).map(([project]) => project);
    const matches = category === "All Work" ? matchingSearch :
      matchingSearch.filter((project) => project.categories.includes(category));
    searchAll.hidden = !query || category === "All Work" || matches.length > 0 || matchingSearch.length === 0;
    clear.hidden = !search.value;
    for (const button of filters.children) button.setAttribute("aria-pressed", String(button.textContent === category));
    qs("#result-count").textContent = matches.length + " " + (matches.length === 1 ? "project" : "projects");
    const emptyCategory = searchedCategory || (!query ? category : "");
    let message = "No projects match. Try a different search or choose All Work.";
    if (!searchAll.hidden) message = "No matches in " + category + ". Search All Work to see matching projects.";
    if (emptyCategory && emptyCategory !== "All Work" &&
        !projects.some((project) => project.categories.includes(emptyCategory))) {
      message = "There are no " + emptyCategory + " projects in the portfolio yet.";
    }
    render(gallery, matches, message);
  }
  for (const label of categories) {
    const button = node("button", "", label);
    button.type = "button";
    button.addEventListener("click", () => { category = label; update(); });
    filters.append(button);
  }
  search.addEventListener("input", update);
  clear.addEventListener("click", () => { search.value = ""; update(); search.focus(); });
  update();
}
for (const form of document.querySelectorAll("[data-whatsapp]")) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const rows = [...new FormData(form)].map(([label, value]) => [label, value.trim()]);
    const blank = rows.find(([label, value]) => !value && form.elements.namedItem(label).required);
    if (blank) {
      const field = form.elements.namedItem(blank[0]);
      field.setCustomValidity("Please enter a value.");
      field.reportValidity();
      field.addEventListener("input", () => field.setCustomValidity(""), { once: true });
      return;
    }
    const message = ["Hi Nihal! I came across your portfolio.", "", form.dataset.whatsapp,
      ...rows.filter(([, value]) => value).map(([label, value]) => label + ": " + value)].join("\n");
    window.location.assign("https://wa.me/918824615101?text=" + encodeURIComponent(message));
  });
}
const date = document.querySelector('input[type="date"]');
if (date) {
  const now = new Date();
  date.min = [now.getFullYear(), String(now.getMonth()+1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: .12 });
  for (const section of document.querySelectorAll(".section:not(.page-intro)")) observer.observe(section);
}
