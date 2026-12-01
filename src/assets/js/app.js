// RACKOPHOTO — entry point ------------------------------------------------------
import { initTransitions, reveal } from "./motion.js";
import { initCursor } from "./cursor.js";
import { initHome } from "./home.js";
import { initWork } from "./work.js";
import { initProject } from "./project.js";
import { initAbout, initContact } from "./pages.js";

const page = document.body.dataset.page;

// mark the current section in the corner navigation
const section = { work: "work", project: "work", about: "about", contact: "contact" }[page];
if (section) document.querySelector(`[data-nav="${section}"]`)?.setAttribute("aria-current", "page");

try {
  ({ home: initHome, work: initWork, project: initProject, about: initAbout, contact: initContact }[page] || reveal)();
} catch (err) {
  console.error(err);
}
initTransitions();
initCursor();
