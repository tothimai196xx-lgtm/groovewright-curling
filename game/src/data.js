// GROOVEWRIGHT v3 content: the frozen canal locks, the skips who keep them,
// the ice states a lock-keeper reads at dawn, and the named shots chalked
// on every lock-house wall. Everything here is real, playable content:
// each lock changes the sheet, each skip changes the AI, each ice state
// changes friction / curl / groove-carving, each shot is a challenge.
// v2 deepens the verb into named law: grooves have depth tiers (shallow /
// written / deep tramline), crossing grooves form junction switches,
// hit-weight stones cut and steal an opponent's groove, shallow writing
// refreezes shut between ends, and a reshape brush bends a groove instead
// of erasing it. Called-shot contracts, ghost replay, house zoom + caliper,
// puzzle problems and 2P hotseat sit on top of that law.
// v3 adds two working layers ON the groove law. SLUICE GATES: every lock
// has a gate (sluice = flow strength); open it between throws and meltwater
// runs down the deep tramlines, turning them into channels that carry and
// steer a stone, while shallow writing is washed away. STONE BALLAST
// CLASSES: pick light / standard / heavy before the throw — heavy carves
// deeper, curls less and shrugs off groove capture; light curls hard,
// captures eagerly and rides the channel furthest.

// 24 canal locks. width = playable half-width in metres (narrow locks punish
// wide draws), fall = cross-slope drift, pebble = surface roughness,
// carve = how deep a stone writes its groove, sluice = gate flow strength
// when opened, tint = ice colour family.
export const LOCKS = [
  { id: 'ashby',    name: 'Ashby Top Lock',      keeper: 'M. Ashby',   width: 2.38, fall: 0.00, pebble: 1.00, carve: 1.00, tint: '#dcebf2', trim: '#7a4a2b', sluice: 0.90, note: 'The honest sheet. Grooves write true and read true.' },
  { id: 'brine',    name: 'Brine Cut No. 4',     keeper: 'T. Brine',   width: 2.20, fall: 0.02, pebble: 1.08, carve: 1.15, tint: '#d3e6ee', trim: '#31556b', sluice: 1.10, note: 'Salt in the cut. Stones bite deep and hold their line.' },
  { id: 'cinder',   name: 'Cinder Basin',        keeper: 'R. Cinder',  width: 2.45, fall: -0.01, pebble: 0.94, carve: 0.85, tint: '#e4e9e6', trim: '#4c4c48', sluice: 0.80, note: 'Ash dust on black ice. Fast, shallow grooves, big curl.' },
  { id: 'dunmore',  name: 'Dunmore Staircase',   keeper: 'E. Dunmore', width: 2.10, fall: 0.03, pebble: 1.12, carve: 1.25, tint: '#d8e8f0', trim: '#5d3a63', sluice: 1.25, note: 'Five gates, one fall to the towpath. Aim uphill of everything.' },
  { id: 'eel',      name: 'Eel Trap Reach',      keeper: 'J. Eel',     width: 2.30, fall: -0.03, pebble: 1.04, carve: 1.05, tint: '#d9ece4', trim: '#2e5d4b', sluice: 0.95, note: 'The reach pulls left all winter. Guards grow teeth here.' },
  { id: 'ferry',    name: 'Ferrybridge Lock',    keeper: 'A. Ferry',   width: 2.38, fall: 0.01, pebble: 0.98, carve: 0.95, tint: '#e0ebf4', trim: '#8a3324', sluice: 1.05, note: 'Ferry wash froze in ripples. Sweeping pays double.' },
  { id: 'grain',    name: 'Grain Wharf Basin',   keeper: 'P. Grain',   width: 2.50, fall: 0.00, pebble: 1.02, carve: 1.10, tint: '#e6ecdf', trim: '#77602a', sluice: 0.85, note: 'The widest water on the cut. Room for the long way round.' },
  { id: 'hollow',   name: 'Holloway Deep Lock',  keeper: 'S. Hollow',  width: 2.15, fall: 0.02, pebble: 1.15, carve: 1.35, tint: '#cfdfec', trim: '#26355e', sluice: 1.20, note: 'Deep water, deep grooves. A written line is a promise.' },
  { id: 'iron',     name: 'Ironbridge Gate',     keeper: 'K. Iron',    width: 2.25, fall: -0.02, pebble: 1.06, carve: 1.20, tint: '#d6e2ea', trim: '#33393f', sluice: 1.00, note: 'Iron gates shade half the sheet. One side runs keener.' },
  { id: 'juniper',  name: 'Juniper Pound',       keeper: 'L. Juniper', width: 2.42, fall: 0.01, pebble: 0.96, carve: 0.90, tint: '#ddeee8', trim: '#3f6b35', sluice: 0.88, note: 'Pound between two locks, sheltered and glassy.' },
  { id: 'kiln',     name: 'Kiln Yard Lock',      keeper: 'B. Kiln',    width: 2.32, fall: -0.01, pebble: 1.10, carve: 1.18, tint: '#e8e4da', trim: '#9a4a1f', sluice: 1.12, note: 'Kiln heat thins the far end. Weight dies late here.' },
  { id: 'lark',     name: 'Larkspur Flight',     keeper: 'W. Lark',    width: 2.38, fall: 0.00, pebble: 1.00, carve: 1.00, tint: '#e2eaf6', trim: '#7a2e4d', sluice: 0.92, note: 'The flight final is played here, under the brass gauge.' },
  { id: 'marlow',   name: 'Marlow Pound',        keeper: 'O. Marlow',  width: 2.28, fall: 0.02, pebble: 1.09, carve: 1.22, tint: '#dbe7dd', trim: '#445c2e', sluice: 1.02, note: 'Old pound, old grudges. Junctions form where grudges cross.' },
  { id: 'varga',    name: 'Varga Basin',         keeper: 'I. Varga',   width: 2.44, fall: -0.02, pebble: 0.97, carve: 1.08, tint: '#e7e3f0', trim: '#4a3a6b', sluice: 0.86, note: 'Wide basin built for the freeze. Deep lines survive refreeze.' },
  { id: 'reed',     name: 'Reedbed Cut',         keeper: 'H. Reed',    width: 2.18, fall: 0.01, pebble: 1.13, carve: 1.28, tint: '#ddebd8', trim: '#37543a', sluice: 0.98, note: 'Reeds lean over both banks. Blank it, or be blanked.' },
  { id: 'sloot',    name: 'Sloot Gates',         keeper: 'P. Sloot',   width: 2.34, fall: -0.01, pebble: 1.03, carve: 1.14, tint: '#d8e9ef', trim: '#2c5a6e', sluice: 1.30, note: 'Twin gates, twin lines. The switch decides which one you ride.' },
  { id: 'wold',     name: 'Wold Reach',          keeper: 'C. Wold',    width: 2.48, fall: 0.03, pebble: 0.95, carve: 0.92, tint: '#e9ecd9', trim: '#6b5a24', sluice: 0.84, note: 'Open reach, hard fall. Hit weight cuts grooves clean here.' },
  { id: 'ostrov',   name: 'Ostrov Lock',         keeper: 'M. Ostrov',  width: 2.24, fall: -0.03, pebble: 1.07, carve: 1.32, tint: '#d2e2f2', trim: '#24365e', sluice: 1.18, note: 'Mirror ice. She erases your groove and writes her own over it.' },
  { id: 'sluicegate', name: 'Sluicegate Pound',  keeper: 'D. Fenwick', width: 2.36, fall: 0.01, pebble: 1.01, carve: 1.16, tint: '#d6ecf0', trim: '#14586e', sluice: 1.45, note: 'The gate wheel is oiled daily. Open it and the deep lines run like rivers.' },
  { id: 'ballast',  name: 'Ballast Yard Lock',   keeper: 'R. Quarry',  width: 2.40, fall: -0.01, pebble: 1.09, carve: 1.24, tint: '#e9e6da', trim: '#5c4a26', sluice: 0.94, note: 'Quarry stones, weighed on the yard scale. Heavy writes, light dances.' },
  { id: 'fenwick',  name: 'Fenwick Drain',       keeper: 'A. Fenwick', width: 2.16, fall: 0.02, pebble: 1.11, carve: 1.28, tint: '#dbe9dc', trim: '#33523a', sluice: 1.34, note: 'A drain, not a lock. The channel takes the stone where the water wants.' },
  { id: 'millrace', name: 'Millrace Cut',        keeper: 'J. Millrace', width: 2.28, fall: -0.02, pebble: 0.99, carve: 1.06, tint: '#e2ecf2', trim: '#6e3a1a', sluice: 1.52, note: 'Mill water under the ice. Sluice flow here carries a light stone home.' },
  { id: 'quarry',   name: 'Quarry Steps',        keeper: 'S. Quarry',  width: 2.12, fall: 0.03, pebble: 1.14, carve: 1.38, tint: '#e6e2d8', trim: '#4a4238', sluice: 0.82, note: 'Stepped stone banks. A heavy ballast stone bites and will not be steered.' },
  { id: 'tidepool', name: 'Tidepool Lock',       keeper: 'L. Tidepool', width: 2.46, fall: 0.00, pebble: 0.96, carve: 0.94, tint: '#d9eef2', trim: '#1a5a6e', sluice: 1.26, note: 'Tide fills the pound twice a day. Channels form whether you ask or not.' },
];

