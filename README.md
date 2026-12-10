# Gladson Paul E, portfolio

The page is built from content files and a template. Do not edit `index.html` by hand: it is rebuilt.

## Change the content
Edit the files in `data/`, then run `node build.js` (needs Node.js, nothing else to install).

| File | What is in it |
| --- | --- |
| `data/site.json` | Page title, descriptions, nav links, hero text, About text, footer and email |
| `data/education.json` | The three education banners |
| `data/work.json` | Featured work |
| `data/journey.json` | The Journey timeline (year and month drive the odometer) |
| `data/awards.json` | Award photos, rows and the press clippings |
| `data/projects.json` | More projects |
| `data/publications.json` | Patent and paper |
| `data/skills.json` | Skill groups |

New photos go in `img/` (webp). Reference them by path, for example `img/awards-new.webp`.

## Change the layout or design
- Page structure: `src/template.html` and the render functions in `build.js`
- Styling: `css/style.css`
- Behaviour: `js/main.js` (animation, theme, viewer) and `js/places.js` (map)
- Map cities are in `js/geo.js` (generated data)

## Publish
Upload the whole folder to the host. After you set the real address, change `og:image` and `twitter:image` in `src/template.html` to the full address, for example `https://yourname.engineer/og.png`, and rebuild.
