#!/usr/bin/env node
// Gevinstprøven · bygget (BYG-1507). Kopierer redskabet til en mappe, Cloudflare Pages kan udgive som sit eget projekt.
// Ingen afhængigheder og intet, der hentes: public/ kopieres, og skrifterne og ikonet tages fra sitet, så de ikke ligger
// to gange i repoet. Brug: node apps/gevinstproeven/byg.mjs [udmappe]   (standard: apps/gevinstproeven/dist)
import { cpSync, rmSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const her = dirname(fileURLToPath(import.meta.url));
const rod = resolve(her, "../..");
const ud = resolve(process.argv[2] || join(her, "dist"));

rmSync(ud, { recursive: true, force: true });
mkdirSync(ud, { recursive: true });
cpSync(join(her, "public"), ud, { recursive: true });
mkdirSync(join(ud, "fonts"), { recursive: true });
for (const f of readdirSync(join(rod, "src/assets/fonts"))) cpSync(join(rod, "src/assets/fonts", f), join(ud, "fonts", f));
cpSync(join(rod, "favicon.ico"), join(ud, "favicon.ico"));

// Kontrollér, at det, Pages skal udgive, er der.
const noedvendige = ["index.html", "_headers", "app.css", "favicon.ico", "js/app.mjs", "js/regn.mjs", "fonts/inter-latin-wght-normal.woff2"];
const mangler = noedvendige.filter((f) => !existsSync(join(ud, f)));
if (mangler.length) { console.error(`Mangler i bygget: ${mangler.join(", ")}`); process.exit(1); }
console.log(`Gevinstprøven er bygget til ${ud}`);