// 16 ice states. friction = base deceleration (m/s^2), curl = lateral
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
  { id: 'tramline', name: 'Tramline freeze', friction: 0.242, curl: 0.062, carve: 1.60, sweep: 0.58, decay: 0.90, blurb: 'Grooves go deep fast and refreeze barely touches them.' },
  { id: 'junction', name: 'Junction ice',    friction: 0.228, curl: 0.080, carve: 1.35, sweep: 0.68, decay: 0.82, blurb: 'Crossing lines lock into switches. Choose your branch.' },
  { id: 'thawcut',  name: 'Thaw-cut surface', friction: 0.205, curl: 0.088, carve: 0.78, sweep: 0.46, decay: 0.48, blurb: 'Soft top layer: hit weight severs grooves, shallow writing melts.' },
  { id: 'refreeze', name: 'Hard refreeze',   friction: 0.218, curl: 0.068, carve: 1.12, sweep: 0.64, decay: 0.38, blurb: 'A cold snap between ends closes every shallow groove shut.' },
  { id: 'meltwater', name: 'Meltwater sheet', friction: 0.196, curl: 0.082, carve: 0.92, sweep: 0.48, decay: 0.44, blurb: 'A film of water on top. Sluice channels run fast and carry far.' },
  { id: 'quarrydust', name: 'Quarry-dust ice', friction: 0.262, curl: 0.058, carve: 1.42, sweep: 0.60, decay: 0.84, blurb: 'Stone dust in the surface. Heavy ballast carves a trench; light stones skate.' },
  { id: 'channelice', name: 'Channel ice',   friction: 0.224, curl: 0.072, carve: 1.28, sweep: 0.66, decay: 0.78, blurb: 'Old channels froze into the sheet. Open the gate and they remember water.' },
  { id: 'springthaw', name: 'Spring thaw',   friction: 0.208, curl: 0.094, carve: 0.72, sweep: 0.44, decay: 0.36, blurb: 'Late season. Shallow writing washes away; only deep lines and ballast tell.' },
];

