# Crystal Outpost

A bright little real-time strategy game in the spirit of StarCraft. Mine crystals and gas, build a base, train an army and destroy every enemy building. Play as the **Blue Outpost** (machines), **the Bloom** (plants and bugs) or **the Shards** (living crystal), three factions that build, grow and fight in different ways, in three campaigns (one per faction) or in skirmish matches, 1 vs 1 or 2 vs 2 with a computer ally. The game is one file (`index.html`) plus three small scripts for the picture guides: no build step, no image or sound files, no libraries.

## Play
Open `index.html` in a browser. The title screen has three choices; a computer-vs-computer match plays behind it.

- **Skirmish**: pick your options and press **Start battle** (or Enter).
- **Missions**: three campaigns, one per faction (21 missions in all), that teach the game and then add escorts, capture points and hero missions. Each mission unlocks the next one in its campaign and earns up to three stars.
- **Play online**: 1 vs 1 against a friend on another device (see below).
- **Replays**: watch your last five skirmish and survival games again (see below).
- **Units**: an encyclopedia of every unit in each faction, with cost, health, attack, and what it is good and bad against.
- **Continue**: appears when there is an autosaved skirmish to pick up.

### Skirmish options
| Option | Choices |
|---|---|
| Mode | 1 vs 1, 2 vs 2 with a computer ally (needs a medium or large map), Survival, or Co-op survival |
| You play / Enemy | Blue Outpost, the Bloom, the Shards, or a random enemy faction |
| Difficulty | Easy, Normal, Hard |
| Enemy style | Random, Balanced, Rush, Turtle, Air power, Fast expand (see below) |
| Map size | Small (64×64), Medium (80×80), Large (104×104) |
| Map | Meadow, Desert, Snow or Random. Every map is randomly generated and mirrored so both sides are fair |
| Layout | Open, River (a river between the two sides, crossed at three fords), Canyon (cliffs everywhere except one winding lane between the bases, with pockets around the expansions) or Random |
| Start with | Standard (50 crystals), More (400 + 150 gas), Lots (1500 + 600 gas) |
| Speed | Slow, Normal, Fast |

**Survival**: there is no enemy base. Waves of the enemy faction come from the far side of the map, the first one at 2:30 and then every 30–55 seconds, each bigger than the last; from wave 4 they bring heavier units, from wave 7 flyers, and every fifth wave has something big. Your score is the number of waves you clear. The best score is kept per faction and difficulty.

**Co-op survival**: Survival with a computer ally. It builds its own base next to yours (2 vs 2 map, medium or large) and helps defend both; the waves are 60% bigger and go for whichever base is closest. You lose when both bases have fallen. Best scores are kept separately.

### Replays
Every skirmish, survival and co-op survival game is recorded as its starting seed plus the commands you gave, so it can be played back exactly as it happened. **Replays** on the title screen lists the last five (finished games, and games you left after the first minute). While watching:
- ❚❚ / ▶ pauses, **1× 2× 4× 8×** sets the speed, and the bar shows how far along it is
- **Whole map** / **Your view** switches between seeing everything and only what you could see during the game
- you can click units and buildings to look at them, but not give orders; ✕ (or Quit in the pause menu) goes back to the title
- messages meant for the player ("Your base is under attack!" and so on) stay off during a replay
- the replay is checked against the real game at the end; if it ever drifted (for example after continuing an autosave in another browser) it says so

Your choices are remembered. Skirmish games autosave every 30 seconds and when you leave the page; **Continue** on the title screen picks the game back up. Missions don't autosave.

In 2 vs 2 your ally builds its own base, defends yours, attacks on its own, and joins in when you send three or more soldiers somewhere.

### Play online
One player picks a faction (and, as host, the map size, map, layout and starting resources) and presses **Create room**; the game shows a four-letter room code. The other player picks a faction, types the code and presses **Join**. The match starts at once on the same map for both.

