import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Better BibTeX exports retain attachment paths in the file field. Keep
// the private source outside this repository and publish citation metadata only.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targets = [path.join(root, "library.bib"), path.join(root, "refs/library.bib")];

export function stripAttachmentFields(bib) {
  const start = /^[\t ]*file[\t ]*=[\t ]*/gim;
  let output = "", cursor = 0, count = 0;
  for (let m; (m = start.exec(bib));) {
    let i = start.lastIndex;
    const delimiter = bib[i];
    if (delimiter !== "{" && delimiter !== '"') {
      throw new Error("Unsupported attachment-field syntax; refusing to publish.");
    }
    let depth = 1;
    for (i++; i < bib.length && depth; i++) {
      if (bib[i] === "\\") { i++; continue; }
      if (delimiter === "{") {
        if (bib[i] === "{") depth++;
        else if (bib[i] === "}") depth--;
      } else if (bib[i] === '"') depth = 0;
    }
    if (depth) throw new Error("Unterminated attachment field; refusing to publish.");
    const tail = bib.slice(i).match(/^[\t ]*,?[\t ]*(?:\r?\n|$)/);
    if (!tail) throw new Error("Unsupported attachment-field layout; refusing to publish.");
    output += bib.slice(cursor, m.index);
    cursor = i + tail[0].length;
    start.lastIndex = cursor;
    count++;
  }
  return { text: output + bib.slice(cursor), count };
}

function keys(bib) {
  return [...bib.matchAll(/^@[A-Za-z]+\{\s*([^,\s]+)\s*,/gm)].map((m) => m[1]);
}

async function main() {
  const [mode = "--check", source] = process.argv.slice(2);
  if (mode === "--from" && source) {
    const original = await readFile(path.resolve(source), "utf8");
    const { text, count } = stripAttachmentFields(original);
    if (JSON.stringify(keys(original)) !== JSON.stringify(keys(text))) {
      throw new Error("Citation keys changed; refusing to publish.");
    }
    if (stripAttachmentFields(text).count) throw new Error("Attachment fields remain.");
    for (const file of targets) await writeFile(file, text, "utf8");
    console.log(`Prepared two public bibliography copies: ${keys(text).length} entries, ${count} attachment fields removed.`);
  } else if (mode === "--check" && !source) {
    for (const file of targets) {
      const s = await readFile(file, "utf8");
      if (stripAttachmentFields(s).count) throw new Error("Attachment fields found in public bibliography; regenerate from private source.");
    }
    console.log("Public bibliography check passed.");
  } else {
    throw new Error("Usage: node scripts/sanitize-bib.mjs --check | --from /path/to/private-library.bib");
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err.message); process.exitCode = 1; });
}
