const video = document.querySelector("#camera");
const canvas = document.querySelector("#string-layer");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#start-button");
const academyModeButton = document.querySelector("#academy-mode-button");
const modeStartButtons = [...document.querySelectorAll(".start-button")];
const defaultStartLabels = new Map(modeStartButtons.map((button) => [button, button.querySelector("[data-start-label]").textContent]));
const guitarCanvas = document.querySelector("#guitar-hologram");
const handOcclusionCanvas = document.querySelector("#hand-occlusion");
const handOcclusionContext = handOcclusionCanvas.getContext("2d");
const guitarHud = document.querySelector("#guitar-hud");
const guitarNoteCopy = document.querySelector("#guitar-note-copy");
const guitarFretCopy = document.querySelector("#guitar-fret-copy");
const guitarPaletteCopy = document.querySelector("#guitar-palette-copy");
const guitarToneButtons = [...document.querySelectorAll("[data-guitar-tone]")];
const launchScreen = document.querySelector("#launch-screen");
const academyPanel = document.querySelector("#gesture-academy");
const academyCanvas = document.querySelector("#academy-hologram");
const academyTitle = document.querySelector("#academy-title");
const academyEyebrow = document.querySelector("#academy-eyebrow");
const academyCopy = document.querySelector("#academy-copy");
const academyStatus = document.querySelector("#academy-status");
const academyStatusCopy = document.querySelector("#academy-status-copy");
const academyProgress = document.querySelector("#academy-progress");
const academyProgressLabel = document.querySelector("#academy-progress-label");
const academyNextButton = document.querySelector("#academy-next-button");
const permissionError = document.querySelector("#permission-error");
const sessionState = document.querySelector("#session-state");
const sessionLabel = document.querySelector("#session-label");
const centerMessage = document.querySelector("#center-message");
const gestureHint = document.querySelector("#gesture-hint");
const hintCopy = document.querySelector("#hint-copy");
const hintSymbol = document.querySelector("#hint-symbol");
const gestureCursor = document.querySelector("#gesture-cursor");
const controlDeck = document.querySelector(".control-deck");
const instrumentDeckLabel = document.querySelector("#instrument-deck-label");
const instrumentExitButton = document.querySelector("#instrument-exit");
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
const midiButton = document.querySelector("#midi-button");
const setupSelect = document.querySelector("#setup-select");
const setupSaveButton = document.querySelector("#setup-save-button");
const metronomeButton = document.querySelector("#metronome-button");
const tempoCopy = document.querySelector("#tempo-copy");

const modelUrl = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const poseModelUrl = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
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
const voiceNames = { guitar: "GUITAR", synth: "SYNTH", metal: "METAL", piano: "PIANO", bass: "BASS", drums: "DRUMS" };
const voiceMarks = { guitar: "∿", synth: "⌁", metal: "ϟ", piano: "♬", bass: "▰", drums: "◉" };
const instrumentInstructions = {
  guitar: "LEFT HAND FRETS · RIGHT HAND STRUMS",
  synth: "MOVE ONE FINGER OVER KEYS · PINCH TO PLAY",
  metal: "LEFT HAND FRETS · ROCK-HORN HAND SWEEPS STRINGS",
  piano: "TAP INDIVIDUAL KEYS WITH BOTH HANDS",
  bass: "LEFT HAND FRETS · RIGHT HAND PINCH-PLUCKS",
  drums: "QUICK DOWNWARD STRIKES ON DRUMS",
};
const instrumentEntryMap = [
  { key: "one", voice: "guitar", label: "ONE FINGER" },
  { key: "two", voice: "synth", label: "TWO FINGERS" },
  { key: "three", voice: "metal", label: "THREE FINGERS" },
  { key: "four", voice: "piano", label: "FOUR FINGERS" },
  { key: "thumb", voice: "bass", label: "THUMBS UP" },
  { key: "fist", voice: "drums", label: "FIST" },
];
const instrumentModes = new Set(instrumentEntryMap.map((gesture) => gesture.voice));
function isInstrumentMode() { return instrumentModes.has(activeMode); }
const academyLessons = [
  ...instrumentEntryMap.flatMap((gesture) => [
    { type: "entry", id: `${gesture.voice}-entry`, voice: gesture.voice, entryKey: gesture.key, gesture: `${gesture.voice}-entry`, category: "ENTER INSTRUMENT", title: `Enter ${voiceNames[gesture.voice]}`, prompt: `Show ${gesture.label.toLowerCase()} with one hand and hold it steady for 0.6 seconds.`, live: `${gesture.label} · HOLD STEADY` },
    { type: "play", id: `${gesture.voice}-play`, voice: gesture.voice, gesture: `${gesture.voice}-play`, category: "PLAY INSTRUMENT", title: `Play ${voiceNames[gesture.voice]}`, prompt: ({ guitar: "Keep your torso in view. Fretting hand on the neck, strum hand across the strings.", metal: "Keep your left hand on the neck. Make rock horns with the right hand and sweep it across the strings.", bass: "Keep your left hand on the neck. Pinch and release one bass string with your right hand.", synth: "Move one index finger across the keyboard. Pinch when it points at a key.", piano: "Use both hands and tap individual keys with your fingertips.", drums: "Make quick downward hand strikes over the drum pads." })[gesture.voice], live: ({ guitar: "FRET + STRUM", metal: "ROCK HORNS + SWEEP", bass: "PINCH + PLUCK A STRING", synth: "POINT + PINCH A KEY", piano: "TAP PIANO KEYS", drums: "STRIKE A DRUM PAD" })[gesture.voice] },
  ]),
  {
    type: "lock", id: "lock", category: "INSTRUMENT CONTROL", title: "Lock the instrument",
    prompt: "Show two thumbs up for 0.8 seconds. Repeat to unlock your instrument mode.", live: "TWO THUMBS UP · HOLD",
  },
  { type: "air-return", id: "air-return", category: "AIR STRINGS", title: "Return to Air Strings", prompt: "Raise both open palms into the upper half of the camera and spread them apart. Hold for 0.7 seconds.", live: "RAISE + SPREAD BOTH OPEN PALMS" },
  {
    type: "create", id: "create", category: "AIR STRINGS", title: "Create one string",
    prompt: "Start two pinches close together. Stretch both hands far apart, then release. Practice never adds a string.", live: "TWO PINCHES · CLOSE THEN FAR",
  },
  { type: "air-play", id: "air-play", category: "AIR STRINGS", title: "Pluck a string", prompt: "Sweep one hand across a string to play it. Different positions along the string play its notes.", live: "SWEEP ACROSS THE PRACTICE STRING" },
  {
    type: "move", id: "move", category: "AIR STRINGS", title: "Move a string",
    prompt: "Hold one palm open. Pinch with the other hand and move it sideways to carry a string.",
    live: "OPEN PALM + PINCH · MOVE", fingers: [1, 1, 1, 1, 1], secondFingers: [1, 0, 0, 0, 0],
  },
  {
    type: "trash", id: "trash", category: "AIR STRINGS", title: "Throw a string away",
    prompt: "Pinch a string and hold for one second to select it. Move your hand into the white bin at the lower right, then release.",
    live: "PINCH · HOLD 1 SECOND · DROP IN BIN", fingers: [1, 0, 0, 0, 0],
  },
  { type: "clear", id: "clear", category: "AIR STRINGS", title: "Clear all strings", prompt: "Make two clear claps. Both must be detected within 0.7 seconds to clear the Air Strings canvas.", live: "TWO CLAPS · WITHIN 0.7 SECONDS" },
];
const voiceLockStatus = document.querySelector("#voice-lock-status");
let landmarker;
let poseLandmarker;
let bodyPose;
let bodyPoseSeenAt = -Infinity;
let lastPoseDetectionAt = -Infinity;
let audioContext;
let masterGain;
let analyser;
let roomGain;
let microphoneStream;
let instrumentHologram;
let academyHologram;
let visionModule;
let activeMode = "air-strings";
let academyMode = false;
let academyLessonIndex = 0;
let academyLessonPassed = false;
let academyLessonState = {};
let academyClapAt = 0;
let guitarFrets = Array(6).fill(0);
let guitarFretCandidates = Array(6).fill(0);
let guitarFretCandidateAt = Array(6).fill(-Infinity);
let guitarFretCandidateContacts = Array(6).fill(null);
let guitarFretContacts = Array(6).fill(null);
let guitarStringLastPlayedAt = Array(6).fill(0);
let guitarStringLastPluckedAt = Array(6).fill(-Infinity);
let guitarLastNote = "OPEN STRINGS";
let guitarTone = "clean";
let guitarPoseReady = false;
let guitarPaletteHoldAt = null;
let guitarPaletteLastToggleAt = -Infinity;
let guitarBodyTapLastAt = -Infinity;
let activeVoice = "guitar";
let lastSynthKey = -1;
const instrumentGestureLastPlayed = new Map();
const bassTuning = [41.2034, 55, 73.416, 97.998];
const sampleSources = {
  piano: [
    [60, "68441_piano-c-wav_preview-hq.mp3"], [61, "68440_piano-c-wav_preview-hq.mp3"],
    [62, "68442_piano-d-wav_preview-hq.mp3"], [63, "68444_piano-eb-wav_preview-hq.mp3"],
    [64, "68443_piano-e-wav_preview-hq.mp3"], [65, "68446_piano-f-wav_preview-hq.mp3"],
    [66, "68445_piano-f-wav_preview-hq.mp3"], [67, "68448_piano-g-wav_preview-hq.mp3"],
    [68, "68447_piano-g-wav_preview-hq.mp3"], [69, "68437_piano-a-wav_preview-hq.mp3"],
    [70, "68439_piano-bb-wav_preview-hq.mp3"], [71, "68438_piano-b-wav_preview-hq.mp3"],
  ],
  guitar: [[40, "616334_40-wav_preview-hq.mp3"], [44, "616239_44-wav_preview-hq.mp3"], [48, "616241_48-wav_preview-hq.mp3"], [52, "616260_52-wav_preview-hq.mp3"], [56, "616264_56-wav_preview-hq.mp3"], [60, "616252_60-wav_preview-hq.mp3"], [64, "616256_64-wav_preview-hq.mp3"], [68, "616245_68-wav_preview-hq.mp3"], [72, "616274_72-wav_preview-hq.mp3"], [76, "616278_76-wav_preview-hq.mp3"], [80, "616243_80-wav_preview-hq.mp3"]],
  bass: [[31, "43943_bass-g1-wav_preview-hq.mp3"], [38, "43942_bass-d2-wav_preview-hq.mp3"], [43, "43944_bass-g2-wav_preview-hq.mp3"]],
  drums: [["kick", "274775_simple-kick-drum_preview-hq.mp3"], ["snare", "165208_rpeople-snare2-wav_preview-hq.mp3"], ["hat", "674296_hi-hat-closed-hit-clean_preview-hq.mp3"], ["tom", "46549_yamaha-maple-custom-tom-high-wav_preview-hq.mp3"], ["crash", "15585_lite-sab-crash-wav_preview-hq.mp3"]],
};
let instrumentSamples = new Map();
let sampleLoadPromise = null;
let midiAccess = null;
let midiOutput = null;
let midiEnabled = false;
let metroEnabled = false;
let metroTimer = null;
let tempo = 92;
let voiceLocked = false;
let voiceLockGestureStartedAt = 0;
let voiceLockGestureAnchor = null;
let voiceLockGestureFired = false;
let voiceGestureKey = null;
let voiceGestureStartedAt = 0;
let voiceGestureAnchor = null;
let voiceGestureFired = false;
let activeScaleIndex = 0;
let musicActive = false;
let draft = null;
let drag = null;
let calibrationRun = null;
let sensitivity = readSensitivity();
let fistHoldStartedAt = null;
let fistClearPerformed = false;
let fistEdgeHintShown = false;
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
let pendingClapTimer = null;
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
  handOcclusionCanvas.width = Math.round(window.innerWidth * frameScale);
  handOcclusionCanvas.height = Math.round(window.innerHeight * frameScale);
  handOcclusionCanvas.style.width = `${window.innerWidth}px`;
  handOcclusionCanvas.style.height = `${window.innerHeight}px`;
  handOcclusionContext.setTransform(frameScale, 0, 0, frameScale, 0, 0);
}

