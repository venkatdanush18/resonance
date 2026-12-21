const video = document.querySelector("#camera");
const canvas = document.querySelector("#string-layer");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#start-button");
const guitarModeButton = document.querySelector("#guitar-mode-button");
const modeStartButtons = [startButton, guitarModeButton];
const guitarCanvas = document.querySelector("#guitar-hologram");
const guitarHud = document.querySelector("#guitar-hud");
const guitarNoteCopy = document.querySelector("#guitar-note-copy");
const guitarFretCopy = document.querySelector("#guitar-fret-copy");
const launchScreen = document.querySelector("#launch-screen");
const permissionError = document.querySelector("#permission-error");
const sessionState = document.querySelector("#session-state");
const sessionLabel = document.querySelector("#session-label");
const centerMessage = document.querySelector("#center-message");
const gestureHint = document.querySelector("#gesture-hint");
const hintCopy = document.querySelector("#hint-copy");
const hintSymbol = document.querySelector("#hint-symbol");
const gestureCursor = document.querySelector("#gesture-cursor");
const controlDeck = document.querySelector(".control-deck");
const trashTarget = document.querySelector("#trash-target");
const stringCount = document.querySelector("#string-count");
const micCopy = document.querySelector("#mic-copy");
const guidePanel = document.querySelector("#guide-panel");
const calibrationButton = document.querySelector("#calibration-button");
const calibrationPanel = document.querySelector("#calibration-panel");
const calibrationCopy = document.querySelector("#calibration-copy");
const calibrationStatus = document.querySelector("#calibration-status");
const calibrationProgress = document.querySelector("#calibration-progress");
const calibrationActions = document.querySelector("#calibration-actions");
const calibrationFinish = document.querySelector("#calibration-finish");
const scaleLabel = document.querySelector("#scale-label");
const recordButton = document.querySelector("#record-button");
const recordLabel = document.querySelector("#record-label");
const loopButton = document.querySelector("#loop-button");
const loopLabel = document.querySelector("#loop-label");
const toneButton = document.querySelector("#tone-button");
const toneControls = document.querySelector("#tone-controls");
const sensitivityCopy = document.querySelector("#sensitivity-copy");
const voicePaintButton = document.querySelector("#voice-paint-button");

const modelUrl = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const wasmUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const pitchNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const scaleModes = [
  { id: "aminor", label: "A MINOR", notes: [9, 11, 0, 2, 4, 5, 7] },
  { id: "cmajor", label: "C MAJOR", notes: [0, 2, 4, 5, 7, 9, 11] },
  { id: "pentatonic", label: "A PENTA", notes: [9, 0, 2, 4, 7] },
  { id: "free", label: "FREE", notes: null },
];
const hands = new Map();
const strings = [];
const voiceButtons = [...document.querySelectorAll("[data-voice]")];
const voiceNames = { guitar: "GUITAR", synth: "SYNTH", metal: "METAL" };
const voiceMarks = { guitar: "∿", synth: "⌁", metal: "ϟ" };
let landmarker;
let audioContext;
let masterGain;
let analyser;
let roomGain;
let microphoneStream;
let guitarHologram;
let activeMode = "air-strings";
let guitarFrets = Array(6).fill(0);
let guitarStringLastPlayedAt = Array(6).fill(0);
let guitarLastNote = "OPEN STRINGS";
let activeVoice = "guitar";
let voicePaintMode = false;
let activeScaleIndex = 0;
let musicActive = false;
let draft = null;
let drag = null;
let calibrationRun = null;
let sensitivity = readSensitivity();
let fistHoldStartedAt = null;
let fistClearPerformed = false;
let pairCreateArmed = true;
let lastStringCreatedAt = -Infinity;
let creationHintShown = false;
let recording = false;
let recordStartedAt = 0;
let recordedNotes = [];
let recordedLength = 0;
let loopPlaying = false;
let loopCycleTimer = null;
let loopEventTimers = [];
const tone = { amp: 0.68, sustain: 1, room: 0.18, vibrato: 0.42 };
const guitarTuning = [82.4069, 110, 146.832, 195.998, 246.942, 329.628];
const guitarStringNames = ["LOW E", "A", "D", "G", "B", "HIGH E"];
let lastClapAt = 0;
let lastInstrumentAt = 0;
let noiseFloor = 0.009;
let previousRms = 0;
let frameScale = 1;
let trackedHands = [];
let hintTimer;
let nextStringId = 1;

function readSensitivity() {
  try {
    const saved = Number(window.localStorage.getItem("resonance-pinch-sensitivity"));
    if (Number.isFinite(saved) && saved >= 0.22 && saved <= 0.62) return saved;
  } catch {}
  return 0.36;
}

function resizeCanvas() {
  frameScale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * frameScale);
  canvas.height = Math.round(window.innerHeight * frameScale);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  context.setTransform(frameScale, 0, 0, frameScale, 0, 0);
}

function pointFromLandmark(landmark) {
  return { x: (1 - landmark.x) * window.innerWidth, y: landmark.y * window.innerHeight };
}

function smoothPoint(previous, current) {
  if (!previous) return current;
  const follow = 0.72;
  return { x: previous.x + (current.x - previous.x) * follow, y: previous.y + (current.y - previous.y) * follow };
}

function palmWidth(landmarks) {
  const a = landmarks[5];
  const b = landmarks[17];
  return Math.max(0.025, Math.hypot(a.x - b.x, a.y - b.y));
}

function landmarkDistance(landmarks, first, second) {
  return Math.hypot(landmarks[first].x - landmarks[second].x, landmarks[first].y - landmarks[second].y);
}

function isOpenPalm(landmarks) {
  const wrist = landmarks[0];
  const extendedFingers = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([tip, pip]) => {
    const tipDistance = Math.hypot(landmarks[tip].x - wrist.x, landmarks[tip].y - wrist.y);
    const jointDistance = Math.hypot(landmarks[pip].x - wrist.x, landmarks[pip].y - wrist.y);
    return tipDistance > jointDistance * 1.12;
  }).length;
  const thumbOpen = landmarkDistance(landmarks, 4, 5) > palmWidth(landmarks) * 0.48;
  return extendedFingers >= 3 && thumbOpen;
}

function isClosedFist(landmarks) {
  const curledFingers = [[8, 5], [12, 9], [16, 13], [20, 17]].filter(([tip, mcp]) => {
    return landmarkDistance(landmarks, tip, mcp) < palmWidth(landmarks) * 1.12;
  }).length;
  return curledFingers >= 3;
}

