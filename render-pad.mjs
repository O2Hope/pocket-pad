import { format } from "prettier";
import { createServer } from "vite";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { readFileSync, writeFileSync } from "node:fs";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { Controller } = await server.ssrLoadModule("/src/Pad.tsx");
  const svg = renderToStaticMarkup(
    createElement(Controller, {
      bits: 0,
      axes: [0, 0, 0, 0],
      selected: 0,
      pick: () => {},
    }),
  );
  const path = "site/index.html";
  writeFileSync(
    path,
    await format(
      readFileSync(path, "utf8").replace(
        /<!--start-pad-->[\s\S]*?<!--end-pad-->/,
        () => "<!--start-pad-->" + svg + "<!--end-pad-->",
      ),
      { parser: "html" },
    ),
  );
} finally {
  await server.close();
}