function cameraCoverRect() {
  const videoWidth = video.videoWidth || window.innerWidth;
  const videoHeight = video.videoHeight || window.innerHeight;
  const scale = Math.max(window.innerWidth / videoWidth, window.innerHeight / videoHeight);
  const width = videoWidth * scale;
  const height = videoHeight * scale;
  return { x: (window.innerWidth - width) / 2, y: (window.innerHeight - height) / 2, width, height };
}

function pointFromLandmark(landmark) {
  const rect = cameraCoverRect();
  return { x: window.innerWidth - (rect.x + landmark.x * rect.width), y: rect.y + landmark.y * rect.height };
}

function smoothPoint(previous, current) {
  if (!previous) return current;
  const movement = Math.hypot(current.x - previous.x, current.y - previous.y);
  const follow = Math.min(0.88, 0.48 + movement / 34);
  return { x: previous.x + (current.x - previous.x) * follow, y: previous.y + (current.y - previous.y) * follow };
}

function isPeaceSign(landmarks) {
  const wrist = landmarks[0];
  const wristDistance = (index) => Math.hypot(landmarks[index].x - wrist.x, landmarks[index].y - wrist.y);
  const indexOpen = wristDistance(8) > wristDistance(6) * 1.12;
  const middleOpen = wristDistance(12) > wristDistance(10) * 1.1;
  const ringFolded = wristDistance(16) < wristDistance(14) * 1.12;
  const pinkyFolded = wristDistance(20) < wristDistance(18) * 1.12;
  return indexOpen && middleOpen && ringFolded && pinkyFolded && landmarkDistance(landmarks, 8, 12) > palmWidth(landmarks) * 0.27;
}

function isFingerExtended(landmarks, tip, pip) {
  return landmarkDistance(landmarks, tip, 0) > landmarkDistance(landmarks, pip, 0) * 1.12;
}

function isFingerCurled(landmarks, tip, mcp) {
  return landmarkDistance(landmarks, tip, mcp) < palmWidth(landmarks) * 1.2;
}

function isPointSign(landmarks) {
  return isFingerExtended(landmarks, 8, 6)
    && isFingerCurled(landmarks, 12, 9)
    && isFingerCurled(landmarks, 16, 13)
    && isFingerCurled(landmarks, 20, 17);
}

function isRockSign(landmarks) {
  return isFingerExtended(landmarks, 8, 6)
    && isFingerCurled(landmarks, 12, 9)
    && isFingerCurled(landmarks, 16, 13)
    && isFingerExtended(landmarks, 20, 18);
}

function isThreeFingerSign(landmarks) {
  return isFingerExtended(landmarks, 8, 6)
    && isFingerExtended(landmarks, 12, 10)
    && isFingerExtended(landmarks, 16, 14)
    && isFingerCurled(landmarks, 20, 17);
}

function isThumbsUp(landmarks) {
  return isFingerCurled(landmarks, 8, 5)
    && isFingerCurled(landmarks, 12, 9)
    && isFingerCurled(landmarks, 16, 13)
    && isFingerCurled(landmarks, 20, 17)
    && landmarkDistance(landmarks, 4, 0) > landmarkDistance(landmarks, 3, 0) * 1.1
    && landmarks[4].y < landmarks[3].y - palmWidth(landmarks) * 0.2;
}

function classifyInstrumentPose(landmarks) {
  if (isThumbsUp(landmarks)) return "thumb";
  if (isClosedFist(landmarks)) return "fist";
  const extended = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([tip, joint]) => isFingerExtended(landmarks, tip, joint));
  const count = extended.filter(Boolean).length;
  if (count === 1 && extended[0]) return "one";
  if (count === 2 && extended[0] && extended[1]) return "two";
  if (count === 3 && extended[0] && extended[1] && extended[2]) return "three";
  if (count === 4) return "four";
  return "none";
}

function bodyVisibility(point) {
  return typeof point?.visibility === "number" ? point.visibility : 1;
}

function updateBodyPose(landmarks, now) {
  if (!landmarks?.length) {
    if (now - bodyPoseSeenAt > 360) bodyPose = null;
    return;
  }
  if (Math.min(bodyVisibility(landmarks[11]), bodyVisibility(landmarks[12])) < 0.34) {
    if (now - bodyPoseSeenAt > 360) bodyPose = null;
    return;
  }
  const point = (index, previousKey) => smoothPoint(bodyPose?.[previousKey], pointFromLandmark(landmarks[index]));
  const leftShoulder = point(11, "leftShoulder");
  const rightShoulder = point(12, "rightShoulder");
  const shoulderCenter = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 };
  const shoulderSpan = Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y);
  const hipsVisible = Math.min(bodyVisibility(landmarks[23]), bodyVisibility(landmarks[24])) > 0.32;
  const leftHip = hipsVisible ? point(23, "leftHip") : { x: shoulderCenter.x - shoulderSpan * 0.26, y: shoulderCenter.y + shoulderSpan * 1.18 };
  const rightHip = hipsVisible ? point(24, "rightHip") : { x: shoulderCenter.x + shoulderSpan * 0.26, y: shoulderCenter.y + shoulderSpan * 1.18 };
  const hipCenter = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2 };
  const optionalPoint = (index, key) => bodyVisibility(landmarks[index]) > 0.28 ? point(index, key) : null;
  bodyPose = {
    leftShoulder, rightShoulder, shoulderCenter, shoulderSpan, leftHip, rightHip, hipCenter,
    bodyRest: { x: rightShoulder.x * 0.25 + rightHip.x * 0.75, y: rightShoulder.y * 0.25 + rightHip.y * 0.75 },
    neckRest: { x: leftShoulder.x * 0.85 + shoulderCenter.x * 0.15, y: leftShoulder.y * 0.85 + shoulderCenter.y * 0.15 },
    leftElbow: optionalPoint(13, "leftElbow"), rightElbow: optionalPoint(14, "rightElbow"),
    leftWrist: optionalPoint(15, "leftWrist"), rightWrist: optionalPoint(16, "rightWrist"),
    confidence: Math.min(bodyVisibility(landmarks[11]), bodyVisibility(landmarks[12])),
  };
  bodyPoseSeenAt = now;
}

