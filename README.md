# Resonance

Resonance is a full-screen, camera-based gesture instrument. It has six dedicated instrument modes with individual 3D holograms, plus a separate Air Strings mode.

## License

Resonance uses the custom Venkat's Tech Open Source License v1.0 in `LICENSE`. It grants broad permission to use, modify, and redistribute the software while preserving the notice. This is a custom license and has not been reviewed or approved by the Open Source Initiative.

## Run

Use Node.js 18 or newer and Chrome:

```sh
npm start
```

Open [http://localhost:4173](http://localhost:4173). Camera access is needed for all modes. Air Strings uses a microphone for clap controls; guitar can start without microphone access and asks for it when returning to Air Strings. MediaPipe, Three.js, and their models load from public CDNs, so the browser needs an internet connection at startup.

## Instrument modes

Each instrument has its own model and sound path. Pick one from the home screen or hold its one-hand pose steadily for about 0.6 seconds after entering an instrument session:

| Instrument | Entry pose | Play gesture |
| --- | --- | --- |
| Guitar | One raised finger | Left hand frets; open right hand strums |
| Synth | Two raised fingers | Move one index finger over keys; pinch to play |
| Metal Guitar | Three raised fingers | Left hand frets; right rock-horns hand sweeps across the strings |
| Piano | Four raised fingers | Tap individual keys with fingertips |
| Bass | Thumbs up | Left hand frets; right hand pinches and releases individual strings |
| Drums | Fist | Quick downward strikes on the drum pads |

The guitar, metal guitar, and bass holograms follow the visible torso and both hands. Piano, synth, and drum models follow the torso and scale to the hands. The Academy shows a 3D white hand model for each pose and play gesture, and waits for a live attempt before allowing the next lesson. Two thumbs up held for 0.8 seconds locks or unlocks instrument switching. Two open palms held for 0.7 seconds return to Air Strings. A small cursor and status hint appear during play; hand landmarks are not drawn.

The instrument models use a glassy white surface with fine white outlines. Guitar and metal guitar share fret and strum mechanics but have separate entry poses, voice, and body model. Guitar also offers Clean, Crunch, and Lead tones.

## Air Strings

Air Strings is separate from the instrument modes, so its gesture handler is the only one that can create, move, or delete strings.

- Clap once to enter or pause music mode. Clap twice within 0.7 seconds to clear every string.
- Start two pinches close together, stretch the hands far apart, then release to create one string. A pinch that starts far apart cannot create a string, and the creation gesture is briefly re-armed to prevent accidental duplicates.
- Each string has five note positions. Longer strings have lower notes; swipe across a position to play it.
- Open one palm and pinch with the other hand to move a string.
- Pinch and hold for one second to select a string, drag it into the bin, and release to remove it.

## Other features

- Record a take and loop it while playing.
- Tune amp, sustain, room reverb, vibrato, and pinch sensitivity.
- Calibrate the pinch detector for your hand.
- A macOS app bundle can be built with `bash desktop-app/build-app.sh`.

The sounds are generated in Web Audio. They are playable synth approximations rather than sampled instruments, and real-world tracking quality depends on lighting, camera framing, and the hands remaining visible.