- Both computers run the same simulation and only send each other the commands you give (about ten small messages a second), so it works fine on a phone connection. Orders take effect about 0.2 seconds after you give them.
- Once a second both sides compare a checksum of the game; if they ever drift apart (it can happen between different browsers), the host's game is sent over and the guest carries on from it.
- The pause menu doesn't stop an online match. Leaving the match, or closing the page, gives the other player the win. If one player's tab is in the background, the other sees "Waiting for your opponent…".
- The rooms run on a Cloudflare Durable Object (`worker/index.js` at the repo root), on Cloudflare's free plan.

### Mouse and keyboard
| Input | Action |
|---|---|
| Left-click a unit / drag a box | select. A box with soldiers in it leaves the workers out. Shift adds, double-click or Ctrl+click selects that type on screen |
| Right-click the ground | go there no matter what: being shot at doesn't turn them around. Afterwards they hold that spot and only fight what comes into range |
| Right-click an enemy / crystals | attack only that one until it's gone / mine them. On a Blue building being built: help build. With a building selected: set its rally point |
| A, then click the ground | attack-move: walk there and fight anything met on the way |
| Right-click your damaged building or machine (Blue workers) | repair it |
| Esc or ✕ | deselect (Esc again pauses) |
| M / S / H / A | move without fighting / stop / hold position / attack (then click) |
| F2 or ⚔ Army | select the whole army |
| ` (backtick) | select the next idle worker |
| B | build menu for workers, then a building key and click to place. Hold Shift to place several |
| Q | the hero's ability (Overdrive, Regrowth or Nova) in hero missions |
| R / E | abilities: Rush (Troopers), Siege mode (Tanks), Harden (Beetles), Burrow (Burrowers) once researched; Scanner Sweep (Command Center); Uproot / Root (Thorns); Blink (Blades, E); Barrier (Wardens, R). R on Blue workers repairs |
| Ctrl + 1–9 | make a group. Press the number to select it, twice to jump to it |
| Space | jump to the last "under attack" alert |
| Arrows, screen edge, mouse wheel, middle-drag, minimap | scroll and zoom (scrolling eases in and out) |
| Esc / P | cancel, or pause |

Left-click only selects (clicking empty ground keeps the selection; Esc or ✕ clears it); right-click gives orders. **Swap mouse buttons** in the pause menu flips the two. The panels at the bottom only appear when something is selected, so the map stays clear.

### Phones and tablets
Tap a unit or building to select it. With units selected, tap the ground to go there (they won't stop to fight) or an enemy to attack only that one. **Press and hold the ground** (a red ring appears) and let go to attack-move instead. Drag with one finger to scroll (it glides when you flick), pinch to zoom, and **press and hold, then drag** to box-select. **⚔** in the top bar selects every soldier. Landscape works best.

**Picture guides** (for children who can't read yet), only when playing with a finger:
- In mission 1, and in a first Blue Outpost skirmish or survival game, a big hand and a bright ring point at the next thing to tap: the Command Center, the Worker button, a worker, the hammer, a building, a good free spot, the Barracks, a Trooper, the ground, and an idle worker and the crystals. It looks at the real state of the game, so it only points at things that will work right now (enough crystals and supply, nothing under a panel) and waits a moment before showing up. If the thing is off screen it shows a drag instead. It also leaves alone anything within 14 px of a panel: a finger tap that close lands on the panel instead. Following the hand finishes mission 1.
- The first missions of **The Bloom** and **The Shards** work the same way: hatching (it keeps pointing while there are seeds), planting on living ground, and for the Shards the far Obelisk (the camera jumps there while placing), the rally flag and warping units in at the front.
- What has been done once is saved in `crystalOutpost.guide`; skirmishes stop showing the hand when everything has been done, the first mission of each faction always shows it.
- The tutorial lines in those first missions come with a strip of small moving pictures (`M.say(text, who, 'train')`), and **How to play** starts with the same strips.
- `how.js`: the picture-strip engine (a copy of `boom/how.js`); `lesson.js`: ring and hand (same file in `racing/` and `cobblekeep/`); `howto.js`: what each picture shows and `want()`, which decides what to point at

On phones the HUD switches to a compact layout (tablets and computers keep the full one):
- the production queue sits in a slim bar right above the buttons, so it is always visible; tap an item to cancel it
- only the buttons you can use are shown, and when the phone is held sideways they form a column on the right edge, under your thumb
- the selection shows as one line: name, health (and shield) and what it is doing, or one chip per unit type with a count. Tap a chip to keep only that type
- the minimap folds into a 🗺 button (it blinks when you are under attack); tap it to open the map, and – to fold it again
- panels are slightly see-through, and the camera eases up a little when your selection would be hidden behind them

## Economy
- **Crystals**: workers mine them (5 per trip) and carry them back to a Command Center or Heart Tree.
- **Gas**: build a Refinery (Blue), grow a Sap Well (Bloom) or warp in a Prism Tap (Shards) on a green geyser. One worker at a time goes inside (4 per trip); three per geyser is plenty.
- **Supply**: every unit takes supply. The main building gives 10, each Supply Depot / Seed Pod / Obelisk 8, up to 200.

## How the three factions differ
| | Blue Outpost | The Bloom | The Shards |
|---|---|---|---|
| Making units | each building trains its own units, one at a time in a queue of five. More Barracks, bigger army | every creature hatches at a **Heart Tree** from **seeds**: 3 at most, a new one about every 10 seconds. Eggs grow side by side. Nest, Hive and Spire only unlock creatures | gates train one at a time, but if a gate's rally point is inside a **power field**, the new unit **warps in right there**, even across the map |
| Building | a worker stands next to the building until it is done, anywhere on open ground | a Sprout turns into the building and is used up. Buildings must grow on **living ground** | a Spark starts the warp and goes straight back to work; the building forms by itself. Most buildings need **power** from an Obelisk or the Crystal Core, and stop working without it |
| Toughness and healing | workers repair buildings and machines | everything heals slowly by itself, faster on living ground. Creatures also run 30% faster there | every unit and building has a **shield** that takes damage first and grows back fast after a few seconds out of combat. Health never heals |
| Special | **Scanner Sweep** reveals an area, including burrowed units, for 12 seconds | Spitters hatch **in pairs**, Wasp stings **poison**, Spore Bombers leave **acid pools**, **Thorns uproot** and walk | Blades **Blink**, Prisms and Monoliths fire **beams** that hit every ground enemy in a line, Wardens **recharge shields** and cast **Barrier** |

Each faction has an edge in one matchup and a harder time in another:

| Matchup | Edge | Why |
|---|---|---|
| Blue vs Bloom | Blue, slightly | Tank and Gunship splash is made for swarms of small creatures |
| Bloom vs Shards | Bloom, slightly | spit acid eats halfway through shields, poison and acid pools skip them entirely, and a swarm surrounds a small army |
| Shards vs Blue | Shards, slightly | Blades Blink onto Tanks, shields shrug off chip damage, and forward Obelisks bring reinforcements past Blue's defences |

## The Blue Outpost
Machines and soldiers. Workers build each structure by standing next to it, and they also repair damaged buildings and machines (Buggy, Tank, Hornet, Gunship). Idle workers repair anything damaged nearby on their own.

| Building | Cost | Needs | Does |
|---|---|---|---|
| Command Center | 400 | – | trains Workers, takes resources, +10 supply, Scanner Sweep (E) |
| Supply Depot | 100 | – | +8 supply |
| Refinery | 75 | a gas geyser | lets workers collect gas |
| Barracks | 150 | Supply Depot | trains Troopers and Guardians, researches Rush |
| Factory | 150 + 100 gas | Barracks | builds Buggies and Tanks, researches Siege tech |
| Turret | 100 | Barracks | defensive gun tower, hits air and ground |
| Armory | 150 + 50 gas | Barracks | researches Weapons and Armor |
| Starport | 150 + 100 gas | Factory | builds Hornets and Gunships |

| Unit | Cost | Supply | Notes |
|---|---|---|---|
| Worker | 50 | 1 | mines, builds, repairs |
| Trooper | 50 | 1 | ranged, hits air and ground. **Rush (R)**: 50% faster for 8 s, costs 10 health |
| Guardian | 100 | 2 | tough melee fighter with a shield |
| Buggy | 75 | 2 | very fast raider |
| Tank | 150 + 100 gas | 3 | long range with splash, ground only. **Siege mode (E)**: range 10, 40-damage shells, can't move |
| Hornet | 125 + 50 gas | 2 | fast flyer, hits air and ground |
| Gunship | 200 + 150 gas | 4 | slow flyer that bombs the ground with splash |

## The Bloom
Plants and bugs. A Sprout walks to the spot and **turns into the building** (the Sprout is used up), and the building then grows by itself on living ground. Every creature hatches at a Heart Tree; each egg costs one seed. A second or third Heart Tree means more seeds and a wider patch of living ground.

| Building | Cost | Needs | Does |
|---|---|---|---|
| Heart Tree | 350 | – | hatches every creature from seeds, takes resources, +10 supply |
| Seed Pod | 100 | – | +8 supply |
| Sap Well | 75 | a gas geyser | lets Sprouts collect sap (gas) |
| Nest | 150 | Seed Pod | unlocks Spitters and Beetles, researches Hard shell |
| Hive | 150 + 100 gas | Nest | unlocks Burrowers and Menders, researches Deep burrow |
| Thorn | 100 | Nest | spitting plant, hits air and ground. **Uproot (E)**: pulls up its roots and walks slowly (it can't shoot while walking), then **Root (E)** plants it again on living ground |
| Grove | 150 + 50 gas | Nest | researches Venom (weapons) and Carapace (armor) |
| Spire | 150 + 100 gas | Hive | unlocks Wasps and Spore Bombers |

| Unit | Cost | Supply | Notes |
|---|---|---|---|
| Sprout | 50 | 1 | gathers, turns into buildings |
| Spitter | 50 for two | 1 for two | hatch in pairs. Weak alone, ranged acid, hits air and ground. Acid eats through shields: half of it goes straight to health |
| Beetle | 100 | 2 | armored melee. **Harden (R)**: 60% less damage for 6 s but slower; ready again after 18 s |
| Burrower | 100 + 50 gas | 2 | fast melee. **Burrow (E)**: hides underground where enemies can't see or hit it (unless a Scanner Sweep finds it), bursts out when an enemy walks close, and the first hit does double damage |
| Mender | 75 + 75 gas | 2 | floating flower that heals nearby friends. Can't attack |
| Wasp | 120 + 50 gas | 2 | fast flyer, hits air and ground. Its sting poisons: 3 damage a second for 4 seconds |
| Spore Bomber | 200 + 150 gas | 4 | slow floating bomber with splash, ground only. Each bomb leaves an acid pool that hurts ground units standing in it for 5 seconds |

Flying units go straight over rocks, water and buildings. Only Troopers, Spitters, Lancers, Turrets, Thorns, Shard Cannons, Hornets, Wasps and Gliders can shoot at them.

## The Shards
Living crystal. Few units, each one strong and expensive. A Spark starts a warp and goes back to mining; the building forms by itself (it can't be sped up). Shields regrow, health doesn't, so pull hurt units back for a few seconds and send them in again.

| Building | Cost | Needs | Does |
|---|---|---|---|
| Crystal Core | 400 | – | trains Sparks, takes resources, +10 supply, powers the area around it |
| Obelisk | 100 | – | +8 supply, powers Shard buildings within 6.5 tiles. Units from gates can warp in next to it |
| Prism Tap | 75 | a gas geyser | lets Sparks collect gas. Needs no power |
| Warp Gate | 150 | Obelisk | trains Lancers and Blades, researches Blink |
| Prism Forge | 150 + 100 gas | Warp Gate | trains Prisms and Wardens, researches Barrier |
| Shard Cannon | 125 | Warp Gate | crystal tower, hits air and ground |
| Sanctum | 150 + 50 gas | Warp Gate | researches Resonance (weapons) and Lattice (armor) |
| Sky Gate | 150 + 150 gas | Prism Forge | trains Gliders and Monoliths |

| Unit | Cost | Supply | Shield + health | Notes |
|---|---|---|---|---|
| Spark | 50 | 1 | 20 + 25 | gathers, warps in buildings |
| Lancer | 100 | 2 | 40 + 45 | throws light spears at air and ground |
| Blade | 125 + 25 gas | 2 | 60 + 80 | fast sword fighter. **Blink (E)**: jump up to 6 tiles in an instant, ready again after 9 s |
| Prism | 150 + 100 gas | 3 | 70 + 90 | long beam that hurts every ground enemy in a line. Ground only |
| Warden | 75 + 100 gas | 2 | 80 + 60 | recharges the shields of nearby friends. **Barrier (R)**: fill the shields of every friend nearby at once, ready again after 30 s. Can't attack |
| Glider | 125 + 75 gas | 2 | 50 + 70 | fast flyer, hits air and ground |
| Monolith | 250 + 200 gas | 5 | 150 + 200 | huge floating crystal with a line beam, ground only |

## Upgrades
| Research | Where | Cost | Effect |
|---|---|---|---|
| Weapons / Venom / Resonance 1–2 | Armory / Grove / Sanctum | 100 + 100, then 175 + 175 gas | +1 damage for all units and towers (heavy units more). Level 2 needs a Factory / Hive / Prism Forge |
| Armor / Carapace / Lattice 1–2 | Armory / Grove / Sanctum | 100 + 100, then 175 + 175 gas | +1 armor for all units. Level 2 needs a Factory / Hive / Prism Forge |
| Rush training | Barracks | 100 + 100 gas | unlocks Rush |
| Siege tech | Factory | 150 + 150 gas | unlocks Siege mode |
| Hard shell | Nest | 100 + 100 gas | unlocks Harden |
| Deep burrow | Hive | 125 + 125 gas | unlocks Burrow |
| Blink | Warp Gate | 150 + 150 gas | unlocks Blink |
| Barrier | Prism Forge | 125 + 125 gas | unlocks Barrier |

## Missions
Three campaigns, one per faction. Pick the faction with the tabs at the top of the Missions screen.

**Blue Outpost** (Commander Pip)

| # | Mission | You learn | Stars for |
|---|---|---|---|
| 1 | First Base | mining, workers, Supply Depot, Barracks, Troopers | finishing, under 5:00, 8+ workers |
| 2 | Hold the Line | defending against five waves for six minutes | surviving, Command Center never below half health, losing 8 units or fewer |
| 3 | Rescue | leading a squad with Rush, escorting freed workers home while Buggies hunt them | rescuing, under 4:00, all 5 workers saved |
| 4 | Break the Wall | Siege tech and sieged Tanks against a walled base | breaking in, under 10:00, losing 10 units or fewer |
| 5 | Sky Raid | Hornets and Gunships against three Refineries, with a 9-minute timer | finishing, under 6:00, losing 4 units or fewer |
| 6 | Final Outpost | a full match on a large snowy map against the Bloom on Hard | winning, under 20:00, losing 40 units or fewer |
| 7 | Convoy Run | **escort**: Captain Rook and a squad guard three Supply Crawlers through a winding canyon past red posts and Buggy raids | delivering 2, all 3 arriving, Rook reaching level 3 |
| 8 | Beacon Hill | **capture points**: three beacons at the river fords; held beacons score a point a second, first to 240 wins | winning, under 11:00, holding all three at once |
| 9 | Last Stand | **hero survival**: seven minutes of Bloom waves on a snowy base, every fourth wave hunting Rook | surviving, Rook reaching level 5, Command Center never below half health |

**The Bloom** (Elder Moss)

| # | Mission | You learn | Stars for |
|---|---|---|---|
| 1 | Seeds and Soil | seeds at the Heart Tree, living ground, the Nest, Spitter pairs | finishing, under 5:00, 8+ Sprouts |
| 2 | Walking Thorns | Uproot a Thorn, walk it to the front and root it, then hold off Blue raiders for five minutes | surviving, a Thorn rooted at the front, Heart Tree never below half health |
| 3 | Burrow Ambush | burrowed Burrowers ambush a Shard patrol; acid and poison against shields | winning, under 9:00, losing 15 creatures or fewer |
| 4 | Sacred Groves | **capture with living ground**: cover three groves with your living ground (a Heart Tree grows anywhere) and keep Shard fighters off them for 45 seconds | winning, under 14:00, Old Bramble reaching level 3 |
| 5 | The Wandering Elder | **escort**: the Elder Seed walks through a frozen canyon past Blue posts and Hornet raids, then roots into a new Heart Tree | arriving, the Elder above half health, under 7:00 |
| 6 | Blight Siege | **hero survival**: eight minutes of Blue and Shard waves taking turns; Old Bramble must live | surviving, Heart Tree never below half health, losing 30 creatures or fewer |

**The Shards** (Oracle Lumen)

| # | Mission | You learn | Stars for |
|---|---|---|---|
| 1 | Power and Light | warping buildings, power fields, a forward Obelisk and warping units in at the front | finishing, under 6:00, the Warp Gate never losing power |
| 2 | Hit and Run | shields, pulling back to recharge, Blink and Barrier against three Blue camps | finishing, under 5:00, losing 2 units or fewer |
| 3 | The Front Line | a full match against the Blue Outpost with a forward Obelisk | winning, under 18:00, warping 10 units in at the front |
| 4 | Resonance Points | **capture points** against the Bloom at the river fords, first to 240 | winning, under 11:00, Aster reaching level 3 |
| 5 | The Crystal Ark | **escort**: a slow flying Ark crosses Bloom land past Thorn camps while Wasps hunt it | arriving, the Ark above half health, losing 6 units or fewer |
| 6 | Aster's Trial | **hero survival**: no base, Aster and a small band in the middle of the map against Blue waves from every side for six minutes; help warps in at 2:00 and 4:00 | surviving, Aster reaching level 5, losing 5 units or fewer |

### Heroes
From mission 7 (Blue) and mission 4 (Bloom and Shards) each campaign has a hero that only appears in missions. A hero stands in a golden ring with a star showing its level (1–5). It gains experience from every enemy it destroys, and a little from enemies destroyed near it; each level adds 15% health (and shield) and damage, and level 4 adds armor. Each hero has one ability on **Q**:

| Hero | Fights like | Q ability (cooldown) |
|---|---|---|
| Captain Rook (Blue) | a big Trooper: ranged, hits air and ground | **Overdrive** (24 s): he and every soldier near him run and shoot 50% faster for 6–10 seconds |
| Old Bramble (Bloom) | a huge Beetle: melee, very tough, heals out of combat | **Regrowth** (22 s): heals every friend and building nearby, poisons the enemies around him |
| Aster (Shards) | a big Lancer with a big shield | **Nova** (18 s): hurts every enemy around her and refills her shield |

In missions with a base the hero comes back at the main building 30 seconds after falling; in hero-survival missions losing the hero loses the mission. Heroes and escorted cargo show as gold and white squares on the minimap.

### New mission types and maps
- **Escort**: Supply Crawlers, the Elder Seed and the Crystal Ark move along a route by themselves and stop for a couple of seconds whenever they are hurt, so the escort has to clear the way ahead. You can select them to see their health but can't give them orders.
- **Capture points**: stand next to a point with fighters (workers don't count) and no enemies to fill its ring; it stays yours until the other side fills it back past the middle.
- **Canyon** maps: cliffs everywhere except one winding lane between the bases, with pockets around the expansions. **River** maps: a river between the two sides that can only be crossed at three fords.

Each campaign's guide explains every step in small message boxes on the left that close by themselves (tap to skip). The objective list above them can be folded away with **–**. Stars and unlocked missions are saved in this browser.

## The computer
The computer plays every faction the same way you do: workers, supply, production buildings, gas, towers, upgrades, flyers and an expansion. It attacks in waves that grow over time, defends its base, pulls back if a wave is mostly destroyed, uses Rush, Siege mode, Harden, Burrow, Blink and Barrier, keeps Menders and Wardens with its army, warps Shard reinforcements in at a forward Obelisk, and builds more anti-air when you send flyers. As your ally in 2 vs 2 it also guards your base.

Each enemy also has a style, picked at random unless you choose one:

| Style | Plays like |
|---|---|
| Balanced | the standard build, first attack around 5:00 |
| Rush | fewer workers, early extra Barracks, first attack around 3:00 with small waves |
| Turtle | three extra towers and early upgrades, attacks late (around 8:00) with big waves |
| Air power | gets flyers early and builds up to three air buildings |
| Fast expand | takes a second base early, more workers, a third base later, attacks a bit later |

The end screen tells you which style you faced.

| Level | Income | First attack | Waves |
|---|---|---|---|
| Easy | 75% | about 6:20 | small, grow slowly |
| Normal | 100% | about 5:00 | medium |
| Hard | 125% | about 4:00 | large, grow quickly |

In test matches between two Normal computers, games last about 10–11 minutes on a medium map. Across all three matchups each faction wins about as often as it loses, with the small edges shown in the matchup table above. Your skirmish wins per level and per faction, and your best survival scores, are saved in this browser and shown on the title screen.

## How it is built
- Maps are random blobs of rock, trees and water, mirrored through the centre so both sides are fair; a flood fill carves a path if any base gets cut off. Meadow, desert and snow maps use their own colors, trees (round trees, cacti and palms, snowy pines) and water.
- Units find their way with A* on the tile grid and smooth the path with line-of-sight checks. Flyers go straight. Units push each other apart; mining workers slip past each other so mineral lines don't jam.
- The simulation runs at a fixed 30 steps per second and units are drawn between steps, so motion stays smooth on 60 and 120 Hz screens. Fog of war is a per-tile visibility grid shared by your side, blurred when drawn.
- The simulation is deterministic: it uses its own seeded random numbers (saved with the game), fog of war is worked out for both sides, and every player action goes through one command function, so online matches only exchange commands and a replay is just the seed plus the list of commands with the step each was given on. Survival waves use the same seeded numbers.
- Teams sit on two sides, so 2 vs 2 uses the same rules as 1 vs 1. Each faction maps its buildings onto the same roles (main building, supply, gas, barracks, factory, air, tower, tech), which lets one computer player play any faction.
- All art is drawn in code on a canvas, the HUD icons reuse the same drawing code, and sounds are synthesized with the Web Audio API. Autosaves are JSON in `localStorage`.

## Look

The ground is baked once per game with the same recipe as Buddy Battle and Cobble Keep: grey detail maps (grass blades, sand ripples, snow crust, rock, gravel) laid over the colours with the overlay blend, soft hills shaded from a height field, worn trails between the bases, wet sand, deeper water and foam, cliffs with a layered face and a shadow at their foot, shaded trees and small things lying around. Explosions leave lasting scorch marks.

Units and buildings stand in soft contact shadows, get sunlight from the upper left with a soft dark edge, and Shard crystal catches a passing glint. **Detailed light and shading** in the pause menu turns that live part off; slow devices switch it off by themselves. `?mat=0` / `?mat=1` force it off or on.

