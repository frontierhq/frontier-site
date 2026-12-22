# Frontier Website

FrontierHQ's marketing website, built with Astro, Tailwind CSS, TypeScript and Netlify.

Content lives in the repository alongside the site code. Repeatable content is stored in Astro content collections under `apps/web/src/content`; bespoke page layout and messaging remains code-owned in `apps/web/src/pages` and `apps/web/src/components`.

## Development

Requirements: Node.js 22.12+ and npm.

```bash
npm install
npm run dev:web
```

The site runs at `http://localhost:4321`.

## Content

```txt
apps/web/src/content/
├── case-studies/   # Structured case studies
├── events/         # Markdown event pages
├── legal/          # Markdown legal documents
├── pages/          # Page-level SEO, hero and section data
├── partners/       # Partner records
└── services/       # Service records
```

Astro validates each collection at build time through `apps/web/src/content.config.ts`. Content changes are reviewed and deployed through the normal Git and Netlify workflow:

```txt
Edit content → commit/PR → Netlify build → static deployment
```

## Add an event

Copy an [existing event](apps/web/src/content/events/beyond-observability-2026.md) into a new Markdown file in `apps/web/src/content/events/`. Use a lowercase filename with hyphens, such as `platform-engineering-workshop.md`. It becomes the event's URL at `/events/platform-engineering-workshop/` and appears on the Events page automatically.

Fill in the title, short description, date and venue or online location. Use quoted dates in `YYYY-MM-DD` format. For a multi-day event, add `endDate`. Add `registrationUrl` if there is a public registration page. Write the agenda, speaker details and any other information below the frontmatter.

Run `npm run dev:web` to preview the event and `npm run content:validate` to check it before opening a pull request. The upcoming and past lists update at each build. Keep the filename stable after publishing so existing links keep working.

## Commands

```bash
npm run dev:web       # Start the site locally
npm run typecheck     # Check Astro and TypeScript types
npm run build:web     # Build the production site
npm run content:validate
npm run lint
npm run format:check
```

Netlify deploys `apps/web` with `npm run build:web` and publishes `apps/web/dist`.