// 10 shot types the player (and AI) can call. Each biases the suggested
// weight/curl and the audit language; physics stays the same underneath.
export const SHOT_TYPES = [
  { id: 'draw',    name: 'Draw',       weight: 1.00, curl: 1.0, blurb: 'Slide it into the house and let it die on the button.' },
  { id: 'guard',   name: 'Guard',      weight: 0.88, curl: 0.8, blurb: 'Park it in front of the house and dare them round it.' },
  { id: 'takeout', name: 'Take-out',   weight: 1.45, curl: 0.35, blurb: 'Hit weight. Remove theirs, roll yours somewhere useful.' },
  { id: 'freeze',  name: 'Freeze',     weight: 1.02, curl: 0.9, blurb: 'Come to rest touching their stone. Steal the count.' },
  { id: 'raise',   name: 'Raise',      weight: 1.18, curl: 0.6, blurb: 'Bump your own guard into the house. Two stones, one throw.' },
  { id: 'groove',  name: 'Groove-ride', weight: 0.97, curl: 0.5, blurb: 'Drop into a written groove and let the ice steer you home.' },
  { id: 'switch',  name: 'Junction switch', weight: 0.99, curl: 0.45, blurb: 'Enter a crossing and take the deeper branch at the switch.' },
  { id: 'cut',     name: 'Groove-cut',  weight: 1.38, curl: 0.30, blurb: 'Hit weight across their groove: sever it, steal the line.' },
  { id: 'sluice',  name: 'Sluice-channel', weight: 0.90, curl: 0.45, blurb: 'Open the gate, drop into the running channel, let water carry you.' },
  { id: 'ballast', name: 'Ballast shot', weight: 1.08, curl: 0.55, blurb: 'Pick the stone weight first: heavy to write, light to curl and capture.' },
];

// 3 stone ballast classes, chosen before the throw (B cycles). mass drives
// collision momentum and channel carry; carve scales groove depth written;
// curl scales lateral drift; capture scales how hard a groove (or channel)
// can steer the stone; friction scales how soon it dies.
export const BALLAST_CLASSES = [
  { id: 'light',    name: 'Light',    badge: 'L', mass: 0.72, carve: 0.55, curl: 1.45, capture: 1.45, friction: 1.04,
    blurb: 'Curls hard, captures eagerly, rides the sluice channel furthest.' },
  { id: 'standard', name: 'Standard', badge: 'S', mass: 1.00, carve: 1.00, curl: 1.00, capture: 1.00, friction: 1.00,
    blurb: 'The keeper\u2019s everyday stone. Honest in every department.' },
  { id: 'heavy',    name: 'Heavy',    badge: 'H', mass: 1.38, carve: 1.90, curl: 0.55, capture: 0.45, friction: 1.02,
    blurb: 'Carves a trench, shrugs off capture, hits through guards.' },
];
export function ballastById(id) { return BALLAST_CLASSES.find(b => b.id === id) || BALLAST_CLASSES[1]; }