function getPitch(length, degree = 0) {
  const rawHz = Math.max(82.41, Math.min(880, 440 * (0.28 / Math.max(0.09, length))));
  const rawMidi = Math.round(69 + 12 * Math.log2(rawHz / 440));
  const scale = scaleModes[activeScaleIndex];
  let midi = rawMidi;
  if (scale.notes) {
    let nearest = rawMidi;
    let nearestDistance = Infinity;
    for (let candidate = rawMidi - 12; candidate <= rawMidi + 12; candidate += 1) {
      const pitchClass = (candidate % 12 + 12) % 12;
      if (scale.notes.includes(pitchClass) && Math.abs(candidate - rawMidi) < nearestDistance) {
        nearest = candidate;
        nearestDistance = Math.abs(candidate - rawMidi);
      }
    }
    midi = nearest;
  }
  if (scale.notes) {
    for (let step = 0; step < degree; step += 1) {
      let candidate = midi + 1;
      while (!scale.notes.includes((candidate % 12 + 12) % 12)) candidate += 1;
      midi = candidate;
    }
  } else {
    const freeIntervals = [0, 2, 4, 7, 9];
    midi += freeIntervals[degree] || degree * 2;
  }
  const hz = scale.notes || degree > 0 ? 440 * 2 ** ((midi - 69) / 12) : rawHz;
  return { hz, label: `${pitchNames[(midi % 12 + 12) % 12]}${Math.floor(midi / 12) - 1}` };
}

function updateSensitivityUI() {
  const value = Math.round(sensitivity * 100);
  sensitivityCopy.textContent = `PINCH ${value}%`;
}

function setSensitivity(nextValue, announce = true) {
  sensitivity = Math.max(0.22, Math.min(0.62, Math.round(nextValue * 100) / 100));
  try {
    window.localStorage.setItem("resonance-pinch-sensitivity", String(sensitivity));
  } catch {}
  updateSensitivityUI();
  if (announce) showHint(`PINCH SENSITIVITY ${Math.round(sensitivity * 100)}%`, "⌁", 1300);
}

function cycleScale() {
  activeScaleIndex = (activeScaleIndex + 1) % scaleModes.length;
  scaleLabel.textContent = scaleModes[activeScaleIndex].label;
  showHint(`${scaleModes[activeScaleIndex].label} SCALE`, "♪", 1500);
}

function showHint(text, symbol = "⌁", duration = 2600) {
  hintCopy.textContent = text;
  hintSymbol.textContent = symbol;
  gestureHint.classList.add("is-visible");
  clearTimeout(hintTimer);
  if (duration > 0) hintTimer = setTimeout(() => gestureHint.classList.remove("is-visible"), duration);
}

function setSessionLabel(label, state = "") {
  sessionLabel.textContent = label;
  sessionState.classList.remove("is-ready", "is-playing");
  if (state) sessionState.classList.add(state);
}

function setMusicActive(active) {
  musicActive = active;
  if (!musicActive) {
    draft = null;
    cancelDrag();
    fistHoldStartedAt = null;
    fistClearPerformed = false;
    if (recording) stopRecording();
    if (loopPlaying) stopLoop();
  }
  centerMessage.classList.toggle("is-visible", !musicActive && strings.length === 0);
  if (musicActive) {
    setSessionLabel("MUSIC MODE", "is-playing");
    showHint(strings.length ? "SWIPE ACROSS A STRING TO PLAY" : "PINCH BOTH HANDS · STRETCH · RELEASE", "⌁", 3600);
  } else {
    setSessionLabel("CLAP TO PLAY", "is-ready");
    showHint("CLAP TO STEP INTO MUSIC MODE", "⌁", 0);
  }
}

function setVoice(voice) {
  if (voice === activeVoice) return;
  activeVoice = voice;
  for (const button of voiceButtons) {
    const selected = button.dataset.voice === voice;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  updateVoicePaintUI();
  const label = voice === "metal" ? "METAL GUITAR" : voice.toUpperCase();
  showHint(voicePaintMode ? `${label} BRUSH · PINCH A SECTION` : `${label} VOICE`, voiceMarks[voice], 1500);
}

function updateVoicePaintUI() {
  voicePaintButton.classList.toggle("is-painting", voicePaintMode);
  voicePaintButton.setAttribute("aria-pressed", String(voicePaintMode));
  voicePaintButton.textContent = voicePaintMode ? `PAINTING · ${voiceNames[activeVoice]}` : "PAINT SECTIONS";
  voicePaintButton.title = voicePaintMode
    ? `Pinch a note section to assign ${voiceNames[activeVoice].toLowerCase()}`
    : "Choose a voice, then pinch this to paint a note section";
}

function toggleVoicePaint() {
  voicePaintMode = !voicePaintMode;
  updateVoicePaintUI();
  showHint(voicePaintMode ? `PINCH A SECTION · ${voiceNames[activeVoice]} BRUSH` : "SECTION PAINT OFF", voicePaintMode ? voiceMarks[activeVoice] : "⌁", 1700);
}

for (const button of voiceButtons) {
  button.addEventListener("click", () => setVoice(button.dataset.voice));
}
voicePaintButton.addEventListener("click", toggleVoicePaint);

document.querySelector("#help-button").addEventListener("click", () => {
  guidePanel.classList.add("is-open");
  guidePanel.setAttribute("aria-hidden", "false");
});
document.querySelector("#guide-close").addEventListener("click", closeGuide);
guidePanel.addEventListener("click", (event) => {
  if (event.target === guidePanel) closeGuide();
});
function closeGuide() {
  guidePanel.classList.remove("is-open");
  guidePanel.setAttribute("aria-hidden", "true");
}

function openCalibration() {
  if (!landmarker) {
    showHint("HAND TRACKING IS STILL LOADING", "⌁", 1600);
    return;
  }
  calibrationRun = null;
  calibrationCopy.textContent = "Hold one hand toward the camera. We’ll learn your relaxed hand shape, then your pinch.";
  calibrationStatus.textContent = "TWO QUICK STEPS · ABOUT 4 SECONDS";
  calibrationProgress.style.width = "0%";
  calibrationActions.hidden = false;
  calibrationFinish.hidden = true;
  calibrationPanel.classList.add("is-open");
  calibrationPanel.setAttribute("aria-hidden", "false");
}

function closeCalibration() {
  calibrationRun = null;
  calibrationPanel.classList.remove("is-open");
  calibrationPanel.setAttribute("aria-hidden", "true");
}

function beginCalibration() {
  calibrationRun = { step: "open", samples: [], openValue: 0, required: 48 };
  calibrationActions.hidden = true;
  calibrationFinish.hidden = true;
  calibrationCopy.textContent = "First, relax your thumb and index finger. Hold them comfortably apart and keep your hand still.";
  calibrationStatus.textContent = "STEP 1 OF 2 · RELAX YOUR HAND";
  calibrationProgress.style.width = "0%";
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function finishCalibration(pinchValue) {
  const openValue = calibrationRun.openValue;
  const learnedThreshold = pinchValue + (openValue - pinchValue) * 0.42;
  setSensitivity(Math.max(0.24, Math.min(0.54, learnedThreshold)), false);
  calibrationRun = null;
  calibrationCopy.textContent = "Done. Resonance is tuned to your hand spacing. You can still adjust pinch sensitivity with the − and + controls.";
  calibrationStatus.textContent = `READY · PINCH SENSITIVITY ${Math.round(sensitivity * 100)}%`;
  calibrationProgress.style.width = "100%";
  calibrationFinish.hidden = false;
  showHint("HAND CALIBRATION COMPLETE", "✓", 1800);
}

function collectCalibrationFrame(landmarksList) {
  if (!calibrationRun) return;
  if (!landmarksList.length) {
    calibrationStatus.textContent = calibrationRun.step === "open" ? "STEP 1 OF 2 · SHOW ONE HAND" : "STEP 2 OF 2 · SHOW YOUR PINCH";
    return;
  }
  const landmarks = landmarksList[0];
  const ratio = Math.hypot(landmarks[4].x - landmarks[8].x, landmarks[4].y - landmarks[8].y) / palmWidth(landmarks);
  calibrationRun.samples.push(ratio);
  const half = calibrationRun.required;
  const percent = calibrationRun.step === "open"
    ? (calibrationRun.samples.length / half) * 50
    : 50 + (calibrationRun.samples.length / half) * 50;
  calibrationProgress.style.width = `${Math.min(100, percent)}%`;
  if (calibrationRun.samples.length < half) return;
  if (calibrationRun.step === "open") {
    calibrationRun.openValue = median(calibrationRun.samples);
    calibrationRun.step = "pinch";
    calibrationRun.samples = [];
    calibrationCopy.textContent = "Now gently touch your thumb and index finger together. Hold the pinch until the line completes.";
    calibrationStatus.textContent = "STEP 2 OF 2 · HOLD A COMFORTABLE PINCH";
    return;
  }
  finishCalibration(median(calibrationRun.samples));
}

calibrationButton.addEventListener("click", openCalibration);
document.querySelector("#calibration-close").addEventListener("click", closeCalibration);
document.querySelector("#calibration-start").addEventListener("click", beginCalibration);
document.querySelector("#calibration-default").addEventListener("click", () => {
  setSensitivity(0.36, false);
  closeCalibration();
  showHint("DEFAULT PINCH SETTING RESTORED", "⌁", 1400);
});
document.querySelector("#calibration-finish").addEventListener("click", closeCalibration);
calibrationPanel.addEventListener("click", (event) => {
  if (event.target === calibrationPanel) closeCalibration();
});

document.querySelector("#scale-button").addEventListener("click", cycleScale);
recordButton.addEventListener("click", () => recording ? stopRecording() : startRecording());
loopButton.addEventListener("click", toggleLoop);
toneButton.addEventListener("click", toggleToneControls);
document.querySelector("#clear-take-button").addEventListener("click", clearRecordedTake);
document.querySelectorAll("[data-tune]").forEach((button) => {
  button.addEventListener("click", () => adjustTone(button.dataset.tune, Number(button.dataset.step)));
});

function createDistortionCurve(amount = 60) {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const drive = amount / 34;
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + drive) * x * 20 * (Math.PI / 180)) / (Math.PI + drive * Math.abs(x));
  }
  return curve;
}

