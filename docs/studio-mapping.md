# Rhea Studio Topic and Option Mapping

Verified against `data/website.json`.

| Studio Rule (Spec 1) | `data/website.json` Topic ID | Topic Title | Option Mapping |
| --- | --- | --- | --- |
| Visual style (5.4) | `visual_style` | Visual style | `A`: Clean and minimal (plenty of whitespace, crisp typography) -> Clean and minimal<br>`B`: Bold and expressive (strong colours, custom graphics, motion) -> Bold and expressive<br>Unanswered / custom -> Clean and minimal + note `"Style not decided: neutral starting point."` |
| Number of pages (7.3) | `pages` | Number of pages | `A`: One scrolling page -> 1 page<br>`B`: Five pages -> 5 pages<br>`C`: Eight or more pages with sub-pages -> 8 pages<br>Unanswered -> 1 page (`Home`) |
| Navigation (7.5) | `menu` | Navigation menu | `A`: Simple navigation -> `navStyle: 'links'`<br>`B`: Navigation with a dropdown -> `navStyle: 'dropdown'`<br>`C`: Mega menu -> `navStyle: 'dropdown'` + note `"Mega menu is shown as a dropdown in this reference."`<br>Unanswered -> `navStyle: 'links'` |
| Contact form (7.6) | `contact_form` | Contact form | `A`: Basic contact form -> `contactForm` (`basic`) on last page before footer<br>`B`: Detailed contact form -> `contactForm` (`detailed`, all 6 fields) on last page before footer<br>Unanswered -> Socket accepting `['contactForm']` on last page |
| Blog (7.7) | `blog` | Blog or news section | `A`: No blog -> none<br>`B`: Simple list of posts -> `blogList` (`cards`, `count: 3`) after hero<br>`C`: Categories and search -> `blogList` (`list`, `count: 4`) after hero<br>Unanswered -> Socket accepting `['blogList']` on first page after hero |
| Shop (7.8) | `payments_shop` | Online payments or shop | `A`: No shop -> none<br>`B`: Catalogue without payments -> `shopGrid` (`grid3`, `buttonLabel: 'Request quote'`) after hero (and after blog if present)<br>`C`: Full cart and checkout -> `shopGrid` (`grid3`, `buttonLabel: 'Add to cart'`) after hero (and after blog if present)<br>Unanswered -> Socket accepting `['shopGrid']` on first page |
| Accounts (7.9) | `userAccounts` | User accounts | Added to `data/website.json` per Spec 1 section 7.9.<br>`A`: No, visitors just browse -> none<br>`B`: Yes, visitors create accounts -> `Login` (`loginForm` `card`) and `Register` (`registerForm` `card`) pages (or on last page if 8-page cap would be exceeded)<br>Unanswered -> Socket accepting `['loginForm', 'registerForm']` on last page |