// 48 named skips. Personality drives the simulating AI: aggression (take-out
// appetite), guardBias, grooveTrust (how much they aim to ride written lines),
// sweepSkill, nerve (execution error under pressure), patience (blanking ends).
// v2 adds switchTrust (aiming for junction branches) and cutBias (appetite
// for hit-weight groove-cuts); older skips default from grooveTrust.
// v3 adds sluiceTrust (opening the gate to ride / wash channels) and
// ballastBias (-1 light-stone lover .. +1 heavy-stone lover).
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
  { name: 'Tessa Marlow',  club: 'Marlow Pound',    rating: 76, aggression: 0.52, guardBias: 0.54, grooveTrust: 0.78, sweepSkill: 0.81, nerve: 0.84, patience: 0.72, switchTrust: 0.92, cutBias: 0.35, line: 'Builds junctions, then takes the branch you missed.' },
  { name: 'Yuri Ostrov',   club: 'Ostrov Lock',     rating: 79, aggression: 0.71, guardBias: 0.32, grooveTrust: 0.44, sweepSkill: 0.70, nerve: 0.86, patience: 0.44, switchTrust: 0.40, cutBias: 0.95, line: 'Cuts your line at hit weight and calls it his.' },
  { name: 'Ada Sloot',     club: 'Sloot Gates',     rating: 81, aggression: 0.47, guardBias: 0.59, grooveTrust: 0.86, sweepSkill: 0.89, nerve: 0.91, patience: 0.79, switchTrust: 0.96, cutBias: 0.30, line: 'Twin gates, twin lines — she picks the deeper one.' },
  { name: 'Boris Wold',    club: 'Wold Reach',      rating: 73, aggression: 0.82, guardBias: 0.24, grooveTrust: 0.28, sweepSkill: 0.60, nerve: 0.76, patience: 0.30, switchTrust: 0.25, cutBias: 0.90, line: 'Every groove is a target. Every throw is hit weight.' },
  { name: 'Clara Reed',    club: 'Reedbed Cut',     rating: 75, aggression: 0.39, guardBias: 0.68, grooveTrust: 0.64, sweepSkill: 0.77, nerve: 0.83, patience: 0.90, switchTrust: 0.58, cutBias: 0.22, line: 'Lets refreeze do her erasing for her.' },
  { name: 'Dario Ferrer',  club: 'Ferrer Pound',    rating: 78, aggression: 0.58, guardBias: 0.42, grooveTrust: 0.74, sweepSkill: 0.83, nerve: 0.85, patience: 0.61, switchTrust: 0.80, cutBias: 0.55, line: 'Reshapes a groove mid-slide like wet clay.' },
  { name: 'Elif Haddad',   club: 'Haddad Basin',    rating: 84, aggression: 0.51, guardBias: 0.57, grooveTrust: 0.90, sweepSkill: 0.94, nerve: 0.95, patience: 0.84, switchTrust: 0.88, cutBias: 0.48, line: 'Deep tramlines only. Shallow writing is gossip.' },
  { name: 'Felix Crowe',   club: 'Crowe Flight',    rating: 72, aggression: 0.64, guardBias: 0.38, grooveTrust: 0.52, sweepSkill: 0.68, nerve: 0.71, patience: 0.47, switchTrust: 0.66, cutBias: 0.78, line: 'Steals the line, then denies he ever saw it.' },
  { name: 'Gwen Lark',     club: 'Larkspur Flight', rating: 80, aggression: 0.54, guardBias: 0.51, grooveTrust: 0.82, sweepSkill: 0.87, nerve: 0.90, patience: 0.76, switchTrust: 0.84, cutBias: 0.42, line: 'Calls her contract out loud, then makes it.' },
  { name: 'Hugo Brine',    club: 'Brine Cut',       rating: 70, aggression: 0.60, guardBias: 0.40, grooveTrust: 0.46, sweepSkill: 0.63, nerve: 0.66, patience: 0.52, switchTrust: 0.44, cutBias: 0.70, line: 'Salt, speed, and a severed tramline.' },
  { name: 'Iris Dunmore',  club: 'Dunmore Stair',   rating: 83, aggression: 0.44, guardBias: 0.64, grooveTrust: 0.88, sweepSkill: 0.91, nerve: 0.93, patience: 0.87, switchTrust: 0.90, cutBias: 0.36, line: 'Five gates, four junctions, one written answer.' },
  { name: 'Jonah Kiln',    club: 'Kiln Yard',       rating: 69, aggression: 0.57, guardBias: 0.45, grooveTrust: 0.50, sweepSkill: 0.59, nerve: 0.63, patience: 0.55, switchTrust: 0.52, cutBias: 0.64, line: 'Throws through the junction and hopes it switches.' },
  { name: 'Dana Fenwick',  club: 'Sluicegate Pound', rating: 82, aggression: 0.48, guardBias: 0.56, grooveTrust: 0.84, sweepSkill: 0.86, nerve: 0.90, patience: 0.74, switchTrust: 0.78, cutBias: 0.40, sluiceTrust: 0.97, ballastBias: -0.55, line: 'Opens the gate and lets the water do the sweeping.' },
  { name: 'Ruth Quarry',   club: 'Ballast Yard',    rating: 80, aggression: 0.66, guardBias: 0.40, grooveTrust: 0.58, sweepSkill: 0.70, nerve: 0.86, patience: 0.52, switchTrust: 0.46, cutBias: 0.72, sluiceTrust: 0.38, ballastBias: 0.95, line: 'Weighs every stone. Heavy, or she does not throw it.' },
  { name: 'Amos Fenwick',  club: 'Fenwick Drain',   rating: 75, aggression: 0.52, guardBias: 0.50, grooveTrust: 0.72, sweepSkill: 0.78, nerve: 0.80, patience: 0.66, switchTrust: 0.62, cutBias: 0.50, sluiceTrust: 0.90, ballastBias: -0.30, line: 'The drain decides. He just opens it at the right end.' },
  { name: 'June Millrace', club: 'Millrace Cut',    rating: 84, aggression: 0.55, guardBias: 0.52, grooveTrust: 0.88, sweepSkill: 0.90, nerve: 0.93, patience: 0.78, switchTrust: 0.82, cutBias: 0.44, sluiceTrust: 0.94, ballastBias: -0.72, line: 'Light stone, running channel, button. In that order.' },
  { name: 'Stan Quarry',   club: 'Quarry Steps',    rating: 73, aggression: 0.74, guardBias: 0.28, grooveTrust: 0.36, sweepSkill: 0.62, nerve: 0.78, patience: 0.38, switchTrust: 0.34, cutBias: 0.86, sluiceTrust: 0.25, ballastBias: 0.88, line: 'A heavy stone through your guard and your groove both.' },
  { name: 'Lena Tidepool', club: 'Tidepool Lock',   rating: 79, aggression: 0.46, guardBias: 0.58, grooveTrust: 0.78, sweepSkill: 0.84, nerve: 0.88, patience: 0.80, switchTrust: 0.74, cutBias: 0.38, sluiceTrust: 0.86, ballastBias: -0.18, line: 'Waits for the tide, then rides the channel it leaves.' },
  { name: 'Marco Sloot',   club: 'Sloot Gates',     rating: 77, aggression: 0.60, guardBias: 0.44, grooveTrust: 0.68, sweepSkill: 0.80, nerve: 0.83, patience: 0.58, switchTrust: 0.88, cutBias: 0.58, sluiceTrust: 0.70, ballastBias: 0.22, line: 'Twin gates: one for water, one for the switch.' },
  { name: 'Priya Haddad',  club: 'Haddad Basin',    rating: 81, aggression: 0.50, guardBias: 0.55, grooveTrust: 0.82, sweepSkill: 0.89, nerve: 0.91, patience: 0.76, switchTrust: 0.80, cutBias: 0.46, sluiceTrust: 0.64, ballastBias: -0.62, line: 'Light ballast, late curl, no brush needed.' },
  { name: 'Owen Brine',    club: 'Brine Cut',       rating: 71, aggression: 0.68, guardBias: 0.34, grooveTrust: 0.44, sweepSkill: 0.66, nerve: 0.72, patience: 0.46, switchTrust: 0.42, cutBias: 0.80, sluiceTrust: 0.44, ballastBias: 0.68, line: 'Salt, heavy stone, severed tramline.' },
  { name: 'Sofia Varga',   club: 'Varga Basin',     rating: 83, aggression: 0.53, guardBias: 0.54, grooveTrust: 0.80, sweepSkill: 0.87, nerve: 0.92, patience: 0.72, switchTrust: 0.84, cutBias: 0.52, sluiceTrust: 0.76, ballastBias: -0.40, line: 'Freezes light, then floods the channel behind it.' },
  { name: 'Hale Wold',     club: 'Wold Reach',      rating: 76, aggression: 0.64, guardBias: 0.36, grooveTrust: 0.54, sweepSkill: 0.72, nerve: 0.82, patience: 0.50, switchTrust: 0.56, cutBias: 0.74, sluiceTrust: 0.52, ballastBias: 0.58, line: 'Heavy draw that writes the line the next stone rides.' },
  { name: 'Ivy Larkspur',  club: 'Larkspur Flight', rating: 85, aggression: 0.51, guardBias: 0.53, grooveTrust: 0.86, sweepSkill: 0.91, nerve: 0.95, patience: 0.82, switchTrust: 0.86, cutBias: 0.48, sluiceTrust: 0.82, ballastBias: -0.48, line: 'Flight finalist. Gate, channel, light stone, count two.' },
];

