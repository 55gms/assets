// How a cat portrait looks. Every portrait is the page's #cat symbol, which
// reads --fur, --highlight, --eyes and --bandana; a rival adds one feature,
// drawn by its own symbol (#feat-<id>) over the cat.
import { item, DEFAULTS } from "./account.js";

// Each rival: a palette and the feature that tells them apart with the
// name hidden. Lucky is the hall's black cat in hall.webp.
export const RIVAL_LOOKS = {
  pip: { fur: "#f2a65a", highlight: "#ffd9a0", eyes: "#6fe3ff", bandana: "#ff4fa0" },
  ash: { fur: "#6b6f80", highlight: "#a3a8bb", eyes: "#9be86b", bandana: "#2a2c38" },
  tom: { fur: "#8a6a4a", highlight: "#c39d72", eyes: "#e8d35a", bandana: "#3f6d8a" },
  velvet: { fur: "#4a3a6b", highlight: "#8a74b8", eyes: "#ff9ad5", bandana: "#1b1430" },
  udon: { fur: "#efe3c8", highlight: "#c9a87a", eyes: "#4a3020", bandana: "#c8402d" },
  lucky: { fur: "#24213c", highlight: "#504567", eyes: "#ffc03d", bandana: "#e0283c" },
};

// The free cat, and Lucky's look, in case the catalogue never arrives.
const CAT_FALLBACK = {
  "cat-tabby": { fur: "#ffb257", highlight: "#c0522d", eyes: "#7affdc", bandana: "#3a8dff" },
  "cat-black-red": RIVAL_LOOKS.lucky,
};
const COLOR = /^#[0-9a-f]{3,8}$/i;

// A catalogue cat's palette. Unknown ids draw the default cat.
export function catPalette(id) {
  const it = item(id);
  const source = it?.slot === "cat" ? { ...it, ...(it.colors || {}) } : null;
  const fallback = CAT_FALLBACK[id] || CAT_FALLBACK[DEFAULTS.cat];
  if (!source) return fallback;
  const pick = (key) => (COLOR.test(source[key] || "") ? source[key] : fallback[key]);
  return {
    fur: pick("fur"),
    highlight: pick("highlight"),
    eyes: pick("eyes"),
    bandana: pick("bandana"),
  };
}

const ref = (id) => new URL("#" + id, location.href).href;

// Paint one portrait <svg>: a rival id, a cat item id, or null for the
// symbol's own colours.
export function paint(svg, { rival = null, cat = null } = {}) {
  if (!svg) return;
  const palette = rival ? RIVAL_LOOKS[rival] : cat ? catPalette(cat) : null;
  for (const key of ["fur", "highlight", "eyes", "bandana"]) {
    if (palette) svg.style.setProperty("--" + key, palette[key]);
    else svg.style.removeProperty("--" + key);
  }
  let feature = svg.querySelector("use.feature");
  if (rival && RIVAL_LOOKS[rival]) {
    if (!feature) {
      feature = document.createElementNS("http://www.w3.org/2000/svg", "use");
      feature.classList.add("feature");
      svg.append(feature);
    }
    feature.setAttribute("href", ref("feat-" + rival));
  } else feature?.remove();
}

// A fresh portrait element, for lists and cards.
export function portrait(look, className = "portrait") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 32 32");
  const cat = document.createElementNS("http://www.w3.org/2000/svg", "use");
  cat.setAttribute("href", ref("cat"));
  svg.append(cat);
  paint(svg, look);
  return svg;
}
