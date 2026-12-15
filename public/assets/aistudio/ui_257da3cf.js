const $ = (s) => document.querySelector(s);
const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
const localFiles = location.protocol === "file:";
if (localFiles) {
  // Local folders have no web server to resolve their default document.
  for (const anchor of document.links) {
    const target = new URL(anchor.href);
    if (target.protocol !== "file:") continue;
    if (target.pathname.endsWith("/")) target.pathname += "index.html";
    if (target.pathname.endsWith("/bot.html"))
      target.pathname = target.pathname.replace(/bot\.html$/, "offline.html");
    anchor.href = target.href;
  }
} else if (location.pathname.endsWith("/index.html"))
  history.replaceState(
    null,
    "",
    location.pathname.slice(0, -10) + location.search + location.hash,
  );
if (
  location.pathname ===
    new URL(localFiles ? "index.html" : ".", document.baseURI).pathname &&
  location.hash &&
  location.hash !== "#products"
)
  location.replace((localFiles ? "offline.html" : "bot.html") + location.hash);
$("#menu").onclick = (e) =>
  e.target.setAttribute("aria-expanded", $("nav").classList.toggle("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("details")) $("details").open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("details").open = false;
    $("nav").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
  }
});
document.querySelectorAll("nav a").forEach((a) => {
  if (a.pathname === location.pathname && !a.textContent.includes("↗"))
    a.classList.add("active");
});
if (!quiet) {
  const io = new IntersectionObserver((entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.animate([{ opacity: 0.3, translate: "0 18px" }, {}], {
          duration: 460,
        });
        io.unobserve(target);
      }
    }),
  );
  document
    .querySelectorAll("article,figure,.tile")
    .forEach((el) => io.observe(el));
}
if ($("#releases") && !localFiles) loadReleases();
async function loadReleases() {
  const root = $("#releases");
  try {
    const config = await (await fetch("config.json")).json();
    const repo = config.clientRepository.match(
      /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/,
    )?.[1];
    if (!repo) return;
    root.textContent = "Checking GitHub Releases…";
    const res = await fetch(
      "https://api.github.com/repos/" + repo + "/releases",
      { signal: AbortSignal.timeout(9000) },
    );
    if (!res.ok) throw Error();
    const releases = await res.json();
    root.replaceChildren();
    for (const r of releases) {
      if (r.draft || !r.published_at) continue;
      for (const a of r.assets) {
        if (
          a.state !== "uploaded" ||
          !a.browser_download_url.startsWith(
            "https://github.com/" + repo + "/releases/download/",
          )
        )
          continue;
        const file = a.name;
        if (!/\.(exe|msi|deb|rpm|appimage|zip|tar.gz|tar.xz|7z)$/i.test(file))
          continue;
        const arch = /arm64|aarch64/i.test(file)
          ? "ARM64"
          : /x64|amd64|x86[_-]64/i.test(file)
            ? "x86-64"
            : "Architecture unspecified";
        const os = /linux|\.(deb|rpm|appimage)$/i.test(file)
          ? "Linux"
          : /win(dows|32|64|[-_.])|\.(exe|msi)$/i.test(file)
            ? "Windows"
            : "OS unspecified";
        const card = document.createElement("article");
        const add = (tag, text, href) => {
          const el = document.createElement(tag);
          el.textContent = text;
          if (href) el.href = href;
          card.append(el);
        };
        add(
          "label",
          r.tag_name +
            " · " +
            r.published_at.slice(0, 10) +
            " · " +
            (r.prerelease ? "Preview" : "Stable"),
        );
        add("h3", file);
        add(
          "p",
          os + " · " + arch + " · " + (a.size / 1048576).toFixed(2) + " MiB",
        );
        if (a.digest?.startsWith("sha256:")) add("p", a.digest);
        add("a", "Download ↓", a.browser_download_url);
        if (r.html_url.startsWith("https://github.com/"))
          add("a", " · Changelog ↗", r.html_url);
        root.append(card);
      }
    }
    if (!root.children.length)
      root.textContent = "Coming soon · No compatible releases published.";
  } catch {
    root.textContent =
      "Release information unavailable. GitHub may be rate limiting requests. Please retry later.";
  }
}