function createRoomImpulse() {
  const seconds = 1.9;
  const frameCount = Math.round(audioContext.sampleRate * seconds);
  const impulse = audioContext.createBuffer(2, frameCount, audioContext.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const samples = impulse.getChannelData(channel);
    for (let index = 0; index < frameCount; index += 1) {
      const fade = (1 - index / frameCount) ** 2.8;
      samples[index] = (Math.random() * 2 - 1) * fade;
    }
  }
  return impulse;
}

function createPluckedStringBuffer(frequency, seconds) {
  const sampleRate = audioContext.sampleRate;
  const period = Math.max(2, Math.round(sampleRate / frequency));
  const frameCount = Math.max(period, Math.round(sampleRate * Math.min(2.2, seconds)));
  const delayLine = new Float32Array(period);
  const output = audioContext.createBuffer(1, frameCount, sampleRate);
  const samples = output.getChannelData(0);
  for (let index = 0; index < period; index += 1) delayLine[index] = Math.random() * 2 - 1;
  let cursor = 0;
  for (let frame = 0; frame < frameCount; frame += 1) {
    const current = delayLine[cursor];
    const next = delayLine[(cursor + 1) % period];
    samples[frame] = current;
    delayLine[cursor] = (current + next) * 0.498;
    cursor = (cursor + 1) % period;
  }
  return output;
}

function playNote(frequency, voice = activeVoice, loopReplay = false, velocity = 1) {
  if (!audioContext || !masterGain) return;
  velocity = Math.max(0.42, Math.min(1.35, velocity));
  lastInstrumentAt = performance.now();
  if (recording && !loopReplay) recordedNotes.push({ at: lastInstrumentAt - recordStartedAt, frequency, voice, velocity });
  const now = audioContext.currentTime;
  const envelope = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  const shaper = audioContext.createWaveShaper();
  const vibratoOscillator = audioContext.createOscillator();
  const vibratoDepth = audioContext.createGain();
  const notes = voice === "metal" ? [0, -7, 7] : [0];
  const baseDuration = voice === "synth" ? 1.15 : voice === "metal" ? 0.72 : 1.4;
  const duration = baseDuration * tone.sustain;
  const peak = (voice === "metal" ? 0.3 : voice === "synth" ? 0.2 : 0.24) * velocity;

  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  filter.type = "lowpass";
  const voiceCutoff = voice === "metal" ? 4700 : voice === "synth" ? 3900 : 3600;
  filter.frequency.setValueAtTime(voiceCutoff * (0.58 + velocity * 0.38), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(760, frequency * (1.7 + velocity * 1.45)), now + Math.min(0.28, duration * 0.7));
  filter.Q.value = voice === "metal" ? 1.8 : 0.65;
  shaper.curve = voice === "metal" ? createDistortionCurve(78) : voice === "guitar" ? createDistortionCurve(13) : null;
  shaper.oversample = "4x";
  vibratoOscillator.type = "sine";
  vibratoOscillator.frequency.value = voice === "synth" ? 5.1 : 4.6;
  vibratoDepth.gain.value = tone.vibrato * (voice === "guitar" ? 0.0022 : voice === "metal" ? 30 : 24);
  vibratoOscillator.connect(vibratoDepth);
  if (voice === "metal") {
    filter.connect(shaper).connect(envelope).connect(masterGain);
  } else {
    filter.connect(envelope).connect(masterGain);
  }

  if (voice === "guitar") {
    const pluck = audioContext.createBufferSource();
    pluck.buffer = createPluckedStringBuffer(frequency, duration);
    vibratoDepth.connect(pluck.playbackRate);
    pluck.connect(filter);
    pluck.start(now);
    pluck.stop(now + duration + 0.04);
  } else {
    notes.forEach((detune) => {
      const oscillator = audioContext.createOscillator();
      const part = audioContext.createGain();
      oscillator.type = "sawtooth";
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.detune.value = detune;
      part.gain.value = 1 / Math.sqrt(notes.length);
      vibratoDepth.connect(oscillator.detune);
      oscillator.connect(part).connect(filter);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.04);
    });
  }
  vibratoOscillator.start(now);
  vibratoOscillator.stop(now + duration + 0.04);
}

