// The documentation is README.md and docs/ of lambdalisue/vitro. This turns them
// into the pages Starlight serves, so that no text is kept twice.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repository = "https://github.com/lambdalisue/vitro";

// A source is a file of vitro, or one `##` section of it written `<file>#<heading>`.
export const pages = [
  {
    group: "Start here",
    slug: "introduction",
    description: "What vitro is for, and the golden images and throwaway VMs it works with.",
    from: ["README.md#What it is for", "README.md#The model"],
    title: "Introduction",
  },
  {
    group: "Start here",
    slug: "getting-started",
    description: "Install vitro and QEMU, build a first golden image and start a VM from it.",
    from: ["README.md#Try it"],
    title: "Getting started",
  },
  {
    group: "Start here",
    slug: "guests",
    description: "What Windows, macOS and Linux guests need, and where to get it.",
    from: ["docs/guests.md"],
  },
  {
    group: "Everyday use",
    slug: "commands",
    description: "Every vitro command, and what it does.",
    from: ["README.md#Commands"],
  },
  {
    group: "Everyday use",
    slug: "running-a-command",
    description: "How exec and run carry a command into a guest and its exit code back.",
    from: ["docs/spec/running-a-command.md"],
  },
  {
    group: "Everyday use",
    slug: "naming-a-vm",
    description: "What vitro accepts as the name of a VM, and when it can be left out.",
    from: ["docs/spec/naming-a-vm.md"],
  },
  {
    group: "Everyday use",
    slug: "copying-files",
    description: "Copy files between the host and a VM, and reach a VM from scp, rsync or an editor.",
    from: ["docs/spec/copying-files.md", "README.md#Reaching a guest from other tools"],
  },
  {
    group: "Everyday use",
    slug: "testing-a-project",
    description: "Say once in vitro.toml how a project is tested, and run it on every guest.",
    from: ["README.md#Testing a project", "docs/spec/project-file.md"],
  },
  {
    group: "Everyday use",
    slug: "claude-code",
    description: "The plugin that teaches Claude Code to use vitro.",
    from: ["README.md#Driving it from Claude Code"],
  },
  {
    group: "Reference",
    slug: "configuration",
    description: "Every setting in config.toml, and what it changes.",
    from: ["docs/configuration.md"],
  },
  {
    group: "Reference",
    slug: "troubleshooting",
    description: "Failures that are not failures, and what to do about the ones that are.",
    from: ["docs/troubleshooting.md"],
  },
  {
    group: "Behind it",
    slug: "concept",
    description: "What vitro is for and the ideas every design decision rests on.",
    from: ["docs/concept.md"],
  },
  {
    group: "Behind it",
    slug: "how-it-works",
    description: "How a build and a run work, and what was learned by watching them fail.",
    from: ["docs/internals.md"],
  },
  {
    group: "Behind it",
    slug: "what-has-been-run",
    description: "Which hosts and guests vitro has been exercised on, and which it has not.",
    from: ["README.md#What has actually been run"],
  },
];

const anchor = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/** Every line, and whether it belongs to a code block. */
const scan = (text) => {
  let fence = null;
  return text.split("\n").map((line) => {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (!fence) {
      fence = mark ?? null;
      return { line, code: Boolean(mark) };
    }
    if (mark?.startsWith(fence)) fence = null;
    return { line, code: true };
  });
};

/** `text` with `change` applied to every line outside code blocks. */
const prose = (text, change) =>
  scan(text)
    .map(({ line, code }) => (code ? line : change(line)))
    .join("\n");

