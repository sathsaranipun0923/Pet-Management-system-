// Open and close the small-screen navigation menu.
const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuButton.querySelector("use").setAttribute("href", `assets/icons.svg#${open ? "close" : "menu"}`);
  siteNav.classList.toggle("is-open", open);
}

menuButton.addEventListener("click", () => {
  setMenu(menuButton.getAttribute("aria-expanded") === "false");
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuButton.focus();
  }
});

matchMedia("(max-width: 720px)").addEventListener("change", () => setMenu(false));

// Highlight the selected section, including when the Back button is used.
function markCurrentLink() {
  const section = location.hash || "#home";
  for (const link of siteNav.querySelectorAll(".site-nav-links a")) {
    if (link.hash === section) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("hashchange", markCurrentLink);
markCurrentLink();
document.querySelector("#year").textContent = new Date().getFullYear();