function updateToneUI() {
  document.querySelector("#amp-value").textContent = `${Math.round(tone.amp * 100)}%`;
  document.querySelector("#sustain-value").textContent = `${Math.round(tone.sustain * 100)}%`;
  document.querySelector("#room-value").textContent = `${Math.round(tone.room * 100)}%`;
  document.querySelector("#vibrato-value").textContent = `${Math.round(tone.vibrato * 100)}%`;
  if (masterGain && audioContext) masterGain.gain.setTargetAtTime(tone.amp, audioContext.currentTime, 0.04);
  if (roomGain && audioContext) roomGain.gain.setTargetAtTime(tone.room, audioContext.currentTime, 0.06);
}

function adjustTone(control, direction) {
  if (control === "amp") tone.amp = Math.max(0.24, Math.min(0.92, tone.amp + direction * 0.08));
  if (control === "sustain") tone.sustain = Math.max(0.5, Math.min(1.8, tone.sustain + direction * 0.15));
  if (control === "room") tone.room = Math.max(0, Math.min(0.48, tone.room + direction * 0.04));
  if (control === "vibrato") tone.vibrato = Math.max(0, Math.min(0.9, tone.vibrato + direction * 0.1));
  if (control === "sensitivity") {
    setSensitivity(sensitivity + direction * 0.04, false);
    showHint(`PINCH SENSITIVITY ${Math.round(sensitivity * 100)}%`, "⌁", 1100);
  }
  updateToneUI();
  if (control !== "sensitivity") showHint(`${control.toUpperCase()} ${Math.round((tone[control] || 0) * 100)}%`, "⌁", 1100);
}

function updateRecordingUI() {
  recordButton.classList.toggle("is-recording", recording);
  recordLabel.textContent = recording ? "STOP" : "REC";
  loopButton.classList.toggle("is-playing", loopPlaying);
  loopButton.disabled = recordedNotes.length === 0 && !loopPlaying;
  loopLabel.textContent = loopPlaying ? "STOP" : "LOOP";
}

function startRecording() {
  if (!musicActive) {
    showHint("CLAP TO ENTER MUSIC MODE FIRST", "⌁", 1600);
    return;
  }
  stopLoop();
  recordedNotes = [];
  recordedLength = 0;
  recording = true;
  recordStartedAt = performance.now();
  updateRecordingUI();
  showHint("RECORDING YOUR NOTES", "●", 0);
}

function stopRecording() {
  if (!recording) return;
  recording = false;
  const elapsed = performance.now() - recordStartedAt;
  const lastNoteAt = recordedNotes.length ? recordedNotes[recordedNotes.length - 1].at : 0;
  recordedLength = recordedNotes.length ? Math.max(1200, elapsed, lastNoteAt + 1450) : 0;
  updateRecordingUI();
  showHint(recordedNotes.length ? `TAKE READY · ${recordedNotes.length} NOTES` : "NO NOTES CAPTURED YET", "⌁", 1900);
}

function scheduleLoopCycle() {
  if (!loopPlaying) return;
  loopEventTimers = recordedNotes.map((note) => window.setTimeout(() => {
    if (loopPlaying) playNote(note.frequency, note.voice, true, note.velocity ?? 1);
  }, note.at));
  loopCycleTimer = window.setTimeout(() => {
    loopEventTimers = [];
    scheduleLoopCycle();
  }, recordedLength);
}

function stopLoop() {
  loopPlaying = false;
  if (loopCycleTimer) window.clearTimeout(loopCycleTimer);
  loopEventTimers.forEach((timer) => window.clearTimeout(timer));
  loopCycleTimer = null;
  loopEventTimers = [];
  updateRecordingUI();
}

function toggleLoop() {
  if (loopPlaying) {
    stopLoop();
    showHint("LOOP STOPPED", "Ⅱ", 1200);
    return;
  }
  if (!recordedNotes.length) {
    showHint("RECORD A FEW NOTES FIRST", "●", 1500);
    return;
  }
  if (!musicActive) {
    showHint("CLAP TO ENTER MUSIC MODE FIRST", "⌁", 1600);
    return;
  }
  loopPlaying = true;
  updateRecordingUI();
  showHint("LOOP PLAYING · PINCH STOP TO END", "↻", 1400);
  scheduleLoopCycle();
}

function clearRecordedTake() {
  stopLoop();
  recording = false;
  recordedNotes = [];
  recordedLength = 0;
  updateRecordingUI();
  showHint("RECORDED LOOP CLEARED", "⌫", 1300);
}

function toggleToneControls() {
  const open = !toneControls.classList.contains("is-open");
  toneControls.classList.toggle("is-open", open);
  toneControls.setAttribute("aria-hidden", String(!open));
  toneButton.setAttribute("aria-expanded", String(open));
}

function makeString(start, end) {
  const length = Math.hypot(end.x - start.x, end.y - start.y) / Math.hypot(window.innerWidth, window.innerHeight);
  if (length < 0.055) return;
  const now = performance.now();
  if (now - lastStringCreatedAt < 1000) {
    showHint("ONE STRING PER SECOND · RELEASE BOTH HANDS", "⌁", 1600);
    return;
  }
  strings.push({ id: nextStringId++, start: { ...start }, end: { ...end }, noteCount: 5, sectionVoices: Array(5).fill(activeVoice), lastPlayedAt: 0 });
  lastStringCreatedAt = now;
  pairCreateArmed = false;
  creationHintShown = false;
  updateStringCount();
  showHint(`${getPitch(length).label}–${getPitch(length, 4).label} · FIVE NOTES`, "＋", 1800);
}

function updateStringCount() {
  stringCount.textContent = String(strings.length).padStart(2, "0");
  if (musicActive && strings.length === 0) {
    centerMessage.classList.add("is-visible");
  } else {
    centerMessage.classList.remove("is-visible");
  }
}

function pointSegmentDistance(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const denom = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / denom));
  const x = start.x + dx * t;
  const y = start.y + dy * t;
  return { distance: Math.hypot(point.x - x, point.y - y), t };
}

function nearestString(point) {
  let match = null;
  let smallestDistance = Infinity;
  for (const string of strings) {
    const result = pointSegmentDistance(point, string.start, string.end);
    if (result.distance < smallestDistance) {
      smallestDistance = result.distance;
      match = { string, ...result };
    }
  }
  return smallestDistance < 40 ? match : null;
}

function isOverTrash(point) {
  const box = trashTarget.getBoundingClientRect();
  return point.x >= box.left - 20 && point.x <= box.right + 20 && point.y >= box.top - 20 && point.y <= box.bottom + 20;
}