function drawHandOcclusion(landmarksList, now = performance.now()) {
  handOcclusionContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (activeMode !== "guitar" || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !landmarksList.length) return;
  const context = handOcclusionContext;
  context.fillStyle = "#fff";
  context.strokeStyle = "#fff";
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const landmarks of landmarksList) {
    const points = landmarks.map(pointFromLandmark);
    const span = Math.hypot(points[5].x - points[17].x, points[5].y - points[17].y);
    const palmIndices = [0, 1, 2, 5, 9, 13, 17];
    const center = palmIndices.reduce((sum, index) => ({ x: sum.x + points[index].x / palmIndices.length, y: sum.y + points[index].y / palmIndices.length }), { x: 0, y: 0 });
    context.beginPath();
    palmIndices.forEach((index, order) => {
      const point = points[index];
      const x = center.x + (point.x - center.x) * 1.16;
      const y = center.y + (point.y - center.y) * 1.16;
      if (order === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fill();
    const fingers = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
    fingers.forEach((chain, fingerIndex) => {
      context.lineWidth = span * (fingerIndex === 0 ? 0.18 : 0.2);
      context.beginPath();
      chain.forEach((index, order) => order === 0 ? context.moveTo(points[index].x, points[index].y) : context.lineTo(points[index].x, points[index].y));
      context.stroke();
    });
  }
  if (bodyPose && now - bodyPoseSeenAt < 220) {
    const forearms = [[bodyPose.leftElbow, bodyPose.leftWrist], [bodyPose.rightElbow, bodyPose.rightWrist]];
    context.lineWidth = Math.max(8, bodyPose.shoulderSpan * 0.105);
    forearms.forEach(([elbow, wrist]) => {
      if (!elbow || !wrist) return;
      context.beginPath();
      context.moveTo(elbow.x, elbow.y);
      context.lineTo(wrist.x, wrist.y);
      context.stroke();
    });
  }
  context.globalCompositeOperation = "source-in";
  const rect = cameraCoverRect();
  context.save();
  context.translate(window.innerWidth, 0);
  context.scale(-1, 1);
  context.drawImage(video, rect.x, rect.y, rect.width, rect.height);
  context.restore();
  context.globalCompositeOperation = "source-over";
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
  return extendedFingers >= 3 && thumbOpen && !isThreeFingerSign(landmarks);
}

function isClosedFist(landmarks) {
  const curledFingers = [[8, 5], [12, 9], [16, 13], [20, 17]].filter(([tip, mcp]) => {
    return landmarkDistance(landmarks, tip, mcp) < palmWidth(landmarks) * 1.12;
  }).length;
  return curledFingers === 4;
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
  instrumentDeckLabel.textContent = "AIR STRINGS";
  if (!musicActive) {
    if (pendingClapTimer !== null) window.clearTimeout(pendingClapTimer);
    pendingClapTimer = null;
    lastClapAt = 0;
    draft = null;
    cancelDrag();
    fistHoldStartedAt = null;
    fistClearPerformed = false;
    if (recording) stopRecording();
    if (loopPlaying) stopLoop();
  }
  centerMessage.classList.toggle("is-visible", !musicActive && strings.length === 0);
  document.body.classList.toggle("is-air-strings-mode", activeMode === "air-strings");
  if (musicActive) {
    setSessionLabel("MUSIC MODE", "is-playing");
    showHint(strings.length ? "SWIPE ACROSS A STRING TO PLAY" : "PINCH BOTH HANDS CLOSE · STRETCH FAR · RELEASE", "⌁", 3600);
  } else {
    setSessionLabel("AIR STRINGS PAUSED", "is-ready");
    showHint("CLAP ONCE TO RESUME · TWICE TO CLEAR", "⌁", 0);
  }
}

function clearAllStringsByClap() {
  const hadStrings = strings.length > 0;
  strings.splice(0, strings.length);
  draft = null;
  cancelDrag();
  lastStringCreatedAt = -Infinity;
  pairCreateArmed = true;
  creationHintShown = false;
  updateStringCount();
  showHint(hadStrings ? "TWO CLAPS · ALL STRINGS CLEARED" : "TWO CLAPS · NO STRINGS TO CLEAR", "👏", 1900);
  return hadStrings;
}

function setAcademyStatus(message, passed = false) {
  academyStatusCopy.textContent = message;
  academyStatus.classList.toggle("is-success", passed);
  if (passed) {
    academyLessonPassed = true;
    academyNextButton.disabled = false;
    academyNextButton.textContent = academyLessonIndex === academyLessons.length - 1 ? "FINISH ACADEMY" : "NEXT GESTURE";
  }
}

function showAcademyLesson() {
  const lesson = academyLessons[academyLessonIndex];
  academyLessonPassed = false;
  academyLessonState = {};
  academyClapAt = 0;
  academyNextButton.disabled = true;
  academyNextButton.textContent = "COMPLETE THIS GESTURE";
  academyEyebrow.textContent = lesson.category;
  academyTitle.textContent = lesson.title;
  academyCopy.textContent = lesson.prompt;
  academyProgressLabel.textContent = `${String(academyLessonIndex + 1).padStart(2, "0")} / ${String(academyLessons.length).padStart(2, "0")}`;
  academyProgress.style.width = `${(academyLessonIndex / academyLessons.length) * 100}%`;
  academyPanel.classList.toggle("is-trash-lesson", lesson.type === "trash");
  if (lesson.voice) {
    activeVoice = lesson.voice;
    activeMode = lesson.voice;
    academyHologram?.setLesson(lesson.gesture, lesson.voice);
  } else {
    activeMode = "air-strings";
    academyHologram?.setLesson(lesson.id, activeVoice);
  }
  setAcademyStatus(lesson.live);
}

function showAcademyComplete() {
  academyLessonPassed = true;
  academyEyebrow.textContent = "GESTURE ACADEMY · COMPLETE";
  academyTitle.textContent = "Ready to play.";
  academyCopy.textContent = "You practiced every instrument pose, string action, voice lock, and clap gesture with the live camera.";
  academyProgressLabel.textContent = `${String(academyLessons.length).padStart(2, "0")} / ${String(academyLessons.length).padStart(2, "0")}`;
  academyProgress.style.width = "100%";
  academyPanel.classList.remove("is-trash-lesson");
  academyHologram?.setLesson("complete", "guitar");
  setAcademyStatus("ALL GESTURES LEARNED", true);
  academyNextButton.disabled = false;
  academyNextButton.textContent = "REPLAY ACADEMY";
}

async function startAcademy() {
  academyMode = true;
  academyLessonIndex = 0;
  academyPanel.classList.add("is-open");
  academyPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-academy-mode");
  try {
    if (!academyHologram) {
      const module = await import("./instrument-renderer.js");
      academyHologram = await module.createInstrumentHologram(academyCanvas, { teaching: true });
    }
  } catch (error) {
    console.error("Could not create the 3D Academy scene", error);
    setAcademyStatus("3D PRACTICE SCENE COULD NOT LOAD · CHECK YOUR CONNECTION");
  }
  showAcademyLesson();
  setSessionLabel("GESTURE ACADEMY", "is-ready");
}

function exitAcademy() {
  academyMode = false;
  musicActive = false;
  activeMode = "air-strings";
  activeVoice = "guitar";
  selectInstrumentChip("guitar");
  voiceLocked = false;
  updateVoiceLockUI();
  document.body.classList.add("is-air-strings-mode");
  academyPanel.classList.remove("is-open");
  academyPanel.setAttribute("aria-hidden", "true");
  document.body.classList.remove("is-academy-mode");
  microphoneStream?.getTracks().forEach((track) => track.stop());
  microphoneStream = null;
  video.srcObject = null;
  video.classList.remove("is-live");
  analyser = null;
  if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
  audioContext = null;
  masterGain = null;
  roomGain = null;
  launchScreen.classList.remove("is-dismissed");
  setSessionLabel("CAMERA OFF");
  modeStartButtons.forEach((button) => {
    button.disabled = false;
    button.querySelector("[data-start-label]").textContent = defaultStartLabels.get(button);
  });
}

function advanceAcademy() {
  if (!academyLessonPassed) return;
  if (academyLessonIndex >= academyLessons.length) {
    academyLessonIndex = 0;
    showAcademyLesson();
    return;
  }
  academyLessonIndex += 1;
  if (academyLessonIndex >= academyLessons.length) showAcademyComplete();
  else showAcademyLesson();
}

function holdAcademyGesture(hand, now, statusCopy, holdTime = 700) {
  if (!academyLessonState.holdStartedAt || !academyLessonState.anchor
    || Math.hypot(hand.palm.x - academyLessonState.anchor.x, hand.palm.y - academyLessonState.anchor.y) > 72) {
    academyLessonState.holdStartedAt = now;
    academyLessonState.anchor = { ...hand.palm };
  }
  const elapsed = now - academyLessonState.holdStartedAt;
  if (elapsed >= holdTime) setAcademyStatus("GESTURE RECOGNIZED", true);
  else setAcademyStatus(`${statusCopy} · ${Math.max(1, Math.ceil((holdTime - elapsed) / 100) / 10).toFixed(1)}S`);
}

function updateAcademyLesson(currentHands, now) {
  const lesson = academyLessons[academyLessonIndex];
  if (!lesson || academyLessonPassed) return;
  if (lesson.type === "entry") {
    const hand = currentHands.find((candidate) => candidate.entryGesture === lesson.entryKey);
    if (hand) holdAcademyGesture(hand, now, lesson.live, 600);
    else resetAcademyHold(lesson.live);
    return;
  }
  if (lesson.type === "play") {
    if (updateInstrumentGestures(currentHands, now, academyHologram, true)) {
      setAcademyStatus("PLAY GESTURE RECOGNIZED", true);
    }
    return;
  }
  if (lesson.type === "lock") {
    const thumbs = currentHands.filter((hand) => hand.thumbsUp);
    if (thumbs.length >= 2) holdAcademyGesture({ palm: { x: (thumbs[0].palm.x + thumbs[1].palm.x) / 2, y: (thumbs[0].palm.y + thumbs[1].palm.y) / 2 } }, now, lesson.live, 800);
    else resetAcademyHold(lesson.live);
    return;
  }
  if (lesson.type === "air-return") {
    const palms = currentHands.filter((hand) => hand.openPalm && hand.palm.y < window.innerHeight * 0.55);
    const spread = palms.length >= 2 && Math.abs(palms[0].palm.x - palms[1].palm.x) > window.innerWidth * 0.24;
    if (spread) holdAcademyGesture({ palm: { x: (palms[0].palm.x + palms[1].palm.x) / 2, y: (palms[0].palm.y + palms[1].palm.y) / 2 } }, now, lesson.live, 700);
    else resetAcademyHold(lesson.live);
    return;
  }
  if (lesson.type === "create") {
    const pair = currentHands.length >= 2 && currentHands[0].pinched && currentHands[1].pinched;
    if (pair) {
      const first = currentHands[0];
      const second = currentHands[1];
      const startGap = Math.hypot(first.pinchStart.x - second.pinchStart.x, first.pinchStart.y - second.pinchStart.y);
      const currentGap = Math.hypot(first.index.x - second.index.x, first.index.y - second.index.y);
      if (!academyLessonState.startedNear && startGap <= pinchStartDistance()) {
        academyLessonState.startedNear = true;
        academyLessonState.requiredSpread = requiredPinchSpread(startGap);
      }
      if (academyLessonState.startedNear && currentGap >= academyLessonState.requiredSpread) {
        academyLessonState.stretched = true;
        setAcademyStatus("GOOD · RELEASE BOTH HANDS");
      } else if (academyLessonState.startedNear) setAcademyStatus("KEEP STRETCHING APART");
      else setAcademyStatus("START BOTH PINCHES CLOSE");
      return;
    }
    if (academyLessonState.stretched && currentHands.length >= 2 && currentHands.every((hand) => !hand.pinched)) setAcademyStatus("GESTURE RECOGNIZED", true);
    else resetAcademyHold(lesson.live);
    return;
  }
  if (lesson.type === "air-play") {
    const hand = currentHands.find((candidate) => candidate.previousIndex);
    if (!hand) return;
    const moved = Math.hypot(hand.index.x - hand.previousIndex.x, hand.index.y - hand.previousIndex.y);
    if (moved > 8 && hand.index.y > window.innerHeight * 0.28 && hand.index.y < window.innerHeight * 0.78) setAcademyStatus("STRING SWIPE RECOGNIZED", true);
    return;
  }
  if (lesson.type === "move") {
    const openHand = currentHands.find((hand) => hand.openPalm);
    const pinchHand = currentHands.find((hand) => hand.pinched);
    if (openHand && pinchHand && openHand.id !== pinchHand.id) {
      if (!academyLessonState.moveAnchor) academyLessonState.moveAnchor = { ...pinchHand.index };
      if (Math.hypot(pinchHand.index.x - academyLessonState.moveAnchor.x, pinchHand.index.y - academyLessonState.moveAnchor.y) > 52) setAcademyStatus("MOVE GESTURE RECOGNIZED", true);
      else setAcademyStatus("MOVE YOUR PINCH HAND");
    } else {
      academyLessonState.moveAnchor = null;
      setAcademyStatus(lesson.live);
    }
    return;
  }
  if (lesson.type === "trash") {
    const hand = currentHands.find((candidate) => candidate.pinched);
    const trashZone = document.querySelector("#academy-trash-zone");
    const zone = trashZone.getBoundingClientRect();
    if (hand) {
      if (!academyLessonState.dropStarted) {
        academyLessonState.dropStarted = true;
        academyLessonState.pinchStartedAt = now;
        academyLessonState.selected = false;
        academyLessonState.enteredBin = false;
      }
      if (now - academyLessonState.pinchStartedAt >= 1000) academyLessonState.selected = true;
      const inBin = hand.index.x >= zone.left && hand.index.x <= zone.right && hand.index.y >= zone.top && hand.index.y <= zone.bottom;
      trashZone.classList.toggle("is-targeted", academyLessonState.selected && inBin);
      if (academyLessonState.selected && inBin) academyLessonState.enteredBin = true;
      if (!academyLessonState.selected) setAcademyStatus(`HOLD · ${Math.max(0, (1000 - (now - academyLessonState.pinchStartedAt)) / 1000).toFixed(1)}S`);
      else setAcademyStatus(academyLessonState.enteredBin ? "IN BIN · RELEASE" : "SELECTED · MOVE TO BIN");
    } else if (academyLessonState.selected && academyLessonState.enteredBin) {
      trashZone.classList.remove("is-targeted");
      setAcademyStatus("TRASH GESTURE RECOGNIZED", true);
    } else {
      academyLessonState.dropStarted = false;
      trashZone.classList.remove("is-targeted");
      setAcademyStatus(lesson.live);
    }
    return;
  }
}

function resetAcademyHold(message) {
  academyLessonState.holdStartedAt = 0;
  academyLessonState.anchor = null;
  setAcademyStatus(message);
}

function handleClapSound(now) {
  if (activeMode !== "air-strings") return;
  const clapWindow = 720;
  if (academyMode) {
    if (academyLessons[academyLessonIndex]?.type !== "clear" || academyLessonPassed) return;
    if (academyClapAt && now - academyClapAt <= clapWindow) {
      academyClapAt = 0;
      lastClapAt = 0;
      setAcademyStatus("TWO CLAPS DETECTED · LEARNED", true);
    } else {
      academyClapAt = now;
      lastClapAt = now;
      setAcademyStatus("ONE CLAP · CLAP AGAIN QUICKLY");
      window.setTimeout(() => {
        if (academyMode && academyClapAt === now && !academyLessonPassed) {
          academyClapAt = 0;
          setAcademyStatus("ONE CLAP · TRY TWO WITHIN 0.7S");
        }
      }, clapWindow + 40);
    }
    return;
  }
  if (pendingClapTimer !== null && now - lastClapAt <= clapWindow) {
    window.clearTimeout(pendingClapTimer);
    pendingClapTimer = null;
    lastClapAt = 0;
    micCopy.textContent = clearAllStringsByClap() ? "TWO CLAPS · STRINGS CLEARED" : "TWO CLAPS · NO STRINGS TO CLEAR";
    return;
  }
  if (pendingClapTimer !== null) window.clearTimeout(pendingClapTimer);
  lastClapAt = now;
  if (!musicActive) {
    setMusicActive(true);
    micCopy.textContent = strings.length ? "CLAP AGAIN TO CLEAR STRINGS" : "MUSIC MODE · CLAP TO PAUSE";
    pendingClapTimer = window.setTimeout(() => {
      pendingClapTimer = null;
      lastClapAt = 0;
    }, clapWindow);
    if (strings.length) showHint("CLAP AGAIN TO CLEAR ALL STRINGS", "👏", clapWindow);
    return;
  }
  showHint("CLAP AGAIN TO CLEAR · SINGLE CLAP PAUSES", "👏", clapWindow);
  pendingClapTimer = window.setTimeout(() => {
    pendingClapTimer = null;
    lastClapAt = 0;
    if (!musicActive) return;
    setMusicActive(false);
    micCopy.textContent = "MIC LISTENING FOR A CLAP";
  }, clapWindow);
}

function updateVoiceLockUI() {
  voiceLockStatus.textContent = voiceLocked ? `LOCKED · ${voiceNames[activeVoice]}` : "TWO THUMBS · LOCK";
  voiceLockStatus.classList.toggle("is-locked", voiceLocked);
  voiceLockStatus.title = voiceLocked
    ? "Hold two thumbs up to unlock the selected instrument"
    : "Hold two thumbs up to lock the selected instrument";
}

function updateInstrumentEntryStatus(voice) {
  const hudLabel = document.querySelector(".guitar-hud-eyebrow");
  if (hudLabel) hudLabel.textContent = `${voiceNames[voice]} · LIVE INSTRUMENT`;
  if (micCopy) micCopy.textContent = `${voiceNames[voice]} · CAMERA + HANDS TRACKING`;
}

function enterInstrument(voice) {
  if (!instrumentModes.has(voice)) return;
  if (voiceLocked && voice !== activeVoice) {
    showHint("INSTRUMENT LOCKED · TWO THUMBS TO UNLOCK", "⊙", 1500);
    return;
  }
  activeVoice = voice;
  activeMode = voice;
  musicActive = true;
  draft = null;
  cancelDrag();
  document.body.classList.add("is-instrument-mode");
  document.body.classList.remove("is-air-strings-mode");
  document.body.classList.toggle("is-guitar-mode", ["guitar", "metal"].includes(voice));
  controlDeck.classList.add("is-visible");
  instrumentDeckLabel.textContent = "INSTRUMENT";
  guitarCanvas.classList.add("is-visible");
  guitarHud.classList.add("is-visible");
  centerMessage.classList.remove("is-visible");
  guitarNoteCopy.textContent = voice === "drums" ? "READY" : "READY TO PLAY";
  guitarFretCopy.textContent = instrumentInstructions[voice];
  guitarPaletteCopy.textContent = voice === "metal" ? "TWO-HAND TAPPING · METAL VOICE" : voice === "bass" ? "FOUR-STRING BASS · RIGHT HAND PLUCKS" : voice === "guitar" ? "SIX-STRING GUITAR · LEFT HAND FRETS" : voice.toUpperCase();
  selectInstrumentChip(voice);
  const stringCount = voice === "bass" ? 4 : ["guitar", "metal"].includes(voice) ? 6 : 0;
  guitarFrets = Array(stringCount || 6).fill(0);
  guitarFretCandidates = Array(stringCount || 6).fill(0);
  guitarFretCandidateAt = Array(stringCount || 6).fill(-Infinity);
  guitarFretCandidateContacts = Array(stringCount || 6).fill(null);
  guitarFretContacts = Array(stringCount || 6).fill(null);
  guitarStringLastPlayedAt = Array(stringCount || 6).fill(0);
  guitarStringLastPluckedAt = Array(stringCount || 6).fill(-Infinity);
  lastSynthKey = -1;
  instrumentGestureLastPlayed.clear();
  updateVoiceLockUI();
  updateInstrumentEntryStatus(voice);
  ensureInstrumentHologram().then(() => instrumentHologram.setInstrument(voice)).catch((error) => {
    console.error("Could not load the instrument hologram", error);
    showHint("3D INSTRUMENT COULD NOT LOAD · CHECK CONNECTION", "!", 0);
  });
  setSessionLabel(`${voiceNames[voice]} MODE`, "is-playing");
  showHint(instrumentInstructions[voice], voiceMarks[voice], 2600);
}

function selectInstrumentChip(voice) {
  for (const button of voiceButtons) {
    const selected = button.dataset.voice === voice;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
}

function setVoice(voice) { enterInstrument(voice); }

function resetVoiceGesture() {
  voiceGestureKey = null;
  voiceGestureStartedAt = 0;
  voiceGestureAnchor = null;
  voiceGestureFired = false;
}

function updateVoiceLockGesture(currentHands, now) {
  if (!isInstrumentMode() || academyMode || currentHands.length < 2) {
    voiceLockGestureStartedAt = 0;
    voiceLockGestureAnchor = null;
    voiceLockGestureFired = false;
    return false;
  }
  const thumbs = currentHands.filter((hand) => hand.thumbsUp).slice(0, 2);
  if (thumbs.length < 2) {
    voiceLockGestureStartedAt = 0;
    voiceLockGestureAnchor = null;
    voiceLockGestureFired = false;
    return false;
  }
  const lockPoint = { x: (thumbs[0].palm.x + thumbs[1].palm.x) / 2, y: (thumbs[0].palm.y + thumbs[1].palm.y) / 2 };
  if (!voiceLockGestureAnchor || Math.hypot(lockPoint.x - voiceLockGestureAnchor.x, lockPoint.y - voiceLockGestureAnchor.y) > 72) {
    voiceLockGestureStartedAt = now;
    voiceLockGestureAnchor = lockPoint;
    voiceLockGestureFired = false;
    showHint(voiceLocked ? "TWO THUMBS UP · HOLD TO UNLOCK" : "TWO THUMBS UP · HOLD TO LOCK", "⊙", 0);
    return true;
  }
  if (!voiceLockGestureFired && now - voiceLockGestureStartedAt >= 800) {
    voiceLockGestureFired = true;
    voiceLocked = !voiceLocked;
    updateVoiceLockUI();
    showHint(voiceLocked ? `${voiceNames[activeVoice]} MODE LOCKED` : "INSTRUMENT UNLOCKED", "⊙", 1600);
  }
  return true;
}

function updateVoiceGesture(currentHands, now) {
  if (academyMode || (!isInstrumentMode() && activeMode !== "air-strings") || !musicActive || draft || drag || currentHands.some((hand) => hand.pinched)) {
    resetVoiceGesture();
    return;
  }
  if (currentHands.filter((hand) => hand.openPalm).length >= 2 || currentHands.filter((hand) => hand.thumbsUp).length >= 2) {
    resetVoiceGesture();
    return;
  }
  const match = instrumentEntryMap.find((gesture) => currentHands.some((hand) => hand.entryGesture === gesture.key));
  if (!match || match.voice === activeMode || voiceLocked && match.voice !== activeVoice) {
    resetVoiceGesture();
    return;
  }
  const matchingHand = currentHands.find((hand) => hand.entryGesture === match.key);
  if (match.key !== voiceGestureKey || !voiceGestureAnchor || Math.hypot(matchingHand.palm.x - voiceGestureAnchor.x, matchingHand.palm.y - voiceGestureAnchor.y) > 72) {
    voiceGestureKey = match.key;
    voiceGestureStartedAt = now;
    voiceGestureAnchor = { ...matchingHand.palm };
    voiceGestureFired = false;
    showHint(`HOLD ${match.label} · ${voiceNames[match.voice]}`, voiceMarks[match.voice], 0);
    return;
  }
  if (voiceGestureFired || now - voiceGestureStartedAt < 600) return;
  voiceGestureFired = true;
  enterInstrument(match.voice);
}

function updateAirReturnGesture(currentHands, now) {
  if (!isInstrumentMode() || academyMode) return false;
  const palms = currentHands.filter((hand) => hand.openPalm && hand.palm.y < window.innerHeight * 0.55).slice(0, 2);
  const spread = palms.length >= 2 && Math.abs(palms[0].palm.x - palms[1].palm.x) > window.innerWidth * 0.24;
  if (!spread) {
    voiceGestureStartedAt = 0;
    voiceGestureAnchor = null;
    voiceGestureFired = false;
    return false;
  }
  const anchor = { x: (palms[0].palm.x + palms[1].palm.x) / 2, y: (palms[0].palm.y + palms[1].palm.y) / 2 };
  if (voiceGestureKey !== "air-return" || !voiceGestureAnchor || Math.hypot(anchor.x - voiceGestureAnchor.x, anchor.y - voiceGestureAnchor.y) > 75) {
    voiceGestureKey = "air-return";
    voiceGestureStartedAt = now;
    voiceGestureAnchor = anchor;
    voiceGestureFired = false;
    showHint("RAISE + SPREAD BOTH OPEN PALMS · HOLD", "⌁", 0);
    return true;
  }
  if (!voiceGestureFired && now - voiceGestureStartedAt >= 700) {
    voiceGestureFired = true;
    returnToAirStrings();
  }
  return true;
}

for (const button of voiceButtons) {
  button.addEventListener("click", () => setVoice(button.dataset.voice));
}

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
guitarToneButtons.forEach((button) => button.addEventListener("click", () => setGuitarTone(button.dataset.guitarTone)));
setupSaveButton.addEventListener("click", savePerformanceSetup);
setupSelect.addEventListener("change", () => loadPerformanceSetup(setupSelect.value));
midiButton.addEventListener("click", toggleMidiOutput);
metronomeButton.addEventListener("click", () => setMetronome(!metroEnabled));
document.querySelector("#tempo-down").addEventListener("click", () => setTempo(tempo - 2));
document.querySelector("#tempo-up").addEventListener("click", () => setTempo(tempo + 2));
document.querySelectorAll("[data-tune]").forEach((button) => {
  button.addEventListener("click", () => adjustTone(button.dataset.tune, Number(button.dataset.step)));
});
refreshPresetSelect();
updateTempoUI();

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

function loadInstrumentSamples() {
  if (sampleLoadPromise) return sampleLoadPromise;
  if (!audioContext) return Promise.resolve();
  sampleLoadPromise = Promise.all(Object.entries(sampleSources).flatMap(([voice, entries]) => entries.map(async ([root, filename]) => {
    try {
      const response = await fetch(`/public/samples/${filename}`);
      if (!response.ok) throw new Error(`Sample request failed: ${filename}`);
      const buffer = await audioContext.decodeAudioData(await response.arrayBuffer());
      const key = `${voice}:${root}`;
      instrumentSamples.set(key, { root, buffer });
    } catch (error) {
      console.warn("Resonance will use its built-in sound for one unavailable sample.", error);
    }
  }))).then(() => {
    for (const voice of ["piano", "guitar", "bass"]) {
      instrumentSamples.set(voice, [...instrumentSamples.entries()]
        .filter(([key]) => key.startsWith(`${voice}:`))
        .map(([, sample]) => sample)
        .sort((a, b) => a.root - b.root));
    }
    return instrumentSamples;
  });
  return sampleLoadPromise;
}

function closestSample(voice, midi) {
  const samples = instrumentSamples.get(voice);
  if (!samples?.length) return null;
  return samples.reduce((closest, sample) => Math.abs(sample.root - midi) < Math.abs(closest.root - midi) ? sample : closest);
}

function playSampleBuffer(buffer, velocity = 1, playbackRate = 1, options = {}) {
  if (!audioContext || !masterGain || !buffer) return false;
  const now = audioContext.currentTime;
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  let vibratoOscillator = null;
  source.buffer = buffer;
  source.playbackRate.value = playbackRate;
  if (options.vibrato > 0) {
    vibratoOscillator = audioContext.createOscillator();
    const vibratoDepth = audioContext.createGain();
    vibratoOscillator.type = "sine";
    vibratoOscillator.frequency.value = 4.8;
    vibratoDepth.gain.value = options.vibrato;
    vibratoOscillator.connect(vibratoDepth).connect(source.playbackRate);
  }
  gain.gain.setValueAtTime(Math.max(0.001, options.level ?? 0.23) * velocity, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.045, options.duration ?? buffer.duration / playbackRate));
  if (options.filter) {
    const filter = audioContext.createBiquadFilter();
    filter.type = options.filter.type || "lowpass";
    filter.frequency.value = options.filter.frequency;
    source.connect(filter).connect(gain);
  } else source.connect(gain);
  if (options.drive) {
    const shaper = audioContext.createWaveShaper();
    shaper.curve = createDistortionCurve(options.drive);
    shaper.oversample = "4x";
    gain.connect(shaper).connect(masterGain);
  } else gain.connect(masterGain);
  source.start(now);
  if (vibratoOscillator) {
    vibratoOscillator.start(now);
    vibratoOscillator.stop(now + Math.max(0.05, options.duration ?? buffer.duration / playbackRate));
  }
  const stopAfter = Math.min(buffer.duration / playbackRate + 0.02, options.duration ?? buffer.duration / playbackRate + 0.02);
  source.stop(now + Math.max(0.04, stopAfter));
  return true;
}

function playSampledNote(frequency, voice, velocity, selectedGuitarTone, duration) {
  const midi = 69 + 12 * Math.log2(frequency / 440);
  const sampleVoice = voice === "metal" ? "guitar" : voice;
  const sample = closestSample(sampleVoice, midi);
  if (!sample) return false;
  const drive = voice === "metal" ? 82 : selectedGuitarTone === "lead" ? 46 : selectedGuitarTone === "crunch" ? 25 : 0;
  const filterFrequency = voice === "bass" ? 1500 : selectedGuitarTone === "lead" ? 5300 : selectedGuitarTone === "crunch" || voice === "metal" ? 4300 : 7600;
  const offsets = voice === "metal" ? [0, -7, 7] : [0];
  offsets.forEach((offset) => {
    const targetMidi = midi + offset;
    const selected = closestSample(sampleVoice, targetMidi) || sample;
    const rate = 2 ** ((targetMidi - selected.root) / 12);
    playSampleBuffer(selected.buffer, velocity / Math.sqrt(offsets.length), rate, {
      duration: Math.min(duration, selected.buffer.duration / rate),
      drive,
      filter: { type: "lowpass", frequency: filterFrequency },
      level: voice === "piano" ? 0.32 : voice === "bass" ? 0.34 : 0.29,
      vibrato: voice === "piano" ? 0 : tone.vibrato * (voice === "bass" ? 0.001 : selectedGuitarTone === "lead" || voice === "metal" ? 0.0045 : 0.002),
    });
  });
  return true;
}

function sendMidiNote(frequency, velocity = 1, voice = "guitar", sampleKey = null) {
  if (!midiEnabled || !midiOutput) return;
  const strength = Math.max(1, Math.min(127, Math.round(velocity * 88)));
  const duration = voice === "drums" ? 180 : voice === "piano" ? 900 : 580;
  const drumNotes = { kick: 36, snare: 38, hat: 42, tom: 50, floor: 43, cymbal: 49 };
  const notes = voice === "drums"
    ? [drumNotes[sampleKey] || Math.max(35, Math.min(81, Math.round(69 + 12 * Math.log2(frequency / 440))))]
    : (voice === "metal" ? [0, -7, 7] : [0]).map((offset) => Math.max(0, Math.min(127, Math.round(69 + 12 * Math.log2(frequency / 440)) + offset)));
  const channel = voice === "drums" ? 9 : 0;
  try {
    notes.forEach((note) => {
      midiOutput.send([0x90 | channel, note, strength]);
      window.setTimeout(() => midiOutput?.send([0x80 | channel, note, 0]), duration);
    });
  } catch (error) {
    console.warn("MIDI output stopped responding.", error);
    midiEnabled = false;
    updateMidiUI("MIDI OFFLINE");
  }
}

function updateMidiUI(label) {
  if (!midiButton) return;
  midiButton.textContent = label || (midiEnabled ? "MIDI ON" : "MIDI OUT");
  midiButton.classList.toggle("is-active", midiEnabled);
  midiButton.setAttribute("aria-pressed", String(midiEnabled));
}

async function toggleMidiOutput() {
  if (midiEnabled) {
    midiEnabled = false;
    updateMidiUI("MIDI OUT");
    showHint("MIDI OUTPUT DISCONNECTED", "⌁", 1400);
    return;
  }
  if (!navigator.requestMIDIAccess) {
    updateMidiUI("MIDI N/A");
    showHint("THIS CHROME BUILD DOES NOT OFFER WEB MIDI", "!", 2000);
    return;
  }
  try {
    midiAccess = await navigator.requestMIDIAccess();
    midiOutput = [...midiAccess.outputs.values()][0] || null;
    if (!midiOutput) {
      updateMidiUI("NO MIDI DEVICE");
      showHint("CONNECT A MIDI DEVICE, THEN TRY AGAIN", "⌁", 1800);
      return;
    }
    midiEnabled = true;
    updateMidiUI(`${midiOutput.name || "MIDI"} ON`);
    showHint(`MIDI OUTPUT · ${midiOutput.name || "CONNECTED"}`, "♬", 1800);
  } catch (error) {
    console.warn("MIDI permission was not granted.", error);
    updateMidiUI("MIDI BLOCKED");
    showHint("MIDI ACCESS WAS NOT GRANTED", "!", 1600);
  }
}

function playWoodTap(velocity = 0.8) {
  if (!audioContext || !masterGain) return;
  const now = audioContext.currentTime;
  const strength = Math.max(0.45, Math.min(1.35, velocity));
  const sampleRate = audioContext.sampleRate;
  const noiseLength = Math.round(sampleRate * 0.085);
  const noiseBuffer = audioContext.createBuffer(1, noiseLength, sampleRate);
  const noise = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseLength; index += 1) {
    noise[index] = (Math.random() * 2 - 1) * Math.exp(-index / (sampleRate * 0.017));
  }
  const transient = audioContext.createBufferSource();
  transient.buffer = noiseBuffer;
  const bodyFilter = audioContext.createBiquadFilter();
  bodyFilter.type = "bandpass";
  bodyFilter.frequency.value = 760;
  bodyFilter.Q.value = 0.78;
  const transientGain = audioContext.createGain();
  transientGain.gain.setValueAtTime(0.1 * strength, now);
  transientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
  transient.connect(bodyFilter).connect(transientGain).connect(masterGain);
  transient.start(now);
  transient.stop(now + 0.09);

  [[118, 0.11, 0.16], [226, 0.064, 0.13], [382, 0.036, 0.095]].forEach(([frequency, gain, decay]) => {
    const mode = audioContext.createOscillator();
    const modeGain = audioContext.createGain();
    mode.type = "sine";
    mode.frequency.value = frequency;
    modeGain.gain.setValueAtTime(gain * strength, now);
    modeGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    mode.connect(modeGain).connect(masterGain);
    mode.start(now);
    mode.stop(now + decay + 0.01);
  });
  lastInstrumentAt = performance.now();
}

function playDrumHit(frequency, velocity, sampleKey = null) {
  if (!audioContext || !masterGain) return;
  const now = audioContext.currentTime;
  const strength = Math.max(0.35, Math.min(1.35, velocity));
  const noiseLength = Math.round(audioContext.sampleRate * 0.24);
  const noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
  const noise = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noise.length; index += 1) {
    noise[index] = (Math.random() * 2 - 1) * Math.exp(-index / (audioContext.sampleRate * 0.035));
  }
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
  const drumClass = frequency < 155 ? "kick" : frequency < 390 ? "snare" : "hat";
  const sampleName = sampleKey === "floor" ? "tom" : sampleKey === "cymbal" ? "crash" : sampleKey === "hat" ? "hat" : sampleKey || drumClass;
  const sample = instrumentSamples.get(`drums:${sampleName}`);
  if (sample) playSampleBuffer(sample.buffer, strength, 1, { level: sampleName === "hat" ? 0.13 : sampleName === "crash" ? 0.12 : 0.22, duration: sample.buffer.duration });
  const noiseSource = audioContext.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  const noiseFilter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noiseFilter.type = drumClass === "hat" ? "highpass" : drumClass === "kick" ? "lowpass" : "bandpass";
  noiseFilter.frequency.value = drumClass === "hat" ? 6800 : drumClass === "kick" ? 900 : 1900;
  noiseFilter.Q.value = drumClass === "snare" ? 0.8 : 0.65;
  const duration = drumClass === "hat" ? 0.065 : drumClass === "kick" ? 0.19 : 0.15;
  const level = (drumClass === "hat" ? 0.075 : drumClass === "kick" ? 0.11 : 0.16) * strength;
  noiseGain.gain.setValueAtTime(level, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  noiseSource.connect(noiseFilter).connect(noiseGain).connect(masterGain);
  noiseSource.start(now);
  noiseSource.stop(now + duration + 0.01);

  if (drumClass !== "hat") {
    const body = audioContext.createOscillator();
    const bodyGain = audioContext.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(drumClass === "kick" ? 145 : 196 + (midi % 5) * 12, now);
    body.frequency.exponentialRampToValueAtTime(drumClass === "kick" ? 46 : 108, now + (drumClass === "kick" ? 0.14 : 0.075));
    bodyGain.gain.setValueAtTime((drumClass === "kick" ? 0.28 : 0.085) * strength, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + (drumClass === "kick" ? 0.21 : 0.12));
    body.connect(bodyGain).connect(masterGain);
    body.start(now);
    body.stop(now + 0.23);
  }
}

function playNote(frequency, voice = activeVoice, loopReplay = false, velocity = 1, sampleKey = null) {
  if (!audioContext || !masterGain) return;
  velocity = Math.max(0.42, Math.min(1.35, velocity));
  const selectedGuitarTone = activeMode === "guitar" && voice === "guitar" ? guitarTone : "clean";
  lastInstrumentAt = performance.now();
  if (recording && !loopReplay) recordedNotes.push({ at: lastInstrumentAt - recordStartedAt, frequency, voice, velocity, sampleKey });
  sendMidiNote(frequency, velocity, voice, sampleKey);
  if (voice === "drums") {
    playDrumHit(frequency, velocity, sampleKey);
    return;
  }
  const now = audioContext.currentTime;
  const envelope = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  const shaper = audioContext.createWaveShaper();
  const vibratoOscillator = audioContext.createOscillator();
  const vibratoDepth = audioContext.createGain();
  const notes = voice === "metal" ? [0, -7, 7] : [0];
  const baseDuration = voice === "piano" ? 2.05 : voice === "bass" ? 1.85 : voice === "synth" ? 1.15 : voice === "metal" ? 0.72 : selectedGuitarTone === "lead" ? 1.75 : selectedGuitarTone === "crunch" ? 1.12 : 1.4;
  const duration = baseDuration * tone.sustain;
  const peak = (voice === "piano" ? 0.28 : voice === "bass" ? 0.29 : voice === "metal" ? 0.3 : voice === "synth" ? 0.2 : selectedGuitarTone === "lead" ? 0.28 : 0.24) * velocity;

  if (["piano", "bass", "guitar", "metal"].includes(voice) && playSampledNote(frequency, voice, velocity, selectedGuitarTone, duration)) return;

  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  filter.type = "lowpass";
  const voiceCutoff = voice === "piano" ? 6200 : voice === "bass" ? 1450 : voice === "metal" ? 4700 : voice === "synth" ? 3900 : selectedGuitarTone === "lead" ? 5100 : selectedGuitarTone === "crunch" ? 4100 : 3600;
  filter.frequency.setValueAtTime(voiceCutoff * (0.58 + velocity * 0.38), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(760, frequency * (1.7 + velocity * 1.45)), now + Math.min(0.28, duration * 0.7));
  filter.Q.value = voice === "metal" ? 1.8 : 0.65;
  const drive = voice === "metal" ? 78 : selectedGuitarTone === "lead" ? 46 : selectedGuitarTone === "crunch" ? 22 : 0;
  shaper.curve = drive ? createDistortionCurve(drive) : null;
  shaper.oversample = "4x";
  vibratoOscillator.type = "sine";
  vibratoOscillator.frequency.value = voice === "synth" ? 5.1 : 4.6;
  vibratoDepth.gain.value = tone.vibrato * (voice === "guitar" ? selectedGuitarTone === "lead" ? 0.0034 : 0.0015 : voice === "bass" ? 0.0005 : voice === "piano" ? 0 : voice === "metal" ? 30 : 24);
  vibratoOscillator.connect(vibratoDepth);
  if (voice === "metal" || drive > 0) {
    filter.connect(shaper).connect(envelope).connect(masterGain);
  } else {
    filter.connect(envelope).connect(masterGain);
  }

  if (voice === "guitar" || voice === "bass") {
    const pluck = audioContext.createBufferSource();
    pluck.buffer = createPluckedStringBuffer(voice === "bass" ? frequency * 0.5 : frequency, duration);
    vibratoDepth.connect(pluck.playbackRate);
    pluck.connect(filter);
    pluck.start(now);
    pluck.stop(now + duration + 0.04);
  } else if (voice === "piano") {
    const harmonics = [1, 2, 3, 4, 5, 6];
    const weights = [1, 0.48, 0.24, 0.12, 0.065, 0.03];
    harmonics.forEach((harmonic, index) => {
      const oscillator = audioContext.createOscillator();
      const part = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency * harmonic, now);
      part.gain.value = weights[index];
      oscillator.connect(part).connect(filter);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.04);
    });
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
    if (loopPlaying) playNote(note.frequency, note.voice, true, note.velocity ?? 1, note.sampleKey);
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

function readPerformancePresets() {
  try {
    const saved = JSON.parse(window.localStorage.getItem("resonance-performance-presets") || "[]");
    return Array.isArray(saved) ? saved.filter((preset) => preset && typeof preset.name === "string") : [];
  } catch { return []; }
}

function refreshPresetSelect(selectedId = "") {
  const presets = readPerformancePresets();
  setupSelect.replaceChildren(new Option("LOAD SETUP", ""));
  presets.forEach((preset) => setupSelect.add(new Option(preset.name, preset.id)));
  if (selectedId && presets.some((preset) => preset.id === selectedId)) setupSelect.value = selectedId;
}

function savePerformanceSetup() {
  const name = window.prompt("Name this Resonance setup:", "My setup");
  if (!name?.trim()) return;
  const presets = readPerformancePresets();
  const id = globalThis.crypto?.randomUUID?.() || `setup-${Date.now()}`;
  const preset = {
    id,
    name: name.trim().slice(0, 28),
    tone: { ...tone },
    sensitivity,
    scale: activeScaleIndex,
    guitarTone,
    tempo,
  };
  presets.push(preset);
  try { window.localStorage.setItem("resonance-performance-presets", JSON.stringify(presets)); }
  catch { showHint("BROWSER STORAGE IS FULL · SETUP NOT SAVED", "!", 1800); return; }
  refreshPresetSelect(id);
  showHint(`SETUP SAVED · ${preset.name.toUpperCase()}`, "✓", 1500);
}

function loadPerformanceSetup(id) {
  const preset = readPerformancePresets().find((item) => item.id === id);
  if (!preset) return;
  Object.assign(tone, preset.tone || {});
  setSensitivity(preset.sensitivity ?? sensitivity, false);
  activeScaleIndex = Math.max(0, Math.min(scaleModes.length - 1, Number(preset.scale) || 0));
  scaleLabel.textContent = scaleModes[activeScaleIndex].label;
  setGuitarTone(preset.guitarTone || "clean");
  setTempo(preset.tempo || 92, false);
  updateToneUI();
  if (masterGain && audioContext) masterGain.gain.setTargetAtTime(tone.amp, audioContext.currentTime, 0.04);
  if (roomGain && audioContext) roomGain.gain.setTargetAtTime(tone.room, audioContext.currentTime, 0.06);
  showHint(`SETUP LOADED · ${preset.name.toUpperCase()}`, "✓", 1500);
}

function updateTempoUI() {
  tempoCopy.textContent = `${tempo} BPM`;
  metronomeButton.classList.toggle("is-active", metroEnabled);
  metronomeButton.setAttribute("aria-pressed", String(metroEnabled));
}

function metronomeTick(beat = 0) {
  if (!audioContext || !masterGain) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = beat % 4 === 0 ? 1120 : 780;
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.17, now + 0.004);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  oscillator.connect(envelope).connect(masterGain);
  oscillator.start(now);
  oscillator.stop(now + 0.06);
}