const shift = (text, by) =>
  prose(text, (line) => line.replace(/^#+(?= )/, (marks) => "#".repeat(marks.length + by)));

/** A source's title and its text, whose own headings start at `##`. */
const parse = (source, read) => {
  const [file, section] = source.split("#");
  const whole = read(file);
  if (whole === undefined) throw new Error(`${file} does not exist`);

  let title;
  let inside = false;
  const kept = [];
  for (const { line, code } of scan(whole)) {
    const [, marks, heading] = (!code && /^(#{1,2}) (.*)$/.exec(line)) || [];
    if (marks === (section ? "##" : "#") && heading === (section ?? heading)) {
      title = heading;
      inside = true;
    } else {
      if (section && marks) inside = false;
      if (inside) kept.push(line);
    }
  }
  if (title === undefined) throw new Error(`${file} has no heading for ${source}`);
  const body = kept.join("\n").trim();
  return { file, title, body: section ? shift(body, -1) : body };
};

/** The text of every page, given what reads a file of the repository. */
export const compose = (pages, read) => {
  const composed = pages.map((page) => {
    const parts = page.from.map((source) => parse(source, read));
    return { ...page, parts, title: page.title ?? parts[0].title };
  });

  // Where each source went, by the address a link in the repository gives it.
  const addresses = new Map();
  for (const { slug, title, from, parts } of composed)
    parts.forEach((part, i) => {
      const [file, section] = from[i].split("#");
      addresses.set(section ? `${file}#${anchor(section)}` : file, {
        title: i ? part.title : title,
        page: `/docs/${slug}/`,
        fragment: i ? `#${anchor(part.title)}` : "",
      });
    });

  const link = (file, text, href) => {
    if (/^([a-z]+:|#|\/)/i.test(href)) return `[${text}](${href})`;
    const [path, fragment] = href.split("#");
    const target = posix.join(posix.dirname(file), path);
    const own = addresses.get(target);
    const found = addresses.get(`${target}#${fragment}`) ?? own;
    if (!found) {
      if (read(target) === undefined) throw new Error(`${file} links to ${target}, which does not exist`);
      return `[${text}](${repository}/blob/main/${target}${fragment ? `#${fragment}` : ""})`;
    }
    const label = text.endsWith(".md") ? found.title : text;
    return `[${label}](${found.page}${found === own && fragment ? `#${fragment}` : found.fragment})`;
  };

  const relink = ({ file, body }) =>
    // Code spans come first, so that a link inside one is left as it is.
    prose(body, (line) =>
      line.replace(/(`+).*?\1(?!`)|\[([^\]]*)\]\(([^)\s]+)\)/g, (whole, code, text, href) =>
        code ? whole : link(file, text, href),
      ),
    );

  return composed.map(({ slug, title, description, parts }) => {
    const [first, ...rest] = parts;
    const body = [
      relink(first),
      ...rest.map((part) => `## ${part.title}\n\n${shift(relink(part), 1)}`),
    ].join("\n\n");
    const front = { title, description, editUrl: `${repository}/edit/main/${first.file}` };
    const matter = Object.entries(front).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
    return { slug, text: `---\n${matter.join("\n")}\n---\n\n${body}\n` };
  });
};

/** Starlight's sidebar for these pages, in their order. */
export const sidebar = () => {
  const groups = new Map();
  for (const { group, slug } of pages)
    groups.set(group, [...(groups.get(group) ?? []), { slug: `docs/${slug}` }]);
  return [...groups].map(([label, items]) => ({ label, items }));
};

const site = dirname(fileURLToPath(import.meta.url));

/**
 * Writes the pages where Starlight looks for them. They come from the checkout of
 * vitro beside this one, or from the one VITRO_SOURCE names.
 */
export const documents = () => {
  const root = resolve(site, process.env.VITRO_SOURCE ?? "../vitro");
  const folder = join(site, "src/content/docs/docs");
  const read = (path) => {
    const file = join(root, path);
    return existsSync(file) ? readFileSync(file, "utf8") : undefined;
  };
  const write = () => {
    mkdirSync(folder, { recursive: true });
    for (const { slug, text } of compose(pages, read)) writeFileSync(join(folder, `${slug}.md`), text);
  };

  return {
    name: "vitro-documents",
    hooks: {
      "astro:config:setup": () => {
        rmSync(folder, { recursive: true, force: true });
        write();
      },
      "astro:server:setup": ({ server, logger }) => {
        const files = new Set(pages.flatMap(({ from }) => from.map((source) => join(root, source.split("#")[0]))));
        server.watcher.add([...files]);
        server.watcher.on("change", (file) => {
          if (!files.has(file)) return;
          try {
            write();
          } catch (error) {
            logger.error(error.message);
          }
        });
      },
    },
  };
};
