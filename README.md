<div align="center">

<img src="https://drive.google.com/thumbnail?id=12VAuqDh5TvAk7vhlrkdd1vTVl2ojpwAh&sz=w120" width="90" style="border-radius:50%" />

# 🌸 Sakura Slice Café
### *A hypothetical café, imagined with love*

[![Made with](https://img.shields.io/badge/Made%20with-HTML%20%2F%20CSS%20%2F%20JS-f2a7bb?style=flat-square&logo=html5&logoColor=white)](https://github.com)
[![Status](https://img.shields.io/badge/Status-Dream%20Café-d4678a?style=flat-square)](https://github.com)
[![Location](https://img.shields.io/badge/Imagined%20in-Cairo%2C%20Egypt-7aab7a?style=flat-square)](https://github.com)
[![Instagram](https://img.shields.io/badge/@sakuraslicecafe-Instagram-f2a7bb?style=flat-square&logo=instagram&logoColor=white)](https://www.instagram.com/sakuraslicecafe/)

---

*Where every cup holds a little story.*

</div>

---

## 🍵 What is this?

Sakura Slice Café is a **hypothetical café concept** — not a real place you can walk into, but a feeling. A dream built from a love of Japanese aesthetics, slow mornings, matcha, and the belief that the right space can change how you feel about your entire day.

This is the **introduction landing page** for the concept — a single HTML file that brings the café to life visually, tells its story, introduces its imagined team, and connects people to a daily email system.

> *"This is for every soul that needed a place to land."*

---

## 🗂️ File Structure

```
SakuraSliceCafe/
│
├── public/
│   ├── index.html          ← The website (single file, now reads content from the database)
│   ├── cafe.html           ← The 3D virtual café — /cafe
│   ├── cafe/               ← The café's modules
│   │   ├── app.js          ←   accounts, walking, sitting, notes, ordering, chat, live presence
│   │   ├── world.js        ←   the room, furniture, the team, Cairo outside, time-of-day light
│   │   ├── avatar.js       ←   smooth rounded characters (people, fox, rabbit, cat, owl)
│   │   ├── notes.js        ←   notes & pins drawn on high-res paper
│   │   └── audio.js        ←   the generated soundscape (music, rain, fire, café hum…)
│   │   (world.js also builds the upstairs loft and the street outside)
│   └── admin.html          ← The back office — /admin
├── server/
│   ├── index.js            ← Express server + WebSocket
│   ├── api.js              ← All /api routes
│   ├── realtime.js         ← Live café: who's here, where they stand, broadcasts
│   ├── npc.js              ← The team's AI conversations (Claude API)
│   ├── groups.js           ← Groups and the rooms upstairs
│   ├── auth.js             ← Accounts + sessions
│   ├── db.js               ← Postgres connection + migrations
│   ├── schema.sql          ← Every table
│   └── seed-content.json   ← The site's starting content (written once, then lives in Postgres)
├── railway.json            ← Railway deploy settings (start command + health check)
└── sakura-guestbook.gs     ← Legacy Apps Script guestbook (no longer needed)
```

---

## 🚂 Deploying on Railway (with Postgres)

1. In the Railway project, add a **Postgres** service (if it isn't there yet).
2. On the website service → **Variables**, add:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `ADMIN_EMAIL` = the email you'll register with (this account becomes the owner)
   - `NODE_ENV` = `production`
   - `ANTHROPIC_API_KEY` = a Claude API key from [console.anthropic.com](https://console.anthropic.com) — gives the team their voices (without it they only use a few set lines), and lets Claude check that what people write is kind (below)
   - `ANTHROPIC_WORKSPACE_ID` *(only for organisation-level keys)* = the workspace ID (`wrkspc_…`) from console.anthropic.com → Settings → Workspaces. Not needed if the key was created inside a workspace.
   - `APPS_SCRIPT_URL` *(optional)* = your old email-collector web-app URL, so new signups also land in the Google Sheet the SendGrid sender reads
3. Deploy. On start the server creates every table and seeds the content — safe to run on every deploy, it never overwrites what you've edited.
4. Visit `/cafe`, register with your `ADMIN_EMAIL`, and `/admin` opens up for you.

Local: `cp .env.example .env`, point `DATABASE_URL` at any Postgres, then `npm install && npm start` → http://localhost:3000.

### What's in the database

| Table | What it holds |
|-------|---------------|
| `users` | Accounts, avatar, personal sound mix & preferences |
| `sessions` | Sign-in sessions (only a hash of each token is stored) |
| `cafe_notes` | Every note & pin left in the 3D café — position, colour, text, author |
| `note_hearts` | Who ♥'d which note |
| `chat_messages` | The café's quiet chat |
| `guestbook_notes` | Table Four notes from the website (can be hidden from /admin) |
| `subscribers` | Morning & evening letter signups (CSV export in /admin) |
| `site_content` | **Everything editable**: today's story, letters, moods, hero text, the pastry counter, the drinks menu, the letters archive, this week's pairing, the book, café menu, welcome card, default sound mix, board sign |
| `site_content_history` | Every earlier version of each content row — nothing is ever lost |
| `npc_sessions` / `npc_messages` | Conversations with the team, stored exactly as sent so each one can continue |
| `guest_memories` | What the team remembers about each guest's tastes |
| `groups` / `group_members` | Groups and who's in them (invite codes for private ones) |

Change a `site_content` row (in `/admin`, or directly in Postgres) and the website and café pick it up immediately — no redeploy. People already inside the café see changes live.

---

## 🪑 The 3D Café — `/cafe`

- **Accounts** — join with a name, username, email and password; sign back in any time.
- **Avatar creator** — a person, fox, rabbit, cat or owl; skin/fur, hair style & colour, outfit, accent, and a little extra (glasses, headphones, scarf, beanie, a sakura flower). Saved to your account.
- **Smooth, not pixelated, and lifelike** — real 3D with antialiasing, soft shadows, filmic tone mapping and rounded geometry. Plaster, wood grain and woven fabric have real surface texture (bump-mapped, so the light rakes across them), the palette is soft and muted, and most of the light comes from the room and its lamps rather than a flat fill. On *Sharpest*, ambient occlusion (GTAO) adds the soft shadows where things meet — under tables, in corners, where a cup sits — and the lamps glow a little. A *Picture* setting (Sharpest / Balanced / Gentle on battery) lives in the sound panel.
- **Relaxing sound, generated live** — a slow electric-piano progression with a wandering melody that never loops the same way, soft rain on the glass, a far-off café hum with the odd cup clink, a fireplace that gets louder as you walk closer (3D audio), sparrows by day and crickets by night, and the door's wind chime. Every channel has its own slider; your mix is saved to your account.
- **Notes & pins everyone sees** — 📌 *Leave a note* on the Community Board, any table (including Mariam's corner), or a wall. Sticky notes or pinned cards, six paper colours. They appear for everyone instantly, can be ♥'d, and only their author (or the owner) can take them down.
- **People, live** — see who else is in, walking and sitting; wave, send a little emoji, or chat. Chat shows as soft bubbles over heads.
- **Sit anywhere** — click a chair or an armchair by the fire.
- **Order a drink** — click Hana or the counter; the drink appears in your hand (and others see it). The menu is the `cafe.menu` content row.
- **The team** — Yuto (tortoiseshell glasses, cream apron with a pencil in the pocket), Hana the fox (bushy cream-tipped tail, dark paws, a sage neckerchief), Yuki the rabbit (one floppy ear, a pink ribbon on the other), and Me3temed on his top shelf with his forest-green bowtie and slow, half-shut blink. Click them.
- **Characters with faces** — everyone (team and visitors) is built in soft chibi proportions: a big round head, eyes with catch-lights that blink, brows, a small smile, rosy cheeks, collars, cuffs and mitten hands, proper fringes and hair, aprons with a bib, waist tie and pocket.
- **Desserts** — ☕ *Order* has a **🍡 Desserts** tab with the twelve pastries from the website's counter (`counter.pastries`). Yours comes on a plate in your other hand (others see it); 🍡 *Take a bite* (or **B**) three times and Me3temed has a word to say. Set the plate down next to your cup and both stay on the table. Hana and Yuki can recommend a pastry in conversation, with an *I'll have it* button.
- **Every drink from the letters** — the Drinks tab has shelves: ☕ House (the `cafe.menu` row) and 🌸 Spring, ☀️ Summer, 🍂 Autumn, ❄️ Winter with every drink from the morning letters (`menu.drinks`, the same list as the website). Colours and who makes each one are worked out from the name (`public/cafe/drinks.mjs`, shared with the server so the team can recommend any of them).
- **Eat and drink** — ☕ *Take a sip* (**C**) four times and the cup is empty; 🍡 *Take a bite* (**B**) three times and the plate is. The cup really goes down, and your hand comes up to your mouth. Both work on what's on your table too.
- **Table service** — sitting at a table? Tick 🛎️ *Bring it to my table* on the menu: Hana (drinks) or Yuki (pastries) carries it across the café and sets it down in front of you.
- **The team moves** — Yuto drifts between the tables and stops to say hello; Hana works the counter and pops into the kitchen; Yuki brings bakes out of the kitchen; Me3temed flies down from his shelf to a table now and then. They walk round the furniture (a walking map built from it, `public/cafe/staff.js`) and stop and turn to you when you talk to them.
- **The kitchen** — the back door is now a pair of sage swinging doors with round portholes that open as you walk up. Behind them: a tiled kitchen with a window onto the street, a long counter and sink, a cream oven glowing warm with a pink kettle steaming on the hob, a mint fridge, shelves of jars, copper pans, a prep table with dough, a rolling pin, Hana's recipe book and pastries cooling, and today's bakes chalked on the wall.
- **Numbered tables** — twelve tables, round ones and little square tables for two, each with a number card (Table 4 is Table Four, by the window); hovering a table shows its number. Along both front windows there's a wooden bar with four stools each — *the window bar* and *the street bar* — and the team bring orders there too.
- **Sitting properly** — every seat knows how high its cushion is, so you sit on it, not in it, and a little forward of the backrest.
- **He / She** — choose *She* or *He* in the avatar creator (lashes and a softer waist, or broader shoulders and fuller brows), and *Trousers* or *A skirt*.
- **🧑‍🤝‍🧑 The regulars** — quiet background guests who make the café feel lived in (`public/cafe/regulars.js`). They come in through the front door, order at the counter (Hana turns to them, the machine grinds and steams, the bell rings), carry their drink to a free table or the window bar, and sit with a book, a laptop, the paper or their phone — sipping now and then, turning a page — before they head off. It's busiest at lunch and after work, nearly empty after closing, and there are fewer of them when real people are in. Who comes and when is worked out from the clock, so everyone sees the same regulars at about the same time. They never take a seat a real person wants: they give it up and leave.
- **🔊 Sounds of a real café** — the espresso machine (grinder, pump, steam wand and the knock of the portafilter) when a drink is made, the counter bell when it's ready, cups set down on tables, chairs scraping as people sit and stand, pages turning — each coming from where it happens. The rain is louder by the windows, and the hum of the room grows with the number of people in it.
- **☀️ Light through the day** — the morning sun comes in low and golden through the front windows, climbs high at midday, and goes down amber through the left windows in the late afternoon, laying long patches of light across the floor. After dark the room is lit by its lamps. The sign on the front door turns from *open* to *closed* at 10pm (Cairo time) and back at 10am, the lamps go a little lower after closing, and anyone who comes in late gets a gentle note that the door is never locked for them.
- **🖼️ The photo wall** — five frames on the left wall, between the windows, for real photos of the café. The owner clicks a frame, uploads a photo (cropped to fit) and adds a line under it; everyone sees it straight away (`cafe.photos`). Until then each frame holds a soft sakura print.
- **🍽️ Tables that look used** — when a regular leaves, their empty cup and plate (crumbs and all) stay on the table — now and then a book or the paper too — until Yuto, Hana or Yuki notice, walk over and carry them back to the counter. A table or two hasn't been cleared yet when you walk in, as in any real café; regulars don't sit at a table still waiting to be cleared. While they sit, regulars have a pastry going down bite by bite.
- **🧾 A real menu board** — the big chalkboard above the counter is written out from the menu every day: six *warm* drinks, six *iced* and six bakes *from the oven*, from this season's letters and the house menu, each one *free* (click it to order). By the counter stands an A-frame with *this week's specials* — the week's own picks, or the owner's in `cafe.specials`.
- **☕ The small things** — steam drifts off hot drinks; iced ones come in a clear glass with ice, a straw and condensation beading on the outside. By the front door: a coat rail (with a BookBeans tote), an umbrella stand that fills up on rainy days, and a *please seat yourself — we'll come to you* stand. On the counter: a tip jar *for kindness* and a card reader that says *free*.
- **🗓️ Seasons, Ramadan and events** — spring bunting in sakura pinks, summer bunting and a bowl of lemons, a garland of autumn leaves, and in winter evergreen, a candle on every table and blankets on the armchairs. In Ramadan (found from the Hijri calendar) fanous lanterns hang through the room, crescents and stars run along the front windows, *Ramadan Kareem* hangs in the middle of the café, the board says *for iftar*, and the hours become noon – 2am; *Eid Mubarak* for the two Eids. The owner can choose the season, switch Ramadan on or off and set the hours in `cafe.season`. The easel by the fire says *what's on* — the story evening (Fridays, 8pm) and book club (Tuesdays, 7pm) to start with; the owner adds or removes events right from the easel (weekly or one-off, Cairo time), and when one starts, everyone in the café is told.
- **🧾 Customer moments** — the regulars queue in an orderly line at the till end of the counter, order one at a time, then wait at the other end until Hana calls them by name (*"Iced Lavender Lemonade for Mostafa! 🌸"*). Order at the counter yourself and you wait your turn if there's a line (*"right after Kenji — won't be long!"*), then hear your own name called. Every drink earns a stamp on your **🎟️ stamp card** (in the order menu; one stamp per drink, a few minutes apart, kept with your account in `loyalty_cards`). Ten stamps and Yuto brings you a slice of the sakura cake — to your table if you're sitting, or into your hands — and you start a fresh card.
- **👋 A welcome tour** — on your first visit, Hana shows you round in about half a minute (`public/cafe/tour.js`): the counter and the menu board, the tables, the community board, the story shelf, the fire and the easel, the stairs up. The camera turns to each as she talks; Back, Next or Skip at any time, and it ends with *"Would you like your first drink?"*. It's remembered on your account (`prefs.toured`); **? → Take the tour again** runs it any time.
- **🎲 Games at the tables** — sit at any table and press **🎲 Games** to set out **tawla** (backgammon, the Cairo way: two dice, fifteen checkers, race them home — `tawla.mjs`) or **chess** (rules by [chess.js](https://github.com/jhlywa/chess.js), served from npm like Three.js). Play whoever sits across from you — they get a nudge to join — or **Yuto**, who plays gently (two moves ahead in chess, a sensible greedy player in tawla). The board sits on the table in 3D for everyone to see; click it to watch. The server keeps one game per table and checks it's the right person's turn (`realtime.js`); regulars leave a table with a game on it alone.
- **🔗 Invites, photos and link previews** — 🔗 at the top makes an invite link (*Share…*, *WhatsApp* or *Copy*). Whoever opens it sees *"Mariam saved you a seat"* at the door, and walks straight over to your table when they come in. 📸 takes a photo of the café as it is, with a little caption, to save or share. Both pages carry link previews (Open Graph) — a picture of the café (`public/og/`), and for an invite link, *"Mariam saved you a seat at Sakura Slice Café 🌸"* — filled in by the server with the site's own address.
- **🌸 Kept kind** — everything a guest writes for others to see (the chat, notes on the walls and board, the Table Four guestbook, their name, group names) and everything they say to Hana, Yuki, Yuto or Me3temed is checked before it goes up. A quick word list catches swearing and slurs in English, Arabic and Franco-Arabic (also spelled sneakily: `f*ck`, `b!tch`, `a7a`); then Claude (`claude-haiku-5-5`, set `MODERATION_MODEL` to change it) reads it for what a list can't see — insults without bad words, bullying, mocking, threats, hate, sexual remarks. Being sad, lonely or fed up with the world is always allowed. Anything held back never appears; the writer gets a gentle note (the team answer in character), and it's listed for the owner in `/admin` → *Held back by the kindness check*. If Claude can't be reached the word list still applies; `MODERATION=off` turns the check off.
- **📻 The café radio** — songs the owner uploads, played on one shared schedule: everyone in the café hears the same song at the same second (someone walking in comes in mid-song). It's in the 🎧 player at the top and comes on as you walk in (▶/⏸ just for you, with its own volume). The owner uploads songs right in the player (mp3, m4a, ogg, wav — up to 30 MB each; "Artist - Title.mp3" names are read as artist and title), moves them ↑↓, takes them off ✕, starts the list again **⏮ From the top**, or turns the radio off. Songs are stored in Postgres (`media` table) and served with byte ranges from `/api/media/:id`; the running order and start time are in `cafe.radio`. Use music you have the rights to play — royalty-free lofi from e.g. Pixabay Music works well. While the radio plays, the café's own piano fades out.
- **🎵 Lofi from Spotify** — the player's second tab. The owner pastes a Spotify playlist, album or track link (or `/admin` → `cafe.spotify`) and it changes for everyone; **▶ Play for everyone** / **⏸ Pause for everyone** start or stop it on everyone's screen. Spotify plays full songs only for people signed in to Spotify in that browser (otherwise 30-second previews), and it isn't in sync between people — that's what the radio is for.
- **📚 The story shelf** — click the bookshelf: every morning ☀️ and bedtime 🌙 story from the letters, to read in the café. The owner pastes the Google Sheet the stories live in (shared as *Anyone with the link → Viewer*) in the shelf's 🗝️ box; columns are found by their headings — **Title**, **Story** (or Text/Body/Letter), **Date**, **Type** (morning/bedtime), **Edition**, **Day** — and it reads the sheet again every 6 hours (**↻ Sync now** for straight away). The stories are kept in `stories.library` (editable by hand in `/admin` too); the sheet's link stays private to the owner.
- **🖼️ The book of the week** — a framed cover hanging above the bookshelf. Click it for the title, author and a line about it; the owner changes it there, uploading the cover picture (or pasting a link to one, which is copied into the café). Stored in `cafe.bookOfWeek`.
- **Smooth with a crowd** — every avatar is built at a sensible level of detail and drawn in a few pieces (about 20k triangles and ~30 draw calls each, down from 120k and ~70), only bigger parts cast shadows, and if a device still struggles the picture steps down a notch by itself (unless you picked one in 🔊).
- **Sounds** — the brass bell over the door rings when you come in (and when someone else does); the team speak in soft little voices (Me3temed hoots); a pop when you send a message and a two-note ding when one arrives; a sip and a crunch when you eat and drink.
- **The front door** — a pair of glazed doors in a proper frame that fills the opening, and the café clock above it on Cairo time.
- **Pictures on the menu** — every drink and dessert has a picture: drawn ones (`public/art.js`, shared with the website) until you add a Google Drive picture as `image` on the item in `/admin` (`cafe.menu` or `counter.pastries`).
- **Cairo, right now** — the light, the sky through the back door and windows, the stars, and whether the lamps carry the room all follow Cairo's real clock.

- **Sit and set your drink down** — 🪑 *Sit* (or click a chair or a table) walks you to the closest free seat; 🍵 *Put drink down* leaves your cup on the table where everyone can see it.
- **Talk with the team (AI)** — click Yuto, Hana, Yuki or Me3temed, or press 🗣️ *Talk*, for a real conversation in each one's own voice. Hana knows the menu by heart and will recommend a drink for your mood (it appears as a card with an *Order this* button). Tell them what you like — "I love cardamom", "no caffeine after six" — and all four remember it next time.
- **Upstairs: rooms for groups** — climb the spiral stairs (or press 🪜 *Upstairs*). Start a group (private with an invite code, or open for anyone), and your group gets its own loft: a long shared table, a sofa nook by the big window onto the mosque, floor cushions, skylights, your group's name over its own board. Notes and chat up there are only for the group.
- **The Common room** — through the double doors at the east end of the hallway upstairs: a room for every resident to chill together, with a big sofa, armchairs, beanbags and floor cushions round a coffee table, a bookshelf, a help-yourself tea counter, lamps and fairy lights, and a big TV. Click the TV to watch; the owner clicks it → 🗝️ *What's on* and pastes a YouTube **playlist** (or a single video) link. Everyone in the room watches together: whoever is already watching reports where the playlist is every few seconds (`/api/tv/pos`), and newcomers join at the same video and moment. Stored as `common.tv` in `site_content`.
- **Film night: a video or a playlist** — the screen in your own room takes a YouTube video link *or* a playlist link, and guests stay in step the same way.
- **Covered stairs** — the stairwells up from the hallway (to your room's floor and the roof garden) have walls, a roof and a skylight, so the rain stays outside. On the roof, the stair house has an open arch: you see the stairs going down under its roof.
- **Bedroom partners** — share your room with someone: in your room, 🗝️ Room → 💞 *Bedroom partner*, and ask them by username. They get the invitation straight away (or the next time they come in) and say yes or no. Once you share, they can come and go, decorate, rename and recolour the room and sleep there, and the door says both your names (★ *Your shared room* for you, 💞 *Your shared room* for them). The cat and the guest list stay the owner's. Either of you can stop sharing; the furniture stays in the flat it's in. One partner per room, one shared room each (`home_partners`, `home_partner_invites`; `GET /api/home/partner`, `POST /api/home/partner/invite | accept | decline`, `DELETE /api/home/partner`; edits to a shared flat send its `ownerId`).
- **Every flat has its own door** — each resident's flat has a fixed door upstairs (`home_rooms.door`): Rooms 01–14 along the hallway at the top of the café's stairs, Rooms 15–28 along the **upper hallway** (green runner), up the stairs at its east end — those stairs go on to the roof garden. Plaques show the resident's name; yours has a ★, and the chat tells you which door is yours ("the 2nd door on your right"), the same for everyone who walks along it: yours says *Your room*, open or invited ones show their name, shut ones just their resident's. New residents get the next free door. The owner can move a flat to another door (swapping with whoever's there) from **Flats upstairs — the hallway doors** in `/admin` (or `PUT /api/admin/home/:ownerId/door` with `{ "door": 0–13 }`).
- **A balcony for every flat** — French doors beside the big window in your room open onto a Cairo balcony: patterned cement tiles, a curly wrought-iron railing, a green-and-white striped awning, basil, jasmine and a bougainvillea, two cane chairs and a little table with tea, the washing out on its rack over the street, and the basket on a rope — click it to let it down to the kiosk and see what comes back up. Out there the camera swings round to look back at you from over the street.
- **Koshari Abu Saied** (`public/cafe/koshari.js`) — the koshari shop right across the road from the front door, its shutter rolled up and its sign lit at night. Click it through the front windows to cross over: green-and-white tiles, a steel counter of big pots, the koshari man and his ringing spoon, marble tables with dakka and shatta, ceiling fans and strip lights. Order a small, medium or large bowl at the counter (extra dakka, shatta, extra crispy onions), carry it to a table and eat it with B. From inside you look back at the café across the street.
- **The Nile at the end of the street** (`public/cafe/nile.js`) — the front road runs on east between rows of flats to the corniche: lamps, benches, palms, an iron railing, and the river with feluccas under white sails, a party boat strung with coloured lights after dark, Gezira with Cairo Tower rising from it, a bridge, and the lights of the far bank shimmering on the water.
- **Pyjamas** — in the avatar maker, pick a pair (colour, pattern — stripes, dots, stars, hearts, checks — and a nightcap if you like). You change into them in your room or anyone's, the hallway, the Common room, the Music Room and the Sleepover Room, and everyone up there sees them; downstairs, at the koshari shop, on the roof and in the Prayer Room you're in your day clothes. Stored as `avatar.pj`.
- **Balcony doors that close** — click the French doors to pull them shut (or open them again); shut, you can't walk out until you open them. Remembered for each flat in your browser.
- **The streets of Cairo** (`public/cafe/cairo.js`) — white taxis with their black-checked band, an old black-and-white Fiat taxi, a white microbus, tuk-tuks, a delivery motorbike, the bread man on his bicycle with a tray of aish baladi on his head, and a donkey cart piled with fruit that everyone queues behind (and honks about — you hear it). A foul cart with its copper qidra, a sweet-potato oven cart smoking away, a sugarcane-juice stand, a kiosk hung with snacks, and an ahwa with men over tea, tawla and shisha while the tea boy goes back and forth. Street cats. Black-and-white kerbs, zeena flags and tangled cables across the roads (and lanterns on them in Ramadan), AC units and washing on every building, forests of satellite dishes, rebar on the unfinished top floors, pigeon towers, Arabic shop signs and neon that light up at night, green lights on the minarets — and at each prayer time, the call to prayer is noted in the chat as the minarets light up.
- **Snakes and ladders and Sakura Eights at the tables** — alongside tawla and chess, 🎲 Games now sets out **snakes and ladders** (السلم والثعبان, `public/cafe/snakes.mjs`) on a Cairo board — climb the café stairs, a felucca mast, Cairo Tower; slip into the Nile, get cut off by a tuk-tuk — for 2–4, and **Sakura Eights** (`public/cafe/eights.mjs`), the café's own colour-matching card game (four colours, skip, reverse, draw two, wilds; say "Sakura!" on your last card) for 2–6. Friends at the table sit in before it starts; Yuto, Hana, Yuki and Me3temed fill empty seats, and their turns are played by the browser of whoever set the game out. The board (or the card pile) sits on the table for everyone to see.
- **The Music Room** — through the double doors on the hallway's south wall, at the west end. An upright piano (click it: play the keys on screen or on your keyboard, A S D F… and W E T…), a guitar (eight chords to strum, keys 1–8), a cajón, and a record player that plays the café radio. Everyone in the room hears what you play (realtime `play`, from where the instrument stands). A little stage with a velvet curtain: sit on the stool to take it — the spotlight comes up and what you say shows with a 🎤. Open mic on Thursdays, or whenever the stage is free.
- **The second floor** — up the stairs behind the green door at the west end of the upper hallway: a landing (`public/cafe/landing.js`, room `landing`) with a door to each room everyone shares up here (`LANDING_DOORS`). The rooms are built by their own modules into `world.rooms[name]` (world.js `ROOM_BUILDERS`; app.js `ROOMS` says what the chat tells you as you come in).
- **The Games Room** (`public/cafe/gameroom.js`, room `games`) — a pool table under its long lamp, a ping-pong table, a baby-foot table, three game tables (chess, tawla, snakes and ladders, Sakura Eights — sit and press 🎲 Games, as downstairs) and a board-game shelf. Click a table to play it against the house in a little canvas game (`public/cafe/arcade.js`): keep a ping-pong rally going against Yuto, pot the seven in ten shots, ten shots past the baby-foot keeper. Your best at each goes on the high-score board (`arcade_scores`; `GET /api/arcade/scores`, `POST /api/arcade/score`).
- **The BookBeans Library** (`public/cafe/library.js`, room `library`) — shelves floor to ceiling and a rolling ladder, armchairs round a rug, the BookBeans coffee bar, the **author's shelf** (the owner's novellas face out, each with a *Read on Kindle* link: click it, and as the owner write one per line `Title | Kindle link | a line about it` — site_content `library.books`), and the **writers' nook**: sit at the typewriter or a writing desk, start the study timer, and log your words — today's total and the top writers go on the board (`library_words`, a Cairo day; `GET/POST /api/library/words`).
- **Films on the screens themselves** (`public/cafe/tvscreen.js`) — wherever there's a screen (the Common room TV, the Sleepover Room's, the cinema's, a TV in your flat), the YouTube player is placed in the world with three.js's `CSS3DRenderer`, lined up with the screen on a layer just behind the 3D picture, and the screen itself turns see-through — so you watch the film on the TV, and anyone who walks in front of it hides it. The little player in the corner becomes the title bar; ⛶ brings the film up close (and 📺 puts it back on the TV). The glowier "sharpest" picture rests while a film is on (it can't show through a screen).
- **The Hammam & Spa** (`public/cafe/hammam.js`, room `hammam`) — a domed marble room with star skylights, the warm octagonal slab to lie on, basins with brass taps and copper bowls, a glass steam room (take a steam and the whole screen fogs over for a while), loungers with robes, towels and cucumber water.
- **The Recording Studio** (`public/cafe/studio.js`, room `studio`) — a soundproofed booth with a mic, headphones and an ON AIR light (lit while you record), the desk with its mixing board, a sofa. Record up to 90 seconds in the browser (`MediaRecorder`) — a book chat, a story read aloud — listen back, and put it on the studio shelf, where anyone can play it (media kind `recording`; `POST /api/studio/upload?title=&seconds=` with the raw audio, `GET /api/studio/recordings`, `GET/DELETE /api/studio/recording/:id` — the maker or the owner can take one down).
- **The Japanese Tea Room** (`public/cafe/tearoom.js`, room `tearoom`) — tatami, glowing shoji, the tokonoma with its 一期一会 scroll and a sakura branch, the iron kettle on its brazier, zabuton round a low table. Make matcha in six steps and you're holding the bowl — sip it, or serve it to a guest in the room with 🎁 **Give** (it appears in their hands).
- **The Kids' Playroom** (`public/cafe/playroom.js`, room `playroom`) — a ball pit to jump in, building blocks (the tower grows a block a click and crashes at twelve), a slide, crayons (the easel's painting panel), and the story corner, where Hana reads picture books page by page.
- **The Post Room** (`public/cafe/postoffice.js`, room `post`) — a pigeonhole for each of the 28 flats with its resident's name (a red dot on yours when something's come), a counter and a red postbox, lost & found. Write a letter to a neighbour; it waits in their pigeonhole and they get a note straight away (`letters`; `GET /api/post/holes`, `GET /api/post/mine`, `POST /api/post/letters` — kindness-checked).
- **The felucca** (`public/cafe/felucca.js`, room `felucca`) — the café's own sailing boat on the Nile, boarded from the sign by the café's front door. It ties up at a landing stage on the corniche for 50 seconds, then sails a loop for about three minutes — out into the river, down past Gezira and Cairo Tower, round and home — on a timetable worked out from the clock, so it's in the same place for everyone. While it moves it carries everyone aboard: each frame `move()` says how the boat moved and app.js moves you, the people with you, the camera and the seats along with it. (Its deck sits just above the water — `WATER_Y` — so you ride on the river, not in it.)
- **One list of rooms** — the rooms anyone can be in live in `server/groups.js` (`PUBLIC_ROOMS` / `ROOM_RE`), used by the chat, the live room and saved places alike, so a new room only needs adding there.
- **The Ramadan Tent** (`public/cafe/tent.js`, room `tent`) — on the roof, through the blue door on the west side of the stair house. Khayamiya walls and a peaked roof, fanous lanterns swaying, a crescent and star and a *Ramadan Kareem* banner, a long low sofra laid for iftar (dates, lentil soup, qamar el-din, karkadeh, tamr hindi), a tray of qatayef and kunafa, majlis seats, two low brass tables for tawla or cards (🎲 Games), and the musaharati's drum. Take dates, qatayef or qamar el-din from the sofra (held like a pastry). The board counts down to Maghrib (iftar) and Fajr (suhoor) during Ramadan, says Eid Mubarak on Eid, and counts the days to Ramadan the rest of the year (`ramadan()` / `hijri()` in `prayertimes.mjs`, Umm al-Qura via the browser); at Maghrib in Ramadan the cannon booms in the tent. It's open all year.
- **The Rooftop Cinema** (`public/cafe/cinema.js`, room `cinema`) — on the roof, through the door in the side of the stair house, or up the stairs from its door on the second floor landing (⬆ Rooftop Cinema). Covered: a roof on beams, glass down both sides, so the films go on rain or shine. Rows of red seats stepping up, a popcorn cart. The owner puts films on the programme from the screen (title, YouTube link, once or weekly, time, length): they're events of kind `film` in `cafe.events`, so they're on the events board too, and while one is on everyone in the cinema watches it together from the moment it started.
- **The third floor** (`public/cafe/landing.js`, room `landing3`) — up the stairs at the end of the second floor landing, a second landing in blues with four doors:
  - **The Karaoke Room** (`public/cafe/karaoke.js`, room `karaoke`) — a little stage with two microphones and a stool under a spotlight, a mirror ball and coloured lights sweeping the room, booths along the walls. Click the screen or the song book to put on a karaoke video (search YouTube for "… karaoke") — it plays on the big screen for everyone in the room (the same shared-TV routes as the sleepover, `/api/tv/karaoke/movie`). Click a mic to take the stage.
  - **The Escape Room** (`public/cafe/escape.js`, room `escape`, `server/rooms.js`) — *The Pharaoh's Study*: turn the hourglass and you have fifteen minutes to open four locks on the golden door (a chest code, a riddle, a name in a cartouche, a year). The clues are around the room — the bookshelf, a scroll, the clock, the cartouche on the wall (hieroglyphs drawn on canvas with a key), a chart and a photo. Everyone in the room shares the same game; the server keeps the clock and the locks and tells everyone when one opens.
  - **The Rooftop Pool** (`public/cafe/pool.js`, room `pool`) — up a last flight to the very top: a glowing pool to swim in (sit in the water and you swim), a pink ring to float on, sun loungers, palms and a glass railing over the city.
  - **The Observatory** (`public/cafe/observatory.js`, room `observatory`) — a round room under a painted dome of stars. Look through the telescope to see tonight's moon (its real phase, worked out from the date) and the constellations up over Cairo this month.
- **The fourth floor** (`public/cafe/landing.js`, room `landing4`) — up the stairs from the third floor landing, seven doors (everything they keep lives in `server/upstairs.js`):
  - **The Writer’s Room** (`public/cafe/writers.js`, room `writers`) — quiet desks with typewriters (sit down and you type), a stone fireplace, armchairs, and the owner's novellas on the author's shelf (the same `library.books` as the library, with their Kindle links). The **stories board**: write a short story and pin it up for everyone to read (`writer_stories`, checked for kindness). The **writing sprint**: anyone starts a 5–25 minute sprint, everyone in the room can join, and when the clock runs out you log your words (they count on the library's board for the day).
  - **The Pottery Studio** (`public/cafe/pottery.js`, room `pottery`) — sit at a wheel and shape a cup (tall, round, flared lip, foot, a handle), pick a glaze and a pattern, name it and fire it in the kiln. It goes on the cup shelf up there, and on the little shelf by the café's front door (`pottery_cups`).
  - **The Flower Shop & Greenhouse** (`public/cafe/greenhouse.js`, room `greenhouse`) — buy a bouquet at the counter, or plant seeds (sakura, jasmine, rose, tulip, sunflower, blue lotus) in up to three pots of your own: water them once a (Cairo) day and they grow a stage each time — three days to bloom — then pick them (`flower_pots`). Hand a bouquet to anyone in the room with 🎁 **Give**.
  - **The Haunted Library** (`public/cafe/haunted.js`, room `haunted`) — for Halloween: floating books, flickering candles, cobwebs, a bubbling cauldron, a friendly ghost, a bucket of sweets — and ten little pumpkins hidden about the room to find (kept in your browser, for the year).
  - **The Onsen Garden** (`public/cafe/onsen.js`, room `onsen`) — up under the open sky: rocky hot springs with steam curling off them (click the water to soak), stone lanterns that glow at night, bamboo fences, a sakura tree and a bamboo spout that goes *tok*. In winter (December to February) there's snow, and snow monkeys soaking too.
  - **The Pet Café** (`public/cafe/petcafe.js`, room `petcafe`) — four cats and two bunnies wandering about (the same for everyone, worked out from the clock). Click one to stroke it or give it a treat (once an hour), and if nobody has named it yet, name it. They remember you: the fonder a pet is of you (`pet_love`), the more hearts — and once they know you they come over to say hello when you arrive.
  - **The Party Hall** (`public/cafe/party.js`, room `party`) — book the hall for a birthday, wedding, graduation, Eid, a baby or just a party (Cairo time, up to two months ahead, no double bookings; `party_bookings`). While it's on the hall is decorated in the occasion's colours with your banner over the stage, the dance floor lights up and the cake comes out (take a slice); anyone can throw confetti for everyone in the hall.
- **BookBeans Corner** (`public/cafe/bookbeans.js`, room `bookbeans`) — the coffee-and-books shop next door (click the sign by the café's front door): a BookBeans latte, cardamom coffee, hot chocolate or karak tea from the counter, shelves of books to browse, and a **blind date with a book** — three wrapped in brown paper with a hint in pencil; pick one and unwrap it.
- **Swimwear and swimming** — in the avatar maker, choose swim shorts, a swimsuit or a full-cover suit and its colour (`avatar.swim`); everyone changes into theirs at the rooftop pool and the onsen (trunks or a swimsuit if they haven't chosen). In the pool you swim the front crawl — arms windmilling, legs kicking, head turning to breathe — up and down your lane, and everyone sees it.
- **The view from the windows upstairs** (`public/cafe/windowview.js`) — inside the building (the hallways, the rooms off the landings, everyone's rooms) the real street is hidden and the windows look out on a painted ring of Cairo at the right height: the flats across the way with balconies, AC units, washing, water tanks and satellite dishes, domes and minarets and Cairo Tower further off, and the sky — warmer at dusk, and at night dark with lit windows and stars. Out in the open (the café, the street, the roof, the pool and the terraces up top) you see the real city.
- **Moves, and characters who notice you** — 🌸 opens a bar of moves: dance, jump, clap, cheer, laugh, hug, high five, bow, “oh!”, love and think (`avatar.js` plays them, with an open mouth for laughing and singing, blushing, wide eyes). Everyone in the room sees them; a hug or a high five goes to whoever is right next to you, and they do it back. Characters look at whoever is close by, shift their weight, and now and then stretch, look round or nod. The team look up and turn to you as you come close, wave and say hello by name, and answer what you do — they dance along, clap, laugh with you, bow back; the regulars glance up as you pass, sometimes wave, and laugh at their phones or nod at their books.
- **Little stories with Yuto** (`public/cafe/stories.js`) — talk to Yuto and press 📖: he comes out from behind the counter and walks round the building beside you, talking as you go, asking you things and doing things with you. Seven stories: *Where Did Mishmish Go?* (the Pet Café), *Yuki's Secret Ingredient* (the greenhouse, the Tea Room and back to Yuki), *A Letter for a Stranger* (you choose the tone; the Post Room), *A Wish on the Moon* (the observatory), *Dance Like Nobody's Watching* (teach him in the Karaoke Room), *Grandfather's Felucca* (out on the Nile) and *The First Line* (the Writer's Room). Each ends with a sticker for your collection (kept in your browser).
- **The picture, made more like a film** (`public/cafe/gfx.js`, `public/cafe/procedural.js`) — on the *Sharpest* and new *Cinematic 🎬* settings (🔊 → picture):
  - **Soft shadows**: percentage-closer soft shadows (a blocker search, then a filter as wide as the penumbra), patched into three's PCF shadow shader — sharp where a cup meets the table, soft at the end of a long shadow; with ground-truth ambient occlusion (GTAO) in the corners and under things.
  - **PBR surfaces**: the plaster, wood and fabric of the café and every room's floor get normal and roughness maps worked out from their own textures (a Sobel filter), so they catch the light.
  - **Volumetric light**: dusty shafts of sun through the café's windows, running from the glass to the patch of light on the floor and following the sun through the day; and through the windows of the rooms upstairs. Each shaft is drawn as soft slices through its volume (twelve across it, six along it), fading where you'd see a slice edge-on.
  - **Translucency**: lamp shades let the light through and glow, more after dark; leaves and blossoms glow when the sun is behind them.
  - **Refractive water** in the rooftop pool and the onsen (the tiles, the stones and the swimmers bend under it; the sky shines off it), with **caustics** — the dancing net of light on the pool floor.
  - **Space colonisation**: the ficus trees down the café's west pavement and every sakura — the one in the café, the roof garden's and the onsen's — are grown branch by branch towards points scattered in their crowns, with pipe-model branch thickness, drawn instanced. A sakura (`makeSakura`) has a short, flared trunk that splits low into spreading limbs under a broad dome of blossom (its points crowd towards the crown's skin, the way cherry trees bloom on the outside); the blossom is drawn as clusters of five-petalled flowers with notched petals, pink eyes and stamens, and a few buds. The roof garden's pergola has sprays of the same blossom hanging through its slats.
  - **A shape grammar** builds the city round the café: lot → building → floors → bays → window, balcony, AC unit or shutters; shops on the ground floor; roofs with water tanks, satellite dishes, little rooms and unfinished floors bristling with rebar — about 70 buildings in under twenty instanced draw calls, windows lighting up at night.
  - **The cinematic finish**: a colour grade (lifted blacks, teal shadows, warm highlights), a vignette, film grain and a little lens fringing; *Cinematic* adds a shallow depth of field focused on you.
- **The Kitchen** (`public/cafe/bakery.js`, room `bakery`) — a baking class: ovens along the back, an island of four stations. Pick konafa, basbousa or sakura mochi and bake it a step at a time (the ovens glow); it goes on the snack shelf in your flat (`POST /api/home/:you/snacks` with `hojicha-konafa`, `matcha-basbousa` or `rosewater-daifuku` from the counter's pastries).
- **The Gym and Yoga Studio** (`public/cafe/gym.js`, room `gym`) — treadmills and exercise bikes (seats with `run: true`: you stand and your legs go, and everyone sees you), dumbbells, a water cooler; yoga mats facing a real mirror (three.js `Reflector`) — sit on one for a guided stretch with a breathing circle.
- **The Art Studio** (`public/cafe/art.js`, room `art`) — easels by the windows: paint on a little canvas (colours, brush size, fill), then hang it on the **gallery wall** (the latest eight, and three more on the easels; media kind `painting`, `GET/POST /api/art/paintings`, `GET/DELETE /api/art/painting/:id` — the painter or the owner can take one down), or **in your flat**: it's uploaded as a photo and put in a picture frame there.
- **The Laundry Room** (`public/cafe/laundry.js`, room `laundry`) — four washers and three dryers: click one and it fills, spins and shakes for everyone in the room (realtime `machine`), then dings. A folding table, baskets, a clothes horse and the lost-socks board.
- **Ahwet El-Sett** (`public/cafe/ahwa.js`, room `ahwa`) — the old coffee house across the road, next to the koshari shop, open to the street the same way (it lives in the street; its floor keeps the café's visible). Black-and-white tiles, mirrors in gilt frames, ceiling fans, brass tables with tawla (🎲 Games), the ahwagi at his counter (shai with mint, Turkish coffee, sahlab — you hold it like a pastry), El-Sett's picture, and a gramophone: the owner puts a YouTube link of Umm Kulthum on it (site_content `ahwa.records`) and anyone can drop the needle. No shisha.
- **The Sleepover Room** — off the second floor landing (`public/cafe/sleepover.js`, room `sleepover`). One big room: four bunk beds along the west wall, six beds along the south wall with reading lamps, two futons by the windows (click any to lie down — the bedtime story comes up, as in your flat), a bathroom block with three toilets in their stalls, two showers and a row of sinks, a midnight-snack corner and lockers, fairy lights and a ceiling of stars. Its big TV is for **anyone** in the room: click it, paste a YouTube video or playlist, and it plays for everyone there, in step (`GET/POST/DELETE /api/tv/sleepover/movie`; playlists share `/api/tv/pos` like the flats). Pyjamas on in here.
- **The Prayer Room** — a single door on the hallway's north wall, by the stairs down. Prayer mats in rows facing a mihrab on the qibla wall (Makkah is 136°, south-east of Cairo), lanterns and low warm light, cushions along the walls, the Quran on a rehal, and today's prayer times for Cairo worked out from the sun (`public/cafe/prayertimes.mjs`, Egyptian General Authority of Survey method). It's a quiet room: no chat (the server refuses it too), no notes, and the café's music, murmur and radio fade away while you're in there.
- **Real windows in the Common room** — clear glass onto the actual street outside, so the light, the sky and the weather through them are Cairo's, right now.
- **Back where you left off** — refresh, close the tab or come back tomorrow, and the café opens in the same room, where you were standing (or in your seat). It's kept in your browser and on your account (`prefs.place`), so it follows you to another device too.
- **Weather you can see** — the clock and the weather sit top left (tap them for details; the owner also gets a **🗝️ Change the weather** button right there), and outside a Cairo street clock in the front window and a chalkboard by each door show the time and the weather. Cairo's own weather by default — the same seasonal, day-by-day weather as the website — and the street outside shows it: clear skies, haze, warm & still air, cloud, rain on the road, a thunderstorm with lightning and thunder, morning mist, or a khamaseen sandstorm. Night falls with Cairo's real clock. The café owner can set the weather by hand (for an hour, three hours, the rest of the day, or until they change it back); everyone in the café and the website's weather card follow it straight away. Stored as `cafe.weather` in `site_content`.
- **Room to breathe** — the café is 30 × 22 m (it was 22 × 16): tables have space between them, and there's an extra table in the middle.
- **A real street outside** — pavement, a road with cars going slowly by, people strolling, street lamps that come on at dusk, palms, a café terrace, shopfronts with striped awnings, shuttered windows and satellite dishes, the mosque behind the back street, clouds, birds, and Cairo Tower far off.

Controls: **WASD / arrows** or click the floor to walk · **drag** to look · **scroll** to zoom · **Enter** to chat · **E** sit · **Q** put down / pick up · **B** take a bite · **Esc** (or tap the café) to close a menu.

---

## ✨ Features

### 🖼️ Hero Section
- Full-screen cover photo of the café opening moment
- Animated fade-in headline and subtitle
- Floating café logo (top right)
- Scroll hint with a pulsing line

### 🍱 Bento Grid
A 12-column asymmetric bento layout with 8 cards:

| Card | Description |
|------|-------------|
| 🇪🇬 Cairo, Right Now | **Live.** Real Cairo date and time, plus the day's weather |
| 🕐 Right Now at the Café | **Live.** Shows what's happening at the café at Cairo's current hour |
| 🌸 Tagline | *"This is for every soul that needed a place to land."* |
| 💌 Morning & Evening Letters | Readable archive with a morning/evening toggle, plus email signup |
| 📖 Story | The origin story — a dream born from longing |
| 🪑 Table Four | **Interactive.** A guestbook — visitors leave a note on the table |
| 🪟 The Window Seat | A window whose sky shifts with the time of day |
| 🍃 Menu Strip | Six pills and a CTA down to the full menu |

**Desktop** pairs the cards 7/5 across four bands. **Tablet (≤900px)** drops to 4 columns with Tagline + Window pairing up, so it stays a bento. **Mobile (≤600px)** goes full width for readability.

### 🇪🇬 Cairo, Right Now
A live bar across the top of the grid.

- **Clock** — real `Africa/Cairo` time via `Intl`, so Egypt's DST (UTC+2 winter, UTC+3 summer) is handled automatically. Formatted as `30th of August` / `11:40 PM`.
- Ticks every second; the scenes, window and weather only redraw when Cairo's hour actually changes.
- Falls back to the visitor's local time if the browser has no IANA time zone support.

### 🌤️ Cairo Weather
Not a live feed — an imagined Cairo built from the city's real climate.

- **Condition** is seeded from the date, so it holds steady all day and changes tomorrow. Same date always gives the same weather.
- Seasonal pools keep it plausible: khamaseen only in spring, rain only in winter, `warm & still` in summer and autumn.
- **Temperature** follows Cairo's monthly averages on a curve that peaks around 3pm and bottoms out around 3am, plus a steady ±2° day-to-day drift and a per-condition shift (rain runs cooler, khamaseen hotter).
- Day and night icons and notes, and the condition **tints the window card's sky** so the two agree.

Verified across all 12 months: no season violations, July runs 21–33°C and January 11–21°C.

### 🕐 Right Now at the Café
The card that makes the place feel like it's running without you.

**The café opens at 10am and closes at 10pm.** The scenes follow those hours exactly.

- 15 scenes covering all 24 hours, chosen from **Cairo's** clock
- Four weekday variants: **Tuesday 8–10am** (Yuto leaves for the university) and **Tuesday 10am–12pm** (still teaching, back after eleven), plus **Friday 5–8am** (Yuki's five minutes at table four)
- **Not open yet** / Open / Open · quiet / Closing soon / Just closed / Closed — each restyling the card
- Redraws only when Cairo's hour actually changes, so a page left open stays honest without thrashing

Verified across all 168 hour × weekday combinations: every one resolves to exactly one scene, and every `open` flag matches the 10:00–22:00 window.

To add or edit a scene, change the `CAFE_SCENES` array. First scene whose `[from, to)` contains the hour wins; add `day:` (0 = Sunday) for a weekday-specific variant.

### 🪟 The Window Seat
A CSS window — no image needed — whose sky gradient, sun/moon position and glow are set from Cairo's hour via the `SKIES` array. Night, dawn, morning, midday, afternoon, dusk, night. A weather layer over the sky tints it to match the day's condition.

### 💌 The Letters
Six letters (three morning, three evening) live in the `LETTERS` object. The toggle swaps sets; the signup form sits underneath. Add a letter by pushing an object with `meta`, `subject`, `body`, `sign`.

### 🪑 Table Four
A guestbook, seeded with five notes already "on the table" (the `guestbook.seed` content row).

- **Shared through Postgres** — notes are saved via `/api/guestbook`, so every visitor sees the same table
- If the API can't be reached (e.g. the file opened locally), notes fall back to the visitor's browser
- Held in memory as well as `localStorage`, so notes still appear in private windows and other storage-blocked contexts
- All note text is rendered with `textContent`, so pasted markup can never execute

### 🍞 This Week's Pairing
A bento card under the window seat: one pastry from the counter and the drink it belongs with ("Honey Dorayaki with an Iced Honey Vanilla Latte. Friday's order, available all week."). It moves to the next pastry every Sunday, Cairo time. Set it in `/admin` → `counter.pairing`:
- `{"mode":"rotate","from":"2026-10-11","start":"honey-dorayaki"}` — rotate, starting with that pastry in that week
- `{"mode":"set","pastry":"matcha-basbousa","note":"optional line"}` — pin one

### 💌 The Letters archive
"Every morning since March. *Twelve editions, eighty-four mornings.*" One card per edition with its theme. Open one for the week: morning story, night story and drink, Sunday to Saturday (drinks link to their recipe). A second signup form sits under it. Edit `letters.archive`; a `null` day shows as a dash until its title is filled in.

### 🍵 The House Menu
Its own full section, not a card. **No prices** — the café doesn't exist, so nothing costs anything.

- 16 items across Matcha & Tea, Coffee, Sweet, Savory — each with a description in the café's voice and who makes it
- **Every item has a real method.** A `How it's made` toggle opens step-by-step instructions — actual technique, written in the café's voice. Native `<details>`, no JavaScript.
- Two items answer in prose instead of steps: the **Sakura Slice** (Yuki won't say) and **Seasonal Something** (the recipe is written after the shopping)
- **"What do you need today?"** — six moods (tired, heartbroken, can't sleep, celebrating, overwhelmed, just arrived), each answered with a drink and a note from Hana. Edit the `MOODS` object.

### 🥮 The Counter (pastries)
Between The People and the bookshelf. "Small things, made by hand, *lined up like tiny moons.*" Twelve pastries, six from Hana's kitchen and six from Yuki's counter, with tabs **All · Hana's kitchen · Yuki's counter · Seasonal** (the current season is marked *now*).

- Each card: picture, name, maker, Yuto's menu line, and the drink it belongs with
- **Me3temed's line** appears on hover (first tap on a phone); clicking opens the pastry with its pairing
- Until the pixel-art pictures exist, each pastry is drawn on a little plate (SVG, the `shape` field). To use a picture, put its Google Drive file id in the pastry's `image` field in `/admin` → `counter.pastries`
- Seasonal and occasion pastries: `counter.seasonal`
- Hana and Yuki know the counter too: in the 3D café they can talk about any pastry and this week's pairing

### 🍹 The Menu (drinks from the letters)
"Sixty-three drinks and counting." Every drink from the morning letters, sorted into **Spring · Summer · Autumn · Winter** tabs (it opens on Cairo's current season). Click a drink for its recipe in the same frame as Today's Café Story: ingredients, four steps, Me3temed's line, and the pastry it pairs with. Seven drinks have their full recipe on record so far; the rest point to their letter (and to Hana in the 3D café). To add a recipe, give the drink a `recipe` in `/admin` → `menu.drinks`:

```json
"recipe": { "ingredients": ["…"], "steps": ["…", "…", "…", "…"], "me3temed": "…", "pair": "…" }
```

### 📖 Our book on the shelf
*Thirteen Quiet Stories from a Café* is first on the bookshelf, on every tab, with the dedication, all thirteen stories, and a **Read on Kindle** button ([B0H1499X4M](https://www.amazon.com/dp/B0H1499X4M)). Edit `site.book`; add a Drive id as `cover` to replace the drawn cover.

### 🚪 Walk In
The hero button reads **Walk into the café →**, with "Make an avatar. Find Me3temed's shelf. Mariam's table is reserved." underneath on hover. The always-visible *Enter the 3D café* button stays at the top.

### 🌙 Dark mode
The whole site follows the visitor's system setting (`prefers-color-scheme`), with the same evening palette as the letters.

### 👥 Team Section (Bento Grid)
Four equal square cards for the café's imagined characters:

| Character | Role |
|-----------|------|
| **Me3temed** | Founder & Soul |
| **Yuto** | Founder & Soul |
| **Hana** | Head Barista |
| **Yuki** | Pastry Chef |

### 📖 Today's Café Story
- Floating pill button (bottom-right, always visible) with a pulsing dot
- Opens a full-screen modal overlay with blur backdrop
- Cover image + date auto-set to today
- Story text with italic dialogue styling
- Closes via ✕ button, clicking outside, or pressing `Escape`
- **Story updates daily** — just swap the image and text inside the modal

### 💌 Email Signup → Google Sheets
- Collects email addresses via a form in the bento card
- Submits to a **Google Apps Script web app** endpoint
- Emails are written to the Google Sheet starting from **cell A2**
- Duplicate emails are automatically skipped
- Shows a success state on submission (`🌸 You're in!`)

### 🌸 Falling Petals
- 18 petals (`🌸 🌷 🌺 ✿`) fall continuously in the background
- Each has a randomised size, speed, and delay
- Fully CSS animated, pointer-events disabled

---

## 🎨 Design System

### Colour Palette

| Variable | Hex | Use |
|----------|-----|-----|
| `--sakura` | `#f2a7bb` | Accents, highlights |
| `--sakura-light` | `#fde8ef` | Card backgrounds |
| `--sakura-dark` | `#d4678a` | Buttons, CTAs, headings |
| `--matcha` | `#7aab7a` | Secondary accent |
| `--matcha-dark` | `#4d7a4d` | Location badge, success states |
| `--cream` | `#fef9f5` | Page background |
| `--warm-white` | `#fffaf7` | Card backgrounds |
| `--text-dark` | `#2d1f1f` | Primary text, team section bg |

### Typography

| Font | Weight | Use |
|------|--------|-----|
| **Playfair Display** | 400 / 600 / 700 | Headings, card titles, story title |
| **Nunito** | 300 / 400 / 600 | Body text, labels, nav |
| **Dancing Script** | 500 / 700 | Signatures, quotes, subtitles |

---

## 💌 Letter signups

Signups go to `/api/subscribe` and are stored in the `subscribers` table (export from `/admin` as CSV). If `APPS_SCRIPT_URL` is set on Railway, the server also forwards each new address to that Apps Script, so the Google Sheet the SendGrid sender reads stays in step. If the page is ever served without the API (static hosting), it falls back to posting straight to the Apps Script.

---

## 🔄 Updating the Daily Story

Open `/admin` → `story.today` and edit:

```json
{
  "title": "Your New Story Title",
  "image": "GOOGLE_DRIVE_FILE_ID (or a full https:// URL)",
  "paragraphs": [
    "First paragraph. *Italic words* like this.",
    "{{Spoken dialogue,}} she says. {{Like this.}}"
  ]
}
```

Save, and the modal changes for everyone straight away. The date still comes from the visitor's clock. Older versions are kept under **History**.

---

## 🖼️ Images

All images are hosted on **Google Drive** and embedded via the thumbnail URL format:

```
https://drive.google.com/thumbnail?id=FILE_ID&sz=w600
```

> ⚠️ For images to load, each Drive file must be set to **"Anyone with the link can view"** in sharing settings.

| Image | Drive ID |
|-------|----------|
| Hero (café opening) | `1hT-lTkfD3vttM9saWi2GTqza7LAlYefl` |
| Logo | `12VAuqDh5TvAk7vhlrkdd1vTVl2ojpwAh` |
| Me3temed | `1WjlhucHGTK75ByZEb_I2MXO9MG5-Pp1N` |
| Yuto | `1HJjnvzVXNOPEd9S3TI1X_Yp-xY4M_5Cf` |
| Hana | `1VcJRZFXh402vvlGJGc0vJFyXgal83iiL` |
| Yuki | `18pk52yPotIv8ODgDXNBdsDVt_VbJ9vBY` |
| Eid Story Cover | `1DZ9YH1wtwJTIVBHLDypoWYzqd7507hc0` |

---

## 🔗 Links

- 📸 Instagram — [@sakuraslicecafe](https://www.instagram.com/sakuraslicecafe/)
- 📊 Email Sheet — [Google Sheets](https://docs.google.com/spreadsheets/d/1viC4AIitIfWCq6tsPGuCEI1oj-qbnEHP-W-9wN6ie7Y)

---

## 🧠 Tech Stack

```
HTML / CSS / vanilla JS  → The website and the café UI
Three.js (r169, via npm) → The 3D café
Web Audio API            → The generated soundscape — no audio files
Claude API               → The team's conversations, drink recommendations and memory
Node.js + Express        → Server and /api
ws                       → Live presence, chat and note broadcasts
PostgreSQL (Railway)     → Accounts, notes, chat, guestbook, subscribers, all site content
bcryptjs                 → Password hashing
Google Drive             → Image hosting
Apps Script + SendGrid   → The morning & night emails (Sheet kept in sync)
```

---

<div align="center">

*© 2024 Ahmed El-Bourgy &nbsp;·&nbsp; Made with 🌸 & matcha*

</div>