function setMetronome(enabled) {
  metroEnabled = enabled;
  if (metroTimer) window.clearInterval(metroTimer);
  metroTimer = null;
  if (metroEnabled && audioContext) {
    let beat = 0;
    metronomeTick(beat++);
    metroTimer = window.setInterval(() => metronomeTick(beat++), 60000 / tempo);
  }
  updateTempoUI();
}

function setTempo(value, restart = true) {
  tempo = Math.max(40, Math.min(220, Math.round(value / 2) * 2));
  if (metroEnabled && restart) setMetronome(true);
  updateTempoUI();
}

function makeString(start, end) {
  const length = Math.hypot(end.x - start.x, end.y - start.y) / Math.hypot(window.innerWidth, window.innerHeight);
  if (length < 0.055) return;
  const now = performance.now();
  if (now - lastStringCreatedAt < 1000) {
    showHint("ONE STRING PER SECOND · RELEASE BOTH HANDS", "⌁", 1600);
    return;
  }
  strings.push({ id: nextStringId++, start: { ...start }, end: { ...end }, createdAt: now, noteCount: 5, sectionVoices: Array(5).fill(activeVoice), lastPlayedAt: 0 });
  lastStringCreatedAt = now;
  pairCreateArmed = false;
  creationHintShown = false;
  updateStringCount();
  showHint(`${getPitch(length).label}–${getPitch(length, 4).label} · FIVE NOTES`, "＋", 1800);
}

