# 🎮 Tank Battle

A classic arcade-style tank battle game built with vanilla HTML5, CSS, and JavaScript. Play directly in your browser — no build tools or dependencies required.

## 🚀 Play Now

Open [`index.html`](./index.html) in any modern web browser, or visit the GitHub Pages link once enabled.

## 🕹️ Controls

| Action | Keys |
|--------|------|
| Move | `W` `A` `S` `D` or `↑` `←` `↓` `→` |
| Fire | `Space` |

## ✨ Features

- **Single-player campaign** across 5 handcrafted levels
- **Enemy AI** tanks that patrol, chase, and shoot back
- **Destructible brick walls** and indestructible steel walls
- **Particle effects**, synthesized sound effects, and smooth 60 FPS gameplay
- **Score, lives, and level tracking** with a polished retro UI

## 📁 Project Structure

```
.
├── index.html    # Game layout and canvas
├── style.css     # Retro dark theme UI
├── game.js       # Core game engine, entities, and levels
└── README.md     # This file
```

## 🛠️ Development

This project is intentionally dependency-free. To run locally:

```bash
git clone https://github.com/lanyucheng/tank-battle.git
cd tank-battle
open index.html
```

Or serve it with any static file server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## 📜 License

MIT License — feel free to fork, modify, and share.
