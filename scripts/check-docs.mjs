import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const required = ["AGENTS.md", "README.md"];
const documentationDirectories = ["docs/architecture", "docs/contracts", "docs/domain", "docs/operations"];

for (const file of required) {
  await readFile(file, "utf8");
}

for (const directory of documentationDirectories) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const file = join(directory, entry.name);
    const contents = await readFile(file, "utf8");
    if (!contents.startsWith("---\n") || !contents.includes("status:") || !contents.includes("owner:") || !contents.includes("last_verified:")) {
      throw new Error(`Documentation frontmatter is incomplete: ${file}`);
    }
  }
}

console.log("Documentation frontmatter is valid.");
