// Turns the SPA shell into a static site that works from a GitHub Pages sub-folder.
import { copyFileSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";

const dir = "dist/client";
const html = readFileSync(`${dir}/_shell.html`, "utf8").replaceAll('"/./', '"./');
writeFileSync(`${dir}/index.html`, html);
writeFileSync(`${dir}/404.html`, html);
writeFileSync(`${dir}/.nojekyll`, "");
if (existsSync(`${dir}/_headers`)) rmSync(`${dir}/_headers`);
console.log("GitHub Pages build ready in dist/client");
