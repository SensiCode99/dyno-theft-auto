![Dyno Theft Auto](assets/banner.svg)

**▶ [Play free](https://games.sensicode99.com/dyno-theft-auto/)** · 📱 Mobile ready · [MIT License](LICENSE) · [All SensiCode99 games](https://games.sensicode99.com)

# Dyno Theft Auto

An original open-city sandbox where **you are the dinosaur** in a
living city. Jack a ride, floor it through Dyno City, flop some
pedestrian dinos (they're fine — they get right back up), knock out
streetlights, and stay ahead of the cops. There's a **CHAOS** score, a
five-star wanted level with your name on it — and getting **BUSTED**
ends your run and wipes your CHAOS back to zero.

New in V4: **the square box is dead.** Dyno City is an organic street
network now — 57 intersections and 100 curved, angled streets across
four districts split by a river, a canal, and a ridge, opened one
**tier** at a time as your CHAOS and delivery count climb:

- **Tier 1 — Fossil Flats.** Pastel low-rise, Fossil Park, and the
  golden dino statue turning slowly over Dino Plaza. You start here.
- **Tier 2 — Saltmarsh Shores** *(300 CHAOS or 2 deliveries).* A
  raised boardwalk you can drive and stroll, the glass Dyno Dome, a
  ferris wheel, palms, and a lighthouse on the point.
- **Tier 3 — Glassjaw Downtown** *(900 CHAOS or 5 deliveries).*
  Glass towers around the Fang Spire and its stepped plaza.
- **Tier 4 — Cinder Heights** *(1,800 CHAOS or 9 deliveries).*
  Brick terraces and a three-level lookout you can climb.

Either path opens the next gate — cause chaos or work the delivery
runs — and your tier is **kept between runs**, BUSTED or not. The
minimap (top-right) shows the streets, the locked gates with their
tier numbers, and your current job. Deliveries only spawn in
districts you've opened, and dropoffs love sending you into the
newest one, so the city tours itself.

The city is **populated** now, too. Human civilians stroll the
sidewalks and scatter, arms flailing, when chaos erupts nearby —
roars, chomps, knocked lights, near misses. Nobody eats the humans;
teeth are for dino neighbors only. Foot-patrol cops walk every
district: when a **rogue NPC dino** goes on a rampage — chasing
civilians, knocking lights — patrol cuffs it in broad daylight and
leads it away. And when **your** CHAOS climbs past 250, patrol drops
the small fry and comes for you instead; higher tiers send more of
them, and they're quicker than they look. Get grabbed while stopped
and it's BUSTED, same as the cop cars.

Everything from earlier versions carries over: **Dyno Dash
deliveries** (gold beam pickup, green beam dropoff against the
clock), **AI traffic** routing along the street graph in the
right-hand lane, **jump** on Space, **chomp** on F, and the **ROAR**
on R that panics every driver in earshot.

There are **no guns in Dyno City — only teeth.** On foot you can
chomp pedestrian dinos clean off the sidewalk (they respawn later at
the curb; it's fine), and every so often the pedestrians chomp
*each other*. The chaos is 100% dino-powered.

Single HTML file, no build step, no dependencies to install.

> **Fully self-contained:** the Three.js engine (three@0.160.0) is
> embedded in `index.html` itself — no CDN, no internet needed, works
> offline from a local file. If the engine ever fails to start, the
> start screen prints the actual error instead of sitting silent.
> All art is original and generated in code at load (low-poly
> dinosaurs, humans, cars, and the city are built from boxes, cones,
> and cylinders) — no borrowed assets, maps, names, or branding from
> any other game.

## How to play

You start on foot in Fossil Park, a very small dinosaur in a very big
city. Cars are parked around town — walk up to one and hop in. Cause
chaos to raise your wanted stars and open new districts:

- **Flop a pedestrian dino** — +25 CHAOS, +1 star (they bounce back up, cartoon-style)
- **ROAR at traffic** — +10 CHAOS per driver you scare, +½ star each
  (capped per roar). Panicked drivers swerve away from you, floor it,
  and honk; pedestrians and civilians in earshot bolt too
- **Fender-bender a parked car** — +5 CHAOS. Every vehicle in Dyno
  City is solid: cars block you on foot and behind the wheel, and
  trading paint costs you speed
- **CHOMP a pedestrian dino** — +40 CHAOS, +1 star. On foot only: get
  in front of one and bite. Jaw snap, a tiny cartoon blood puff
  (emphasis on *tiny*), and they're gone — they respawn at a sidewalk
  edge a few seconds later. Watch out: peds occasionally chomp each
  other too.
- **Knock over a streetlight** — +15 CHAOS, +½ star
- **Near miss at speed** — +10 CHAOS
- **On the run at 3+ stars** — +5 CHAOS every 2 seconds while you're fast
- **Open a district** — +50 CHAOS, and the gate barricade sinks away

At **2 stars** the dino cop cars roll out; at **3 stars** a second
patrol car joins. Separately, **foot-patrol cops** start hunting you
once your run's CHAOS passes **250** (or at 2+ stars), one pursuer
per tier you've opened — they grab you if they catch you stopped.
The siren is positional, by the way: it gets louder and pans toward
whichever side the nearest cop car is actually on.

**BUSTED ends the run.** Your CHAOS resets to 0, your stars clear,
you wake up back in Fossil Park on foot, and your car stays wherever
you left it — go steal it back. Your all-time best CHAOS and your
**district tier** are *not* erased; only the current run is lost.
Stay out of trouble and your stars cool down on their own.

### 📦 Dyno Dash deliveries

The moment you're behind a wheel, a job pops up — the HUD panel under
your CHAOS score points the way (the gold arrow is your compass, and
the minimap dots the beam):

1. **Pick up** — drive to the **gold beam** and roll through it to
   grab the package.
2. **Deliver** — a **green beam** lights up across town and the clock
   starts (22–65 seconds, scaled to the distance). Stop inside the
   beam before it runs out.
3. **Get paid** — 35 CHAOS plus whatever's left on the clock, plus a
   tier bonus in later districts, so fast and clean pays best. Run
   out of time and the job just drops — no stars, no fine.

Deliveries are optional and endless: chain them to open districts
without the wanted heat, or skip every one and earn tiers the loud
way. Getting BUSTED mid-job loses the job along with everything else.

### 🚗 Traffic

Twelve commuter cars route intersection-to-intersection along the
street graph in the right-hand lane, following each street's curve.
They brake for cars, cops, and pedestrians in front of them — and
they're solid, so trading paint is a fender bender (+5 CHAOS, same
as a parked car). Locked gates are never on their route, so traffic
pours into a district the moment you open it.

Roar at one, though, and the politeness ends: a scared driver
swerves away from you, floors it, and leans on the horn for a couple
of seconds before sheepishly rejoining the graph.

## Controls

**Desktop**

- **Walk:** WASD or Arrow Keys (camera-relative) · **Shift:** hustle
- **Jump:** Space (on foot — hop clean over a car if you time it)
- **Bite / chomp:** F (on foot — eat a pedestrian dino in front of you)
- **Roar:** R (on foot or driving — panics nearby traffic, scatters crowds)
- **Get in / out of a car:** E (walk up to any parked car)
- **Drive:** W / S — gas / brake & reverse · A / D or ◀ ▶ — steer · Space — brake
- **Orbit camera:** drag the mouse
- **Music / sound:** the labeled **🎵 MUSIC: ON/OFF** button (top-right,
  and on the start screen) or the M key. Your choice is remembered

**Mobile**

- **Walk:** left thumb — a virtual joystick appears under your thumb
- **Jump:** the JUMP button (on foot, right side)
- **Bite / chomp:** the 🦖 BITE button (on foot, right side)
- **Roar:** the 🦖 ROAR button (any time — on foot or behind the wheel)
- **Get in / out:** the DRIVE / EXIT button (appears near a car)
- **Drive:** ◀ ▶ steer buttons (bottom-left) + GAS / BRAKE pedals (bottom-right)
- **Orbit camera:** drag with a free finger
- **Music / sound:** tap the labeled **🎵 MUSIC: ON/OFF** button, top-right

Music/sound preference is remembered between visits.

## Tech notes

- Low-poly flat-color 3D (Three.js), one directional + one hemisphere
  light, no shadow maps — just cheap blob shadows. Pixel ratio is
  capped at 2.
- Streets are a hand-authored graph of quadratic curves sampled into
  polylines. The whole network — sidewalks, asphalt, dashes,
  crosswalks, water — is painted onto one 2048px canvas texture;
  buildings line the streets at each street's own angle and are drawn
  as instanced meshes (one per window-texture style), as are roofs,
  awnings, trees, and boundary walls, so the bigger city stays cheap
  to draw on a phone.
- Traffic, pedestrians, civilians, patrol cops, and rogues all route
  along the same graph (lane offset for cars, sidewalk offset for
  walkers). Buildings collide as oriented boxes; riverbanks, the
  ridge, the coast, and locked gate barricades collide as segments.
- Sound is a generative WebAudio funk groove (bass, kick, hats,
  plucks) plus cartoon sound effects and a two-tone cop siren — no
  audio files. The siren runs through a gain + stereo-pan chain
  driven every frame by the nearest cop car's distance and direction.
- Plays, time, best CHAOS, district tier, and lifetime deliveries
  are kept in the shared `sensicode99_game_stats` localStorage record
  (game id `dyno-theft-auto`) and reported to the studio tracker,
  same as the other SensiCode99 games.

## Status

**V4 — Four Districts.** An organic street-graph city (57
intersections, 100 streets, ~200 buildings) across four tier-gated
districts with a river, canal, boardwalk, terraces, and landmarks;
walk/drive/jump, 12 driveable cars (all solid), 12 AI traffic cars
routing the graph, endless Dyno Dash deliveries, 16 pedestrian
dinos, 18 human civilians who scatter from chaos, 4 foot-patrol cops
who cuff rogue rampaging dynos and hunt a high-CHAOS player, a
wanted system with two cop cars, a positional siren, a minimap, and
BUSTED run-resets that keep your tier.

## Tests

`node test-headless.js` boots the real embedded three.js + game
source in a Node vm with DOM/WebGL/audio stubs and verifies the run:
600+ frames error-free, the graph city bounds and skyline, traffic
spawned and routing, a full delivery driven end to end (offer →
pickup → dropoff → CHAOS payout, plus a second job expiring), jump
physics (Space leaves the ground, rises, lands — and no longer
bites), the F-key bite, a roar that panics a driver into fleeing,
street-graph sanity (degrees, connectivity, district boundaries,
gate tiers), angled-building collision, a locked gate blocking its
bridge and opening after unlock, civilian flee, a patrol cop
cuffing a rogue dino, the foot-cop CHAOS aggro threshold, tier
unlocks by both CHAOS and deliveries, and tier persistence.
73 checks in all.
