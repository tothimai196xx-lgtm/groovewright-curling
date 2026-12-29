// GROOVEWRIGHT content: the frozen canal locks, the skips who keep them,
// the ice states a lock-keeper reads at dawn, and the named shots chalked
// on every lock-house wall. Everything here is real, playable content:
// each lock changes the sheet, each skip changes the AI, each ice state
// changes friction / curl / groove-carving, each shot is a challenge.

// 12 canal locks. width = playable half-width in metres (narrow locks punish
// wide draws), fall = cross-slope drift, pebble = surface roughness,
// carve = how deep a stone writes its groove, tint = ice colour family.
export const LOCKS = [
  { id: 'ashby',    name: 'Ashby Top Lock',      keeper: 'M. Ashby',   width: 2.38, fall: 0.00, pebble: 1.00, carve: 1.00, tint: '#dcebf2', trim: '#7a4a2b', note: 'The honest sheet. Grooves write true and read true.' },
  { id: 'brine',    name: 'Brine Cut No. 4',     keeper: 'T. Brine',   width: 2.20, fall: 0.02, pebble: 1.08, carve: 1.15, tint: '#d3e6ee', trim: '#31556b', note: 'Salt in the cut. Stones bite deep and hold their line.' },
  { id: 'cinder',   name: 'Cinder Basin',        keeper: 'R. Cinder',  width: 2.45, fall: -0.01, pebble: 0.94, carve: 0.85, tint: '#e4e9e6', trim: '#4c4c48', note: 'Ash dust on black ice. Fast, shallow grooves, big curl.' },
  { id: 'dunmore',  name: 'Dunmore Staircase',   keeper: 'E. Dunmore', width: 2.10, fall: 0.03, pebble: 1.12, carve: 1.25, tint: '#d8e8f0', trim: '#5d3a63', note: 'Five gates, one fall to the towpath. Aim uphill of everything.' },
  { id: 'eel',      name: 'Eel Trap Reach',      keeper: 'J. Eel',     width: 2.30, fall: -0.03, pebble: 1.04, carve: 1.05, tint: '#d9ece4', trim: '#2e5d4b', note: 'The reach pulls left all winter. Guards grow teeth here.' },
  { id: 'ferry',    name: 'Ferrybridge Lock',    keeper: 'A. Ferry',   width: 2.38, fall: 0.01, pebble: 0.98, carve: 0.95, tint: '#e0ebf4', trim: '#8a3324', note: 'Ferry wash froze in ripples. Sweeping pays double.' },
  { id: 'grain',    name: 'Grain Wharf Basin',   keeper: 'P. Grain',   width: 2.50, fall: 0.00, pebble: 1.02, carve: 1.10, tint: '#e6ecdf', trim: '#77602a', note: 'The widest water on the cut. Room for the long way round.' },
  { id: 'hollow',   name: 'Holloway Deep Lock',  keeper: 'S. Hollow',  width: 2.15, fall: 0.02, pebble: 1.15, carve: 1.35, tint: '#cfdfec', trim: '#26355e', note: 'Deep water, deep grooves. A written line is a promise.' },
  { id: 'iron',     name: 'Ironbridge Gate',     keeper: 'K. Iron',    width: 2.25, fall: -0.02, pebble: 1.06, carve: 1.20, tint: '#d6e2ea', trim: '#33393f', note: 'Iron gates shade half the sheet. One side runs keener.' },
  { id: 'juniper',  name: 'Juniper Pound',       keeper: 'L. Juniper', width: 2.42, fall: 0.01, pebble: 0.96, carve: 0.90, tint: '#ddeee8', trim: '#3f6b35', note: 'Pound between two locks, sheltered and glassy.' },
  { id: 'kiln',     name: 'Kiln Yard Lock',      keeper: 'B. Kiln',    width: 2.32, fall: -0.01, pebble: 1.10, carve: 1.18, tint: '#e8e4da', trim: '#9a4a1f', note: 'Kiln heat thins the far end. Weight dies late here.' },
  { id: 'lark',     name: 'Larkspur Flight',     keeper: 'W. Lark',    width: 2.38, fall: 0.00, pebble: 1.00, carve: 1.00, tint: '#e2eaf6', trim: '#7a2e4d', note: 'The flight final is played here, under the brass gauge.' },
];