function moveHeldString(point) {
  if (!drag) return;
  const string = strings.find((item) => item.id === drag.id);
  if (!string) return;
  if (drag.part === "whole") {
    const dx = point.x - drag.previous.x;
    const dy = point.y - drag.previous.y;
    string.start.x += dx;
    string.start.y += dy;
    string.end.x += dx;
    string.end.y += dy;
  } else {
    string[drag.part] = { ...point };
  }
  drag.previous = { ...point };
  const targeted = isOverTrash(point);
  trashTarget.classList.toggle("is-targeted", targeted);
}

function cancelDrag() {
  if (drag?.mode === "trash") {
    const string = strings.find((item) => item.id === drag.id);
    if (string) {
      string.start = { ...drag.original.start };
      string.end = { ...drag.original.end };
    }
  }
  drag = null;
  trashTarget.classList.remove("is-visible", "is-targeted");
}

function beginOneHandPinch(hand, now, moveMode) {
  const element = document.elementFromPoint(hand.index.x, hand.index.y)?.closest("[data-voice], [data-action], [data-tune]");
  if (element) {
    element.click();
    element.classList.add("is-hovered");
    hand.uiTarget = element;
    return;
  }
  const hit = nearestString(hand.index);
  if (!hit) return;
  if (voicePaintMode && !moveMode) {
    const section = Math.min(4, Math.floor(hit.t * 5));
    hit.string.sectionVoices ||= Array(5).fill(hit.string.voice || "guitar");
    hit.string.sectionVoices[section] = activeVoice;
    const note = getPitch(Math.hypot(hit.string.end.x - hit.string.start.x, hit.string.end.y - hit.string.start.y) / Math.hypot(window.innerWidth, window.innerHeight), section).label;
    showHint(`${note} · ${voiceNames[activeVoice]} ASSIGNED`, voiceMarks[activeVoice], 1500);
    return;
  }
  if (moveMode) {
    drag = { id: hit.string.id, handId: hand.id, mode: "move", previous: { ...hand.index }, original: { start: { ...hit.string.start }, end: { ...hit.string.end } } };
    trashTarget.classList.add("is-visible");
    showHint("STRING SELECTED · MOVE WITH YOUR PINCH", "↗", 1800);
    return;
  }
  hand.pendingGrab = { id: hit.string.id, startedAt: now, mode: "trash" };
  showHint("HOLD PINCH 1 SECOND TO SELECT", "⌁", 0);
}

function advancePendingGrab(hand, now) {
  const pending = hand.pendingGrab;
  if (!pending) return;
  const string = strings.find((item) => item.id === pending.id);
  if (!string || pointSegmentDistance(hand.index, string.start, string.end).distance > 60) {
    hand.pendingGrab = null;
    return;
  }
  if (now - pending.startedAt < 1000) return;
  drag = {
    id: pending.id,
    handId: hand.id,
    mode: pending.mode,
    previous: { ...hand.index },
    original: { start: { ...string.start }, end: { ...string.end } },
  };
  hand.pendingGrab = null;
  trashTarget.classList.add("is-visible");
  showHint(pending.mode === "move" ? "STRING SELECTED · MOVE WITH YOUR PINCH" : "STRING SELECTED · THROW IT IN THE BIN", "↗", 1800);
}

function finishOneHandPinch(hand) {
  if (hand.uiTarget) {
    hand.uiTarget.classList.remove("is-hovered");
    hand.uiTarget = null;
  }
  if (drag && drag.handId === hand.id) {
    const targeted = isOverTrash(hand.index);
    if (targeted) {
      const index = strings.findIndex((item) => item.id === drag.id);
      if (index >= 0) strings.splice(index, 1);
      updateStringCount();
      showHint("STRING CLEARED", "⌫", 1400);
    } else if (drag.mode === "trash") {
      const string = strings.find((item) => item.id === drag.id);
      if (string) {
        string.start = { ...drag.original.start };
        string.end = { ...drag.original.end };
      }
    }
    drag = null;
    trashTarget.classList.remove("is-visible", "is-targeted");
  }
}

function segmentCrossing(previous, current, start, end) {
  const movement = { x: current.x - previous.x, y: current.y - previous.y };
  const stringDirection = { x: end.x - start.x, y: end.y - start.y };
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const denominator = cross(movement, stringDirection);
  if (Math.abs(denominator) > 0.0001) {
    const fromPrevious = { x: start.x - previous.x, y: start.y - previous.y };
    const movementT = cross(fromPrevious, stringDirection) / denominator;
    const stringT = cross(fromPrevious, movement) / denominator;
    if (movementT >= 0 && movementT <= 1 && stringT >= 0 && stringT <= 1) return { movementT, stringT };
  }
  return null;
}

function stringCrossing(previous, current, start, end) {
  return segmentCrossing(previous, current, start, end)?.stringT ?? null;
}

function maybePluck(hand, now) {
  if (!hand.previousIndex || hand.pinched) return;
  const distanceMoved = Math.hypot(hand.index.x - hand.previousIndex.x, hand.index.y - hand.previousIndex.y);
  if (distanceMoved < 2) return;
  const elapsed = Math.max(16, now - (hand.previousIndexAt || now));
  const speed = distanceMoved * 1000 / elapsed;
  const velocity = Math.max(0.42, Math.min(1.35, 0.46 + speed / 1650));
  for (const string of strings) {
    const pointHit = pointSegmentDistance(hand.index, string.start, string.end);
    const previousDistance = pointSegmentDistance(hand.previousIndex, string.start, string.end).distance;
    const crossingT = stringCrossing(hand.previousIndex, hand.index, string.start, string.end);
    const approachedString = pointHit.distance < 27 && previousDistance > pointHit.distance + 0.6;
    if ((crossingT !== null || approachedString) && now - string.lastPlayedAt > 115) {
      const length = Math.hypot(string.end.x - string.start.x, string.end.y - string.start.y) / Math.hypot(window.innerWidth, window.innerHeight);
      const sectionPosition = crossingT === null ? pointHit.t : crossingT;
      const noteSection = Math.min(4, Math.floor(sectionPosition * 5));
      const voice = string.sectionVoices?.[noteSection] || string.voice || activeVoice;
      playNote(getPitch(length, noteSection).hz, voice, false, velocity);
      string.lastPlayedAt = now;
      string.pluckUntil = now + 360;
      string.pluckStartedAt = now;
      string.pluckSection = noteSection;
      string.pluckVelocity = velocity;
      break;
    }
  }
}

function fretForPosition(position) {
  const clamped = Math.max(0, Math.min(0.67, position));
  if (clamped < 0.025) return 0;
  return Math.max(0, Math.min(17, Math.round(-12 * Math.log2(1 - clamped))));
}

