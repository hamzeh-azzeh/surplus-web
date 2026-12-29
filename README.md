# Surplus food platform: web front end

HTML, Bootstrap 5.3, CSS and plain JavaScript. No build step. English and Arabic (right to left).

## Run it
In VS Code: File > Open Folder > `surplus-web`, install the recommended **Live Server** extension, then right-click `index.html` > Open with Live Server. The page reloads each time you save. To run a small server: `python3 -m http.server 8000`, then open http://localhost:8000

## Pages
| File | What it is |
|---|---|
| `index.html` | Landing page: interactive shop window, offers, reservation with QR, calculator, evidence, questions, create an account |
| `dashboard.html` | Shop: listings, pickup code check, weekly surplus and plan, add an offer in 3 steps |
| `partner.html` | Donation partner: accept or refuse, record delivery, post needs |
| `account.html` | My account: shelf of rescued boxes, pickup codes, favourite shops, invite link, settings, export and delete |
| `admin.html` | Admin: approve or refuse shops and partners |
| `404.html` | Not found page |

## Where to change things
| I want to change | File |
|---|---|
| Name, contact email, team, impact assumptions | `assets/js/config.js` |
| Colours and spacing | top of `assets/css/style.css` |
| Fixed English text | the `.html` file |
| Arabic text, and text created by scripts | `assets/js/i18n.js` |
| Sample shops and offers | `seed()` in `assets/js/store.js` |
| Register, sign in, roles, sample accounts | `assets/js/auth.js` |
| Sign-in window, account menu, page locks | `assets/js/account-ui.js` |
| Food drawings | `art()` in `assets/js/ui.js`; shop window in `assets/js/storefront.js` |

A fixed text has `data-t="key"` in the HTML and the same key under `ar` in `i18n.js`.

## Accounts
| Type | Can do | Starts |
|---|---|---|
| Buyer | Reserve, donate a box, follow shops, share their shelf | Right away |
| Shop | Dashboard for its own listings and codes | After an admin approves it |
| Donation partner | Accept, refuse and record deliveries | After an admin approves it |
| Admin | Approve or refuse | Cannot be chosen at sign-up |

The sign-in window has a sample account of each type, so visitors and judges can look around without registering.
To lock part of a page, wrap it in `<div data-gate="shop" hidden>` (or `any`, `partner`, `admin`).

**Accounts work only in the browser they were made in.** They are stored there, with the password kept as a salted PBKDF2 hash. That is right for a demo and not for real customers: anyone can change what is in their own browser. Before launch, move `auth.js` to a backend (for example Firebase or Supabase), which also adds password reset and email checks.
Use Live Server, localhost or https. Browsers block password hashing on plain http.

## Demo script for the 4-minute video
1. Open the home page and `dashboard.html` in two tabs of the **same browser**. Leave "Keep me signed in" off, so each tab can hold a different account.
2. Dashboard: open the sample shop and add tonight's surplus. It appears on the home page.
3. Home: press Reserve, create an account, and the code appears. Dashboard: enter the code. Enter it again to show it is refused.
4. My account: the box is now on the shelf. Press "Share my shelf".
5. Dashboard: offer what is left to the partner. Partner page: accept it, then record the delivery.

"Reset demo" restores the sample data. Sample offers also renew after 3 hours; what people added stays.

## Connecting the backend
Pages only call `window.API` in `assets/js/store.js` and `assets/js/auth.js`. Replace each function body with `fetch()` to the endpoint in the comment above it. The server must enforce these rules:
stock reduced atomically, one-time codes, expiry, shop identity, roles, approval, and sign-in limits.

## Team section
Hidden until `team` in `config.js` has entries.

## Before going public
- [ ] Choose the final name ("Zad" is a placeholder) and check it is free to use; update the page titles and `assets/img/share.png`
- [ ] If the address changes, update `og:image` and `og:url` in `index.html`
- [ ] Move accounts to the backend, remove `samples()` and `sampleLogin()`, and add a privacy notice
- [ ] Update the name in `manifest.webmanifest`
- [ ] Do not name a donation partner without written agreement
- [ ] Remeasure `kgPerBox`; have a native speaker proofread the Arabic

## Credits
Bootstrap and Bootstrap Icons (MIT), qrcode-generator (MIT), Alexandria and Readex Pro fonts (SIL OFL). Drawings were made for this project.