// 8 ice states. friction = base deceleration (m/s^2), curl = lateral
// acceleration scale, carve = groove depth multiplier, sweep = how much
// brushing cuts friction, decay = groove fade per end.
export const ICE_STATES = [
  { id: 'keen',     name: 'Keen dawn ice',   friction: 0.185, curl: 0.055, carve: 0.80, sweep: 0.55, decay: 0.55, blurb: 'Fast and glassy; grooves write faint, curl arrives late.' },
  { id: 'pebbled',  name: 'Fresh pebble',    friction: 0.230, curl: 0.075, carve: 1.00, sweep: 0.70, decay: 0.70, blurb: 'The textbook sheet. Honest weight, honest curl.' },
  { id: 'worn',     name: 'Worn centre',     friction: 0.245, curl: 0.065, carve: 1.20, sweep: 0.62, decay: 0.80, blurb: 'A winter of stones has polished a highway down the middle.' },
  { id: 'frosty',   name: 'Frost bloom',     friction: 0.275, curl: 0.050, carve: 1.30, sweep: 0.85, decay: 0.65, blurb: 'Hoar frost grips everything; brushes earn their keep.' },
  { id: 'greasy',   name: 'Greasy thaw',     friction: 0.200, curl: 0.090, carve: 0.65, sweep: 0.40, decay: 0.40, blurb: 'A warm noon. Stones run, grooves melt as fast as written.' },
  { id: 'ridged',   name: 'Ridged freeze',   friction: 0.255, curl: 0.085, carve: 1.45, sweep: 0.66, decay: 0.85, blurb: 'Wind ridges lock every groove in like tramlines.' },
  { id: 'dusted',   name: 'Ash-dusted',      friction: 0.238, curl: 0.070, carve: 1.05, sweep: 0.75, decay: 0.60, blurb: 'Fine ash shows every groove in grey. Read the sheet.' },
  { id: 'black',    name: 'Black lock ice',  friction: 0.210, curl: 0.100, carve: 0.90, sweep: 0.50, decay: 0.75, blurb: 'Clear ice over deep water. The biggest curl on the cut.' },
];

// 6 shot types the player (and AI) can call. Each biases the suggested
// weight/curl and the audit language; physics stays the same underneath.
export const SHOT_TYPES = [
  { id: 'draw',    name: 'Draw',       weight: 1.00, curl: 1.0, blurb: 'Slide it into the house and let it die on the button.' },
  { id: 'guard',   name: 'Guard',      weight: 0.88, curl: 0.8, blurb: 'Park it in front of the house and dare them round it.' },
  { id: 'takeout', name: 'Take-out',   weight: 1.45, curl: 0.35, blurb: 'Hit weight. Remove theirs, roll yours somewhere useful.' },
  { id: 'freeze',  name: 'Freeze',     weight: 1.02, curl: 0.9, blurb: 'Come to rest touching their stone. Steal the count.' },
  { id: 'raise',   name: 'Raise',      weight: 1.18, curl: 0.6, blurb: 'Bump your own guard into the house. Two stones, one throw.' },
  { id: 'groove',  name: 'Groove-ride', weight: 0.97, curl: 0.5, blurb: 'Drop into a written groove and let the ice steer you home.' },
];

