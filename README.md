# Surplus food platform: web front end

HTML, Bootstrap 5.3, CSS and plain JavaScript. No build step. English and Arabic (right to left).

## Run it
In VS Code: File > Open Folder > `surplus-web`, install the recommended **Live Server** extension, then right-click `index.html` > Open with Live Server. The page reloads each time you save. To run a small server: `python3 -m http.server 8000`, then open http://localhost:8000

## Pages
| File | What it is |
|---|---|
| `index.html` | Landing page: interactive shop window, offers, reservation with QR, calculator, evidence, questions, sign-up |
| `dashboard.html` | Shop: listings, pickup code check, weekly surplus and plan, add an offer in 3 steps |
| `partner.html` | Donation partner: accept or refuse, record delivery, post needs |
| `404.html` | Not found page |

## Where to change things
| I want to change | File |
|---|---|
| Name, contact email, team, form address, impact assumptions | `assets/js/config.js` |
| Colours and spacing | top of `assets/css/style.css` |
| Fixed English text | the `.html` file |
| Arabic text, and text created by scripts | `assets/js/i18n.js` |
| Sample shops and offers | `seed()` in `assets/js/store.js` |
| Food drawings | `art()` in `assets/js/ui.js`; shop window in `assets/js/storefront.js` |

A fixed text has `data-t="key"` in the HTML and the same key under `ar` in `i18n.js`.

## Demo script for the 4-minute video
1. Open the home page and the dashboard in two tabs of the **same browser**.
2. Dashboard: Add tonight's surplus. It appears on the home page.
3. Home: reserve it and get a code. Dashboard: enter the code. Enter it again to show it is refused.
4. Dashboard: offer what is left to the partner. Partner page: accept it, then record the delivery.

"Reset demo" restores the sample data. It also restarts by itself after 3 hours.

## Connecting the backend
Pages only call `window.API` in `assets/js/store.js`. Replace each function body with `fetch()` to the endpoint in the comment above it. These rules must be enforced on the server, because browser code can be changed by anyone:
stock reduced atomically, one-time codes, expiry, shop identity, and roles.
Endpoints used here but that the backend also needs: `GET /orders`, `GET /shops/{id}/offers`, `GET /donations`, `GET/POST/DELETE /needs`.

## Team section
Hidden until `team` in `config.js` has entries.

## Before going public
- [ ] Choose the final name ("Zad" is a placeholder) and check it is free to use; update the page titles and `assets/img/share.png`
- [ ] Put the real domain in `og:image` in `index.html`
- [ ] Set `formEndpoint` and add a privacy notice
- [ ] Do not name a donation partner without written agreement
- [ ] Remeasure `kgPerBox`; have a native speaker proofread the Arabic

## Credits
Bootstrap and Bootstrap Icons (MIT), qrcode-generator (MIT), Alexandria and Readex Pro fonts (SIL OFL). Drawings were made for this project.