function pinchStartDistance() {
  return Math.max(92, Math.min(155, Math.min(window.innerWidth, window.innerHeight) * 0.18));
}

function requiredPinchSpread(startGap) {
  const viewportTarget = Math.max(130, Math.min(230, Math.hypot(window.innerWidth, window.innerHeight) * 0.13));
  return Math.max(viewportTarget, startGap * 1.55, startGap + 100);
}

function finishStringDraft() {
  if (!draft) return false;
  const finishedDraft = draft;
  draft = null;
  if (finishedDraft.hasSpread) {
    makeString(finishedDraft.maxStart || finishedDraft.start, finishedDraft.maxEnd || finishedDraft.end);
    return true;
  }
  showHint("STRING NOT SET · START CLOSE, THEN STRETCH FARTHER", "↔", 1900);
  return false;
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
  return smallestDistance < 54 ? match : null;
}

function isOverTrash(point) {
  const box = trashTarget.getBoundingClientRect();
  const tolerance = Math.max(82, Math.min(120, window.innerWidth * 0.08));
  return point.x >= box.left - tolerance && point.x <= box.right + tolerance
    && point.y >= box.top - tolerance && point.y <= box.bottom + tolerance;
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
  if (moveMode) {
    drag = { id: hit.string.id, handId: hand.id, mode: "move", previous: { ...hand.index }, original: { start: { ...hit.string.start }, end: { ...hit.string.end } } };
    trashTarget.classList.add("is-visible");
    showHint("STRING SELECTED · MOVE WITH YOUR PINCH", "↗", 1800);
    return;
  }
  hand.pendingGrab = { id: hit.string.id, startedAt: now, mode: "trash" };
  trashTarget.classList.add("is-visible");
  showHint("HOLD PINCH ONE SECOND · DRAG INTO BIN", "⌁", 0);
}

