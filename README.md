<div align="center">

<img src="client/public/favicon.svg" width="64" height="64" alt="QuizAmi logo" />

# QuizAmi

### Big-screen TV party trivia — everyone plays from their phone.

Put **QuizAmi** on your living-room TV or projector. Friends, families, and teams join in seconds from any phone—no app, no account, just a QR code or room PIN. Built for **English & Français (Québec)** game nights.

> **Open-Source Fork Notice:** **QuizAmi** is a community fork of [**Lawndlwd/quizz**](https://github.com/Lawndlwd/quizz) by [@Lawndlwd](https://github.com/Lawndlwd/), licensed under MIT. Massive thanks to Lawndlwd for building the original real-time quiz engine!

[![License: MIT](https://img.shields.io/badge/license-MIT-4338ca)](LICENSE)
[![Fork of Lawndlwd/quizz](https://img.shields.io/badge/fork%20of-Lawndlwd%2Fquizz-15803d?logo=github)](https://github.com/Lawndlwd/quizz)

[**Quick Start**](#quick-start) · [**See It in Action**](#see-it-in-action) · [**30s HD Demo Video**](.github/media/quizami-demo-v2.mp4) · [**Question Types**](#question-types) · [**Generate with AI**](#generate-quizzes-with-ai)

<img src=".github/media/quizami-demo-v2.gif" width="100%" alt="QuizAmi 30-second live demo: TV lobby with phones joining in EN & FR-QC, bilingual audio & trivia questions, 3D Space Zoom over Montréal, Geo Map Pin drop, Closest Number year stepper, and podium awards" />

</div>

---

## What's New in QuizAmi

Built on top of [Lawndlwd/quizz](https://github.com/Lawndlwd/quizz), **QuizAmi** transforms the app into a vibrant living-room party game:

- **Bilingual English & Québécois French:** Every built-in QuizAmi question pack includes natural English and Québécois French questions and answers—players can even play in their preferred language.
- **Real 3D WebGL Space Zoom:** Powered by Three.js with local 2K NASA Earth textures and Esri satellite imagery—plunge from orbit straight into a city, pull back to show the region with a target lock, and reward the fastest guess.
- **Complete Modern UI Overhaul & 10 Live Themes:** Switch instantly between **Indigo**, **Slate Dark**, **Olive**, **Sunset**, **Emerald**, **Ocean**, **Christmas**, **Halloween**, **Party Neon**, and **Retro**—applied seamlessly across the TV screen, mobile controllers, Quiz Studio, and theme-native answer reveals.
- **Living-Room Party Energy:**
  - **Pause / Resume & `+10s`** host controls mid-question
  - **Pure Knowledge Mode** (no timer—advances once everyone has answered)
  - **Auto-play audio clips**, chill **lobby background music**, and synthesized **sound cues**
  - **Floating emoji reactions** (`😂 🔥 😱 👏`) from phones onto the big TV
  - **Results callouts** (*Fastest*, *Hot Streak*, *Biggest Climb*) and **Final Podium Superlatives** (*Speed Demon*, *Longest Streak*, *Map Sniper*, *Comeback King*)
- **Mobile-First Interactions:** Drag-and-swap Match Pairs, floating check button for Geo Map pins, mobile stepper controls for Closest Number, and resilient auto-rejoin on reconnect.

---

## See It in Action

<table>
<tr>
<td width="50%"><img src=".github/media/quizami-lobby.png" alt="Living room TV lobby with game PIN and players joining from phones in English and French" /><br /><b>TV Lobby + Phones.</b> Scan QR or enter the PIN—players &amp; teams join in English or Québécois French.</td>
<td width="50%"><img src=".github/media/quizami-live-play.png" alt="Bilingual live audio question on the TV while players answer on their phones in FR-QC and EN" /><br /><b>Bilingual Live Play.</b> Auto-play audio waveforms, images, and trivia on the TV while phones answer in EN or FR-QC.</td>
</tr>
<tr>
<td><img src=".github/media/quizami-space-zoom.png" alt="Real 3D WebGL Space Zoom diving from NASA Earth orbit into Montréal while a player races to guess on their phone" /><br /><b>3D Space Zoom.</b> Real Three.js 2K NASA Earth plunges into satellite imagery—fastest city guess wins!</td>
<td><img src=".github/media/quizami-results-v2.png" alt="Clean, calm answer reveal with fastest player and streak callouts" /><br /><b>Clean Answer Reveals.</b> Friendly, crisp answer breakdowns with fastest-player and hot-streak callouts.</td>
</tr>
<tr>
<td><img src=".github/media/quizami-geo-map.png" alt="Geo Map Pin question on the TV with player pins around Québec City and phone pin lock-in" /><br /><b>Geo Map Pin Drop.</b> Players drop a pin on their phone and watch every guess appear live on the TV map.</td>
<td><img src=".github/media/quizami-closest.png" alt="Closest Number year stepper question for Expo 67 on TV and phone" /><br /><b>Closest Number &amp; Year Steppers.</b> Mobile-friendly <code>− / +</code> steppers make number and year rounds effortless.</td>
</tr>
<tr>
<td colspan="2"><img src=".github/media/quizami-podium.png" alt="Final podium with superlative awards like Speed Demon, Hot Streak, and Map Sniper" /><br /><b>Podium &amp; Superlatives.</b> Final podium celebration plus fun trophies (Speed Demon, Hot Streak, Map Sniper).</td>
</tr>
</table>

> Want the full 1080p video with sound? Watch [`.github/media/quizami-demo-v2.mp4`](.github/media/quizami-demo-v2.mp4).

---

## Question Types

| Type | How it works |
|---|---|
| **Single Choice** | Classic 4-tile multiple choice with speed/streak bonuses and optional 50/50 joker. |
| **Multi-Select** | Multiple right answers—reveals `Nailed it!`, `Also right`, and `Your pick` inline. |
| **3D Space Zoom** | Zooms in 3D WebGL from 2K NASA Earth orbit down to satellite imagery of a city; pulls back on reveal with the target pin locked. |
| **Put in Order** | Drag items into the right sequence with slot-by-slot comparison (`Spot on!` / `You put: ...`). |
| **Match Pairs** | Drag-and-swap mobile cards to link left & right pairs cleanly. |
| **Geo Map Pin** | Drop a pin anywhere on an interactive map with a floating lock-in check button; scored by distance. |
| **Closest Number** | Numeric guess with slider + mobile `+/-` steppers; awards partial credit by proximity. |
| **Audio / Music** | Auto-playing music/audio clips with animated full-width waveform for blind tests. |
| **Fill in the Blank** | Sentence prompts with `___` blanks and partial credit per blank. |
| **Open Text & True/False** | Fast free-text or binary rounds. |
| **Live Polls & Slides** | Unscored audience polls, **Round Title** dividers (with one-click auto-insert), and **Standings** slides. |

---

## Bilingual Question Banks

Open **Question Bank** inside Quiz Studio to filter by topic, difficulty (multi-select chips), and question type—or roll a random mix in seconds.

Includes **20+ curated EN / FR-QC packs**:
- **Québec & Canada** (history, landmarks, culture, geography)
- **Geography Master** (Québec, Canada, US, France, UK & World across all question types)
- **3D Space Zoom** & **Space / Astronomy**
- **Music & Audio** (200+ songs by title, artist, or era)
- **Health & Medical** + **Medical Signs & Brands**
- **Movies & TV**, **Video Games (Classic & Modern)**, **Computers & Tech**, **Science & Earth**, **Animals & Nature**, **Maths**, **Europe**, **USA**, and **World Trivia** (plus Open Trivia DB & Wikidata Geo).

---

## Quick Start

### Run locally (Development)

Requires **Node.js 22+** and **pnpm**.

```sh
git clone https://github.com/whittssg/QuizAmi.git
cd QuizAmi
cp .env.example .env   # set JWT_SECRET and ADMIN_PASSWORD
pnpm install
pnpm dev
```

- **App / Player View:** `http://localhost:5173`
- **Host / Admin Studio:** `http://localhost:5173/admin` (sign in with `admin` and `ADMIN_PASSWORD`, or the one-time password printed in the server logs)
- **Live 30s Showcase Route:** `http://localhost:5173/showcase`

### Run with Docker

```sh
git clone https://github.com/whittssg/QuizAmi.git
cd QuizAmi

cat > .env <<EOF
ADMIN_PASSWORD=$(openssl rand -base64 18)
JWT_SECRET=$(openssl rand -hex 32)
PUBLIC_URL=http://192.168.1.20:3000
EOF

docker compose up -d --build
```

- **Host:** `http://your-server:3000/admin`
- **Players:** `http://your-server:3000/play` (or scan the QR code on the TV)

---

## Generate Quizzes with AI

Bring **any AI** (Gemini, ChatGPT, Claude, Copilot, or local Ollama) to turn any document or topic into a full QuizAmi game:

1. Open **Create Quiz → Paste JSON**.
2. Click **Copy prompt** (includes the exact JSON schema) or **Copy example**.
3. Paste the AI's JSON output back in and click **Apply to studio** to tweak slides, timing, themes, or media.

---

## Credits & License

- **Upstream project:** Forked from [**Lawndlwd/quizz**](https://github.com/Lawndlwd/quizz) by [@Lawndlwd](https://github.com/Lawndlwd/).
- **License:** [MIT](LICENSE).
- **Data & Textures:** Space textures from NASA / Solar System Scope (CC BY 4.0); trivia bank includes [Open Trivia DB](https://opentdb.com) (CC BY-SA 4.0) and [Wikidata](https://www.wikidata.org) coordinates (CC0).