// 24 named skips. Personality drives the simulating AI: aggression (take-out
// appetite), guardBias, grooveTrust (how much they aim to ride written lines),
// sweepSkill, nerve (execution error under pressure), patience (blanking ends).
export const SKIPS = [
  { name: 'Mara Ashby',    club: 'Ashby Keepers',   rating: 78, aggression: 0.45, guardBias: 0.55, grooveTrust: 0.70, sweepSkill: 0.80, nerve: 0.85, patience: 0.70, line: 'Writes the line, then trusts it.' },
  { name: 'Tomas Brine',   club: 'Brine Cut',       rating: 74, aggression: 0.65, guardBias: 0.35, grooveTrust: 0.40, sweepSkill: 0.65, nerve: 0.70, patience: 0.40, line: 'Hits first, reads the ice after.' },
  { name: 'Ruth Cinder',   club: 'Cinder Basin',    rating: 76, aggression: 0.50, guardBias: 0.60, grooveTrust: 0.55, sweepSkill: 0.75, nerve: 0.80, patience: 0.65, line: 'Draws through ash like it is glass.' },
  { name: 'Elsie Dunmore', club: 'Dunmore Stair',   rating: 82, aggression: 0.40, guardBias: 0.70, grooveTrust: 0.85, sweepSkill: 0.88, nerve: 0.92, patience: 0.85, line: 'Five gates taught her patience.' },
  { name: 'Jonas Eel',     club: 'Eel Trap',        rating: 71, aggression: 0.55, guardBias: 0.65, grooveTrust: 0.60, sweepSkill: 0.60, nerve: 0.62, patience: 0.55, line: 'Slippery. Guards everywhere.' },
  { name: 'Ana Ferry',     club: 'Ferrybridge',     rating: 75, aggression: 0.48, guardBias: 0.50, grooveTrust: 0.65, sweepSkill: 0.95, nerve: 0.78, patience: 0.60, line: 'Best brushes on the cut.' },
  { name: 'Piotr Grain',   club: 'Grain Wharf',     rating: 73, aggression: 0.60, guardBias: 0.40, grooveTrust: 0.45, sweepSkill: 0.70, nerve: 0.68, patience: 0.45, line: 'Wide sheet, wider ambitions.' },
  { name: 'Sanna Hollow',  club: 'Holloway Deep',   rating: 84, aggression: 0.42, guardBias: 0.62, grooveTrust: 0.95, sweepSkill: 0.85, nerve: 0.95, patience: 0.90, line: 'Reads grooves like ledger lines.' },
  { name: 'Kofi Iron',     club: 'Ironbridge',      rating: 79, aggression: 0.80, guardBias: 0.25, grooveTrust: 0.30, sweepSkill: 0.72, nerve: 0.82, patience: 0.35, line: 'The peel is his love language.' },
  { name: 'Lena Juniper',  club: 'Juniper Pound',   rating: 72, aggression: 0.38, guardBias: 0.58, grooveTrust: 0.62, sweepSkill: 0.78, nerve: 0.72, patience: 0.75, line: 'Quiet ice, quieter hands.' },
  { name: 'Bram Kiln',     club: 'Kiln Yard',       rating: 70, aggression: 0.58, guardBias: 0.42, grooveTrust: 0.50, sweepSkill: 0.58, nerve: 0.60, patience: 0.50, line: 'Throws heavy and hopes late.' },
  { name: 'Wren Lark',     club: 'Larkspur Flight', rating: 86, aggression: 0.52, guardBias: 0.55, grooveTrust: 0.80, sweepSkill: 0.90, nerve: 0.97, patience: 0.80, line: 'Flight champion three winters running.' },
  { name: 'Odo Marlow',    club: 'Marlow Pound',    rating: 68, aggression: 0.44, guardBias: 0.52, grooveTrust: 0.48, sweepSkill: 0.55, nerve: 0.58, patience: 0.62, line: 'Old keeper, older grudges.' },
  { name: 'Ines Varga',    club: 'Varga Basin',     rating: 80, aggression: 0.62, guardBias: 0.38, grooveTrust: 0.58, sweepSkill: 0.82, nerve: 0.88, patience: 0.55, line: 'Freeze artist. Steals ends by a centimetre.' },
  { name: 'Hallam Reed',   club: 'Reedbed Cut',     rating: 69, aggression: 0.36, guardBias: 0.72, grooveTrust: 0.52, sweepSkill: 0.62, nerve: 0.64, patience: 0.88, line: 'Blanks ends until you blink.' },
  { name: 'Petra Sloot',   club: 'Sloot Gates',     rating: 77, aggression: 0.55, guardBias: 0.48, grooveTrust: 0.68, sweepSkill: 0.84, nerve: 0.81, patience: 0.68, line: 'Raises guards like drawbridges.' },
  { name: 'Casper Wold',   club: 'Wold Reach',      rating: 74, aggression: 0.70, guardBias: 0.30, grooveTrust: 0.38, sweepSkill: 0.66, nerve: 0.74, patience: 0.42, line: 'Double take-out or nothing.' },
  { name: 'Mina Ostrov',   club: 'Ostrov Lock',     rating: 81, aggression: 0.46, guardBias: 0.57, grooveTrust: 0.76, sweepSkill: 0.86, nerve: 0.90, patience: 0.78, line: 'Erases your groove, writes her own.' },
  { name: 'Gareth Pugh',   club: 'Pugh Wharf',      rating: 67, aggression: 0.50, guardBias: 0.45, grooveTrust: 0.42, sweepSkill: 0.52, nerve: 0.55, patience: 0.58, line: 'Cheerful, heavy-handed, dangerous.' },
  { name: 'Alba Ferrer',   club: 'Ferrer Pound',    rating: 78, aggression: 0.57, guardBias: 0.44, grooveTrust: 0.72, sweepSkill: 0.80, nerve: 0.84, patience: 0.66, line: 'Rides any line, even yours.' },
  { name: 'Noor Haddad',   club: 'Haddad Basin',    rating: 83, aggression: 0.49, guardBias: 0.60, grooveTrust: 0.88, sweepSkill: 0.92, nerve: 0.94, patience: 0.86, line: 'Sweeps a groove out from under you.' },
  { name: 'Finn Okafor',   club: 'Okafor Cut',      rating: 76, aggression: 0.66, guardBias: 0.34, grooveTrust: 0.46, sweepSkill: 0.74, nerve: 0.79, patience: 0.48, line: 'Hit and roll, every single time.' },
  { name: 'Greta Lind',    club: 'Lind Staircase',  rating: 79, aggression: 0.43, guardBias: 0.63, grooveTrust: 0.74, sweepSkill: 0.83, nerve: 0.87, patience: 0.82, line: 'Corner guards, then the long draw.' },
  { name: 'Silas Crowe',   club: 'Crowe Flight',    rating: 85, aggression: 0.68, guardBias: 0.36, grooveTrust: 0.66, sweepSkill: 0.88, nerve: 0.93, patience: 0.60, line: 'Erases first. Asks later.' },
];

