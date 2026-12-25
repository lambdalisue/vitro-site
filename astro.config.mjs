// @ts-check
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { documents, sidebar } from "./documents.mjs";

const site = "https://vitro.lambdalisue.com";

export default defineConfig({
  site,
  // The default joins a word and a link that stand on two lines.
  compressHTML: true,
  redirects: { "/docs": "/docs/introduction/" },
  integrations: [
    documents(),
    starlight({
      title: "vitro",
      description: "Disposable development VMs driven from a CLI.",
      logo: {
        light: "./src/assets/logo-light.svg",
        dark: "./src/assets/logo-dark.svg",
        replacesTitle: true,
      },
      favicon: "/favicon.svg",
      head: [
        { tag: "link", attrs: { rel: "apple-touch-icon", href: "/apple-touch-icon.png" } },
        { tag: "meta", attrs: { property: "og:image", content: `${site}/social.png` } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/lambdalisue/vitro" }],
      components: { Head: "./src/components/Head.astro" },
      expressiveCode: { defaultProps: { frame: "none" } },
      customCss: ["./src/styles/base.css", "./src/styles/starlight.css"],
      sidebar: [...sidebar(), { label: "This website", items: [{ slug: "privacy" }] }],
    }),
  ],
});
