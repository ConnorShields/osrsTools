// The menu on every page. To add a page, create the file and list it here.
const PAGES = [
  { file: "cerberus", name: "Cerberus" },
  { file: "bosses", name: "Bosses" },
  { file: "prayer", name: "Prayer" },
  { file: "diaries", name: "Diaries" },
  { file: "bank", name: "Bank" },
  { file: "junk", name: "Bank junk" },
];
const MENU_KEY = "osrs-tools-menu";

const menu = document.createElement("nav");
menu.id = "menu";
menu.setAttribute("aria-label", "Pages");

const menuButton = document.createElement("button");
menuButton.type = "button";
menuButton.textContent = "☰";
menu.append(menuButton);

const currentPage = location.pathname.split("/").pop().replace(".html", "");
for (const { file, name } of PAGES) {
  const link = document.createElement("a");
  link.href = `${file}.html`;
  link.textContent = name;
  if (file === currentPage) link.setAttribute("aria-current", "page");
  menu.append(link);
}

function setMenuOpen(open) {
  document.documentElement.classList.toggle("menu-closed", !open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.title = open ? "Minimise menu" : "Open menu";
  menuButton.setAttribute("aria-label", menuButton.title);
}

menuButton.addEventListener("click", () => {
  const open = document.documentElement.classList.contains("menu-closed");
  setMenuOpen(open);
  dispatchEvent(new Event("resize")); // lets pages move things out from under the menu
  try {
    localStorage.setItem(MENU_KEY, open ? "open" : "closed");
  } catch {
    // Storage blocked: the choice just won't be remembered
  }
});

let menuOpen = true;
try {
  menuOpen = localStorage.getItem(MENU_KEY) !== "closed";
} catch {
  // Storage blocked: start open
}
setMenuOpen(menuOpen);
document.body.prepend(menu);