function guitarNoteName(frequency) {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
  return `${pitchNames[(midi % 12 + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

function updateGuitarModeGestures(currentHands, now) {
  if (!guitarHologram) return;
  const stringSegments = guitarHologram.getStringSegments();
  const frets = Array(6).fill(0);
  for (const hand of currentHands) {
    for (const finger of hand.fingertips || []) {
      let nearest = null;
      stringSegments.forEach((segment, stringIndex) => {
        const hit = pointSegmentDistance(finger, segment.start, segment.end);
        if (hit.t <= 0.67 && (!nearest || hit.distance < nearest.distance)) nearest = { ...hit, stringIndex };
      });
      if (nearest && nearest.distance < 34) frets[nearest.stringIndex] = Math.max(frets[nearest.stringIndex], fretForPosition(nearest.t));
    }
  }
  guitarFrets = frets;
  updateGuitarHud(frets);

  const strums = [];
  for (const hand of currentHands) {
    if (hand.pinched || !hand.previousIndex) continue;
    const distanceMoved = Math.hypot(hand.index.x - hand.previousIndex.x, hand.index.y - hand.previousIndex.y);
    if (distanceMoved < 3) continue;
    const elapsed = Math.max(16, now - (hand.previousIndexAt || now));
    const velocity = Math.max(0.42, Math.min(1.35, 0.46 + (distanceMoved * 1000 / elapsed) / 1650));
    stringSegments.forEach((segment, stringIndex) => {
      const crossing = segmentCrossing(hand.previousIndex, hand.index, segment.start, segment.end);
      const currentHit = pointSegmentDistance(hand.index, segment.start, segment.end);
      const previousDistance = pointSegmentDistance(hand.previousIndex, segment.start, segment.end).distance;
      const crossingInStrumZone = crossing && crossing.stringT >= 0.5;
      const sweptClose = currentHit.distance < 23 && currentHit.t >= 0.5 && previousDistance > currentHit.distance + 1;
      if ((crossingInStrumZone || sweptClose) && now - guitarStringLastPlayedAt[stringIndex] > 100) {
        strums.push({ stringIndex, movementT: crossingInStrumZone ? crossing.movementT : 0.5, velocity });
        guitarStringLastPlayedAt[stringIndex] = now;
      }
    });
  }

  strums.sort((a, b) => a.movementT - b.movementT);
  strums.forEach(({ stringIndex, velocity }, order) => {
    const frequency = guitarTuning[stringIndex] * 2 ** (frets[stringIndex] / 12);
    window.setTimeout(() => playNote(frequency, "guitar", false, velocity), order * 13);
    guitarLastNote = `${guitarStringNames[stringIndex]} · ${guitarNoteName(frequency)} · FRET ${frets[stringIndex]}`;
  });
  if (strums.length) guitarNoteCopy.textContent = guitarLastNote;
}

function updateGestureState(currentHands, now) {
  trackedHands = currentHands;
  for (const hand of currentHands) {
    hand.previousIndexAt = hand.indexAt ?? now;
    hand.indexAt = now;
  }
  if (currentHands[0]) {
    gestureCursor.style.left = `${currentHands[0].index.x}px`;
    gestureCursor.style.top = `${currentHands[0].index.y}px`;
    gestureCursor.classList.add("is-visible");
    gestureCursor.classList.toggle("is-pinched", currentHands.some((hand) => hand.pinched));
  } else {
    gestureCursor.classList.remove("is-visible", "is-pinched");
  }

  if (!musicActive) {
    draft = null;
    cancelDrag();
    if (currentHands.length === 0) document.querySelectorAll(".is-hovered").forEach((button) => button.classList.remove("is-hovered"));
    for (const hand of currentHands) {
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = hand.pinched;
    }
    return;
  }

  if (activeMode === "guitar") {
    updateGuitarModeGestures(currentHands, now);
    return;
  }

  if (calibrationRun || calibrationPanel.classList.contains("is-open")) {
    draft = null;
    cancelDrag();
    for (const hand of currentHands) {
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = hand.pinched;
    }
    return;
  }

  const twoFists = currentHands.length >= 2 && currentHands[0].closedFist && currentHands[1].closedFist;
  if (twoFists) {
    if (fistHoldStartedAt === null) {
      fistHoldStartedAt = now;
      fistClearPerformed = false;
    }
    const elapsed = now - fistHoldStartedAt;
    if (!fistClearPerformed && elapsed >= 2000) {
      const hadStrings = strings.length > 0;
      strings.splice(0, strings.length);
      draft = null;
      cancelDrag();
      updateStringCount();
      fistClearPerformed = true;
      showHint(hadStrings ? "ALL STRINGS CLEARED" : "NO STRINGS TO CLEAR", "⌫", 1700);
    } else if (!fistClearPerformed) {
      const secondsLeft = Math.max(1, Math.ceil((2000 - elapsed) / 1000));
      showHint(`HOLD TWO FISTS · ${secondsLeft} SEC`, "✊", 0);
    }
    for (const hand of currentHands) {
      hand.pendingGrab = null;
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = false;
    }
    return;
  }
  if (fistHoldStartedAt !== null) {
    fistHoldStartedAt = null;
    fistClearPerformed = false;
  }

  if (currentHands.length === 0) {
    if (draft) makeString(draft.start, draft.end);
    draft = null;
    cancelDrag();
    if (now - lastStringCreatedAt >= 1000) {
      pairCreateArmed = true;
      if (creationHintShown) gestureHint.classList.remove("is-visible");
      creationHintShown = false;
    }
    document.querySelectorAll(".is-hovered").forEach((button) => button.classList.remove("is-hovered"));
    trashTarget.classList.remove("is-visible", "is-targeted");
    return;
  }

  const moveMode = currentHands.some((hand) => hand.openPalm) && currentHands.some((hand) => hand.pinched);
  const pairPinched = currentHands.length >= 2 && currentHands[0].pinched && currentHands[1].pinched;

  if (pairPinched) {
    if (!draft && !pairCreateArmed) {
      if (!creationHintShown) {
        showHint("ONE STRING PER SECOND · RELEASE BOTH HANDS", "⌁", 0);
        creationHintShown = true;
      }
      for (const hand of currentHands) {
        hand.pendingGrab = null;
        hand.previousIndex = { ...hand.index };
        hand.wasPinched = true;
      }
      return;
    }
    if (!draft) {
      cancelDrag();
      draft = { start: { ...currentHands[0].index }, end: { ...currentHands[1].index }, since: now };
      pairCreateArmed = false;
      showHint("STRETCH YOUR HANDS APART · RELEASE TO SET", "↔", 0);
    }
    draft.start = { ...currentHands[0].index };
    draft.end = { ...currentHands[1].index };
    for (const hand of currentHands) {
      hand.pendingGrab = null;
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = true;
    }
    return;
  }

  if (draft) {
    makeString(draft.start, draft.end);
    draft = null;
    showHint(strings.length ? "SWIPE ACROSS A STRING TO PLAY" : "PINCH BOTH HANDS · STRETCH · RELEASE", "⌁", 2400);
  }
  if (currentHands.length >= 2 && currentHands.every((hand) => !hand.pinched) && now - lastStringCreatedAt >= 1000) {
    pairCreateArmed = true;
    if (creationHintShown) gestureHint.classList.remove("is-visible");
    creationHintShown = false;
  }

  for (const hand of currentHands) {
    if (hand.pinched && !hand.wasPinched) beginOneHandPinch(hand, now, moveMode);
    if (hand.pinched && hand.pendingGrab) advancePendingGrab(hand, now);
    if (hand.pinched && drag && drag.handId === hand.id) moveHeldString(hand.index);
    if (!hand.pinched && hand.wasPinched) finishOneHandPinch(hand);
    if (!hand.pinched) hand.pendingGrab = null;
    if (!moveMode) maybePluck(hand, now);
    hand.previousIndex = { ...hand.index };
    hand.wasPinched = hand.pinched;
  }
}

function drawString(string, now, draftLine = false) {
  const { start, end } = string;
  const length = Math.hypot(end.x - start.x, end.y - start.y) / Math.hypot(window.innerWidth, window.innerHeight);
  const plucked = (string.pluckUntil || 0) > now;
  const pluckIntensity = Math.max(0.42, Math.min(1.35, string.pluckVelocity || 0.75));
  context.save();
  context.lineCap = "round";
  context.shadowColor = "rgba(255,255,255,.86)";
  context.shadowBlur = plucked ? 16 + pluckIntensity * 8 : draftLine ? 10 : 8;
  context.strokeStyle = draftLine ? "rgba(255,255,255,.62)" : plucked ? "#fff" : "rgba(255,255,255,.9)";
  context.lineWidth = plucked ? 1.5 + pluckIntensity * 0.55 : draftLine ? 1.35 : 1.5;
  context.setLineDash(draftLine ? [5, 6] : []);
  context.beginPath();
  context.moveTo(start.x, start.y);
  context.lineTo(end.x, end.y);
  context.stroke();
  if (plucked) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const pixelLength = Math.hypot(dx, dy) || 1;
    const normal = { x: -dy / pixelLength, y: dx / pixelLength };
    const elapsed = now - (string.pluckStartedAt || now);
    const amplitude = (2 + pluckIntensity * 4) * Math.max(0, 1 - elapsed / 360);
    context.beginPath();
    for (let step = 0; step <= 42; step += 1) {
      const t = step / 42;
      const wave = Math.sin(t * Math.PI * 12 + elapsed * 0.085) * amplitude;
      const x = start.x + dx * t + normal.x * wave;
      const y = start.y + dy * t + normal.y * wave;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.strokeStyle = "rgba(255,255,255,.9)";
    context.lineWidth = 1.2;
    context.shadowColor = "rgba(255,255,255,.9)";
    context.shadowBlur = 13;
    context.stroke();
  }
  context.setLineDash([]);
  context.shadowBlur = 0;
  for (const endpoint of [start, end]) {
    context.beginPath();
    context.arc(endpoint.x, endpoint.y, draftLine ? 3 : 2.1, 0, Math.PI * 2);
    context.fillStyle = "rgba(255,255,255,.9)";
    context.fill();
  }
  if (!draftLine) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const pixelLength = Math.hypot(dx, dy);
    const normal = { x: -dy / (pixelLength || 1), y: dx / (pixelLength || 1) };
    for (let section = 1; section < 5; section += 1) {
      const t = section / 5;
      const x = start.x + dx * t;
      const y = start.y + dy * t;
      context.beginPath();
      context.moveTo(x - normal.x * 4, y - normal.y * 4);
      context.lineTo(x + normal.x * 4, y + normal.y * 4);
      context.strokeStyle = "rgba(255,255,255,.68)";
      context.lineWidth = 1;
      context.stroke();
    }
    context.font = `${pixelLength < 260 ? 7 : 8}px 'Space Mono', monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (let section = 0; section < 5; section += 1) {
      const t = (section + 0.5) / 5;
      const x = start.x + dx * t;
      const y = start.y + dy * t;
      const sectionNote = getPitch(length, section).label;
      const sectionVoice = string.sectionVoices?.[section] || string.voice || "guitar";
      const sectionLabel = `${sectionNote} ${voiceMarks[sectionVoice] || voiceMarks.guitar}`;
      const width = context.measureText(sectionLabel).width + 8;
      const labelX = x + normal.x * 11;
      const labelY = y + normal.y * 11;
      const active = plucked && string.pluckSection === section;
      context.fillStyle = active ? "rgba(215,197,165,.19)" : "rgba(8,10,12,.72)";
      context.beginPath();
      context.roundRect(labelX - width / 2, labelY - 8, width, 16, 4);
      context.fill();
      context.strokeStyle = active ? "rgba(215,197,165,.6)" : "rgba(255,255,255,.16)";
      context.lineWidth = 0.7;
      context.stroke();
      context.fillStyle = active ? "#f0dfbd" : sectionVoice === "synth" ? "#d7c5a5" : sectionVoice === "metal" ? "#e4a39b" : "rgba(255,255,255,.91)";
      context.fillText(sectionLabel, labelX, labelY);
    }
  }
  context.restore();
}