function advancePendingGrab(hand, now) {
  const pending = hand.pendingGrab;
  if (!pending) return;
  const string = strings.find((item) => item.id === pending.id);
  if (!string || pointSegmentDistance(hand.index, string.start, string.end).distance > 88) {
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
  const hadPendingGrab = Boolean(hand.pendingGrab);
  hand.pendingGrab = null;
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
  if (hadPendingGrab && !drag) trashTarget.classList.remove("is-visible", "is-targeted");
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

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let current = 0, previous = polygon.length - 1; current < polygon.length; previous = current, current += 1) {
    const a = polygon[current];
    const b = polygon[previous];
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / ((b.y - a.y) || 0.0001) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function updateInstrumentPose(currentHands, now, hologram, mode) {
  const torsoVisible = Boolean(bodyPose && now - bodyPoseSeenAt < 450 && bodyPose.confidence > 0.28);
  if (["guitar", "metal", "bass"].includes(mode)) {
    const fretHand = currentHands.find((hand) => hand.id === "left");
    const playHand = currentHands.find((hand) => hand.id === "right");
    if (fretHand && playHand) {
      hologram.setPose({
        neck: fretHand.palm,
        body: playHand.palm,
        torso: torsoVisible ? { leftShoulder: bodyPose.leftShoulder, rightShoulder: bodyPose.rightShoulder } : undefined,
      });
    }
    guitarPoseReady = Boolean(torsoVisible && fretHand && playHand && Math.hypot(fretHand.palm.x - playHand.palm.x, fretHand.palm.y - playHand.palm.y) > 105);
    return guitarPoseReady;
  }
  if (!torsoVisible) {
    const visibleHands = currentHands.filter((hand) => hand.palm);
    if (!visibleHands.length) return false;
    const center = visibleHands.reduce((sum, hand) => ({ x: sum.x + hand.palm.x / visibleHands.length, y: sum.y + hand.palm.y / visibleHands.length }), { x: 0, y: 0 });
    hologram.setPose({ center, shoulderSpan: Math.min(window.innerWidth, window.innerHeight) * 0.33 });
    return visibleHands.length >= (mode === "synth" ? 1 : 1);
  }
  const offset = mode === "drums" ? 0.2 : 0.28;
  hologram.setPose({
    center: { x: bodyPose.bodyRest.x, y: bodyPose.bodyRest.y + bodyPose.shoulderSpan * offset },
    shoulderSpan: bodyPose.shoulderSpan,
  });
  return true;
}

function updateInstrumentGestures(currentHands, now, hologram = instrumentHologram, practice = false) {
  const mode = practice ? academyLessons[academyLessonIndex]?.voice : activeMode;
  if (!hologram || !instrumentModes.has(mode)) return false;
  const poseReady = updateInstrumentPose(currentHands, now, hologram, mode);
  if (!poseReady) {
    if (!practice && currentHands.length) {
      const message = ["guitar", "metal", "bass"].includes(mode) ? "SHOW TORSO · LEFT HAND NECK · RIGHT HAND BODY" : "KEEP YOUR TORSO IN VIEW";
      showHint(message, voiceMarks[mode], 0);
    }
    return false;
  }

  if (["guitar", "metal", "bass"].includes(mode)) {
    const fretHand = currentHands.find((hand) => hand.id === "left");
    const playHand = currentHands.find((hand) => hand.id === "right");
    if (!fretHand || !playHand) return false;
    const stringSegments = hologram.getStringSegments();
    const stringCount = stringSegments.length;
    const candidates = Array(stringCount).fill(0);
    const contacts = Array(stringCount).fill(null);
    const possible = [];
    const fretTouchRadius = Math.max(16, Math.min(34, fretHand.palmSpan * 0.38));
    for (const [fingerIndex, finger] of (fretHand.fingertips || []).entries()) {
      stringSegments.forEach((segment, stringIndex) => {
        const hit = pointSegmentDistance(finger, segment.start, segment.end);
        if (hit.t <= 0.72 && hit.distance <= fretTouchRadius) possible.push({ ...hit, fingerIndex, stringIndex, fret: fretForPosition(hit.t) });
      });
    }
    const usedFingers = new Set();
    const usedStrings = new Set();
    possible.sort((a, b) => a.distance - b.distance).forEach((contact) => {
      if (usedFingers.has(contact.fingerIndex) || usedStrings.has(contact.stringIndex)) return;
      usedFingers.add(contact.fingerIndex);
      usedStrings.add(contact.stringIndex);
      candidates[contact.stringIndex] = contact.fret;
      contacts[contact.stringIndex] = contact;
    });

    for (let index = 0; index < stringCount; index += 1) {
      if (candidates[index] !== guitarFretCandidates[index]) {
        guitarFretCandidates[index] = candidates[index];
        guitarFretCandidateAt[index] = now;
        guitarFretCandidateContacts[index] = contacts[index];
      } else if (contacts[index]) guitarFretCandidateContacts[index] = contacts[index];
      const settleTime = candidates[index] === 0 ? 150 : 90;
      if (now - guitarFretCandidateAt[index] < settleTime || guitarFrets[index] === candidates[index]) continue;
      guitarFrets[index] = candidates[index];
      guitarFretContacts[index] = guitarFretCandidateContacts[index];
      if ((mode === "guitar" || mode === "metal") && now - guitarStringLastPluckedAt[index] < 900) {
        const noteFrequency = guitarTuning[index] * 2 ** (candidates[index] / 12);
        playNote(noteFrequency, mode === "metal" ? "metal" : "guitar", false, 0.68);
        hologram.pluckString(index, 0.58);
        guitarNoteCopy.textContent = `${voiceNames[mode]} · LEGATO · ${guitarNoteName(noteFrequency)}`;
      }
    }
    hologram.setFretting(guitarFretContacts.slice(0, stringCount).filter(Boolean));

    if (mode === "bass") {
      if (playHand.pinched && !playHand.wasPinched) {
        let best = null;
        stringSegments.forEach((segment, index) => {
          const hit = pointSegmentDistance(playHand.index, segment.start, segment.end);
          if (hit.distance < 56 && (!best || hit.distance < best.distance)) best = { index, ...hit };
        });
        if (best) {
          const tuning = [41.2034, 55, 73.416, 97.998];
          const frequency = tuning[best.index] * 2 ** ((guitarFrets[best.index] || 0) / 12);
          playNote(frequency, "bass", false, 0.86);
          hologram.pluckString(best.index, 0.92);
          guitarNoteCopy.textContent = `BASS · ${guitarNoteName(frequency)}`;
          return true;
        }
      }
      return false;
    }

    const useMetalSweep = mode === "metal";
    const allowedHand = useMetalSweep ? playHand.rockSign : playHand.openPalm;
    if (!allowedHand || !playHand.previousIndex) return false;
    const distanceMoved = Math.hypot(playHand.index.x - playHand.previousIndex.x, playHand.index.y - playHand.previousIndex.y);
    if (distanceMoved < 3) return false;
    const elapsed = Math.max(16, now - (playHand.previousIndexAt || now));
    const velocity = Math.max(0.48, Math.min(1.3, 0.46 + (distanceMoved * 1000 / elapsed) / 1650));
    const crossed = [];
    stringSegments.forEach((segment, index) => {
      const crossing = segmentCrossing(playHand.previousIndex, playHand.index, segment.start, segment.end);
      const currentHit = pointSegmentDistance(playHand.index, segment.start, segment.end);
      const previousDistance = pointSegmentDistance(playHand.previousIndex, segment.start, segment.end).distance;
      if (((crossing && crossing.stringT >= 0.38) || (currentHit.distance < 24 && previousDistance > currentHit.distance + 1))
        && now - guitarStringLastPlayedAt[index] > 110) {
        crossed.push({ index, t: crossing?.stringT ?? currentHit.t });
        guitarStringLastPlayedAt[index] = now;
      }
    });
    crossed.sort((a, b) => a.t - b.t).forEach(({ index }, order) => {
      const tuning = mode === "bass" ? [41.2034, 55, 73.416, 97.998] : guitarTuning;
      const frequency = tuning[index] * 2 ** ((guitarFrets[index] || 0) / 12);
      window.setTimeout(() => {
        playNote(frequency, mode === "metal" ? "metal" : "guitar", false, velocity);
        hologram.pluckString(index, velocity);
      }, order * 12);
      guitarStringLastPluckedAt[index] = now;
      guitarNoteCopy.textContent = `${voiceNames[mode]} · ${guitarNoteName(frequency)}`;
    });
    return crossed.length > 0;
  }

  if (mode === "synth") {
    const hand = currentHands.find((candidate) => candidate.id === "right") || currentHands[0];
    if (!hand) return false;
    const target = hologram.hitTest(hand.index, hologram.getKeyTargets());
    if (!hand.pinched) {
      lastSynthKey = -1;
      hologram.releaseKeys();
      return false;
    }
    if (!target) {
      lastSynthKey = -1;
      hologram.releaseKeys();
      return false;
    }
    if (target.index === lastSynthKey) return false;
    lastSynthKey = target.index;
    const frequency = 130.8128 * 2 ** (target.index / 12);
    playNote(frequency, "synth", false, 0.92);
    hologram.playKey(target.index, 0.92);
    guitarNoteCopy.textContent = `SYNTH · ${guitarNoteName(frequency)}`;
    return true;
  }

  if (mode === "piano") {
    const targets = hologram.getKeyTargets();
    let didPlay = false;
    for (const hand of currentHands) {
      for (let fingerIndex = 0; fingerIndex < hand.fingertips.length; fingerIndex += 1) {
        const finger = hand.fingertips[fingerIndex];
        const previous = hand.previousFingertips?.[fingerIndex];
        if (!previous) continue;
        const depthDown = hand.previousTipDepths?.[fingerIndex] - hand.tipDepths?.[fingerIndex] > 0.013;
        const screenDown = finger.y - previous.y > 11;
        const cooldownKey = `piano-${hand.id}-${fingerIndex}`;
        if ((!depthDown && !screenDown) || now - (instrumentGestureLastPlayed.get(cooldownKey) || -Infinity) < 145) continue;
        const target = hologram.hitTest(finger, targets);
        if (!target) continue;
        instrumentGestureLastPlayed.set(cooldownKey, now);
        const frequency = 130.8128 * 2 ** (target.index / 12);
        playNote(frequency, "piano", false, 0.76);
        hologram.playKey(target.index, 0.76);
        guitarNoteCopy.textContent = `PIANO · ${guitarNoteName(frequency)}`;
        didPlay = true;
      }
    }
    return didPlay;
  }

  if (mode === "drums") {
    const targets = hologram.getDrumTargets();
    const frequencies = { kick: 78, snare: 240, tom: 150, floor: 110, cymbal: 6400, hat: 5200 };
    let didPlay = false;
    for (const hand of currentHands) {
      for (let fingerIndex = 0; fingerIndex < hand.fingertips.length; fingerIndex += 1) {
        const finger = hand.fingertips[fingerIndex];
        const previous = hand.previousFingertips?.[fingerIndex];
        if (!previous) continue;
        const depthHit = hand.previousTipDepths?.[fingerIndex] - hand.tipDepths?.[fingerIndex] > 0.016;
        const speed = Math.hypot(finger.x - previous.x, finger.y - previous.y) * 1000 / Math.max(16, now - (hand.previousIndexAt || now));
        const downHit = finger.y - previous.y > 8 && speed > 270;
        if (!depthHit && !downHit) continue;
        const target = hologram.hitTest(finger, targets);
        const cooldownKey = `drum-${hand.id}-${fingerIndex}`;
        if (!target || now - (instrumentGestureLastPlayed.get(cooldownKey) || -Infinity) < 125) continue;
        instrumentGestureLastPlayed.set(cooldownKey, now);
        const velocity = Math.max(0.46, Math.min(1.25, speed / 900));
        playNote(frequencies[target.id] || 160, "drums", false, velocity, target.id);
        hologram.hitDrum(target.id, velocity);
        guitarNoteCopy.textContent = `${target.id.toUpperCase()} · HIT`;
        didPlay = true;
      }
    }
    return didPlay;
  }
  return false;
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

  if (academyMode) {
    draft = null;
    cancelDrag();
    updateAcademyLesson(currentHands, now);
    for (const hand of currentHands) {
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = hand.pinched;
    }
    return;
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

  if (isInstrumentMode()) {
    if (updateVoiceLockGesture(currentHands, now)) resetVoiceGesture();
    else if (!updateAirReturnGesture(currentHands, now)) {
      updateVoiceGesture(currentHands, now);
      if (isInstrumentMode()) updateInstrumentGestures(currentHands, now, instrumentHologram);
    }
    for (const hand of currentHands) {
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = hand.pinched;
    }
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

  updateVoiceGesture(currentHands, now);
  if (isInstrumentMode()) {
    updateInstrumentGestures(currentHands, now, instrumentHologram);
    for (const hand of currentHands) {
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = hand.pinched;
    }
    return;
  }

  if (currentHands.length === 0) {
    if (draft) finishStringDraft();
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
    const first = currentHands[0];
    const second = currentHands[1];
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
      const firstStart = first.pinchStart || first.index;
      const secondStart = second.pinchStart || second.index;
      const startGap = Math.hypot(firstStart.x - secondStart.x, firstStart.y - secondStart.y);
      if (startGap > pinchStartDistance()) {
        if (!creationHintShown) {
          showHint("RELEASE · PINCH BOTH HANDS CLOSE · THEN STRETCH", "↔", 0);
          creationHintShown = true;
        }
        for (const hand of currentHands) {
          hand.pendingGrab = null;
          hand.previousIndex = { ...hand.index };
          hand.wasPinched = true;
        }
        return;
      }
      cancelDrag();
      draft = {
        start: { ...firstStart },
        end: { ...secondStart },
        startGap,
        requiredSpread: requiredPinchSpread(startGap),
        maxGap: startGap,
        maxStart: { ...firstStart },
        maxEnd: { ...secondStart },
        hasSpread: false,
        since: now,
      };
      pairCreateArmed = false;
      showHint("PINCHES LOCKED · STRETCH FAR APART", "↔", 0);
    }
    const currentGap = Math.hypot(first.index.x - second.index.x, first.index.y - second.index.y);
    if (currentGap >= draft.requiredSpread) draft.hasSpread = true;
    if (currentGap > draft.maxGap) {
      draft.maxGap = currentGap;
      draft.maxStart = { ...first.index };
      draft.maxEnd = { ...second.index };
    }
    draft.start = { ...first.index };
    draft.end = { ...second.index };
    if (draft.hasSpread) showHint("STRING READY · RELEASE BOTH HANDS", "＋", 0);
    for (const hand of currentHands) {
      hand.pendingGrab = null;
      hand.previousIndex = { ...hand.index };
      hand.wasPinched = true;
    }
    return;
  }

  if (draft) {
    const created = finishStringDraft();
    if (created) showHint("SWIPE ACROSS A STRING TO PLAY", "⌁", 2400);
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
  const fullStart = string.start;
  const fullEnd = string.end;
  const creationProgress = draftLine || !string.createdAt ? 1 : Math.min(1, Math.max(0, (now - string.createdAt) / 620));
  const growth = creationProgress >= 1 ? 1 : 1 - (1 - creationProgress) ** 3;
  const center = { x: (fullStart.x + fullEnd.x) / 2, y: (fullStart.y + fullEnd.y) / 2 };
  const start = { x: center.x + (fullStart.x - center.x) * growth, y: center.y + (fullStart.y - center.y) * growth };
  const end = { x: center.x + (fullEnd.x - center.x) * growth, y: center.y + (fullEnd.y - center.y) * growth };
  const length = Math.hypot(end.x - start.x, end.y - start.y) / Math.hypot(window.innerWidth, window.innerHeight);
  const plucked = (string.pluckUntil || 0) > now;
  const pluckIntensity = Math.max(0.42, Math.min(1.35, string.pluckVelocity || 0.75));
  const forming = !draftLine && creationProgress < 1;
  context.save();
  context.lineCap = "round";
  context.shadowColor = forming ? "rgba(169,226,255,.98)" : "rgba(255,255,255,.86)";
  context.shadowBlur = plucked ? 16 + pluckIntensity * 8 : forming ? 20 : draftLine ? 10 : 8;
  context.globalAlpha = forming ? 0.45 + creationProgress * 0.55 : 1;
  context.strokeStyle = draftLine ? "rgba(255,255,255,.62)" : plucked || forming ? "#fff" : "rgba(255,255,255,.9)";
  context.lineWidth = plucked ? 1.5 + pluckIntensity * 0.55 : forming ? 1.4 + (1 - creationProgress) * 1.3 : draftLine ? 1.35 : 1.5;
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
  if (forming) {
    const pulse = 1 - creationProgress;
    for (const direction of [-1, 1]) {
      const t = 0.5 + direction * creationProgress * 0.48;
      const x = fullStart.x + (fullEnd.x - fullStart.x) * t;
      const y = fullStart.y + (fullEnd.y - fullStart.y) * t;
      context.beginPath();
      context.arc(x, y, 2.2 + pulse * 4, 0, Math.PI * 2);
      context.fillStyle = "rgba(232,249,255,.95)";
      context.shadowColor = "rgba(112,208,255,.95)";
      context.shadowBlur = 18;
      context.fill();
    }
  }
  context.shadowBlur = 0;
  for (const endpoint of [start, end]) {
    context.beginPath();
    context.arc(endpoint.x, endpoint.y, draftLine ? 3 : 2.1, 0, Math.PI * 2);
    context.fillStyle = "rgba(255,255,255,.9)";
    context.fill();
  }
  if (!draftLine && creationProgress > 0.88) {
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
  if (instrumentHologram && isInstrumentMode() && !academyMode) instrumentHologram.render(now);
  if (academyHologram && academyMode) academyHologram.render(now);
  if (activeMode === "air-strings" && !academyMode) {
    for (const string of strings) drawString(string, now);
    if (draft) drawString(draft, now, true);
  }
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && landmarker) {
    const result = landmarker.detectForVideo(video, now);
    if (poseLandmarker && now - lastPoseDetectionAt >= 66) {
      lastPoseDetectionAt = now;
      try {
        const poseResult = poseLandmarker.detectForVideo(video, now);
        updateBodyPose(poseResult.landmarks?.[0], now);
      } catch (error) {
        console.warn("Body pose tracking stopped", error);
        poseLandmarker = null;
        bodyPose = null;
      }
    }
    drawHandOcclusion([]);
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
      const palm = smoothPoint(prior.palm, pointFromLandmark(landmarks[9]));
      const tipDepths = [8, 12, 16, 20].map((landmarkIndex) => landmarks[landmarkIndex].z);
      const palmSpan = Math.hypot(pointFromLandmark(landmarks[5]).x - pointFromLandmark(landmarks[17]).x, pointFromLandmark(landmarks[5]).y - pointFromLandmark(landmarks[17]).y);
      const pinchRatio = Math.hypot(landmarks[4].x - landmarks[8].x, landmarks[4].y - landmarks[8].y) / palmWidth(landmarks);
      const pinchLimit = sensitivity;
      const pinched = prior.pinched ? pinchRatio < pinchLimit * 1.34 : pinchRatio < pinchLimit;
      const pinchStart = prior.pinched && prior.pinchStart ? prior.pinchStart : pinched ? { ...indexPoint } : null;
      return {
        id, index: indexPoint, indexAt: prior.indexAt, fingertips, previousFingertips: prior.fingertips,
        palm, palmSpan, tipDepths, previousTipDepths: prior.tipDepths, pinchRatio, pinched,
        pinchStart,
        openPalm: isOpenPalm(landmarks), closedFist: isClosedFist(landmarks), peaceSign: isPeaceSign(landmarks),
        pointSign: isPointSign(landmarks), rockSign: isRockSign(landmarks), thumbsUp: isThumbsUp(landmarks),
        entryGesture: classifyInstrumentPose(landmarks),
        wasPinched: prior.wasPinched || false, previousIndex: prior.index, uiTarget: prior.uiTarget || null, pendingGrab: prior.pendingGrab || null,
      };
    });
    updateGestureState(next, now);
  } else {
    drawHandOcclusion([]);
    gestureCursor.classList.remove("is-visible", "is-pinched");
  }
  requestAnimationFrame(drawFrame);
}

async function loadHandTracker() {
  const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
  visionModule = vision;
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
  if (!poseLandmarker) {
    const poseOptions = {
      baseOptions: { modelAssetPath: poseModelUrl, delegate: "GPU" },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.48,
      minPosePresenceConfidence: 0.46,
      minTrackingConfidence: 0.48,
      outputSegmentationMasks: false,
    };
    try {
      poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, poseOptions);
    } catch (gpuError) {
      console.warn("GPU body tracking unavailable, trying CPU", gpuError);
      poseOptions.baseOptions.delegate = "CPU";
      poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, poseOptions);
    }
    bodyPose = null;
    bodyPoseSeenAt = -Infinity;
    lastPoseDetectionAt = -Infinity;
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
    if (activeMode === "air-strings" && transient && performance.now() - lastClapAt > 220 && performance.now() - lastInstrumentAt > 500) {
      handleClapSound(performance.now());
    }
    if (rms < noiseFloor * 2.2) noiseFloor = noiseFloor * 0.94 + rms * 0.06;
    previousRms = previousRms * 0.35 + rms * 0.65;
    requestAnimationFrame(monitor);
  };
  requestAnimationFrame(monitor);
}

