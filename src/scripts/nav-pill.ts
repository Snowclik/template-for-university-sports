function matchRoute(pathname: string, href: string): boolean {
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const cleanHref = href.replace(/\/+$/, "") || "/";
  if (cleanHref === "/") return cleanPath === "/";
  return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
}

function positionPill(
  container: HTMLElement | null,
  pill: HTMLElement | null,
  activeLink: HTMLAnchorElement | null,
  instant = false,
) {
  if (!container || !pill) return;
  if (!activeLink) {
    pill.style.opacity = "0";
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  if (containerRect.width === 0 || linkRect.width === 0) return;

  const left = linkRect.left - containerRect.left;
  const width = linkRect.width;

  if (instant) {
    pill.style.transition = "none";
  } else {
    pill.style.transition = "";
  }

  pill.style.opacity = "1";
  pill.style.width = `${width}px`;
  pill.style.transform = `translate3d(${left}px, 0, 0)`;

  if (instant) {
    void pill.offsetWidth;
    pill.style.transition = "";
  }
}

function updateMobileTabs(instant = false, forcedHref?: string) {
  const targetPath = forcedHref || window.location.pathname;
  const titleEl = document.getElementById("mobile-screen-title");
  let matchedTitle = targetPath.startsWith("/admin") ? "Control" : "Partidos";

  const dock = document.querySelector<HTMLElement>("[data-mobile-dock]");
  const dockPill = document.getElementById("mobile-dock-pill");
  let activeTab: HTMLAnchorElement | null = null;

  document.querySelectorAll<HTMLAnchorElement>("[data-mobile-tab]").forEach((link) => {
    const href = link.getAttribute("href") || "/";
    const isActive = matchRoute(targetPath, href);
    link.dataset.active = isActive ? "true" : "false";
    if (isActive) {
      activeTab = link;
      link.setAttribute("aria-current", "page");
      if (link.dataset.title) matchedTitle = link.dataset.title;
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (titleEl) titleEl.textContent = matchedTitle;
  positionPill(dock, dockPill, activeTab, instant);
}

function updateNavIndicator(instant = false, forcedHref?: string) {
  updateMobileTabs(instant, forcedHref);
  const nav = document.querySelector<HTMLElement>("[data-sliding-nav]");
  const pill = document.getElementById("nav-active-pill");
  if (!nav || !pill) return;

  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("[data-nav-link]"));
  const targetPath = forcedHref || window.location.pathname;

  let activeLink: HTMLAnchorElement | null = null;

  for (const link of links) {
    const href = link.getAttribute("href") || "/";
    const isActive = matchRoute(targetPath, href);
    if (isActive) {
      activeLink = link;
      link.setAttribute("aria-current", "page");
      link.dataset.active = "true";
    } else {
      link.removeAttribute("aria-current");
      link.dataset.active = "false";
    }
  }

  positionPill(nav, pill, activeLink, instant);
}

let initialized = false;

export function initSlidingNav() {
  updateNavIndicator(!initialized);
  initialized = true;
}

document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement | null;
  const link = target?.closest<HTMLAnchorElement>("[data-mobile-tab], [data-nav-link]");
  if (!link) return;
  const href = link.getAttribute("href");
  if (href) {
    updateNavIndicator(false, href);
  }
});

document.addEventListener("astro:page-load", () => updateNavIndicator(false));
document.addEventListener("astro:after-swap", () => updateNavIndicator(false));
window.addEventListener("resize", () => updateNavIndicator(true));
window.addEventListener("orientationchange", () => updateNavIndicator(true));

initSlidingNav();