function drawFrame(now) {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (guitarHologram) guitarHologram.render(now);
  for (const string of strings) drawString(string, now);
  if (draft) drawString(draft, now, true);
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && landmarker) {
    const result = landmarker.detectForVideo(video, now);
    collectCalibrationFrame(result.landmarks || []);
    const previous = new Map(trackedHands.map((hand) => [hand.id, hand]));
    const next = (result.landmarks || []).map((landmarks, index) => {
      const label = result.handedness?.[index]?.[0]?.categoryName || `hand-${index}`;
      const id = label.toLowerCase();
      const prior = previous.get(id) || {};
      const rawIndex = pointFromLandmark(landmarks[8]);
      const indexPoint = smoothPoint(prior.index, rawIndex);
      const fingertips = [8, 12, 16, 20].map((landmarkIndex, fingerIndex) => {
        return smoothPoint(prior.fingertips?.[fingerIndex], pointFromLandmark(landmarks[landmarkIndex]));
      });
      const pinchRatio = Math.hypot(landmarks[4].x - landmarks[8].x, landmarks[4].y - landmarks[8].y) / palmWidth(landmarks);
      const pinchLimit = sensitivity;
      const pinched = prior.pinched ? pinchRatio < pinchLimit * 1.34 : pinchRatio < pinchLimit;
      return { id, index: indexPoint, indexAt: prior.indexAt, fingertips, pinchRatio, pinched, openPalm: isOpenPalm(landmarks), closedFist: isClosedFist(landmarks), wasPinched: prior.wasPinched || false, previousIndex: prior.index, uiTarget: prior.uiTarget || null, pendingGrab: prior.pendingGrab || null };
    });
    updateGestureState(next, now);
  } else {
    gestureCursor.classList.remove("is-visible", "is-pinched");
  }
  requestAnimationFrame(drawFrame);
}

