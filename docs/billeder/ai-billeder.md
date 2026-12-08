# AI-billeder på stevenwensley.com

Steven valgte 7/12 2026 fotorealistiske AI-billeder til sitet (forbillede: skiftr.com), Samme dag besluttede Steven, at billederne mærkes som hos skiftr: én linje i foden på alle sider («Nogle billeder på sitet er lavet med AI.»), ingen mærketekst ved det enkelte billede (CLAUDE.md §5). Steven vises aldrig i et AI-billede, kun på rigtige fotos.

## Sådan laves et nyt

1. Brug stilen herunder ordret og læg motivet foran.
2. Lav billedet i 16:9 i 2K (Cloudinary generate-image, FLUX 2 Pro, `target: temporary`).
3. Se det i fuld størrelse. Kassér det, hvis det har læsbar tekst eller volapyk, logoer, ekstra fingre, eller et ansigt, der kan ligne en rigtig person.
4. Gem det som `src/assets/img/ai/<navn>-1600.webp` og `-800.webp` (WebP, kvalitet 76).
5. En artikel får det med `billede.navn` og `billede.alt` i front matter. Andre sider bruger en `figure.ill`. En `figcaption` må gerne sige noget om billedet, men ikke at det er lavet med AI; det siger foden.
6. Skriv prompten i tabellen herunder.

## Stilen

> Editorial documentary photograph, Nordic winter daylight, muted palette of warm paper white, deep ink blue-black and aged bronze, shallow depth of field, calm and serious mood, 35mm film grain. No readable text, no letters, no numbers, no logos. Any people only seen from behind or out of focus and unrecognizable.

## Billederne og deres motiv

| Fil | Side | Motiv i prompten (stilen står efter) |
|---|---|---|
| pennen | forsiden | A black fountain pen with a bronze nib resting on a cream paper contract with two signature lines, the left signed, the right empty. No hand. |
| salen | /oplaeg/ | View from just behind a wooden lectern with a slim microphone, looking out over a half-full Scandinavian lecture hall; one person raises a hand. |
| ai-arbejder-mens-vi-sover | artikel | An empty Scandinavian open-plan office late at night, one monitor glowing at an empty desk, city lights outside. |
| ai-skal-have-et-mandat | artikel | A heavy old brass desk stamp next to a closed ink pad and a blank sheet on a dark oak desk. |
| boblen-kan-briste | artikel | A vast windowless data center under construction in flat Danish farmland at winter dusk, cranes, a muddy field. |
| gevinsten-der-blev-hentet-hjem | artikel | An antique brass balance scale with two empty pans on an oak table in a municipal meeting room. |
| groen-paa-ingenting | artikel | A dark server room where every status light on a long wall of racks glows green. |
| hvad-skete-der-med-de-offentlige-ai-projekter | artikel | A small white service robot, switched off, forgotten in a municipal storage room, partly covered by a dust cloth. |
| hvem-ejer-den-tid-ai-frigoer | artikel | A plain wall clock without numerals above an empty desk, a jacket on the chair, long afternoon window shadows. |
| hvem-har-givet-maskinen-lov | artikel | An old brass key on a stack of case folders tied with string, next to a laptop with an unreadable screen. |
| jeg-byggede-en-softwarefabrik-alene | artikel | A lone desk in a small Danish home office at dawn, three monitors with blurred colour blocks, an empty chair. |
| verdens-dyreste-intelligens | artikel | A very long data center aisle between black server racks, one small person far away seen from behind. |
| hvem-handlede | artikel (8/12, varm tone efter Stevens ønske 8/12; egen stil, ikke stilen ovenfor) | Close-up of a completely blank cream paper card on a worn oak desk; two hand-drawn rectangles side by side, both signed with the exact same loose dark-ink signature scribble; a black fountain pen with a bronze nib; faint coffee ring, warm yellow desk lamp light in the evening, 35mm film grain, warm and human; no printed text. FLUX 2 Pro, seed 4964. |
| budgettet | analysen /analyser/gevinsten-staar-i-budgettet/ | A thick closed dark-blue municipal budget binder with a blank spine lying on a long oak council table, a sharpened pencil and a pair of reading glasses resting on top, a brass desk lamp switched on; empty chairs around the table. (+ «no printed pages visible») |
| brevet | /brev/2026-12/ | A plain cream envelope sealed with a bronze wax seal lying on a dark oak desk beside a cup of black coffee, early December morning light through a frosted window, nothing else on the desk. (+ «no newspaper, no emblem on the seal») |
| projektvaeggen | /programledelse/ | A project room wall covered in neat columns of blank cream index cards pinned with bronze pins, a few cards connected by thin dark threads, a wool coat hanging on a chair in front, a large window with a grey Copenhagen winter sky. |
| to-kopper | /saadan-kan-jeg-hjaelpe/ | Two cups of coffee and two closed notebooks with pens on a small round oak table in a quiet Nordic meeting room, two empty chairs facing each other, a window with soft winter light, a coat over one chair. |
| spoergsmaalene | /spoergsmaal/ | A small stack of blank cream question cards on a dark oak table, the top card turned over, a fountain pen with a bronze nib beside it, a dimly lit board room behind with a long table and empty chairs out of focus. |

8/12 2026 kasserede jeg to første udgaver: budgetbindet stod åbent med volapyk på siderne, og brevet havde en avis med volapyk-overskrift.
