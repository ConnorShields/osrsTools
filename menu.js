// The menu on every page. To add a page, create the file and list it here.
const PAGES = [
  { file: "index", name: "Home" },
  { file: "cerberus", name: "Cerberus", about: "56 second timer for killing Cerberus without ghosts, with a method and gear guide." },
  { file: "prayer", name: "Prayer", about: "Bone shard calculator and Ironman Prayer training guide." },
];

function pageLink({ file, name }) {
  const link = document.createElement("a");
  link.href = file === "index" ? "./" : `${file}.html`;
  if (location.protocol === "file:") link.href = `${file}.html`;
  link.textContent = name;
  return link;
}

const menu = document.createElement("nav");
menu.id = "menu";
menu.setAttribute("aria-label", "Pages");
const currentPage = location.pathname.split("/").pop().replace(".html", "") || "index";
for (const page of PAGES) {
  const link = pageLink(page);
  if (page.file === currentPage) link.setAttribute("aria-current", "page");
  menu.append(link);
}
document.body.prepend(menu);

// The home page lists the same pages with their descriptions
const pageList = document.getElementById("page-list");
if (pageList) {
  for (const page of PAGES.filter((p) => p.about)) {
    const item = document.createElement("li");
    const about = document.createElement("p");
    about.textContent = page.about;
    item.append(pageLink(page), about);
    pageList.append(item);
  }
}
