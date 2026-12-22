# Resonance

Resonance is a full-screen, camera-based gesture instrument. Draw and pluck air strings, or choose Guitar Mode for a posture-aware, blue-white point-cloud electric guitar.

## License

Resonance uses the custom Venkat's Tech Open Source License v1.0 in `LICENSE`. It grants broad permission to use, modify, and redistribute the software while preserving the notice. It is a custom license and has not been reviewed or approved by the Open Source Initiative.

## Run

Use Node.js 18 or newer and Chrome:

```sh
npm start
```

Open [http://localhost:4173](http://localhost:4173). Air Strings uses a camera and microphone for clap mode; Guitar Mode uses the camera and audio output. Hand tracking, body pose tracking, and the Guitar Mode 3D renderer load from public CDNs, so Chrome needs an internet connection when those modes load.

## macOS desktop app

Run `bash desktop-app/build-app.sh` to package the current project as `dist/Resonance.app`. The app starts its local Node server and opens the stage in a full-screen Chrome app window. Node.js 18 or newer and Google Chrome are required.

## Gestures

- Choose Gesture Academy from the home screen to learn the six instrument voice poses, the three-finger voice lock, two-pinch string creation, open-palm string movement, pinch-and-drop deletion, the two-edge-fist clear gesture, and double-clap clearing. Each lesson waits for a successful live camera or microphone attempt before advancing. Animated white hand outlines show the pose, and each instrument lesson also displays its own white holographic instrument drawing. Academy practice never creates playable strings.

- Choose Guitar Mode on the home screen. Keep your shoulders and torso in view, hold your left hand at the neck and your right hand by the body. MediaPipe Pose Landmarker tracks shoulders, hips, elbows, and wrists while Hand Landmarker tracks finger positions. The guitar follows your posture and both hands, and camera pixels around the hands and forearms layer over the hologram without drawing landmark dots or bones. Press individual left fingertips near the strings to fret them, then strum with your right hand to hear those pitches. Moving a finger to or from a fret on a ringing string plays hammer-ons and pull-offs. The six strings use standard E–A–D–G–B–E tuning and fret positions follow equal-tempered guitar spacing.
- Guitar Mode renders its detailed Strat-style body as a shimmering blue-white point cloud with faint glass and fret outlines. Show a V sign to switch which color leads.
- Tap the wood body with two fingers for a short resonant knock. Choose Clean, Crunch, or Lead amp tone in the guitar controls.
- Hold up a V sign (index and middle fingers) to switch between ice-blue and pearl-white hologram lighting.
- Clap once to enter or pause music mode. Clap a second time within 0.7 seconds to clear every air string. A single clap pauses after the short double-clap window.
- Start both pinches close together, stretch the hands far apart, then release to add a string. Starting with hands far apart will not create one. A short white-blue pulse traces the new string as it forms. A single pinch never creates a string. A longer string has a lower base note.
- Swipe across one of the five sections on a string to play its note. Faster swipes sound louder and brighter, and make the string shimmer more strongly.
- To change a single note section's instrument, pick guitar, synth, metal, piano, bass, or drums, pinch **PAINT SECTIONS**, then pinch that section. Pinch **PAINTING** again to return to normal playing. Piano uses a bright harmonic tone, Bass plays an octave lower, and Drums map notes to kick, snare, and hi-hat hits.
- To move a string, open one palm and pinch it with the other hand, then drag it to a new place.
- To throw a string away, pinch it with one hand for one second to select it, then drag it into the larger bin target and release. Without the open-palm move gesture, releasing away from the bin restores it.
- Make two fists, move them to the far left and far right sides of the screen, and hold for two seconds to clear all strings.
- Hold a voice pose steady for 0.7 seconds to switch instruments: point for Guitar, V sign for Synth, rock sign for Metal, open palm for Piano, thumbs up for Bass, and one fist for Drums. Pinch a floating voice chip as another way to choose. The selected voice applies to new strings and the section-paint brush.
- Hold three fingers up for 0.7 seconds to lock the selected instrument. Repeat the gesture to unlock it. The voice chips and instrument-switching poses stay locked until then.
- Cycle the scale chip to snap notes to A minor, C major, A minor pentatonic, or free pitch.
- Pinch REC, play notes, pinch STOP, and pinch LOOP to repeat the take while you play more notes.
- Open Tone for amp, sustain, room reverb, and pinch sensitivity controls. Pinch sensitivity starts lower to avoid accidental string creation or selection.
- Tone also has adjustable vibrato: it gently bends each plucked note, while the string visibly shimmers as it rings.
- Use Tune Hands to calibrate the relaxed hand shape and a comfortable pinch.

Hand landmarks are used for tracking but are not drawn on screen. The camera stream stays in the browser; the hand tracking library and model are loaded from their public CDNs.