// 48 named shots / challenges chalked on the lock-house wall. Each is a
// playable setup: stones pre-placed, a target, and a par in throws.
export const CHALLENGES = [
  ['The Written Line', 'Ride a groove into the button', 'groove'], ['Keeper\u2019s Promise', 'Draw behind your own guard', 'guard'],
  ['Erase the Tramline', 'Sweep a groove dead, then draw', 'groove'], ['Brass Gauge', 'Freeze on the shot stone', 'freeze'],
  ['Towpath Fall', 'Hold a draw against the cross-fall', 'draw'], ['First Writing', 'Carve the first groove to the house', 'groove'],
  ['Double Gate', 'Double take-out through the port', 'takeout'], ['Raise the Drawbridge', 'Raise your guard onto the button', 'raise'],
  ['Corner Post', 'Corner guard, then come round it', 'guard'], ['Hit and Hide', 'Take-out and roll behind cover', 'takeout'],
  ['The Long Read', 'Draw the full length on keen ice', 'draw'], ['Sanna\u2019s Ledger', 'Count three with the hammer', 'draw'],
  ['Peel the Pound', 'Peel both guards in one throw', 'takeout'], ['Quiet Freeze', 'Freeze without moving theirs', 'freeze'],
  ['Groove Thief', 'Ride their groove past their guard', 'groove'], ['Blank Keeper', 'Blank the end with hammer kept', 'draw'],
  ['Ash Reader', 'Follow the grey line home', 'groove'], ['Kiln Weight', 'Draw that dies exactly at the tee', 'draw'],
  ['Iron Gate Peel', 'Peel the centre guard clean', 'takeout'], ['Juniper Glass', 'Out-turn draw on black ice', 'draw'],
  ['Eel Trap', 'Guard the port, steal the count', 'guard'], ['Ferry Wash', 'Sweep a short stone into the rings', 'draw'],
  ['Grain Merchant', 'Score four on the wide basin', 'draw'], ['Hollow Promise', 'Ride the deepest groove on the cut', 'groove'],
  ['Larkspur Final', 'Last stone, down one, draw for two', 'draw'], ['Crowe\u2019s Eraser', 'Erase, then take out', 'takeout'],
  ['Noor\u2019s Brush', 'Sweep the curl out of a draw', 'draw'], ['Wold Double', 'Double with roll to the button', 'takeout'],
  ['Varga Centimetre', 'Freeze closer than a finger', 'freeze'], ['Reedbed Blank', 'Blank three ends running', 'guard'],
  ['Sloot Raise', 'Raise twice in one end', 'raise'], ['Ostrov Mirror', 'Copy their groove, beat their stone', 'groove'],
  ['Pugh\u2019s Hammer', 'Heavy take-out, stay for shot', 'takeout'], ['Ferrer Ride', 'Ride a groove you did not write', 'groove'],
  ['Lind Corner', 'Corner guard to corner count', 'guard'], ['Okafor Roll', 'Hit, roll, hide, count', 'takeout'],
  ['Marlow Grudge', 'Steal against the hammer', 'draw'], ['Dunmore Stair', 'Five stones, five written lines', 'groove'],
  ['Brine Bite', 'Draw on salt ice without sweeping', 'draw'], ['Cinder Curl', 'Full-curl draw round two guards', 'draw'],
  ['Ashby Honest', 'Button draw, no groove to ride', 'draw'], ['Gauge Reading', 'Call the weight to a centimetre', 'draw'],
  ['Lock-Keeper\u2019s Nap', 'Score with your eyes on the gauge', 'guard'], ['Winter Ledger', 'Win an end by three or more', 'draw'],
  ['The Erased End', 'Erase every groove, then score', 'groove'], ['Tramline Trap', 'Bait them into your groove', 'groove'],
  ['Last Writing', 'Final stone rides the first groove', 'groove'], ['Flight Champion', 'Beat Wren Lark at Larkspur', 'draw'],
].map(([name, goal, shot], i) => ({ id: i + 1, name, goal, shot, lock: LOCKS[i % 12].id, ice: ICE_STATES[i % 8].id, par: 1 + (i % 3) }));

export const SETUP_COUNT = LOCKS.length * SKIPS.length * ICE_STATES.length * SHOT_TYPES.length; // 13,824

export function lockById(id) { return LOCKS.find(l => l.id === id) || LOCKS[0]; }
export function iceById(id) { return ICE_STATES.find(i => i.id === id) || ICE_STATES[1]; }
export function shotById(id) { return SHOT_TYPES.find(s => s.id === id) || SHOT_TYPES[0]; }

// Deterministic RNG so a seed always replays the same match (audit + shots).
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
