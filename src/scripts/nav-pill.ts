function matchRoute(pathname: string, href: string): boolean {
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const cleanHref = href.replace(/\/+$/, "") || "/";
  if (cleanHref === "/") return cleanPath === "/";
  return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
}

function updateMobileTabs() {
  const pathname = window.location.pathname;
  const titleEl = document.getElementById("mobile-screen-title");
  let matchedTitle = pathname.startsWith("/admin") ? "Control" : "Partidos";

  document.querySelectorAll<HTMLAnchorElement>("[data-mobile-tab]").forEach((link) => {
    const href = link.getAttribute("href") || "/";
    const isActive = matchRoute(pathname, href);
    link.dataset.active = isActive ? "true" : "false";
    if (isActive) {
      link.setAttribute("aria-current", "page");
      if (link.dataset.title) matchedTitle = link.dataset.title;
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (titleEl) titleEl.textContent = matchedTitle;
}

function updateNavIndicator(instant = false) {
  updateMobileTabs();
  const nav = document.querySelector<HTMLElement>("[data-sliding-nav]");
  const pill = document.getElementById("nav-active-pill");
  if (!nav || !pill) return;

  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("[data-nav-link]"));
  const pathname = window.location.pathname;

  let activeLink: HTMLAnchorElement | null = null;

  for (const link of links) {
    const href = link.getAttribute("href") || "/";
    const isActive = matchRoute(pathname, href);
    if (isActive) {
      activeLink = link;
      link.setAttribute("aria-current", "page");
      link.dataset.active = "true";
    } else {
      link.removeAttribute("aria-current");
      link.dataset.active = "false";
    }
  }

  if (!activeLink) {
    pill.style.opacity = "0";
    return;
  }

  const navRect = nav.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  const left = linkRect.left - navRect.left;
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
    // Force reflow so subsequent route swaps animate smoothly
    void pill.offsetWidth;
    pill.style.transition = "";
  }
}

let initialized = false;

export function initSlidingNav() {
  updateNavIndicator(!initialized);
  initialized = true;
}

document.addEventListener("astro:page-load", () => updateNavIndicator(false));
document.addEventListener("astro:after-swap", () => updateNavIndicator(false));
window.addEventListener("resize", () => updateNavIndicator(true));

initSlidingNav();
