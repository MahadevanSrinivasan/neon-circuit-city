(() => {
  'use strict';

  // =========================================================================
  // CONSTANTS & COMPONENT METADATA
  // =========================================================================
  const GRID_W = 14;
  const GRID_H = 9;
  const DX = [1, 0, -1, 0]; // 0:E, 1:S, 2:W, 3:N
  const DY = [0, 1, 0, -1];
  const DIR_NAMES = ['Right →', 'Down ↓', 'Left ←', 'Up ↑'];
  const STORAGE_KEY = 'neon_circuit_city_stars_v1';

  const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6
  const CHIME_NAMES = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'];

  const COMPONENT_INFO = {
    wire: {
      name: 'Wire',
      icon: '━',
      color: '#22d3ee',
      tip: 'Carries neon electricity to neighboring parts!',
      truth: null
    },
    bridge: {
      name: 'Bridge',
      icon: '╬',
      color: '#38bdf8',
      tip: 'Lets horizontal & vertical wires cross cleanly without shorting!',
      truth: null
    },
    battery: {
      name: 'Battery',
      icon: '⚡',
      color: '#f59e0b',
      tip: 'Always-ON power source! Sends electricity out all 4 sides.',
      truth: null
    },
    switch: {
      name: 'Switch',
      icon: '⏻',
      color: '#22c55e',
      tip: 'Click to flip ON or OFF! Lets power pass when ON.',
      truth: null
    },
    button: {
      name: 'Button',
      icon: '◉',
      color: '#fb923c',
      tip: 'Pressure Plate / Push Button! Pulses power when clicked or pressed by a Crate.',
      truth: null
    },
    and: {
      name: 'AND Gate',
      icon: '&',
      color: '#22d3ee',
      tip: 'Needs BOTH top & bottom wires ON!',
      truth: [
        { label: '0,0→0', on: false },
        { label: '1,0→0', on: false },
        { label: '0,1→0', on: false },
        { label: '1,1→1', on: true }
      ]
    },
    or: {
      name: 'OR Gate',
      icon: '≥1',
      color: '#34d399',
      tip: 'Needs ANY wire (top OR bottom) ON!',
      truth: [
        { label: '0,0→0', on: false },
        { label: '1,0→1', on: true },
        { label: '0,1→1', on: true },
        { label: '1,1→1', on: true }
      ]
    },
    not: {
      name: 'NOT Gate',
      icon: '!○',
      color: '#e879f9',
      tip: 'Flips power! ON becomes OFF, OFF becomes ON.',
      truth: [
        { label: '0→1', on: true },
        { label: '1→0', on: false }
      ]
    },
    xor: {
      name: 'XOR Gate',
      icon: '⊕',
      color: '#f472b6',
      tip: 'ON only when the two inputs are DIFFERENT!',
      truth: [
        { label: '0,0→0', on: false },
        { label: '1,0→1', on: true },
        { label: '0,1→1', on: true },
        { label: '1,1→0', on: false }
      ]
    },
    lamp: {
      name: 'Lamp',
      icon: '💡',
      color: '#fde047',
      tip: 'Neon Streetlight! Glows bright gold when powered.',
      truth: null
    },
    vault: {
      name: 'Vault',
      icon: '🔐',
      color: '#4ade80',
      tip: 'Secret Treasure Vault! Slides open with sparkles when powered.',
      truth: null
    },
    piston: {
      name: 'Piston',
      icon: '▶║',
      color: '#38bdf8',
      tip: 'Laser Piston! Extends & pushes a Crate when powered. Press R to rotate!',
      truth: null
    },
    chime: {
      name: 'Chime',
      icon: '🎵',
      color: '#c084fc',
      tip: 'Musical Synth Block! Plays a chime when powered. Click to change note!',
      truth: null
    },
    crate: {
      name: 'Crate',
      icon: '▣',
      color: '#fbbf24',
      tip: 'Heavy Neon Crate! Push it with a Laser Piston onto target pads or buttons.',
      truth: null
    },
    erase: {
      name: 'Erase',
      icon: '✕',
      color: '#fb7185',
      tip: 'Remove any unlocked part (or right-click on the grid).',
      truth: null
    }
  };

  const SANDBOX_TOOLS = [
    'wire', 'bridge', 'battery', 'switch', 'button',
    'and', 'or', 'not', 'xor',
    'lamp', 'vault', 'piston', 'chime', 'crate', 'erase'
  ];

  // =========================================================================
  // WEBAUDIO PROCEDURAL SYNTH
  // =========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, endFreq = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playPlace() {
      this.tone(420, 0.07, 'triangle', 0.07, 0, 620);
    }

    playErase() {
      this.tone(320, 0.08, 'sawtooth', 0.045, 0, 150);
    }

    playRotate() {
      this.tone(540, 0.05, 'sine', 0.06, 0, 720);
    }

    playSwitch(isOn) {
      if (isOn) {
        this.tone(360, 0.06, 'square', 0.045, 0, 740);
      } else {
        this.tone(520, 0.06, 'square', 0.04, 0, 260);
      }
    }

    playChime(noteIdx = 0) {
      const freq = CHIME_NOTES[noteIdx % CHIME_NOTES.length];
      this.tone(freq, 0.36, 'triangle', 0.1, 0);
      this.tone(freq * 2, 0.22, 'sine', 0.04, 0.01);
    }

    playVaultOpen() {
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        this.tone(f, 0.24, 'triangle', 0.07, i * 0.06);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        this.tone(f, 0.32, 'triangle', 0.09, i * 0.08);
        this.tone(f * 0.5, 0.3, 'sine', 0.05, i * 0.08);
      });
    }
  }

  // =========================================================================
  // 12 ESCALATING LEVELS
  // =========================================================================
  function makeCell(type, opts = {}) {
    return {
      type,
      dir: opts.dir ?? 0,
      locked: !!opts.locked,
      state: !!opts.state,
      powered: false,
      poweredH: false,
      poweredV: false,
      inA: false,
      inB: false,
      inSingle: false,
      note: opts.note ?? 0,
      label: opts.label || '',
      buttonTimer: 0,
      vaultOpenAnim: 0,
      pistonAnim: 0
    };
  }

  const LEVELS = [
    {
      id: 1,
      name: 'First Light',
      mission: 'Connect the ⚡ Battery to the 💡 City Lamp with Neon Wires!',
      tools: ['wire', 'erase'],
      items: [
        { x: 2, y: 4, type: 'battery', locked: true },
        { x: 11, y: 4, type: 'lamp', locked: true, label: 'LAMP' }
      ],
      switches: [],
      check: (sim) => {
        const lit = sim.isPowered(11, 4);
        return { ok: lit, msg: lit ? '💡 City Lamp Powered!' : '⚡ Connect Battery to Lamp' };
      },
      solvedMsg: 'You lit up the first block of Neon Circuit City!'
    },
    {
      id: 2,
      name: 'Light Switch',
      mission: 'Wire ⚡ Battery → ⏻ Switch → 💡 Lamp, then click the Switch ON!',
      tools: ['wire', 'erase'],
      items: [
        { x: 2, y: 4, type: 'battery', locked: true },
        { x: 6, y: 4, type: 'switch', locked: true, state: false, label: 'SW' },
        { x: 11, y: 4, type: 'lamp', locked: true, label: 'LAMP' }
      ],
      switches: [{ x: 6, y: 4 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === sw[0],
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Wire Battery into the Switch, then Switch into the Lamp!',
      solvedMsg: 'Switches let you turn electricity ON and OFF anytime!'
    },
    {
      id: 3,
      name: 'Twin Streetlights',
      mission: 'Branch one neon wire to light up BOTH City Streetlights!',
      tools: ['wire', 'erase'],
      items: [
        { x: 2, y: 4, type: 'battery', locked: true },
        { x: 11, y: 2, type: 'lamp', locked: true, label: 'L1' },
        { x: 11, y: 6, type: 'lamp', locked: true, label: 'L2' }
      ],
      switches: [],
      check: (sim) => {
        const a = sim.isPowered(11, 2);
        const b = sim.isPowered(11, 6);
        return {
          ok: a && b,
          msg: a && b ? '💡 Both Streetlights Lit!' : `💡 Lit: ${(a ? 1 : 0) + (b ? 1 : 0)}/2 Lamps`
        };
      },
      solvedMsg: 'One wire can split into many branches to power a whole street!'
    },
    {
      id: 4,
      name: 'Bridge Crossing',
      mission: 'Use a ╬ Bridge so Switch A powers Lamp A and Switch B powers Lamp B!',
      tools: ['wire', 'bridge', 'erase'],
      items: [
        { x: 1, y: 4, type: 'battery', locked: true },
        { x: 2, y: 4, type: 'switch', locked: true, state: true, label: 'A' },
        { x: 12, y: 4, type: 'lamp', locked: true, label: 'A' },
        { x: 7, y: 0, type: 'battery', locked: true },
        { x: 7, y: 1, type: 'switch', locked: true, state: false, label: 'B' },
        { x: 7, y: 8, type: 'lamp', locked: true, label: 'B' }
      ],
      switches: [{ x: 2, y: 4 }, { x: 7, y: 1 }],
      truthTarget: (sw, sim) => sim.isPowered(12, 4) === sw[0] && sim.isPowered(7, 8) === sw[1],
      liveReq: (sim) => sim.isPowered(12, 4) || sim.isPowered(7, 8),
      hintWrong: 'Use a ╬ Bridge where the wires cross so Circuits A & B stay separate!',
      solvedMsg: 'Bridges let neon power lines cross over each other without shorting!'
    },
    {
      id: 5,
      name: 'Secret AND Vault',
      mission: 'Use an AND Gate (&) so the Treasure Vault opens ONLY when BOTH switches are ON!',
      tools: ['wire', 'and', 'erase'],
      items: [
        { x: 1, y: 2, type: 'battery', locked: true },
        { x: 2, y: 2, type: 'switch', locked: true, state: false, label: 'A' },
        { x: 1, y: 6, type: 'battery', locked: true },
        { x: 2, y: 6, type: 'switch', locked: true, state: false, label: 'B' },
        { x: 11, y: 4, type: 'vault', locked: true, label: 'VAULT' }
      ],
      switches: [{ x: 2, y: 2 }, { x: 2, y: 6 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === (sw[0] && sw[1]),
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Connect A to the top pin and B to the bottom pin of an AND Gate, then flip both ON!',
      solvedMsg: 'AND Gates are how real bank vaults require two keys at the same time!'
    },
    {
      id: 6,
      name: 'Dual Doorbell (OR)',
      mission: 'Use an OR Gate (≥1) so EITHER Switch A or Switch B lights up the House!',
      tools: ['wire', 'or', 'erase'],
      items: [
        { x: 1, y: 2, type: 'battery', locked: true },
        { x: 2, y: 2, type: 'switch', locked: true, state: false, label: 'FRONT' },
        { x: 1, y: 6, type: 'battery', locked: true },
        { x: 2, y: 6, type: 'switch', locked: true, state: false, label: 'BACK' },
        { x: 11, y: 4, type: 'lamp', locked: true, label: 'HOUSE' }
      ],
      switches: [{ x: 2, y: 2 }, { x: 2, y: 6 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === (sw[0] || sw[1]),
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Wire both switches into an OR Gate (≥1) and test turning one ON!',
      solvedMsg: 'OR Gates turn ON whenever at least one input is powered!'
    },
    {
      id: 7,
      name: 'Night Owl (NOT)',
      mission: 'Use a NOT Gate (!○) so the Streetlight turns ON when Daylight is OFF!',
      tools: ['wire', 'not', 'erase'],
      items: [
        { x: 1, y: 4, type: 'battery', locked: true },
        { x: 2, y: 4, type: 'switch', locked: true, state: true, label: 'SUN' },
        { x: 11, y: 4, type: 'lamp', locked: true, label: 'NIGHT' }
      ],
      switches: [{ x: 2, y: 4 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === (!sw[0]),
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Place a NOT Gate (!○) between SUN and the Lamp, then turn SUN OFF!',
      solvedMsg: 'NOT Gates flip signals upside down — just like automatic streetlights at night!'
    },
    {
      id: 8,
      name: 'Two-Key Bank Vault',
      mission: 'Open the Vault ONLY when KEY is ON and Safety LOCK is OFF! (AND + NOT)',
      tools: ['wire', 'and', 'not', 'erase'],
      items: [
        { x: 1, y: 2, type: 'battery', locked: true },
        { x: 2, y: 2, type: 'switch', locked: true, state: false, label: 'KEY' },
        { x: 1, y: 6, type: 'battery', locked: true },
        { x: 2, y: 6, type: 'switch', locked: true, state: true, label: 'LOCK' },
        { x: 11, y: 4, type: 'vault', locked: true, label: 'VAULT' }
      ],
      switches: [{ x: 2, y: 2 }, { x: 2, y: 6 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === (sw[0] && !sw[1]),
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Invert LOCK with a NOT Gate, then combine KEY and NOT(LOCK) in an AND Gate!',
      solvedMsg: 'Combining AND + NOT builds real security safeties!'
    },
    {
      id: 9,
      name: 'Piston Push',
      mission: 'Power BOTH the Lamp and the Laser Piston so it pushes the Crate onto the glowing pad!',
      tools: ['wire', 'bridge', 'erase'],
      items: [
        { x: 1, y: 4, type: 'battery', locked: true },
        { x: 2, y: 4, type: 'switch', locked: true, state: false, label: 'PUSH' },
        { x: 7, y: 4, type: 'piston', dir: 0, locked: true },
        { x: 8, y: 4, type: 'crate', locked: false },
        { x: 7, y: 1, type: 'lamp', locked: true, label: 'LAMP' }
      ],
      targetPads: [{ x: 9, y: 4 }],
      switches: [],
      check: (sim) => {
        const lampOn = sim.isPowered(7, 1);
        const crateOnPad = sim.grid[4][9] && sim.grid[4][9].type === 'crate';
        const ok = lampOn && crateOnPad;
        return {
          ok,
          msg: ok
            ? '⚡ Crate Pushed & Lamp Lit!'
            : `Lamp: ${lampOn ? 'ON' : 'OFF'} • Crate on Pad: ${crateOnPad ? 'YES' : 'NO'}`
        };
      },
      solvedMsg: 'Laser Pistons turn electricity into real mechanical motion!'
    },
    {
      id: 10,
      name: 'Three-Switch Super Lock',
      mission: 'Chain TWO AND Gates so the Vault opens ONLY when A, B, and C are ALL ON!',
      tools: ['wire', 'and', 'bridge', 'erase'],
      items: [
        { x: 1, y: 1, type: 'battery', locked: true },
        { x: 2, y: 1, type: 'switch', locked: true, state: false, label: 'A' },
        { x: 1, y: 4, type: 'battery', locked: true },
        { x: 2, y: 4, type: 'switch', locked: true, state: false, label: 'B' },
        { x: 1, y: 7, type: 'battery', locked: true },
        { x: 2, y: 7, type: 'switch', locked: true, state: false, label: 'C' },
        { x: 12, y: 4, type: 'vault', locked: true, label: 'VAULT' }
      ],
      switches: [{ x: 2, y: 1 }, { x: 2, y: 4 }, { x: 2, y: 7 }],
      truthTarget: (sw, sim) => sim.isPowered(12, 4) === (sw[0] && sw[1] && sw[2]),
      liveReq: (sim) => sim.isPowered(12, 4),
      hintWrong: 'Combine A & B in the first AND Gate, then feed its output + C into a second AND Gate!',
      solvedMsg: 'Chaining logic gates lets computers check dozens of rules at once!'
    },
    {
      id: 11,
      name: 'Smart Hallway (XOR)',
      mission: 'Use an XOR Gate (⊕) so the Lamp is ON only when UP and DOWN switches are DIFFERENT!',
      tools: ['wire', 'xor', 'erase'],
      items: [
        { x: 1, y: 2, type: 'battery', locked: true },
        { x: 2, y: 2, type: 'switch', locked: true, state: false, label: 'UP' },
        { x: 1, y: 6, type: 'battery', locked: true },
        { x: 2, y: 6, type: 'switch', locked: true, state: false, label: 'DOWN' },
        { x: 11, y: 4, type: 'lamp', locked: true, label: 'HALL' }
      ],
      switches: [{ x: 2, y: 2 }, { x: 2, y: 6 }],
      truthTarget: (sw, sim) => sim.isPowered(11, 4) === (sw[0] !== sw[1]),
      liveReq: (sim) => sim.isPowered(11, 4),
      hintWrong: 'Wire UP & DOWN into an XOR Gate (⊕), then flip just ONE switch ON!',
      solvedMsg: 'XOR is the secret behind hallway switches AND computer binary addition!'
    },
    {
      id: 12,
      name: 'Grand Neon Finale',
      mission: 'Power the whole City: Tower = (A OR B), Vault = (A AND B), Chime = (NOT C)!',
      tools: ['wire', 'bridge', 'and', 'or', 'not', 'erase'],
      items: [
        { x: 1, y: 1, type: 'battery', locked: true },
        { x: 2, y: 1, type: 'switch', locked: true, state: true, label: 'A' },
        { x: 1, y: 4, type: 'battery', locked: true },
        { x: 2, y: 4, type: 'switch', locked: true, state: true, label: 'B' },
        { x: 1, y: 7, type: 'battery', locked: true },
        { x: 2, y: 7, type: 'switch', locked: true, state: false, label: 'C' },
        { x: 12, y: 1, type: 'lamp', locked: true, label: 'OR' },
        { x: 12, y: 4, type: 'vault', locked: true, label: 'AND' },
        { x: 12, y: 7, type: 'chime', locked: true, note: 4, label: 'NOT' }
      ],
      switches: [{ x: 2, y: 1 }, { x: 2, y: 4 }, { x: 2, y: 7 }],
      truthTarget: (sw, sim) =>
        sim.isPowered(12, 1) === (sw[0] || sw[1]) &&
        sim.isPowered(12, 4) === (sw[0] && sw[1]) &&
        sim.isPowered(12, 7) === (!sw[2]),
      liveReq: (sim) => sim.isPowered(12, 1) && sim.isPowered(12, 4) && sim.isPowered(12, 7),
      hintWrong: 'Use Bridges to split A & B to both OR (Tower) and AND (Vault), and NOT C to Chime!',
      solvedMsg: 'MASTER ENGINEER! You powered up all of Neon Circuit City!'
    }
  ];

  // =========================================================================
  // CIRCUIT SIMULATOR ENGINE
  // =========================================================================
  class CircuitSim {
    constructor(grid) {
      this.grid = grid || this.createEmptyGrid();
      this.oscillating = false;
    }

    createEmptyGrid() {
      const g = [];
      for (let y = 0; y < GRID_H; y++) {
        g.push(new Array(GRID_W).fill(null));
      }
      return g;
    }

    cloneForTest() {
      const g = this.createEmptyGrid();
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.grid[y][x];
          if (c) g[y][x] = { ...c };
        }
      }
      return new CircuitSim(g);
    }

    inBounds(x, y) {
      return x >= 0 && x < GRID_W && y >= 0 && y < GRID_H;
    }

    isPowered(x, y) {
      if (!this.inBounds(x, y)) return false;
      const c = this.grid[y][x];
      return !!(c && c.powered);
    }

    // Can a cell emit passive/source power out direction d?
    static isTwoInputGate(type) {
      return type === 'and' || type === 'or' || type === 'xor';
    }

    static isGate(type) {
      return type === 'not' || type === 'and' || type === 'or' || type === 'xor';
    }

    // Check if neighbor (nx, ny) accepts/connects visually on side oppDir
    canConnectToSide(cell, side) {
      if (!cell) return false;
      const t = cell.type;
      if (t === 'wire' || t === 'battery' || t === 'switch' || t === 'button' ||
          t === 'lamp' || t === 'vault' || t === 'chime') {
        return true;
      }
      if (t === 'bridge') return true;
      if (t === 'piston') return side !== cell.dir;
      if (t === 'not') {
        return side === cell.dir || side === (cell.dir + 2) % 4;
      }
      if (CircuitSim.isTwoInputGate(t)) {
        return side === cell.dir || side === (cell.dir + 1) % 4 || side === (cell.dir + 3) % 4;
      }
      return false;
    }

    // Run one passive flood-fill pass and compute next gate states
    stepOnce() {
      // incoming[y][x] = bitmask of sides (0..3) receiving power
      const incoming = [];
      for (let y = 0; y < GRID_H; y++) {
        incoming.push(new Uint8Array(GRID_W));
      }

      // Reset bridge & passive powered flags
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.grid[y][x];
          if (!c) continue;
          c.poweredH = false;
          c.poweredV = false;
          if (!CircuitSim.isGate(c.type)) {
            c.powered = (c.type === 'battery');
          }
        }
      }

      // BFS queue of {x, y, fromDir} meaning power enters (x, y) on side fromDir
      const queue = [];
      const enqueueEdge = (sx, sy, outDir) => {
        const nx = sx + DX[outDir];
        const ny = sy + DY[outDir];
        if (!this.inBounds(nx, ny)) return;
        const nc = this.grid[ny][nx];
        if (!nc) return;
        const enterSide = (outDir + 2) % 4;
        if (!this.canConnectToSide(nc, enterSide)) return;
        const bit = 1 << enterSide;
        if (incoming[ny][nx] & bit) return;
        incoming[ny][nx] |= bit;
        queue.push({ x: nx, y: ny, enterSide });
      };

      // Seed active sources: batteries & currently powered gates
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.grid[y][x];
          if (!c) continue;
          if (c.type === 'battery') {
            for (let d = 0; d < 4; d++) enqueueEdge(x, y, d);
          } else if (CircuitSim.isGate(c.type) && c.powered) {
            enqueueEdge(x, y, c.dir);
          }
        }
      }

      // Propagate through passive conductors
      while (queue.length > 0) {
        const { x, y, enterSide } = queue.shift();
        const c = this.grid[y][x];
        if (!c) continue;

        if (c.type === 'wire') {
          c.powered = true;
          for (let d = 0; d < 4; d++) {
            if (d !== enterSide) enqueueEdge(x, y, d);
          }
        } else if (c.type === 'switch') {
          if (c.state) {
            c.powered = true;
            for (let d = 0; d < 4; d++) {
              if (d !== enterSide) enqueueEdge(x, y, d);
            }
          }
        } else if (c.type === 'button') {
          if (c.state || c.buttonTimer > 0) {
            c.powered = true;
            for (let d = 0; d < 4; d++) {
              if (d !== enterSide) enqueueEdge(x, y, d);
            }
          }
        } else if (c.type === 'bridge') {
          if (enterSide === 0 || enterSide === 2) {
            if (!c.poweredH) {
              c.poweredH = true;
              c.powered = true;
              enqueueEdge(x, y, (enterSide + 2) % 4);
            }
          } else {
            if (!c.poweredV) {
              c.poweredV = true;
              c.powered = true;
              enqueueEdge(x, y, (enterSide + 2) % 4);
            }
          }
        }
      }

      // Update consumers & evaluate gates
      let gateChanged = false;
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.grid[y][x];
          if (!c) continue;
          const mask = incoming[y][x];

          if (c.type === 'lamp' || c.type === 'vault' || c.type === 'chime') {
            c.powered = mask !== 0;
          } else if (c.type === 'piston') {
            const nonFrontMask = mask & ~(1 << c.dir);
            c.powered = nonFrontMask !== 0;
          } else if (c.type === 'not') {
            const backSide = (c.dir + 2) % 4;
            c.inSingle = !!(mask & (1 << backSide));
            const next = !c.inSingle;
            if (next !== c.powered) {
              c.powered = next;
              gateChanged = true;
            }
          } else if (CircuitSim.isTwoInputGate(c.type)) {
            const sideA = (c.dir + 3) % 4; // top when pointing right
            const sideB = (c.dir + 1) % 4; // bottom when pointing right
            c.inA = !!(mask & (1 << sideA));
            c.inB = !!(mask & (1 << sideB));
            let next = false;
            if (c.type === 'and') next = c.inA && c.inB;
            else if (c.type === 'or') next = c.inA || c.inB;
            else if (c.type === 'xor') next = c.inA !== c.inB;
            if (next !== c.powered) {
              c.powered = next;
              gateChanged = true;
            }
          }
        }
      }

      return gateChanged;
    }

    evaluate(maxIters = 18) {
      let changed = true;
      let iter = 0;
      while (changed && iter < maxIters) {
        changed = this.stepOnce();
        iter++;
      }
      this.oscillating = changed;
      return !changed;
    }
  }

  // =========================================================================
  // MAIN GAME CONTROLLER
  // =========================================================================
  class NeonCircuitCity {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();

      this.sim = new CircuitSim();
      this.mode = 'puzzle'; // 'puzzle' | 'sandbox'
      this.levelIdx = 0;
      this.selectedTool = 'wire';
      this.placeDir = 0;
      this.hoverCell = null;
      this.isPointerDown = false;
      this.pointerButton = 0;
      this.lastDraggedCell = null;

      this.stars = this.loadStars();
      this.levelSolved = false;
      this.suppressSolvedModal = false;

      this.time = 0;
      this.lastFrame = performance.now();
      this.oscTimer = 0;
      this.confetti = [];
      this.sparks = [];
      this.soundWaves = [];
      this.toastTimer = 0;

      // Layout metrics
      this.cellSize = 64;
      this.offsetX = 0;
      this.offsetY = 0;

      this.bindUI();
      this.bindCanvasEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());

      this.initFromQuery();
      this.loop(performance.now());
    }

    loadStars() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      } catch {
        return {};
      }
    }

    saveStar(levelId) {
      this.stars[levelId] = 3;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.stars));
      } catch {
        // ignore storage errors
      }
    }

    // =======================================================================
    // URL ?shot= HOOKS & STARTUP
    // =======================================================================
    snapPoweredAnims() {
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c) continue;
          if (c.type === 'vault' && c.powered) c.vaultOpenAnim = 1;
          if (c.type === 'piston' && c.powered) c.pistonAnim = 1;
        }
      }
    }

    initFromQuery() {
      const params = new URLSearchParams(window.location.search);
      const shot = params.get('shot');

      if (shot === 'title') {
        this.mode = 'sandbox';
        this.loadPreset('showcase');
        this.snapPoweredAnims();
        this.showOverlay('overlay-title');
        this.updateUI();
        return;
      }

      if (shot === 'puzzle') {
        this.suppressSolvedModal = true;
        this.loadLevel(4); // Level 5: Secret AND Vault
        this.buildLevel5DemoWiring(true, true);
        this.snapPoweredAnims();
        this.selectTool('and');
        this.hideAllOverlays();
        this.updateUI();
        return;
      }

      if (shot === 'solved') {
        this.loadLevel(4); // Level 5: Secret AND Vault
        this.buildLevel5DemoWiring(true, true);
        this.snapPoweredAnims();
        this.levelSolved = true;
        this.spawnConfetti(110);
        // Advance confetti slightly so it is visible across the viewport immediately
        for (const p of this.confetti) {
          p.y = Math.random() * GRID_H * this.cellSize;
        }
        this.showSolvedOverlay();
        this.updateUI();
        return;
      }

      if (shot === 'sandbox') {
        this.enterSandbox('showcase');
        this.snapPoweredAnims();
        this.selectTool('xor');
        this.hideAllOverlays();
        this.updateUI();
        return;
      }

      // Normal launch: show Title screen over animated glowing city circuit
      this.mode = 'sandbox';
      this.loadPreset('showcase');
      this.snapPoweredAnims();
      this.showOverlay('overlay-title');
      this.updateUI();
    }

    buildLevel5DemoWiring(swA, swB) {
      const g = this.sim.grid;
      g[2][2].state = swA;
      g[6][2].state = swB;
      // Top wire from (3,2) to (6,2) down to (6,3)
      for (let x = 3; x <= 6; x++) g[2][x] = makeCell('wire');
      g[3][6] = makeCell('wire');
      // Bottom wire from (3,6) to (6,6) up to (6,5)
      for (let x = 3; x <= 6; x++) g[6][x] = makeCell('wire');
      g[5][6] = makeCell('wire');
      // AND gate at (6,4) pointing Right
      g[4][6] = makeCell('and', { dir: 0 });
      // Output wire from (7,4) to (10,4) into Vault at (11,4)
      for (let x = 7; x <= 10; x++) g[4][x] = makeCell('wire');
      this.evaluateCircuit(false);
    }

    // =======================================================================
    // LEVEL & SANDBOX LOADING
    // =======================================================================
    loadLevel(idx) {
      this.mode = 'puzzle';
      this.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      this.levelSolved = false;
      this.confetti = [];
      this.soundWaves = [];
      this.sim.grid = this.sim.createEmptyGrid();

      const lvl = LEVELS[this.levelIdx];
      for (const item of lvl.items) {
        this.sim.grid[item.y][item.x] = makeCell(item.type, item);
      }

      this.selectedTool = lvl.tools[0];
      this.placeDir = 0;
      this.hideAllOverlays();
      this.evaluateCircuit(false);
      this.renderPalette();
      this.updateUI();
    }

    enterSandbox(presetName = 'halfadder') {
      this.mode = 'sandbox';
      this.levelSolved = false;
      this.confetti = [];
      this.selectedTool = 'wire';
      this.placeDir = 0;
      this.hideAllOverlays();
      this.loadPreset(presetName);
      this.renderPalette();
      this.updateUI();
    }

    loadPreset(name) {
      const g = this.sim.createEmptyGrid();
      this.sim.grid = g;
      const put = (x, y, type, opts = {}) => {
        if (x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
          g[y][x] = makeCell(type, opts);
        }
      };
      const wireH = (x1, x2, y) => {
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) put(x, y, 'wire');
      };
      const wireV = (x, y1, y2) => {
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) put(x, y, 'wire');
      };

      if (name === 'halfadder') {
        // Binary Half-Adder: A & B -> XOR (SUM Lamp) + AND (CARRY Vault)
        put(1, 2, 'battery');
        put(2, 2, 'switch', { state: true, label: 'A' });
        put(1, 6, 'battery');
        put(2, 6, 'switch', { state: false, label: 'B' });

        // Top rail to XOR (7,3)
        wireH(3, 7, 2);
        // Tap A down through bridge at (5,6) to AND (7,7)? Even cleaner:
        // XOR at (7,3): inputs (7,2) and (7,4). Output (8,3) -> Lamp (11,3)
        put(7, 3, 'xor', { dir: 0 });
        wireH(8, 10, 3);
        put(11, 3, 'lamp', { label: 'SUM' });

        // AND at (7,6): inputs (7,5) and (7,7). Output (8,6) -> Vault (11,6)
        put(7, 6, 'and', { dir: 0 });
        wireH(8, 10, 6);
        put(11, 6, 'vault', { label: 'CARRY' });

        // Connect A (2,2) -> (5,2) -> down to (5,5) -> (7,5)
        wireV(5, 3, 5);
        wireH(5, 7, 5);

        // Connect B (2,6) -> (3,6) -> up to (3,4) -> bridge at (5,4) -> (7,4)
        put(3, 6, 'wire');
        wireV(3, 4, 6);
        wireH(3, 7, 4);
        put(5, 4, 'bridge');

        // Connect B (3,6) -> down to (3,7) -> (7,7)
        put(3, 7, 'wire');
        wireH(3, 7, 7);
      } else if (name === 'vault') {
        // Security Vault: (KEY AND CODE) AND (NOT ALARM) -> Vault + Lamp + Chime
        put(1, 1, 'battery');
        put(2, 1, 'switch', { state: true, label: 'KEY' });
        put(1, 3, 'battery');
        put(2, 3, 'switch', { state: true, label: 'CODE' });
        put(1, 6, 'battery');
        put(2, 6, 'switch', { state: false, label: 'ALARM' });

        wireH(3, 5, 1);
        wireH(3, 5, 3);
        put(5, 2, 'and', { dir: 0 });
        wireH(6, 8, 2);
        wireV(8, 2, 3);

        wireH(3, 4, 6);
        put(5, 6, 'not', { dir: 0 });
        wireH(6, 8, 6);
        wireV(8, 5, 6);

        put(8, 4, 'and', { dir: 0 });
        wireH(9, 11, 4);
        put(12, 4, 'vault', { label: 'VAULT' });
        wireV(10, 2, 6);
        put(10, 1, 'lamp', { label: 'SAFE' });
        put(10, 7, 'chime', { note: 2, label: 'PING' });
      } else if (name === 'disco') {
        // 3-NOT-gate Ring Oscillator driving Lamps & Chimes
        put(5, 2, 'not', { dir: 0 });
        wireH(6, 8, 2);
        put(8, 3, 'wire');
        put(8, 4, 'not', { dir: 1 });
        put(8, 5, 'wire');
        wireH(6, 8, 6);
        put(5, 6, 'not', { dir: 2 });
        wireH(3, 4, 6);
        wireV(3, 2, 6);
        put(4, 2, 'wire');

        // Tap lamps & chimes around the ring
        wireH(9, 11, 2);
        put(12, 2, 'lamp', { label: 'BEAT' });
        put(10, 3, 'chime', { note: 0 });

        wireH(9, 11, 6);
        put(12, 6, 'chime', { note: 2 });
        put(10, 5, 'lamp', { label: 'GLOW' });

        wireH(1, 2, 4);
        put(1, 3, 'lamp', { label: 'PULSE' });
        put(1, 5, 'chime', { note: 4 });
      } else if (name === 'showcase') {
        // Rich Neon City Contraption (zero wire shorts):
        // OR Tower + AND Vault + NOT Chime/City + XOR Lamp with Switch D!
        put(0, 0, 'battery');
        put(1, 0, 'switch', { state: true, label: 'A' });
        put(0, 3, 'battery');
        put(1, 3, 'switch', { state: true, label: 'B' });
        put(0, 7, 'battery');
        put(1, 7, 'switch', { state: false, label: 'NIGHT' });

        // Net A: (2,0)-(5,0) into OR top, and branched down (3,1)-(3,5)-(8,5) via Bridge (3,3) into AND bottom
        wireH(2, 5, 0);
        wireV(3, 1, 5);
        wireH(3, 8, 5);

        // Net B: (2,3)-(8,3) across Bridge (3,3) into AND top (8,3), tapped up at (5,2) into OR bottom
        wireH(2, 8, 3);
        put(3, 3, 'bridge');
        put(5, 2, 'wire');

        // OR gate at (5,1) -> Tower Lamp at (12,1) (clean gap on y=0 and y=2 for x=6..11)
        put(5, 1, 'or', { dir: 0 });
        wireH(6, 11, 1);
        put(12, 1, 'lamp', { label: 'TOWER' });

        // AND gate at (8,4) -> Vault at (12,4)
        put(8, 4, 'and', { dir: 0 });
        wireH(9, 11, 4);
        put(12, 4, 'vault', { label: 'VAULT' });

        // NOT gate at (4,7) -> Chime (6,8) + City Lamp (12,8) + XOR bottom (10,7)
        wireH(2, 3, 7);
        put(4, 7, 'not', { dir: 0 });
        wireH(5, 10, 7);
        put(6, 8, 'chime', { note: 3, label: 'CHIME' });
        wireH(10, 11, 8);
        put(12, 8, 'lamp', { label: 'CITY' });

        // XOR gate at (10,6): top from Switch D (10,5), bottom from NOT (10,7) -> XOR Lamp (12,6)
        // Row y=7 at x=11..12 is empty so XOR output (11,6) never shorts with NOT output (11,8)
        put(10, 5, 'switch', { state: false, label: 'D' });
        put(10, 6, 'xor', { dir: 0 });
        put(11, 6, 'wire');
        put(12, 6, 'lamp', { label: 'XOR' });
      }

      this.evaluateCircuit(false);
    }

    // =======================================================================
    // SIMULATION & GOAL VERIFICATION
    // =======================================================================
    evaluateCircuit(triggerAudio = true) {
      // Snapshot previous chime/vault/piston states for audio & animations
      const prevVault = [];
      const prevChime = [];
      const prevPiston = [];
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c) continue;
          if (c.type === 'vault' && c.powered) prevVault.push(`${x},${y}`);
          if (c.type === 'chime' && c.powered) prevChime.push(`${x},${y}`);
          if (c.type === 'piston' && c.powered) prevPiston.push(`${x},${y}`);
        }
      }

      this.sim.evaluate();

      // Handle piston crate pushing & rising-edge effects
      let crateMoved = false;
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c) continue;
          const key = `${x},${y}`;

          if (c.type === 'vault' && c.powered && !prevVault.includes(key)) {
            if (triggerAudio) this.sound.playVaultOpen();
            this.spawnSparkBurst(x, y, '#4ade80', 14);
          }

          if (c.type === 'chime' && c.powered && !prevChime.includes(key)) {
            if (triggerAudio) this.sound.playChime(c.note);
            this.soundWaves.push({ x, y, r: 0.2, alpha: 1, color: '#e879f9' });
          }

          if (c.type === 'piston' && c.powered && !prevPiston.includes(key)) {
            const fx = x + DX[c.dir];
            const fy = y + DY[c.dir];
            const px = fx + DX[c.dir];
            const py = fy + DY[c.dir];
            if (this.sim.inBounds(fx, fy) && this.sim.inBounds(px, py)) {
              const front = this.sim.grid[fy][fx];
              const dest = this.sim.grid[py][px];
              if (front && front.type === 'crate' && (!dest || dest.type === 'button')) {
                if (dest && dest.type === 'button') {
                  dest.state = true; // crate weights down button!
                } else {
                  this.sim.grid[py][px] = front;
                  this.sim.grid[fy][fx] = null;
                }
                crateMoved = true;
                this.spawnSparkBurst(px, py, '#fbbf24', 10);
              }
            }
          }
        }
      }

      if (crateMoved) {
        this.sim.evaluate();
      }

      if (this.mode === 'puzzle') {
        this.checkLevelGoal(triggerAudio);
      }
      this.updateGoalPill();
    }

    verifyLevelTruthTable(lvl) {
      const swList = lvl.switches || [];
      if (swList.length === 0) return { truthOk: true, liveOk: true };

      const total = 1 << swList.length;
      for (let mask = 0; mask < total; mask++) {
        const clone = this.sim.cloneForTest();
        const states = [];
        for (let i = 0; i < swList.length; i++) {
          const val = !!(mask & (1 << i));
          states.push(val);
          const cell = clone.grid[swList[i].y][swList[i].x];
          if (cell) cell.state = val;
        }
        clone.evaluate();
        if (!lvl.truthTarget(states, clone)) {
          return { truthOk: false, liveOk: false };
        }
      }
      const liveOk = lvl.liveReq ? lvl.liveReq(this.sim) : true;
      return { truthOk: true, liveOk };
    }

    checkLevelGoal(triggerAudio) {
      const lvl = LEVELS[this.levelIdx];
      let solved = false;
      if (lvl.check) {
        solved = lvl.check(this.sim).ok;
      } else if (lvl.truthTarget) {
        const res = this.verifyLevelTruthTable(lvl);
        solved = res.truthOk && res.liveOk;
      }

      if (solved && !this.levelSolved) {
        this.levelSolved = true;
        this.saveStar(lvl.id);
        this.spawnConfetti(95);
        if (triggerAudio) this.sound.playVictory();
        if (!this.suppressSolvedModal) {
          setTimeout(() => {
            if (this.levelSolved && this.mode === 'puzzle') {
              this.showSolvedOverlay();
            }
          }, 520);
        }
      }
    }

    updateGoalPill() {
      const pill = document.getElementById('goal-pill');
      if (this.mode === 'sandbox') {
        pill.className = 'goal-pill ok';
        pill.textContent = '🛠️ Free-Build Mode — All Components Unlocked!';
        return;
      }
      const lvl = LEVELS[this.levelIdx];
      if (lvl.check) {
        const res = lvl.check(this.sim);
        pill.className = res.ok ? 'goal-pill ok' : 'goal-pill';
        pill.textContent = res.msg;
      } else if (lvl.truthTarget) {
        const res = this.verifyLevelTruthTable(lvl);
        if (res.truthOk && res.liveOk) {
          pill.className = 'goal-pill ok';
          pill.textContent = '✅ Logic Verified & Powered!';
        } else if (res.truthOk && !res.liveOk) {
          pill.className = 'goal-pill warn';
          pill.textContent = '⚡ Circuit Ready! Flip Switches to Test!';
        } else {
          pill.className = 'goal-pill';
          pill.textContent = '🔌 Wire the logic gate & test switches';
        }
      }
    }

    // =======================================================================
    // UI BINDING & PALETTE
    // =======================================================================
    bindUI() {
      document.getElementById('btn-home').addEventListener('click', () => {
        this.showOverlay('overlay-title');
      });

      document.getElementById('btn-play-puzzles').addEventListener('click', () => {
        this.suppressSolvedModal = false;
        this.loadLevel(this.levelIdx);
      });

      document.getElementById('btn-play-sandbox').addEventListener('click', () => {
        this.enterSandbox('halfadder');
      });

      document.getElementById('btn-sandbox').addEventListener('click', () => {
        if (this.mode === 'sandbox') {
          this.loadLevel(this.levelIdx);
        } else {
          this.enterSandbox('halfadder');
        }
      });

      document.getElementById('btn-levels').addEventListener('click', () => {
        this.renderLevelSelect();
        this.showOverlay('overlay-levels');
      });

      document.getElementById('btn-close-levels').addEventListener('click', () => {
        this.hideAllOverlays();
      });

      document.getElementById('btn-levels-sandbox').addEventListener('click', () => {
        this.enterSandbox('halfadder');
      });

      document.getElementById('btn-rotate').addEventListener('click', () => this.rotatePlacement());
      document.getElementById('btn-reset').addEventListener('click', () => {
        if (this.mode === 'puzzle') {
          this.loadLevel(this.levelIdx);
        } else {
          this.sim.grid = this.sim.createEmptyGrid();
          this.evaluateCircuit(false);
        }
        this.showToast('Circuit Reset!');
      });

      document.getElementById('btn-test').addEventListener('click', () => this.runTestAction());
      document.getElementById('btn-mute').addEventListener('click', () => this.toggleMute());

      document.getElementById('btn-next-level').addEventListener('click', () => {
        this.suppressSolvedModal = false;
        if (this.levelIdx < LEVELS.length - 1) {
          this.loadLevel(this.levelIdx + 1);
        } else {
          this.enterSandbox('showcase');
        }
      });

      document.getElementById('btn-keep-tinkering').addEventListener('click', () => {
        this.hideAllOverlays();
      });

      document.getElementById('btn-clear-grid').addEventListener('click', () => {
        this.sim.grid = this.sim.createEmptyGrid();
        this.evaluateCircuit(false);
        this.showToast('Grid Cleared!');
      });

      document.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const preset = btn.getAttribute('data-preset');
          this.loadPreset(preset);
          this.showToast(`Loaded ${btn.textContent.trim()}!`);
        });
      });

      window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        const k = e.key.toLowerCase();
        if (k === 'r') {
          this.rotatePlacement();
        } else if (k === 'm') {
          this.toggleMute();
        } else if (e.code === 'Space') {
          e.preventDefault();
          this.runTestAction();
        } else if (k >= '1' && k <= '9') {
          const idx = parseInt(k, 10) - 1;
          const tools = this.getAvailableTools();
          if (idx < tools.length) this.selectTool(tools[idx]);
        } else if (k === 'escape') {
          this.hideAllOverlays();
        }
      });
    }

    getAvailableTools() {
      return this.mode === 'sandbox' ? SANDBOX_TOOLS : LEVELS[this.levelIdx].tools;
    }

    renderPalette() {
      const wrap = document.getElementById('palette-tools');
      wrap.innerHTML = '';
      const tools = this.getAvailableTools();

      tools.forEach((t, idx) => {
        const info = COMPONENT_INFO[t];
        const btn = document.createElement('button');
        btn.className = 'tool-btn' + (t === 'erase' ? ' erase-btn' : '') + (this.selectedTool === t ? ' selected' : '');
        btn.dataset.tool = t;
        btn.innerHTML = `
          ${idx < 9 ? `<span class="tool-key">${idx + 1}</span>` : ''}
          <span class="tool-icon" style="color:${info.color}">${info.icon}</span>
          <span class="tool-label">${info.name}</span>
        `;
        btn.addEventListener('click', () => this.selectTool(t));
        wrap.appendChild(btn);
      });

      const presets = document.getElementById('sandbox-presets');
      presets.classList.toggle('visible', this.mode === 'sandbox');
      this.renderGateCard();
    }

    selectTool(tool) {
      this.selectedTool = tool;
      document.querySelectorAll('.tool-btn').forEach((b) => {
        b.classList.toggle('selected', b.dataset.tool === tool);
      });
      this.renderGateCard();
    }

    renderGateCard() {
      const card = document.getElementById('gate-card');
      const info = COMPONENT_INFO[this.selectedTool];
      if (!info) {
        card.innerHTML = '';
        return;
      }
      let truthHtml = '';
      if (info.truth) {
        truthHtml = `<span class="truth-pills">${info.truth
          .map((row) => `<span class="tt-chip${row.on ? ' on' : ''}">${row.label}</span>`)
          .join('')}</span>`;
      }
      const rotNote = (CircuitSim.isGate(this.selectedTool) || this.selectedTool === 'piston')
        ? ` <span style="color:#38bdf8;font-weight:700;">[Facing ${DIR_NAMES[this.placeDir]}]</span>`
        : '';
      card.innerHTML = `
        <span class="gate-tip-name">${info.icon} ${info.name}:</span>
        <span>${info.tip}${rotNote}</span>
        ${truthHtml}
      `;
    }

    renderLevelSelect() {
      const grid = document.getElementById('level-grid');
      grid.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const tile = document.createElement('div');
        tile.className = 'lvl-tile' + (this.mode === 'puzzle' && this.levelIdx === idx ? ' current' : '');
        const starStr = this.stars[lvl.id] ? '⭐⭐⭐' : '☆☆☆';
        tile.innerHTML = `
          <div class="lvl-num"><span>LVL ${lvl.id}</span><span>${starStr}</span></div>
          <div class="lvl-name">${lvl.name}</div>
        `;
        tile.addEventListener('click', () => {
          this.suppressSolvedModal = false;
          this.loadLevel(idx);
        });
        grid.appendChild(tile);
      });
    }

    updateUI() {
      const lvlLabel = document.getElementById('level-label');
      const missionTag = document.getElementById('mission-tag');
      const missionDesc = document.getElementById('mission-desc');
      const sandboxBtn = document.getElementById('btn-sandbox');

      if (this.mode === 'sandbox') {
        lvlLabel.textContent = 'SANDBOX MODE';
        missionTag.textContent = 'SANDBOX';
        missionDesc.textContent = 'Build anything! Try a Preset contraption or invent your own neon machine!';
        sandboxBtn.textContent = '🧩 Puzzles';
      } else {
        const lvl = LEVELS[this.levelIdx];
        lvlLabel.textContent = `LVL ${lvl.id}/12: ${lvl.name}`;
        missionTag.textContent = `LEVEL ${lvl.id}`;
        missionDesc.textContent = lvl.mission;
        sandboxBtn.textContent = '🛠️ Sandbox';
      }
      this.renderPalette();
      this.updateGoalPill();
    }

    showOverlay(id) {
      this.hideAllOverlays();
      const el = document.getElementById(id);
      if (el) el.classList.add('visible');
    }

    hideAllOverlays() {
      document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('visible'));
    }

    showSolvedOverlay() {
      const lvl = LEVELS[this.levelIdx];
      document.getElementById('solved-title').textContent =
        this.levelIdx === LEVELS.length - 1 ? 'CITY POWERED UP!' : `LEVEL ${lvl.id} COMPLETE!`;
      document.getElementById('solved-desc').textContent = lvl.solvedMsg;
      document.getElementById('btn-next-level').textContent =
        this.levelIdx === LEVELS.length - 1 ? 'Open Sandbox 🛠️' : 'Next Level ➜';
      this.showOverlay('overlay-solved');
    }

    showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
    }

    rotatePlacement() {
      this.placeDir = (this.placeDir + 1) % 4;
      this.sound.playRotate();
      if (this.hoverCell) {
        const c = this.sim.grid[this.hoverCell.y][this.hoverCell.x];
        if (c && !c.locked && (CircuitSim.isGate(c.type) || c.type === 'piston')) {
          c.dir = (c.dir + 1) % 4;
          this.evaluateCircuit(true);
        }
      }
      this.renderGateCard();
      this.showToast(`Direction: ${DIR_NAMES[this.placeDir]}`);
    }

    toggleMute() {
      this.sound.muted = !this.sound.muted;
      document.getElementById('btn-mute').textContent = this.sound.muted ? '🔇' : '🔊';
    }

    runTestAction() {
      this.evaluateCircuit(true);
      if (this.mode === 'puzzle') {
        const lvl = LEVELS[this.levelIdx];
        if (lvl.truthTarget) {
          const res = this.verifyLevelTruthTable(lvl);
          if (!res.truthOk) {
            this.showToast(lvl.hintWrong || 'Check your wiring and try again!');
          } else if (!res.liveOk) {
            this.showToast('Circuit logic is right! Flip the Switches to activate!');
          } else {
            this.showToast('✅ Circuit Verified!');
          }
        } else if (lvl.check) {
          const res = lvl.check(this.sim);
          this.showToast(res.ok ? '✅ Goal Achieved!' : res.msg);
        }
      } else {
        this.showToast('⚡ Circuit Pulsed!');
      }
    }

    // =======================================================================
    // CANVAS INPUT HANDLING (MOUSE + TOUCH)
    // =======================================================================
    resize() {
      const wrap = document.getElementById('stage-wrap');
      const rect = wrap.getBoundingClientRect();
      const padW = Math.max(320, rect.width - 24);
      const padH = Math.max(240, rect.height - 16);

      const cs = Math.floor(Math.min(padW / GRID_W, padH / GRID_H));
      this.cellSize = Math.max(34, Math.min(82, cs));
      const cssW = this.cellSize * GRID_W;
      const cssH = this.cellSize * GRID_H;

      const dpr = window.devicePixelRatio || 1;
      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    getCellFromEvent(e) {
      const rect = this.canvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) / this.cellSize;
      const cy = (e.clientY - rect.top) / this.cellSize;
      const x = Math.floor(cx);
      const y = Math.floor(cy);
      if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return null;
      return { x, y };
    }

    bindCanvasEvents() {
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('pointerdown', (e) => {
        this.canvas.setPointerCapture(e.pointerId);
        const cell = this.getCellFromEvent(e);
        if (!cell) return;
        this.isPointerDown = true;
        this.pointerButton = e.button;
        this.lastDraggedCell = `${cell.x},${cell.y}`;
        this.handleCellAction(cell.x, cell.y, e.button === 2, true);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const cell = this.getCellFromEvent(e);
        this.hoverCell = cell;
        if (!this.isPointerDown || !cell) return;
        const key = `${cell.x},${cell.y}`;
        if (key === this.lastDraggedCell) return;
        this.lastDraggedCell = key;
        // Allow smooth dragging for wire and erase
        if (this.pointerButton === 2 || this.selectedTool === 'erase' || this.selectedTool === 'wire') {
          this.handleCellAction(cell.x, cell.y, this.pointerButton === 2, false);
        }
      });

      const endPtr = () => {
        this.isPointerDown = false;
        this.lastDraggedCell = null;
      };
      this.canvas.addEventListener('pointerup', endPtr);
      this.canvas.addEventListener('pointercancel', endPtr);
      this.canvas.addEventListener('pointerleave', () => {
        this.hoverCell = null;
      });
    }

    handleCellAction(x, y, isRightClick, isInitialClick) {
      const existing = this.sim.grid[y][x];

      // Right-click or Erase tool
      if (isRightClick || this.selectedTool === 'erase') {
        if (existing && !existing.locked) {
          this.sim.grid[y][x] = null;
          this.sound.playErase();
          this.evaluateCircuit(true);
        } else if (existing && existing.locked && isInitialClick) {
          this.showToast('🔒 Mission part is locked in place!');
        }
        return;
      }

      // Clicking an existing interactive part on initial click
      if (existing && isInitialClick) {
        if (existing.type === 'switch') {
          existing.state = !existing.state;
          this.sound.playSwitch(existing.state);
          this.spawnSparkBurst(x, y, existing.state ? '#22c55e' : '#64748b', 8);
          this.evaluateCircuit(true);
          if (existing.state && !existing.powered && this.mode === 'sandbox') {
            this.showToast('💡 Tip: Connect a ⚡ Battery to power this Switch!');
          }
          return;
        }
        if (existing.type === 'button') {
          existing.buttonTimer = 2.0;
          this.sound.playSwitch(true);
          this.spawnSparkBurst(x, y, '#fb923c', 8);
          this.evaluateCircuit(true);
          return;
        }
        if (existing.type === 'chime' && this.selectedTool !== 'wire') {
          existing.note = (existing.note + 1) % CHIME_NOTES.length;
          this.sound.playChime(existing.note);
          this.showToast(`🎵 Chime Note: ${CHIME_NAMES[existing.note]}`);
          return;
        }
        if (!existing.locked && existing.type === this.selectedTool &&
            (CircuitSim.isGate(existing.type) || existing.type === 'piston')) {
          existing.dir = (existing.dir + 1) % 4;
          this.sound.playRotate();
          this.evaluateCircuit(true);
          return;
        }
        if (existing.locked) {
          this.showToast('🔒 Mission part is locked!');
          return;
        }
      }

      // Don't overwrite locked cells while dragging
      if (existing && existing.locked) return;
      // Avoid redundant re-placement of identical wire while dragging
      if (!isInitialClick && existing && existing.type === this.selectedTool) return;

      this.sim.grid[y][x] = makeCell(this.selectedTool, {
        dir: this.placeDir,
        state: false
      });
      this.sound.playPlace();
      this.spawnSparkBurst(x, y, COMPONENT_INFO[this.selectedTool].color, 6);
      this.evaluateCircuit(true);
    }

    // =======================================================================
    // PARTICLES & EFFECTS
    // =======================================================================
    spawnSparkBurst(gx, gy, color, count = 8) {
      const cx = (gx + 0.5) * this.cellSize;
      const cy = (gy + 0.5) * this.cellSize;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 40 + Math.random() * 90;
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color
        });
      }
    }

    spawnConfetti(count = 80) {
      const colors = ['#22d3ee', '#f59e0b', '#22c55e', '#e879f9', '#fde047', '#fb7185'];
      const w = GRID_W * this.cellSize;
      const h = GRID_H * this.cellSize;
      for (let i = 0; i < count; i++) {
        this.confetti.push({
          x: Math.random() * w,
          y: -10 - Math.random() * h * 0.4,
          vx: (Math.random() - 0.5) * 120,
          vy: 90 + Math.random() * 160,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8,
          size: 6 + Math.random() * 6,
          color: colors[i % colors.length]
        });
      }
    }

    // =======================================================================
    // UPDATE & RENDER LOOP
    // =======================================================================
    loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.time += dt;

      this.update(dt);
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      // Update button timers & smooth door/piston animations
      let needReeval = false;
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c) continue;
          if (c.type === 'button' && c.buttonTimer > 0) {
            c.buttonTimer -= dt;
            if (c.buttonTimer <= 0) {
              c.buttonTimer = 0;
              needReeval = true;
            }
          }
          if (c.type === 'vault') {
            const target = c.powered ? 1 : 0;
            c.vaultOpenAnim += (target - c.vaultOpenAnim) * Math.min(1, dt * 8);
          }
          if (c.type === 'piston') {
            const target = c.powered ? 1 : 0;
            c.pistonAnim += (target - c.pistonAnim) * Math.min(1, dt * 10);
          }
        }
      }
      if (needReeval) this.evaluateCircuit(false);

      // Oscillating clock loops (e.g., Disco Chime Loop)
      if (this.sim.oscillating) {
        this.oscTimer += dt;
        if (this.oscTimer >= 0.32) {
          this.oscTimer = 0;
          this.sim.stepOnce();
          // Trigger chimes on rising edges
          for (let y = 0; y < GRID_H; y++) {
            for (let x = 0; x < GRID_W; x++) {
              const c = this.sim.grid[y][x];
              if (c && c.type === 'chime' && c.powered) {
                this.soundWaves.push({ x, y, r: 0.2, alpha: 0.9, color: '#e879f9' });
              }
            }
          }
        }
      }

      // Sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }

      // Soundwaves
      for (let i = this.soundWaves.length - 1; i >= 0; i--) {
        const w = this.soundWaves[i];
        w.r += dt * 2.2;
        w.alpha -= dt * 1.4;
        if (w.alpha <= 0) this.soundWaves.splice(i, 1);
      }

      // Confetti
      const maxH = GRID_H * this.cellSize + 30;
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const p = this.confetti[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > maxH) {
          if (this.levelSolved) {
            p.y = -12;
            p.x = Math.random() * GRID_W * this.cellSize;
          } else {
            this.confetti.splice(i, 1);
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const cs = this.cellSize;
      const w = GRID_W * cs;
      const h = GRID_H * cs;

      // Background
      ctx.fillStyle = '#070d1a';
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural blueprint grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= GRID_W; x++) {
        ctx.moveTo(x * cs + 0.5, 0);
        ctx.lineTo(x * cs + 0.5, h);
      }
      for (let y = 0; y <= GRID_H; y++) {
        ctx.moveTo(0, y * cs + 0.5);
        ctx.lineTo(w, y * cs + 0.5);
      }
      ctx.stroke();

      // Grid intersection dots
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      for (let y = 1; y < GRID_H; y++) {
        for (let x = 1; x < GRID_W; x++) {
          ctx.fillRect(x * cs - 1, y * cs - 1, 2, 2);
        }
      }

      // Draw Target Pads (e.g. Level 9 Piston Push)
      if (this.mode === 'puzzle') {
        const lvl = LEVELS[this.levelIdx];
        if (lvl.targetPads) {
          for (const pad of lvl.targetPads) {
            this.drawTargetPad(ctx, pad.x, pad.y, cs);
          }
        }
      }

      // Hover highlight
      if (this.hoverCell) {
        const { x, y } = this.hoverCell;
        ctx.fillStyle = this.selectedTool === 'erase'
          ? 'rgba(251, 113, 133, 0.14)'
          : 'rgba(34, 211, 238, 0.11)';
        ctx.fillRect(x * cs + 2, y * cs + 2, cs - 4, cs - 4);
        ctx.strokeStyle = this.selectedTool === 'erase'
          ? 'rgba(251, 113, 133, 0.55)'
          : 'rgba(34, 211, 238, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x * cs + 2, y * cs + 2, cs - 4, cs - 4);
      }

      // First pass: wires & bridges
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c) continue;
          if (c.type === 'wire') this.drawWire(ctx, x, y, c, cs);
          else if (c.type === 'bridge') this.drawBridge(ctx, x, y, c, cs);
        }
      }

      // Second pass: components & devices
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const c = this.sim.grid[y][x];
          if (!c || c.type === 'wire' || c.type === 'bridge') continue;
          this.drawComponent(ctx, x, y, c, cs);
        }
      }

      // Soundwaves
      for (const sw of this.soundWaves) {
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc((sw.x + 0.5) * cs, (sw.y + 0.5) * cs, sw.r * cs, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sparks
      for (const s of this.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Confetti
      for (const p of this.confetti) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    drawTargetPad(ctx, gx, gy, cs) {
      const x = gx * cs;
      const y = gy * cs;
      const pulse = 0.55 + 0.35 * Math.sin(this.time * 4);
      ctx.save();
      ctx.fillStyle = `rgba(34, 197, 94, ${0.12 + pulse * 0.1})`;
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 6, y + 6, cs - 12, cs - 12);
      ctx.fillRect(x + 6, y + 6, cs - 12, cs - 12);
      ctx.setLineDash([]);
      ctx.fillStyle = '#86efac';
      ctx.font = `800 ${Math.max(10, cs * 0.17)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TARGET', x + cs / 2, y + cs / 2);
      ctx.restore();
    }

    drawWire(ctx, gx, gy, cell, cs) {
      const cx = (gx + 0.5) * cs;
      const cy = (gy + 0.5) * cs;
      const half = cs * 0.5;
      const powered = cell.powered;

      const conns = [];
      for (let d = 0; d < 4; d++) {
        const nx = gx + DX[d];
        const ny = gy + DY[d];
        if (!this.sim.inBounds(nx, ny)) continue;
        const nc = this.sim.grid[ny][nx];
        if (nc && this.sim.canConnectToSide(nc, (d + 2) % 4)) {
          conns.push(d);
        }
      }

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer glow for powered wires
      if (powered) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = cs * 0.28;
        ctx.beginPath();
        if (conns.length === 0) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + 0.1, cy);
        } else {
          for (const d of conns) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + DX[d] * half, cy + DY[d] * half);
          }
        }
        ctx.stroke();
      }

      // Main conductor trace
      ctx.strokeStyle = powered ? '#22d3ee' : '#334155';
      ctx.lineWidth = powered ? cs * 0.12 : cs * 0.1;
      ctx.beginPath();
      if (conns.length === 0) {
        ctx.arc(cx, cy, cs * 0.08, 0, Math.PI * 2);
      } else {
        for (const d of conns) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + DX[d] * half, cy + DY[d] * half);
        }
      }
      ctx.stroke();

      // Center node & animated golden-amber travelling pulse sparks
      if (powered) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cx, cy, cs * 0.075, 0, Math.PI * 2);
        ctx.fill();

        const phase = (this.time * 2.4 + (gx + gy) * 0.25) % 1;
        for (const d of conns) {
          const px = cx + DX[d] * half * phase;
          const py = cy + DY[d] * half * phase;
          ctx.fillStyle = '#f59e0b';
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(px, py, cs * 0.055, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(cx, cy, cs * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawBridge(ctx, gx, gy, cell, cs) {
      const cx = (gx + 0.5) * cs;
      const cy = (gy + 0.5) * cs;
      const half = cs * 0.5;

      ctx.save();
      ctx.lineCap = 'round';

      // Vertical underpass
      ctx.strokeStyle = cell.poweredV ? '#22d3ee' : '#334155';
      ctx.lineWidth = cell.poweredV ? cs * 0.12 : cs * 0.1;
      if (cell.poweredV) {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx, cy + half);
      ctx.stroke();

      // Dark insulating gap in middle
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#070d1a';
      ctx.fillRect(cx - cs * 0.16, cy - cs * 0.14, cs * 0.32, cs * 0.28);

      // Horizontal overpass arch
      ctx.strokeStyle = cell.poweredH ? '#f59e0b' : '#475569';
      ctx.lineWidth = cell.poweredH ? cs * 0.13 : cs * 0.1;
      if (cell.poweredH) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(cx - half, cy);
      ctx.lineTo(cx - cs * 0.18, cy);
      ctx.quadraticCurveTo(cx, cy - cs * 0.24, cx + cs * 0.18, cy);
      ctx.lineTo(cx + half, cy);
      ctx.stroke();

      // Bridge border ring
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(gx * cs + 5, gy * cs + 5, cs - 10, cs - 10);
      ctx.restore();
    }

    drawRoundedBox(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    drawComponent(ctx, gx, gy, cell, cs) {
      const x = gx * cs;
      const y = gy * cs;
      const cx = x + cs * 0.5;
      const cy = y + cs * 0.5;
      const pad = cs * 0.11;
      const bw = cs - pad * 2;
      const bh = cs - pad * 2;

      ctx.save();

      if (cell.type === 'battery') {
        const pulse = 0.8 + 0.2 * Math.sin(this.time * 5);
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 18 * pulse;
        ctx.fillStyle = '#1e1b0f';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        this.drawRoundedBox(ctx, x + pad, y + pad, bw, bh, 10);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${cs * 0.44}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', cx, cy + 1);
      } else if (cell.type === 'switch') {
        const on = cell.state;
        const live = cell.powered;
        ctx.fillStyle = on ? (live ? '#0c2d1f' : '#1b2838') : '#111827';
        ctx.strokeStyle = on ? (live ? '#22c55e' : '#f59e0b') : '#475569';
        ctx.lineWidth = 2.2;
        if (live) {
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 14;
        }
        this.drawRoundedBox(ctx, x + pad, y + pad, bw, bh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Toggle pill inside
        const tw = bw * 0.62;
        const th = bh * 0.34;
        ctx.fillStyle = on ? '#22c55e' : '#334155';
        this.drawRoundedBox(ctx, cx - tw / 2, cy - th / 2 - cs * 0.06, tw, th, th / 2);
        ctx.fill();

        const knobX = on ? cx + tw / 2 - th / 2 : cx - tw / 2 + th / 2;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(knobX, cy - cs * 0.06, th * 0.38, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = on ? '#86efac' : '#94a3b8';
        ctx.font = `800 ${Math.max(9, cs * 0.16)}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cell.label || (on ? 'ON' : 'OFF'), cx, cy + bh * 0.3);
      } else if (cell.type === 'button') {
        const active = cell.state || cell.buttonTimer > 0;
        ctx.fillStyle = active ? '#2d1a0b' : '#111827';
        ctx.strokeStyle = active ? '#fb923c' : '#64748b';
        ctx.lineWidth = 2.2;
        if (active) {
          ctx.shadowColor = '#fb923c';
          ctx.shadowBlur = 14;
        }
        this.drawRoundedBox(ctx, x + pad, y + pad, bw, bh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = active ? '#fdba74' : '#475569';
        ctx.beginPath();
        ctx.arc(cx, cy, cs * (active ? 0.18 : 0.22), 0, Math.PI * 2);
        ctx.fill();
      } else if (CircuitSim.isGate(cell.type)) {
        this.drawLogicGate(ctx, x, y, cx, cy, cs, cell);
      } else if (cell.type === 'lamp') {
        const on = cell.powered;
        if (on) {
          const grad = ctx.createRadialGradient(cx, cy, cs * 0.08, cx, cy, cs * 0.72);
          grad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
          grad.addColorStop(0.55, 'rgba(34, 211, 238, 0.2)');
          grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = on ? '#2d260b' : '#0f172a';
        ctx.strokeStyle = on ? '#fde047' : '#475569';
        ctx.lineWidth = 2.5;
        if (on) {
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, cs * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = on ? '#fef9c3' : '#64748b';
        ctx.font = `900 ${cs * 0.34}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💡', cx, cy + 1);

        if (cell.label) {
          ctx.fillStyle = on ? '#fde047' : '#94a3b8';
          ctx.font = `800 ${Math.max(9, cs * 0.14)}px system-ui`;
          ctx.fillText(cell.label, cx, y + cs - 5);
        }
      } else if (cell.type === 'vault') {
        const open = cell.vaultOpenAnim;
        const on = cell.powered;
        ctx.fillStyle = '#0c1b2e';
        ctx.strokeStyle = on ? '#4ade80' : '#64748b';
        ctx.lineWidth = 2.6;
        if (on) {
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 18;
        }
        this.drawRoundedBox(ctx, x + pad * 0.8, y + pad * 0.8, cs - pad * 1.6, cs - pad * 1.6, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Inside treasure gem (visible as doors slide open)
        if (open > 0.05) {
          ctx.fillStyle = '#fde047';
          ctx.font = `${cs * 0.34}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💎', cx, cy);
        }

        // Sliding steel blast doors
        const doorW = (cs - pad * 2.2) * 0.5 * (1 - open * 0.88);
        const doorH = cs - pad * 2.2;
        ctx.fillStyle = on ? '#14532d' : '#334155';
        ctx.fillRect(x + pad * 1.1, y + pad * 1.1, doorW, doorH);
        ctx.fillRect(x + cs - pad * 1.1 - doorW, y + pad * 1.1, doorW, doorH);

        if (open < 0.35) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `${cs * 0.28}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', cx, cy);
        }
      } else if (cell.type === 'piston') {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((cell.dir * Math.PI) / 2);

        // Extending laser arm
        const ext = cell.pistonAnim * cs * 0.82;
        if (ext > 2) {
          ctx.fillStyle = '#22d3ee';
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 12;
          ctx.fillRect(cs * 0.15, -cs * 0.1, ext, cs * 0.2);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(cs * 0.15 + ext - 6, -cs * 0.28, 8, cs * 0.56);
          ctx.shadowBlur = 0;
        }

        // Piston body
        ctx.fillStyle = cell.powered ? '#0e2a47' : '#1e293b';
        ctx.strokeStyle = cell.powered ? '#38bdf8' : '#64748b';
        ctx.lineWidth = 2.2;
        this.drawRoundedBox(ctx, -bw / 2, -bh / 2, bw, bh, 8);
        ctx.fill();
        ctx.stroke();

        // Front plate
        ctx.fillStyle = cell.powered ? '#f59e0b' : '#94a3b8';
        ctx.fillRect(bw / 2 - 7, -bh / 2 + 4, 6, bh - 8);
        ctx.restore();
      } else if (cell.type === 'crate') {
        ctx.fillStyle = '#3b240b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        this.drawRoundedBox(ctx, x + pad, y + pad, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        // Diagonal cross braces
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + pad + 5, y + pad + 5);
        ctx.lineTo(x + cs - pad - 5, y + cs - pad - 5);
        ctx.moveTo(x + cs - pad - 5, y + pad + 5);
        ctx.lineTo(x + pad + 5, y + cs - pad - 5);
        ctx.stroke();
      } else if (cell.type === 'chime') {
        const on = cell.powered;
        ctx.fillStyle = on ? '#2c123d' : '#13162b';
        ctx.strokeStyle = on ? '#e879f9' : '#64748b';
        ctx.lineWidth = 2.4;
        if (on) {
          ctx.shadowColor = '#e879f9';
          ctx.shadowBlur = 16;
        }
        this.drawRoundedBox(ctx, x + pad, y + pad, bw, bh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = on ? '#f5d0fe' : '#94a3b8';
        ctx.font = `800 ${cs * 0.3}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🎵', cx, cy - cs * 0.05);
        ctx.font = `800 ${Math.max(9, cs * 0.15)}px monospace`;
        ctx.fillText(CHIME_NAMES[cell.note % CHIME_NAMES.length], cx, cy + cs * 0.24);
      }

      // Subtle lock corner dot for locked puzzle pieces
      if (cell.locked && cell.type !== 'battery') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.beginPath();
        ctx.arc(x + cs - 8, y + 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawLogicGate(ctx, x, y, cx, cy, cs, cell) {
      const info = COMPONENT_INFO[cell.type];
      const on = cell.powered;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((cell.dir * Math.PI) / 2);

      // Draw input & output pins
      const half = cs * 0.5;
      ctx.lineWidth = cs * 0.09;
      ctx.lineCap = 'round';

      // Output pin (Right = +x)
      ctx.strokeStyle = on ? '#22d3ee' : '#475569';
      ctx.beginPath();
      ctx.moveTo(cs * 0.26, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();

      if (cell.type === 'not') {
        // Back input pin (-x)
        ctx.strokeStyle = cell.inSingle ? '#22d3ee' : '#475569';
        ctx.beginPath();
        ctx.moveTo(-half, 0);
        ctx.lineTo(-cs * 0.26, 0);
        ctx.stroke();
      } else {
        // Top (-y) and Bottom (+y) input pins
        ctx.strokeStyle = cell.inA ? '#22d3ee' : '#475569';
        ctx.beginPath();
        ctx.moveTo(0, -half);
        ctx.lineTo(0, -cs * 0.26);
        ctx.stroke();

        ctx.strokeStyle = cell.inB ? '#22d3ee' : '#475569';
        ctx.beginPath();
        ctx.moveTo(0, half);
        ctx.lineTo(0, cs * 0.26);
        ctx.stroke();
      }

      // Gate body
      const r = cs * 0.34;
      ctx.fillStyle = on ? '#0c2340' : '#0f172a';
      ctx.strokeStyle = on ? info.color : '#64748b';
      ctx.lineWidth = 2.4;
      if (on) {
        ctx.shadowColor = info.color;
        ctx.shadowBlur = 16;
      }
      this.drawRoundedBox(ctx, -r, -r, r * 2, r * 2, 10);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Output direction chevron
      ctx.fillStyle = on ? '#fde047' : '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(r + 4, 0);
      ctx.lineTo(r - 3, -5);
      ctx.lineTo(r - 3, 5);
      ctx.closePath();
      ctx.fill();

      // Inverter bubble for NOT gate
      if (cell.type === 'not') {
        ctx.fillStyle = on ? '#e879f9' : '#0f172a';
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r + 2, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Gate label (unrotated so text stays upright!)
      ctx.rotate(-(cell.dir * Math.PI) / 2);
      ctx.fillStyle = on ? '#ffffff' : '#cbd5e1';
      ctx.font = `900 ${Math.max(10, cs * 0.22)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.type.toUpperCase(), 0, 1);

      ctx.restore();
    }
  }

  // Boot game when DOM is ready
  window.addEventListener('DOMContentLoaded', () => {
    window.neonCircuitCity = new NeonCircuitCity();
  });
})();