async function ensureInstrumentHologram() {
  if (!instrumentHologram) {
    const module = await import("./instrument-renderer.js");
    instrumentHologram = await module.createInstrumentHologram(guitarCanvas);
  }
  instrumentHologram.setInstrument(isInstrumentMode() ? activeMode : activeVoice);
  return instrumentHologram;
}

async function initializeGuitarMode() {
  await ensureInstrumentHologram();
  guitarCanvas.classList.add("is-visible");
}

async function returnToAirStrings() {
  if (!isInstrumentMode()) return;
  try {
    if (!microphoneStream?.getAudioTracks().length) {
      const audioOnlyStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true }, video: false });
      audioOnlyStream.getAudioTracks().forEach((track) => microphoneStream?.addTrack(track));
      startClapDetection(audioOnlyStream);
    }
  } catch (error) {
    console.warn("Air Strings needs microphone access for clap controls", error);
    showHint("ALLOW MICROPHONE ACCESS TO RETURN TO AIR STRINGS", "!", 0);
    return;
  }
  activeMode = "air-strings";
  activeVoice = "guitar";
  voiceLocked = false;
  updateVoiceLockUI();
  instrumentDeckLabel.textContent = "AIR STRINGS";
  selectInstrumentChip("guitar");
  musicActive = false;
  document.body.classList.remove("is-instrument-mode", "is-guitar-mode");
  document.body.classList.add("is-air-strings-mode");
  guitarCanvas.classList.remove("is-visible");
  guitarHud.classList.remove("is-visible");
  controlDeck.classList.remove("is-guitar-mode");
  centerMessage.classList.toggle("is-visible", strings.length === 0);
  musicActive = true;
  micCopy.textContent = "TWO PINCHES · CREATE STRINGS";
  setSessionLabel("AIR STRINGS READY", "is-ready");
  showHint(strings.length ? "SWIPE ACROSS A STRING TO PLAY" : "PINCH BOTH HANDS CLOSE · STRETCH FAR · RELEASE", "⌁", 2800);
}

