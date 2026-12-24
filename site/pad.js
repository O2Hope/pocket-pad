const keys = [...document.querySelectorAll('.pad [role="button"]')];
const layouts = [...document.querySelectorAll(".switch button")];
const faces = ["A", "B", "X", "Y"];
const bindings = [
  "A",
  "B",
  "X",
  "Y",
  "L",
  "R",
  "ZL",
  "ZR",
  "Select",
  "Start",
  "Unbound",
  "Unbound",
  "↑",
  "↓",
  "←",
  "→",
];
let selected = 0,
  positionMode = false;
function render() {
  keys.forEach((key, i) => {
    key.setAttribute("aria-pressed", String(i === selected));
    key.querySelector(".halo").classList.toggle("sel", i === selected);
  });
  layouts.forEach((key, i) =>
    key.setAttribute("aria-pressed", String(Boolean(i) === positionMode)),
  );
  document.querySelector("#from").textContent = keys[selected]
    .getAttribute("aria-label")
    .slice(4);
  document.querySelector("#to").textContent =
    positionMode && selected < 4 ? faces[selected ^ 1] : bindings[selected];
}
keys.forEach((key, i) => {
  const choose = () => {
    selected = i;
    render();
  };
  key.addEventListener("click", choose);
  key.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose();
    }
  });
});
layouts.forEach((key, i) =>
  key.addEventListener("click", () => {
    positionMode = Boolean(i);
    if (selected > 3) selected = 0;
    render();
  }),
);
render();
