# readme-chibi

Customizable, CSS-animated SVG chibi characters sitting on a ledge and swinging their legs for your GitHub profile `README.md`.

- **100% GitHub README Compatible**: Pure inline CSS `@keyframes` + base64-inlined transparent PNG layers inside `<svg>` — zero `<script>`, zero external fonts, and zero external image requests.
- **4 Signature Characters**: `coder`, `gamer`, `cozy`, and `mascot`, each with tuned leg-swing animations (and wagging tail on `mascot`).
- **Auto-Theme Ready**: Supports `dark`, `light`, and `transparent` backgrounds, plus `<picture>` `prefers-color-scheme` snippets.
- **Lightweight**: Each generated SVG is ~63–84 KB and cached with `Cache-Control: public, max-age=86400, s-maxage=86400`.

---

## Showcase

Once deployed to Vercel (e.g. `https://readme-chibi.vercel.app`), you can embed any character directly in your GitHub profile `README.md`:

| Coder | Gamer | Cozy | Mascot |
| :---: | :---: | :---: | :---: |
| `char=coder` | `char=gamer` | `char=cozy` | `char=mascot` |
| Hoodie, cat-ear headset & coffee | Snapback, handheld & kick | Knit sweater, glasses & tea | Cat hoodie, boba & wagging tail |

---

## Usage Examples

### Markdown

```markdown
![Coder Chibi](https://your-domain.vercel.app/api/chibi?char=coder&theme=dark&text=coffee+%26+code)
```

### HTML

```html
<img
  src="https://your-domain.vercel.app/api/chibi?char=mascot&ledge=shelf&text=purr-fect+code"
  width="240"
  height="240"
  alt="Mascot Chibi"
/>
```

### Auto-Theme HTML (Adapts to Visitor's GitHub Dark/Light Mode)

```html
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://your-domain.vercel.app/api/chibi?char=coder&theme=dark&text=coffee+%26+code"
  />
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://your-domain.vercel.app/api/chibi?char=coder&theme=light&text=coffee+%26+code"
  />
  <img
    src="https://your-domain.vercel.app/api/chibi?char=coder&theme=dark&text=coffee+%26+code"
    width="240"
    height="240"
    alt="Coder Chibi"
  />
</picture>
```

---

## API Reference (`GET /api/chibi`)

| Parameter | Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `char` | `coder` \| `gamer` \| `cozy` \| `mascot` | `coder` | Selects the chibi character |
| `theme` | `dark` \| `light` \| `transparent` | `dark` | Background & outline/bubble palette (`#0d1117`, `#ffffff`, or transparent) |
| `speed` | `slow` \| `normal` \| `fast` \| `still` | `normal` | Leg-swing animation speed (`2.6s`, `1.8s`, `1.0s`, or `0s`) |
| `ledge` | `line` \| `shelf` \| `none` | `line` | Sitting ledge style anchored at `y=168` (`none` pairs cleanly with Markdown `---`) |
| `vibe` | `original` \| `pastel` \| `warm` \| `cool` \| `cyber` \| `mono` | `original` | CSS color filter preset applied to the character |
| `size` | `sm` \| `md` \| `lg` | `md` | Output SVG dimensions (`180×180`, `240×240`, `300×300`) |
| `text` | Optional string (max 24 chars) | `""` | XML-escaped speech bubble above the character |

---

## Local Development

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm run dev
```

- **Playground**: `http://localhost:3000`
- **Visual QA Sheet**: `http://localhost:3000/test`
- **SVG Endpoint**: `http://localhost:3000/api/chibi?char=coder`

### Re-extracting Character Assets

If you update `assets/chibis.webp` (or `assets/myimage.*`), regenerate the compressed PNG layers under `src/assets/`:

```bash
node scripts/prepare-coder.mjs
node scripts/prepare-characters.mjs
```

---

## Deploy to Vercel

Push this repository to GitHub and import it in Vercel — `next.config.ts` already configures `outputFileTracingIncludes` for `/api/chibi` so `src/assets/**/*` is bundled automatically.