function updateGuitarHud(frets = guitarFrets) {
  guitarNoteCopy.textContent = guitarLastNote;
  if (!guitarPoseReady) {
    guitarFretCopy.textContent = "HOLD LEFT HAND AT NECK · RIGHT BY BODY";
    return;
  }
  const heldNotes = frets.map((fret, index) => fret > 0 ? `${guitarStringNames[index]} ${fret}` : "").filter(Boolean);
  guitarFretCopy.textContent = heldNotes.length
    ? `FRETTED · ${heldNotes.join(" · ")} · TAP WOOD`
    : "LEFT HAND FRETS · RIGHT STRUMS · TAP WOOD";
}

function setGuitarTone(nextTone) {
  guitarTone = ["clean", "crunch", "lead"].includes(nextTone) ? nextTone : "clean";
  guitarToneButtons.forEach((button) => {
    const selected = button.dataset.guitarTone === guitarTone;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  showHint(`${guitarTone.toUpperCase()} GUITAR TONE`, "∿", 1200);
}

async function startStage(mode = "air-strings", sourceButton = startButton) {
  const enteringAcademy = mode === "academy";
  academyMode = enteringAcademy;
  activeMode = enteringAcademy ? "air-strings" : mode;
  if (mode === "air-strings") {
    activeVoice = "guitar";
    selectInstrumentChip("guitar");
  }
  modeStartButtons.forEach((button) => {
    button.disabled = true;
    button.querySelector("[data-start-label]").textContent = button === sourceButton ? "OPENING CAMERA…" : defaultStartLabels.get(button);
  });
  permissionError.textContent = "";
  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: ["air-strings", "academy"].includes(mode) ? { echoCancellation: true, noiseSuppression: false, autoGainControl: true } : false,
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
    loadInstrumentSamples().then(() => {
      if (isInstrumentMode() && !academyMode) showHint("SAMPLED INSTRUMENTS READY · PLAY LIVE", "♬", 1800);
    });
    if (["air-strings", "academy"].includes(mode)) startClapDetection(microphoneStream);
    video.classList.add("is-live");
    launchScreen.classList.add("is-dismissed");
    document.body.classList.toggle("is-instrument-mode", isInstrumentMode());
    document.body.classList.toggle("is-guitar-mode", ["guitar", "metal"].includes(mode));
    document.body.classList.toggle("is-air-strings-mode", mode === "air-strings");
    document.body.classList.toggle("is-academy-mode", enteringAcademy);
    guitarCanvas.classList.toggle("is-visible", isInstrumentMode() && Boolean(instrumentHologram));
    guitarHud.classList.toggle("is-visible", isInstrumentMode());
    controlDeck.classList.toggle("is-guitar-mode", ["guitar", "metal"].includes(mode));
    controlDeck.classList.toggle("is-visible", !enteringAcademy);
    musicActive = mode === "air-strings" || isInstrumentMode() || enteringAcademy;
    centerMessage.classList.toggle("is-visible", mode === "air-strings" && strings.length === 0);
    if (isInstrumentMode()) {
      selectInstrumentChip(mode);
      const stringCount = mode === "bass" ? 4 : 6;
      guitarFrets = Array(stringCount).fill(0);
      guitarStringLastPlayedAt = Array(stringCount).fill(0);
      guitarStringLastPluckedAt = Array(stringCount).fill(-Infinity);
      guitarFretCandidates = Array(stringCount).fill(0);
      guitarFretCandidateAt = Array(stringCount).fill(-Infinity);
      guitarFretCandidateContacts = Array(stringCount).fill(null);
      guitarFretContacts = Array(stringCount).fill(null);
      guitarLastNote = "OPEN STRINGS";
      guitarPoseReady = false;
      guitarPaletteHoldAt = null;
      guitarBodyTapLastAt = -Infinity;
      guitarPaletteCopy.textContent = instrumentInstructions[mode];
      if (mode === "guitar" || mode === "metal") setGuitarTone(mode === "metal" ? "crunch" : "clean");
      updateGuitarHud();
      updateInstrumentEntryStatus(mode);
    } else if (enteringAcademy) {
      micCopy.textContent = "LIVE CAMERA + MIC · FOLLOW WHITE HAND GUIDE";
      startAcademy();
    } else {
      micCopy.textContent = "TWO PINCHES · CREATE STRINGS";
    }
    if (!enteringAcademy) setSessionLabel("LOADING HAND TRACKING");
    if (!enteringAcademy) showHint(isInstrumentMode() ? instrumentInstructions[mode] : "PINCH BOTH HANDS CLOSE · STRETCH FAR · RELEASE", isInstrumentMode() ? voiceMarks[mode] : "⌁", 0);
    requestAnimationFrame(drawFrame);
    if (isInstrumentMode()) {
      initializeGuitarMode().catch((error) => {
        console.error("Could not create the instrument hologram", error);
        setSessionLabel("3D RENDERER UNAVAILABLE");
        showHint("CHECK YOUR INTERNET CONNECTION TO LOAD THE HOLOGRAM", "!", 0);
      });
    }
    try {
      await loadHandTracker();
      setSessionLabel(enteringAcademy ? "GESTURE ACADEMY · LIVE" : isInstrumentMode() ? `${voiceNames[mode]} MODE` : "AIR STRINGS READY", isInstrumentMode() ? "is-playing" : "is-ready");
      calibrationButton.disabled = enteringAcademy;
      calibrationButton.classList.toggle("is-visible", !enteringAcademy);
      scaleLabel.textContent = scaleModes[activeScaleIndex].label;
      updateSensitivityUI();
      updateToneUI();
      updateRecordingUI();
    } catch (error) {
      console.error("Hand tracking failed to load", error);
      setSessionLabel("TRACKING UNAVAILABLE");
      if (enteringAcademy) setAcademyStatus("HAND TRACKING DID NOT LOAD · CHECK YOUR CONNECTION");
      showHint(isInstrumentMode() ? "BODY + HAND TRACKING COULD NOT LOAD · CHECK YOUR CONNECTION" : "HAND TRACKING COULD NOT LOAD · CHECK YOUR CONNECTION", "!", 0);
    }
  } catch (error) {
    academyMode = false;
    document.body.classList.remove("is-academy-mode");
    console.error("Could not start the camera and microphone", error);
    const permissionDenied = error.name === "NotAllowedError" || error.name === "SecurityError";
    permissionError.textContent = permissionDenied
      ? ["air-strings", "academy"].includes(mode) ? "Camera and microphone access are needed for this mode. Allow them in Chrome, then try again." : "Camera access is needed. Allow it in Chrome, then try again."
      : "Could not open the camera. Check that it is connected and not being used by another app.";
    modeStartButtons.forEach((button) => {
      button.disabled = false;
      button.querySelector("[data-start-label]").textContent = button === sourceButton ? "TRY AGAIN" : defaultStartLabels.get(button);
    });
  }
}

startButton.addEventListener("click", () => startStage("air-strings", startButton));
document.querySelectorAll("[data-launch-instrument]").forEach((button) => {
  button.addEventListener("click", () => startStage(button.dataset.launchInstrument, button));
});
academyModeButton.addEventListener("click", () => startStage("academy", academyModeButton));
academyNextButton.addEventListener("click", advanceAcademy);
document.querySelector("#academy-home-button").addEventListener("click", exitAcademy);
instrumentExitButton.addEventListener("click", returnToAirStrings);
window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeGuide();
  if (event.key === "Escape") closeCalibration();
  if (event.key === "Escape" && academyMode) exitAcademy();
});
resizeCanvas();
scaleLabel.textContent = scaleModes[activeScaleIndex].label;
updateSensitivityUI();
updateToneUI();
updateRecordingUI();

