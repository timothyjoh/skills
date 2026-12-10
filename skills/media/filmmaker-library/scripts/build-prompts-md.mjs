#!/usr/bin/env node
// Builds prompts.md from prompts.json in a library pack folder.
// Usage: node build-prompts-md.mjs <pack-folder>
// prompts.json is the source of truth; never edit prompts.md by hand.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: build-prompts-md.mjs <pack-folder>");
  process.exit(2);
}
const pack = JSON.parse(readFileSync(join(dir, "prompts.json"), "utf8"));
const s = pack.source;
const out = [
  `# ${s.title}`,
  "",
  "<!-- Generated from prompts.json by ../scripts/build-prompts-md.mjs. Edit prompts.json, then rebuild. -->",
  "",
  `- Source: [${s.url}](${s.url}), by ${s.author} ([${s.author_url}](${s.author_url}))`,
  `- Video: [${s.video.title}](${s.video.url}) (${s.video.duration}, ${s.video.uploaded})`,
  `- Terms: ${s.licence_note}`,
  `- Fetched: ${s.fetched}; prompts are verbatim (checked by SHA-256 against the live page)`,
  `- Prompts: ${pack.prompts.length}. Fields per prompt: \`stage\` (where it sits in the process, see process.md) and \`kind\` (\`template\` = reusable as is with slots, \`example\` = filled in for this film)`,
  "",
];
for (const part of pack.parts) {
  out.push(`## ${part.title}`, "", part.intro, "");
  for (const p of pack.prompts.filter((x) => x.part === part.id)) {
    out.push(`### ${p.title}`, "");
    const meta = [`id \`${p.id}\``, `stage \`${p.stage}\``, `kind \`${p.kind}\``];
    if (p.model) meta.push(`${p.model}, ${p.aspect}, ${p.seconds} s${p.audio ? ", audio on" : ""}`);
    out.push(meta.join(" · "), "");
    if (p.note) out.push(`> ${p.note}`, "");
    if (p.inputs) out.push(`Inputs: ${p.inputs.join("; ")}.`, "");
    out.push("```text", p.prompt, "```", "");
  }
}
writeFileSync(join(dir, "prompts.md"), out.join("\n"));
console.log(`wrote ${join(dir, "prompts.md")} (${pack.prompts.length} prompts)`);