// 128 named shots / challenges chalked on the lock-house wall. Each is a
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
  ['Deep Tramline', 'Ride a deep groove 6 m without sweeping', 'groove'], ['Junction Switch', 'Take the deeper branch at a crossing', 'switch'],
  ['Cut the Line', 'Sever their groove at hit weight', 'cut'], ['Refreeze Ledger', 'Score after shallow writing closes shut', 'draw'],
  ['Reshape the Bend', 'Brush a groove sideways, then ride it', 'groove'], ['Steal the Tramline', 'Cut, then count on their own line', 'cut'],
  ['Switchback House', 'Switch branches into the four-foot', 'switch'], ['Shallow Gossip', 'Ignore a shallow groove, draw past it', 'draw'],
  ['Two Branches', 'Write a junction, ride the second branch', 'switch'], ['Severed Promise', 'Cut the line their guard protects', 'cut'],
  ['Cold Snap', 'Win an end on hard-refreeze ice', 'guard'], ['Clay Brush', 'Reshape twice in one slide', 'groove'],
  ['Ada\u2019s Branch', 'Beat Ada Sloot at the Sloot Gates switch', 'switch'], ['Yuri\u2019s Cut', 'Survive Yuri Ostrov cutting every line', 'cut'],
  ['Contract Called', 'Make a called-shot contract for bonus', 'draw'], ['Ghost Line', 'Beat your ghost replay by a metre', 'draw'],
  ['Caliper Count', 'Win shot by under 5 cm on the caliper', 'freeze'], ['Puzzle Keeper', 'Solve a puzzle problem in one throw', 'draw'],
  ['Hotseat Honour', 'Win a 2P hotseat end on the same sheet', 'draw'], ['Tramline Trap II', 'Bait them into a deep groove to nowhere', 'groove'],
  ['Junction Thief', 'Switch onto their branch, steal shot', 'switch'], ['Cut and Roll', 'Cut the groove, roll behind the guard', 'cut'],
  ['Written Deep', 'Carve a groove past the deep tier', 'groove'], ['Faded Ink', 'Ride a groove two ends after it was written', 'groove'],
  ['Brush Sculptor', 'Reshape a line around a guard', 'groove'], ['Switch or Die', 'Last stone must switch to count', 'switch'],
  ['Hit-Weight Editor', 'Cut two grooves in one throw', 'cut'], ['Refreeze Bait', 'Leave shallow writing, watch it vanish', 'guard'],
  ['Deep Promise', 'Deep groove survives refreeze, ride it', 'groove'], ['Crossing Guard', 'Guard the junction, not the house', 'guard'],
  ['Branch and Bound', 'Switch, then freeze on shot stone', 'switch'], ['Sever the Highway', 'Cut the centre tramline clean', 'cut'],
  ['Elif\u2019s Tramline', 'Match Elif Haddad groove for groove', 'groove'], ['Felix Denies', 'Catch Felix Crowe stealing your line', 'cut'],
  ['Gwen Calls It', 'Call the contract, make the contract', 'draw'], ['Zoom Reading', 'Call shot from the house zoom alone', 'freeze'],
  ['Ghost of Ends Past', 'Out-ride last end\u2019s ghost path', 'groove'], ['Problem No. 9', 'Solve puzzle nine with a switch', 'switch'],
  ['Two Keepers', 'Hotseat: both keepers count in one end', 'draw'], ['Junction Ledger', 'Three junctions in one end', 'switch'],
  ['Cutting Season', 'Five groove-cuts in one match', 'cut'], ['Reshape Season', 'Ten reshapes in one match', 'groove'],
  ['Deep and Deeper', 'Ride the same tramline three ends running', 'groove'], ['Switchback Final', 'Win the flight on a junction switch', 'switch'],
  ['The Severed End', 'Cut every written line, then blank', 'cut'], ['Refreeze Final', 'Last end, hard refreeze, deep line only', 'groove'],
  ['Keeper\u2019s Contract', 'Make three contracts in one match', 'draw'], ['Groovewright', 'Ride, switch, cut and reshape in one end', 'switch'],
  ['Open the Gate', 'Open the sluice, ride the channel home', 'sluice'], ['Channel Ride', 'Channel-carried 4 m into the house', 'sluice'],
  ['Wash Their Writing', 'Flood the gate, wash their shallow line away', 'sluice'], ['Heavy Trench', 'Heavy ballast carves a deep tramline', 'ballast'],
  ['Light Dancer', 'Light ballast curls round two guards', 'ballast'], ['Millrace Run', 'Ride the millrace channel to the button', 'sluice'],
  ['Quarry Weight', 'Heavy take-out through the guard', 'ballast'], ['Fenwick Drain', 'Let the drain steer, count one', 'sluice'],
  ['Tidepool Channel', 'Channel forms, light stone rides it', 'sluice'], ['Ballast Ledger', 'Win an end with each ballast class', 'ballast'],
  ['Gate Keeper', 'Close the gate before their channel ride', 'sluice'], ['Deep Channel', 'Deep groove becomes a running channel', 'sluice'],
  ['Shrug It Off', 'Heavy stone crosses their groove unsteered', 'ballast'], ['Capture Eager', 'Light stone captured by a written line', 'ballast'],
  ['Sluicegate Final', 'Last stone rides the channel for two', 'sluice'], ['Weighed Stones', 'Call ballast class, make the contract', 'ballast'],
  ['Washed Clean', 'Shallow writing gone after the flood', 'sluice'], ['Channel Switch', 'Channel into a junction, take the branch', 'sluice'],
  ['Heavy Freeze', 'Heavy ballast freezes on shot stone', 'ballast'], ['Light Guard', 'Light guard they cannot curl round', 'ballast'],
  ['Running Water', 'Channel metres beat groove metres', 'sluice'], ['Gate and Guard', 'Open the gate, guard the channel mouth', 'sluice'],
  ['Ballast Cut', 'Heavy ballast cuts their tramline', 'ballast'], ['Dana\u2019s Gate', 'Beat Dana Fenwick at Sluicegate Pound', 'sluice'],
  ['Ruth\u2019s Scale', 'Out-weigh Ruth Quarry, stone for stone', 'ballast'], ['June\u2019s River', 'Match June Millrace channel for channel', 'sluice'],
  ['Channel Thief', 'Ride their channel past their guard', 'sluice'], ['Three Weights', 'Light, standard, heavy — count with all', 'ballast'],
  ['Flood the House', 'Channel stone counts, gate still open', 'sluice'], ['Dry Gate', 'Win with the gate shut all match', 'draw'],
  ['Sluice Season', 'Ten channel rides in one match', 'sluice'], ['Groovewright v3', 'Gate, channel, ballast and count in one end', 'sluice'],
].map(([name, goal, shot], i) => ({ id: i + 1, name, goal, shot, lock: LOCKS[i % 24].id, ice: ICE_STATES[i % 16].id, par: 1 + (i % 3) }));

