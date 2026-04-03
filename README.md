<div align="center">
  <img src="./fe/public/icon.png" width="80" height="80" alt="devusagi logo" />
  <h1>dev/usagi</h1>
  <p><strong>Your developer identity, in one link.</strong></p>
  <p>Open source developer profile builder — configure everything with JSON.</p>

  <p>
    <img src="https://img.shields.io/badge/Bun-1.3+-black?logo=bun&logoColor=white" alt="Bun" />
    <img src="https://img.shields.io/badge/Astro-SSR-orange?logo=astro&logoColor=white" alt="Astro" />
    <img src="https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/license-MIT-00ff80" alt="MIT License" />
    <a href="https://github.com/GamanJS/gaman"><img src="https://img.shields.io/badge/powered%20by-GamanJS-00ff80?logoColor=white" alt="Powered by GamanJS" /></a>
  </p>
</div>

---

## What is devusagi?

**devusagi** lets you build a beautiful, minimal developer profile page — powered by a single JSON config. No drag-and-drop builders. No bloated dashboards. Just edit JSON and your page updates live.

Think of it like a Linktree, but for developers who prefer config over clicks.

```json
{
  "ui_mode": "stack",
  "layout": [
    { "id": "1", "type": "profile_header", "cols": 4, "data": { "name": "angga", "bio": "building stuff" } },
    { "id": "2", "type": "github_stats",   "cols": 2, "data": {} },
    { "id": "3", "type": "wakatime",       "cols": 2, "data": {} },
    { "id": "4", "type": "github_pinned",  "cols": 4, "data": {} }
  ]
}
```

---

## Features

- **JSON-first** — your entire profile layout is one JSON object
- **Live preview** — edit JSON, see changes instantly in the dashboard
- **Monaco Editor** — full autocomplete + validation for your config
- **Block system** — mix and match profile sections (stats, pinned repos, links, WakaTime, Spotify, etc.)
- **Tab mode** — organize blocks into named tabs with icons
- **GitHub OAuth** — sign in with GitHub, stats and pinned repos pulled automatically
- **WakaTime integration** — show your coding hours and top languages
- **Blog integration** — pull posts from Dev.to or Hashnode
- **Open source** — self-host it, fork it, make it yours

---

## Blocks

| Block | Description |
|-------|-------------|
| `profile_header` | Avatar, name, bio, tags |
| `github_stats` | Stars, repos, followers |
| `github_contribs` | Contribution graph (last year) |
| `github_pinned` | Pinned repositories grid |
| `wakatime` | Coding hours & top languages |
| `tech_stack` | Your tools & technologies |
| `link` | Any URL with title & icon |
| `blog` | Posts from Dev.to or Hashnode |
| `spotify` | Embed a song or podcast |
| `text` | Custom text or heading |
| `image_block` | Image with optional caption |

---

## Stack

- **Backend** — [Bun](https://bun.sh) + [GamanJS](https://github.com/GamanJS/gaman), Drizzle ORM, PostgreSQL
- **Frontend** — [Astro](https://astro.build) SSR + React + Tailwind CSS v4
- **Editor** — Monaco Editor
- **Auth** — GitHub OAuth

---

## License

[MIT + Commons Clause](./LICENSE) — bebas clone, fork, self-host. Tidak boleh dijual atau dimonetisasi sebagai produk/service komersial tanpa izin.

---

<div align="center">
  <sub>built with ⚡ and too much coffee</sub>
</div>
