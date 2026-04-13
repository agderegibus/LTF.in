# 🔥 Lock In — Life Discipline Tracker

> *"The only thing that changed my life was when I stopped being a bitch and decided to go to war with myself."* — David Goggins

**Lock In** is a personal life tracker built for people who want to dominate every day. Track your habits, score your discipline, build unbreakable streaks, and become the best version of yourself.

Dark theme. Fire aesthetics. Zero excuses.

---

## What It Does

Every day starts at 0/100. Your job is to fill the bar.

| Category | What It Tracks | Points |
|----------|---------------|--------|
| 🏋️ **Gym & Running** | Did you train today? | Configurable |
| 🥗 **Eat Well** | 3 meals: healthy or cheat? | Configurable |
| ⏰ **Wake Up Early** | Woke before your goal? Full pts. Late = penalty. | Configurable |
| 🛏️ **Routine** | 5 daily checks: no bedrotting, made bed, tidy up, hygiene, no doomscrolling | Configurable |
| 🧠 **Focus / Deep Work** | Study, code, learn, read — tracked by hours or pomodoro timer | Configurable |
| ✖ **X Mode** | Discreet personal discipline tracker (optional, toggle in settings) | Configurable |

All weights are **fully configurable** and must sum to 100. You decide what matters most.

---

## Features

### Daily Tracking
- **Smart Quick Input** — Type naturally: `ran 5km 28min, lunch salad, studied 2h, made bed` and it parses everything (EN + ES)
- **Click-to-log modals** — Each card opens a category-specific form
- **Pomodoro Timer** — 25/5 work/break cycles, persists when modal closes, floating mini-timer on screen
- **Sound effects** — Satisfying ding on log, chord on pomodoro complete, epic arpeggio on perfect day

### Gamification
- **Score ring** — Animated SVG ring that fills with fire gradient, count-up animation
- **Streaks** — Per-category streak tracking with personal records
- **Achievements** — NO EXCUSES (7d), UNBREAKABLE (14d), WAR MACHINE (30d), FLAWLESS (100/100), STAY HARD (60d), ONE PERCENT (90d), LOCKED IN (365d)
- **Weekly/Monthly charts** — Animated bar charts showing your progress
- **GitHub-style heatmap** — 3-month contribution graph colored by daily score
- **Fire celebrations** — Particles fly when you hit 100/100

### Finance Tracker
- Monthly balance: income vs fixed vs variable expenses
- Bank-app style eye toggle to hide amounts
- Separate from scoring (doesn't affect daily score)

### Body Metrics
- Weight tracking with SVG evolution chart
- Current / Min / Max / 7-day trend

### Other
- **Motivational quotes** — 120+ quotes from Goggins, Frisella, Peterson, Rogan, Jocko Willink
- **Date navigation** — Browse past days with arrow keys
- **Settings page** — Configure weights, goals, presets (Balanced/Fitness/Intellectual)
- **Argentina timezone** — All dates use UTC-3
- **Ultrawide mode** — 2-column layout on wide monitors
- **Responsive** — Works on mobile (access via local network)
- **Claude Code `/track` skill** — Log from terminal with natural language
- **Strava integration** — Auto-sync running/gym activities

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + TypeScript + Vite |
| Backend | FastAPI + SQLAlchemy |
| Database | SQLite (zero config) |
| Styling | CSS with custom dark fire theme |
| Timer | Web Audio API (synthesized sounds) |

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+

### Setup

```bash
# Clone
git clone https://github.com/agderegibus/LTF.in.git
cd LTF.in

# Backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt

# Frontend
cd frontend
npm install
npm run build
cd ..

# Strava (optional)
cp .env.example .env
# Edit .env with your Strava API credentials

# Run
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Open **http://localhost:8000**

From your phone (same WiFi): `http://YOUR-PC-IP:8000`

### Windows
Double-click `start.bat` — it handles everything automatically.

---

## Claude Code Integration

If you use [Claude Code](https://claude.com/claude-code), there's a `/track` skill for logging from the terminal:

```
/track ran 5km 28min, lunch salad, woke 7:15, studied 2h masters, made bed
```

```
✅ Logged:
  🏋️ Running: 5km in 28:00
  🥗 Eat Well: salad (healthy)
  ⏰ Wake Up: 07:15
  📚 Focus: 2h masters
  🛏️ Routine: made bed

  📊 Score: 72/100
```

---

## Screenshots

*Dark fire theme. Animated score ring. GitHub-style heatmap. Epic achievements.*

---

## Philosophy

This isn't a "habit tracker". It's a **discipline system**.

- No streaks? You're losing.
- Score below 70? That's a D. Unacceptable.
- Missed a day? The heatmap remembers.
- Hit 100? FLAWLESS. But can you do it again tomorrow?

Every day is day one. Lock in.

---

## License

MIT

---

*Built with discipline by [@agderegibus](https://github.com/agderegibus) and [Claude Code](https://claude.com/claude-code).*