// 36 called-shot contracts: call the shot type before throwing; make the
// condition and bank bonus contract points beside the end score.
export const CONTRACTS = [
  ['Button Contract', 'draw', 'count', 2], ['Tramline Contract', 'groove', 'deepRide', 3],
  ['Switch Contract', 'switch', 'junction', 3], ['Sever Contract', 'cut', 'cut', 3],
  ['Guard Contract', 'guard', 'guard', 1], ['Freeze Contract', 'freeze', 'count', 2],
  ['Raise Contract', 'raise', 'count', 2], ['Take-out Contract', 'takeout', 'removed', 2],
  ['Long Ride', 'groove', 'ride6', 3], ['Clean Cut', 'cut', 'cutCount', 4],
  ['Branch Bonus', 'switch', 'junctionCount', 4], ['No-Brush Draw', 'draw', 'countNoSweep', 3],
  ['Deep Only', 'groove', 'deepRide', 3], ['House Thief', 'freeze', 'steal', 3],
  ['Port Guard', 'guard', 'guard', 1], ['Double Bonus', 'takeout', 'removed2', 4],
  ['Reshape Bonus', 'groove', 'reshape', 2], ['Erase Bonus', 'draw', 'erased', 2],
  ['Switch Steal', 'switch', 'steal', 4], ['Cut Steal', 'cut', 'steal', 4],
  ['Corner Contract', 'guard', 'guard', 1], ['Last-Stone Call', 'draw', 'count', 2],
  ['Hammer Contract', 'draw', 'count2', 3], ['Keeper\u2019s Wager', 'switch', 'junction', 3],
  ['Sluice Contract', 'sluice', 'channel', 3], ['Channel Count', 'sluice', 'channelCount', 4],
  ['Wash Contract', 'sluice', 'washed', 2], ['Gate Bonus', 'sluice', 'gateOpened', 2],
  ['Heavy Contract', 'ballast', 'heavyCount', 3], ['Light Contract', 'ballast', 'lightRide', 3],
  ['Trench Bonus', 'ballast', 'heavyDeep', 3], ['Channel Steal', 'sluice', 'channelSteal', 4],
  ['Ballast Cut Bonus', 'ballast', 'heavyCut', 4], ['Long Channel', 'sluice', 'channel6', 4],
  ['Light Capture', 'ballast', 'lightCapture', 3], ['Keeper\u2019s Flood', 'sluice', 'channel', 3],
].map(([name, shot, condition, bonus], i) => ({ id: i + 1, name, shot, condition, bonus }));

