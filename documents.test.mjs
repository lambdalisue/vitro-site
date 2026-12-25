import assert from "node:assert/strict";
import { test } from "node:test";
import { compose } from "./documents.mjs";

const pages = [
  { slug: "start", description: "Start.", from: ["README.md#Try it"] },
  { slug: "testing", description: "Test.", from: ["README.md#Testing", "docs/spec/file.md"] },
  { slug: "guests", description: 'Say "hi".', from: ["docs/guests.md"] },
];

const sources = (over = {}) => ({
  "README.md": "# Vitro\n\nIntro.\n\n## Try it\n\nGo.\n\n### A guest\n\nBoot.\n\n## Testing\n\nRun it.\n",
  "docs/guests.md": "# Guests\n\nWhat each needs.\n\n## Linux\n\nNothing.\n",
  "docs/spec/file.md": "# The project file\n\nIn full.\n\n## Format\n\nTOML.\n",
  "examples/run.sh": "",
  ...over,
});

const page = (slug, over) => {
  const files = sources(over);
  return compose(pages, (path) => files[path]).find((p) => p.slug === slug).text;
};

test("a whole document becomes a page titled by its first heading", () => {
  assert.equal(
    page("guests"),
    `---
title: "Guests"
description: "Say \\"hi\\"."
editUrl: "https://github.com/lambdalisue/vitro/edit/main/docs/guests.md"
---

What each needs.

## Linux

Nothing.
`,
  );
});

test("a section of a document becomes a page, with its headings one level up", () => {
  const text = page("start");
  assert.match(text, /^title: "Try it"$/m);
  assert.match(text, /\nGo\.\n\n## A guest\n\nBoot\.\n$/);
  assert.doesNotMatch(text, /Intro|Run it/);
});

test("a second source follows the first under a heading of its own", () => {
  assert.match(
    page("testing"),
    /\nRun it\.\n\n## The project file\n\nIn full\.\n\n### Format\n\nTOML\.\n$/,
  );
});

test("a hash inside a code block is not a heading", () => {
  const code = "```toml\n# Title\n## Testing\n```";
  const text = page("start", {
    "README.md": `# Vitro\n\n## Try it\n\n${code}\n\n## Testing\n\nRun it.\n`,
  });
  assert.ok(text.endsWith(`\n${code}\n`));
});

const linked = (link) =>
  page("guests", { "docs/guests.md": `# Guests\n\n${link}\n` }).split("---\n\n")[1].trim();

test("a link to a document leads to its page", () => {
  assert.equal(linked("[set it up](../README.md#try-it)"), "[set it up](/docs/start/)");
  assert.equal(linked("[Linux](guests.md#linux)"), "[Linux](/docs/guests/#linux)");
  assert.equal(linked("[file](spec/file.md)"), "[file](/docs/testing/#the-project-file)");
});

test("a link that shows a document's path shows the page's title instead", () => {
  assert.equal(linked("[docs/guests.md](guests.md)"), "[Guests](/docs/guests/)");
});

test("a link to any other file leads to the repository", () => {
  assert.equal(
    linked("[a script](../examples/run.sh)"),
    "[a script](https://github.com/lambdalisue/vitro/blob/main/examples/run.sh)",
  );
});

test("links elsewhere and links in code are left alone", () => {
  for (const link of ["[x](https://example.com/a.md)", "[x](#linux)", "`[x](guests.md)`"])
    assert.equal(linked(link), link);
});

test("a source that is missing stops the build", () => {
  assert.throws(() => linked("[gone](gone.md)"), /docs\/guests\.md.*docs\/gone\.md/);
  assert.throws(() => page("start", { "README.md": "# Vitro\n" }), /README\.md.*Try it/);
  assert.throws(() => page("start", { "docs/guests.md": undefined }), /docs\/guests\.md/);
});
