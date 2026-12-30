# ⚡ Neon Circuit City

A self-contained, zero-CDN HTML5 Canvas + WebAudio Redstone-style electricity & digital logic puzzle and sandbox game designed for an 8-year-old.

## Features
- **Glowing Neon Circuit Grid & Live Signal Propagation**: Midnight-navy architectural grid with animated cyan & amber energy pulses, auto-connecting wires, and insulated crossover bridges.
- **Interactive Digital Logic Components**:
  - **Battery** (always-on power source), **Toggle Switch**, **Push Button / Pressure Plate**, **Neon Wire**, **Bridge / Crossover**
  - **Logic Gates**: `AND`, `OR`, `NOT`, `XOR` — each with directional arrows, live pin indicators, kid-friendly explanations, and a visual `0/1` truth-table mini-card.
  - **Devices**: **City Lamp**, **Secret Treasure Vault**, **Laser Piston + Pushable Crate**, and **Musical Chime Block**.
- **12 Escalating "Power Up the City" Puzzles**: Teaches circuits, switches, branching, bridges, `AND`, `OR`, `NOT`, `AND+NOT`, pistons, chained `AND` gates, `XOR`, and a multi-gate city finale — with automatic truth-table verification and `localStorage` star persistence.
- **Free-Build Sandbox Mode**: All components unlocked plus 1-click presets (**Half-Adder Binary Counter**, **Security Vault**, **Disco Chime Loop**).

## Controls
- **Left-Click / Tap**: Place selected component, toggle Switches, trigger Buttons, or cycle Chime notes
- **Right-Click** (or **Erase** tool): Remove unlocked components
- **`R`**: Rotate directional gates and pistons
- **`Space`**: Test / verify circuit
- **`1–9`**: Quick-select palette tools
- **`M`**: Mute / unmute procedural WebAudio synthesizer

## Deterministic Screenshot Hooks
- `?shot=title` — Title overlay over an animated glowing Neon Circuit City demo
- `?shot=puzzle` — Active Level 5 (*Secret AND Vault*) wired with glowing `AND` gate, switches, vault, and truth-table card
- `?shot=solved` — Level Clear celebration with opened Treasure Vault, confetti burst, and 3-star badge
- `?shot=sandbox` — Free-Build Sandbox Mode showcasing a rich multi-gate Neon City contraption
