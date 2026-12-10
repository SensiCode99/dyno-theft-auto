# Dyno Theft Auto

An original open-city sandbox where **everybody is a dinosaur**. Jack a
ride, floor it through Dyno City, flop some pedestrians (they're fine —
they get right back up), knock out streetlights, and stay ahead of the
dino cops. Free-roam: there's no game over, just a **CHAOS** score and a
five-star wanted level with your name on it.

There are **no guns in Dyno City — only teeth.** On foot you can chomp
pedestrian dinos clean off the sidewalk (they respawn later at the curb;
it's fine), and every so often the pedestrians chomp *each other*. The
chaos is 100% dino-powered.

Single HTML file, no build step, no dependencies to install.

> **Fully self-contained:** the Three.js engine (three@0.160.0) is
> embedded in `index.html` itself — no CDN, no internet needed, works
> offline from a local file. If the engine ever fails to start, the
> start screen prints the actual error instead of sitting silent.
> All art is original and generated in code at load (low-poly dinosaurs,
> cars, and the city are built from boxes, cones, and cylinders) — no
> borrowed assets, maps, names, or branding from any other game.

## How to play

You start on foot in the park, a very small dinosaur in a very big city.
Cars are parked around town — walk up to one and hop in. Cause chaos to
raise your wanted stars:

- **Flop a pedestrian dino** — +25 CHAOS, +1 star (they bounce back up, cartoon-style)
- **CHOMP a pedestrian dino** — +40 CHAOS, +1 star. On foot only: get in
  front of one and bite. Jaw snap, a tiny cartoon blood puff (emphasis on
  *tiny*), and they're gone — they respawn at a sidewalk edge a few
  seconds later. Watch out: peds occasionally chomp each other too.
- **Knock over a streetlight** — +15 CHAOS, +½ star
- **Near miss at speed** — +10 CHAOS
- **On the run at 3+ stars** — +5 CHAOS every 2 seconds while you're fast

At **2 stars** the dino cops roll out: a patrol car with a flashing
light bar that will bump your ride to slow you down. If a cop gets close
while you're stopped, the BUSTED meter fills — get moving or get caught.
Busted means a trip back to the park (your CHAOS score is kept). Stay out
of trouble and your stars cool down on their own.

## Controls

**Desktop**

- **Walk:** WASD or Arrow Keys (camera-relative) · **Shift:** hustle
- **Bite / chomp:** Space (on foot — eat a pedestrian dino in front of you)
- **Get in / out of a car:** E (walk up to any parked car)
- **Drive:** W / S — gas / brake & reverse · A / D — steer · Space — brake
- **Orbit camera:** drag the mouse
- **Mute:** M key (or the 🔊 button, top-right)

**Mobile**

- **Walk:** left thumb — a virtual joystick appears under your thumb
- **Bite / chomp:** the 🦖 BITE button (on foot, next to the joystick)
- **Get in / out:** the DRIVE / EXIT button (appears near a car)
- **Drive:** ◀ ▶ steer buttons (bottom-left) + GAS / BRAKE pedals (bottom-right)
- **Orbit camera:** drag with a free finger
- **Mute:** tap the 🔊 button, top-right

Mute preference is remembered between visits.

## Tech notes

- Low-poly flat-color 3D (Three.js), one directional + one hemisphere
  light, no shadow maps — just cheap blob shadows — so it holds 60fps
  on a mid-range phone. Pixel ratio is capped at 2.
- The whole road network is painted onto one canvas texture; buildings
  share one window texture, tinted per building.
- Sound is a generative WebAudio funk groove (bass, kick, hats, plucks)
  plus cartoon sound effects and a two-tone cop siren — no audio files.
- Plays, time, and your best CHAOS score are kept in the shared
  `sensicode99_game_stats` localStorage record (game id
  `dynotheftauto`) and reported to the studio tracker, same as the
  other SensiCode99 games.

## Status

**V1** — free-roam sandbox: walk/drive, 6 driveable cars, 8 pedestrian
dinos, a bite button with real consequences, wanted system with cop
chases and BUSTED resets. Traffic cars, missions, and a bigger map are
future-version ideas.