async function loadHandTracker() {
  const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
  const fileset = await vision.FilesetResolver.forVisionTasks(wasmUrl);
  const options = {
    baseOptions: { modelAssetPath: modelUrl, delegate: "GPU" },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.48,
    minHandPresenceConfidence: 0.45,
    minTrackingConfidence: 0.48,
  };
  try {
    landmarker = await vision.HandLandmarker.createFromOptions(fileset, options);
  } catch (gpuError) {
    console.warn("GPU hand tracking unavailable, trying CPU", gpuError);
    options.baseOptions.delegate = "CPU";
    landmarker = await vision.HandLandmarker.createFromOptions(fileset, options);
  }
}

function startClapDetection(stream) {
  const source = audioContext.createMediaStreamSource(stream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.12;
  source.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const monitor = () => {
    if (!analyser) return;
    analyser.getFloatTimeDomainData(samples);
    let total = 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i += 1) {
      const value = samples[i];
      total += value * value;
      peak = Math.max(peak, Math.abs(value));
    }
    const rms = Math.sqrt(total / samples.length);
    const transient = rms > Math.max(0.075, noiseFloor * 3.6) && rms > previousRms * 1.65 && peak > 0.15;
    if (activeMode === "air-strings" && transient && performance.now() - lastClapAt > 850 && performance.now() - lastInstrumentAt > 500) {
      lastClapAt = performance.now();
      setMusicActive(!musicActive);
      micCopy.textContent = musicActive ? "CLAP TO PAUSE MUSIC MODE" : "MIC LISTENING FOR A CLAP";
    }
    if (rms < noiseFloor * 2.2) noiseFloor = noiseFloor * 0.94 + rms * 0.06;
    previousRms = previousRms * 0.35 + rms * 0.65;
    requestAnimationFrame(monitor);
  };
  requestAnimationFrame(monitor);
}

async function initializeGuitarMode() {
  const module = await import("./guitar-renderer.js");
  guitarHologram = await module.createGuitarHologram(guitarCanvas);
  guitarCanvas.classList.add("is-visible");
}

function updateGuitarHud(frets = guitarFrets) {
  guitarNoteCopy.textContent = guitarLastNote;
  const heldNotes = frets.map((fret, index) => fret > 0 ? `${guitarStringNames[index]} ${fret}` : "").filter(Boolean);
  guitarFretCopy.textContent = heldNotes.length
    ? `FRETTED · ${heldNotes.join(" · ")}`
    : "FRET THE NECK · SWIPE TO STRUM";
}

async function startStage(mode = "air-strings", sourceButton = startButton) {
  activeMode = mode;
  modeStartButtons.forEach((button) => {
    button.disabled = true;
    button.querySelector("[data-start-label]").textContent = button === sourceButton ? "OPENING CAMERA…" : button === guitarModeButton ? "GUITAR MODE" : "OPEN AIR STRINGS";
  });
  permissionError.textContent = "";
  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: mode === "air-strings" ? { echoCancellation: true, noiseSuppression: false, autoGainControl: true } : false,
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 60 } },
    });
    video.srcObject = microphoneStream;
    await video.play();
    audioContext = new AudioContext();
    masterGain = audioContext.createGain();
    masterGain.gain.value = tone.amp;
    const dryGain = audioContext.createGain();
    dryGain.gain.value = 1;
    const convolver = audioContext.createConvolver();
    convolver.buffer = createRoomImpulse();
    roomGain = audioContext.createGain();
    roomGain.gain.value = tone.room;
    masterGain.connect(dryGain).connect(audioContext.destination);
    masterGain.connect(convolver).connect(roomGain).connect(audioContext.destination);
    await audioContext.resume();
    if (mode === "air-strings") startClapDetection(microphoneStream);
    video.classList.add("is-live");
    launchScreen.classList.add("is-dismissed");
    document.body.classList.toggle("is-guitar-mode", mode === "guitar");
    guitarCanvas.classList.toggle("is-visible", mode === "guitar" && Boolean(guitarHologram));
    guitarHud.classList.toggle("is-visible", mode === "guitar");
    controlDeck.classList.toggle("is-guitar-mode", mode === "guitar");
    controlDeck.classList.add("is-visible");
    musicActive = mode === "guitar";
    centerMessage.classList.toggle("is-visible", mode === "air-strings" && strings.length === 0);
    if (mode === "guitar") {
      guitarFrets = Array(6).fill(0);
      guitarStringLastPlayedAt = Array(6).fill(0);
      guitarLastNote = "OPEN STRINGS";
      updateGuitarHud();
      micCopy.textContent = "FRET THE NECK · STRUM TO PLAY";
    } else {
      micCopy.textContent = "MIC LISTENING FOR A CLAP";
    }
    setSessionLabel("LOADING HAND TRACKING");
    showHint(mode === "guitar" ? "FRET THE NECK · STRUM ACROSS STRINGS" : "CLAP TO STEP INTO MUSIC MODE", mode === "guitar" ? "ϟ" : "⌁", 0);
    requestAnimationFrame(drawFrame);
    if (mode === "guitar") {
      initializeGuitarMode().catch((error) => {
        console.error("Could not create the Guitar Mode hologram", error);
        setSessionLabel("3D RENDERER UNAVAILABLE");
        showHint("CHECK YOUR INTERNET CONNECTION TO LOAD THE HOLOGRAM", "!", 0);
      });
    }
    try {
      await loadHandTracker();
      setSessionLabel(mode === "guitar" ? "GUITAR MODE" : "CLAP TO PLAY", mode === "guitar" ? "is-playing" : "is-ready");
      calibrationButton.disabled = false;
      calibrationButton.classList.add("is-visible");
      scaleLabel.textContent = scaleModes[activeScaleIndex].label;
      updateSensitivityUI();
      updateToneUI();
      updateRecordingUI();
    } catch (error) {
      console.error("Hand tracking failed to load", error);
      setSessionLabel("TRACKING UNAVAILABLE");
      showHint("HAND TRACKING COULD NOT LOAD · CHECK YOUR CONNECTION", "!", 0);
    }
  } catch (error) {
    console.error("Could not start the camera and microphone", error);
    const permissionDenied = error.name === "NotAllowedError" || error.name === "SecurityError";
    permissionError.textContent = permissionDenied
      ? "Camera and microphone access are needed. Allow them in Chrome, then try again."
      : "Could not open the camera. Check that it is connected and not being used by another app.";
    modeStartButtons.forEach((button) => {
      button.disabled = false;
      button.querySelector("[data-start-label]").textContent = button === sourceButton ? "TRY AGAIN" : button === guitarModeButton ? "GUITAR MODE" : "OPEN AIR STRINGS";
    });
  }
}

startButton.addEventListener("click", () => startStage("air-strings", startButton));
guitarModeButton.addEventListener("click", () => startStage("guitar", guitarModeButton));
window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeGuide();
  if (event.key === "Escape") closeCalibration();
});
resizeCanvas();
scaleLabel.textContent = scaleModes[activeScaleIndex].label;
updateSensitivityUI();
updateToneUI();
updateRecordingUI();
updateVoicePaintUI();

