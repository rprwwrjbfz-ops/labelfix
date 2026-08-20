import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";

test("creates a complete static Cloudflare Pages build", async () => {
  const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
  assert.match(html, /<title>LabelFix/);
  assert.match(html, /<div id="root"><\/div>/);
  assert.match(html, /assets\/[^"']+\.js/);
  assert.doesNotMatch(html, /_next|vinext|codex-preview/);

  await access(new URL("../dist/pdf.worker.min.mjs", import.meta.url));
  await access(new URL("../dist/og.png", import.meta.url));
  const worker = await stat(new URL("../dist/pdf.worker.min.mjs", import.meta.url));
  assert.ok(worker.size > 100_000);
});