// 36 puzzle problems: a set position, one throw, a stated solution goal.
// stones: [team, x, y]; grooveLine: a pre-written line to ride/switch/cut.
export const PUZZLES = [
  ['The Crossing', 'Switch at the junction to steal shot', 'switch', [[1, 0.1, 30.1], [0, 0.9, 27.2], [1, -0.8, 29.7]]],
  ['Severed Highway', 'Cut their tramline, then count', 'cut', [[1, -0.2, 30.0], [1, 0.0, 26.8], [0, 1.0, 29.5]]],
  ['Deep Promise', 'Ride the deep groove to the button', 'groove', [[1, 0.4, 30.4], [0, -0.9, 27.5]]],
  ['Two Guards', 'Draw between the guards, count one', 'draw', [[1, -0.5, 27.0], [1, 0.5, 27.0], [1, 0.2, 30.3]]],
  ['Freeze Frame', 'Freeze on shot without moving it', 'freeze', [[1, 0.0, 30.0], [0, 1.1, 30.6]]],
  ['Raise the Gate', 'Raise your guard into the rings', 'raise', [[0, 0.0, 27.4], [1, -0.3, 30.2]]],
  ['Branch Line', 'Take the left branch at the switch', 'switch', [[1, -0.6, 30.2], [1, 0.7, 29.8], [0, 0.2, 27.0]]],
  ['Cut and Hide', 'Cut, roll behind cover, count', 'cut', [[1, 0.3, 30.1], [0, -1.0, 28.0], [1, 0.0, 26.9]]],
  ['Refreeze Trap', 'Shallow line is gone — draw the long way', 'draw', [[1, 0.0, 29.8], [0, 0.8, 30.7]]],
  ['Reshape Bend', 'Bend the groove round the guard', 'groove', [[1, 0.0, 27.2], [1, -0.2, 30.3], [0, 1.2, 29.9]]],
  ['Double Trouble', 'Double take-out, stay for shot', 'takeout', [[1, -0.35, 30.0], [1, 0.35, 30.1]]],
  ['Corner Count', 'Corner guard, then come round it', 'guard', [[1, 0.1, 30.2], [0, -1.1, 27.6]]],
  ['Junction Guard', 'Guard the crossing, steal next end', 'guard', [[1, -0.4, 30.4], [0, 0.6, 29.6]]],
  ['Tramline Bait', 'Do not ride their deep line to nowhere', 'draw', [[1, 1.0, 30.8], [0, -0.3, 29.7]]],
  ['Switch Steal', 'Switch branches, steal the count', 'switch', [[1, 0.15, 30.05], [1, -1.0, 28.2]]],
  ['Sever Twice', 'One throw, two grooves cut', 'cut', [[1, -0.3, 30.2], [1, 0.5, 29.7], [0, 0.0, 27.0]]],
  ['Quiet House', 'Blank the end, keep hammer', 'draw', [[0, 0.4, 30.5], [1, -0.7, 30.9]]],
  ['Deep Freeze', 'Freeze at the end of a deep groove', 'freeze', [[1, -0.1, 30.1], [0, 0.9, 28.4]]],
  ['Raise Twice', 'Raise, then count two', 'raise', [[0, -0.2, 27.6], [0, 0.5, 30.4], [1, 0.0, 30.0]]],
  ['Ghost Chase', 'Beat the ghost path into the house', 'draw', [[1, 0.6, 30.3], [0, -0.8, 30.0]]],
  ['Caliper Problem', 'Win shot by less than 5 cm', 'freeze', [[1, 0.12, 30.0], [0, -0.9, 29.4]]],
  ['Contract Problem', 'Make the called contract', 'switch', [[1, -0.2, 30.2], [0, 1.0, 27.8]]],
  ['Hotseat Problem', 'Second keeper to move wins it', 'cut', [[1, 0.0, 30.0], [0, 0.7, 30.5], [1, -0.6, 27.3]]],
  ['Groovewright Problem', 'Ride, switch or cut — count two', 'switch', [[1, 0.2, 30.1], [1, -0.7, 29.8], [0, 0.9, 27.4]]],
  ['Open Gate Problem', 'Open the sluice, ride the channel in', 'sluice', [[1, 0.1, 30.1], [0, 0.9, 27.2]]],
  ['Washed Line', 'Their shallow line washes away — draw', 'sluice', [[1, -0.3, 30.0], [1, 0.6, 27.4]]],
  ['Heavy Trench Problem', 'Heavy ballast writes, then counts', 'ballast', [[1, 0.4, 30.3], [0, -0.8, 27.6]]],
  ['Light Curl Problem', 'Light ballast round the guard', 'ballast', [[1, -0.5, 27.2], [1, 0.2, 30.2]]],
  ['Channel Mouth', 'Guard the channel mouth, steal next', 'guard', [[1, -0.2, 30.2], [0, 0.7, 29.7]]],
  ['Millrace Problem', 'Channel carries a light stone home', 'sluice', [[1, 0.3, 30.4], [1, -0.6, 28.0]]],
  ['Quarry Problem', 'Heavy through the guard, stay shot', 'ballast', [[1, 0.0, 27.4], [1, -0.3, 30.1]]],
  ['Gate Shut Problem', 'Close their channel, then draw', 'draw', [[1, 0.15, 30.05], [0, 1.0, 27.8]]],
  ['Deep Channel Problem', 'Deep line, open gate, count two', 'sluice', [[1, -0.4, 30.2], [1, 0.8, 29.9], [0, -1.0, 28.2]]],
  ['Ballast Choice', 'Pick the weight that counts', 'ballast', [[1, 0.0, 30.0], [0, 0.9, 30.6], [1, -0.7, 27.5]]],
  ['Tidepool Problem', 'Ride the tide channel to shot', 'sluice', [[1, 0.5, 30.3], [0, -0.9, 29.6]]],
  ['Groovewright v3 Problem', 'Gate, ballast, channel — count two', 'sluice', [[1, 0.2, 30.1], [1, -0.7, 29.8], [0, 0.9, 27.4]]],
].map(([name, goal, shot, stones], i) => ({
  id: i + 1, name, goal, shot, stones,
  lock: LOCKS[(i * 5) % 24].id, ice: ICE_STATES[(i * 7) % 16].id,
}));

export const SETUP_COUNT = LOCKS.length * SKIPS.length * ICE_STATES.length * SHOT_TYPES.length; // 184,320 = 24 x 48 x 16 x 10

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
