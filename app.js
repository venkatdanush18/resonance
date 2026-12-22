const video = document.querySelector("#camera");
const canvas = document.querySelector("#string-layer");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#start-button");
const guitarModeButton = document.querySelector("#guitar-mode-button");
const academyModeButton = document.querySelector("#academy-mode-button");
const modeStartButtons = [startButton, guitarModeButton, academyModeButton];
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
const academyTitle = document.querySelector("#academy-title");
const academyEyebrow = document.querySelector("#academy-eyebrow");
const academyCopy = document.querySelector("#academy-copy");
const academyStatus = document.querySelector("#academy-status");
const academyStatusCopy = document.querySelector("#academy-status-copy");
const academyProgress = document.querySelector("#academy-progress");
const academyProgressLabel = document.querySelector("#academy-progress-label");
const academyArt = document.querySelector("#academy-art");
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
const voiceGestureMap = [
  { key: "point", voice: "guitar", label: "ONE FINGER", matches: (hand) => hand.pointSign },
  { key: "peace", voice: "synth", label: "V SIGN", matches: (hand) => hand.peaceSign },
  { key: "rock", voice: "metal", label: "ROCK SIGN", matches: (hand) => hand.rockSign },
  { key: "open", voice: "piano", label: "OPEN PALM", matches: (hand) => hand.openPalm },
  { key: "thumb", voice: "bass", label: "THUMBS UP", matches: (hand) => hand.thumbsUp },
  { key: "fist", voice: "drums", label: "ONE FIST", matches: (hand) => hand.closedFist },
];
const academyVoiceArt = {
  guitar: { title: "Electric guitar", fingers: [0, 1, 0, 0, 0] },
  synth: { title: "Synthesizer", fingers: [0, 1, 1, 0, 0] },
  metal: { title: "Metal guitar", fingers: [0, 1, 0, 0, 1] },
  piano: { title: "Piano", fingers: [1, 1, 1, 1, 1] },
  bass: { title: "Bass", fingers: [1, 0, 0, 0, 0] },
  drums: { title: "Drums", fingers: [0, 0, 0, 0, 0] },
};
const academyLessons = [
  ...voiceGestureMap.map((gesture) => ({
    type: "voice",
    id: gesture.voice,
    category: "INSTRUMENT VOICE",
    title: `Choose ${voiceNames[gesture.voice]}`,
    prompt: `Hold the ${gesture.label.toLowerCase()} steady for a moment. This selects ${voiceNames[gesture.voice].toLowerCase()} as the sound for your air strings.`,
    live: `SHOW ${gesture.label}`,
    voice: gesture.voice,
    gesture,
  })),
  {
    type: "lock", id: "lock", category: "VOICE CONTROL", title: "Lock your instrument",
    prompt: "Hold three fingers up to lock the current sound. Repeat this pose later to unlock it.",
    live: "HOLD THREE FINGERS STEADY", fingers: [0, 1, 1, 1, 0],
  },
  {
    type: "create", id: "create", category: "AIR STRINGS", title: "Create a string",
    prompt: "Start with two pinches close together. Stretch both hands apart, then release. This lesson only practices the gesture; it will not add a playable string.",
    live: "PINCH CLOSE · STRETCH · RELEASE", fingers: [1, 0, 0, 0, 0],
  },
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
  {
    type: "clear", id: "clear", category: "AIR STRINGS", title: "Clear all strings",
    prompt: "Make two fists. Move them far apart, one to each side of the screen, and hold for two seconds.",
    live: "TWO FISTS · FAR LEFT + RIGHT · HOLD", fingers: [0, 0, 0, 0, 0], secondFingers: [0, 0, 0, 0, 0],
  },
  {
    type: "clap", id: "clap", category: "SOUND CONTROL", title: "Clear with two claps",
    prompt: "Make two distinct claps within 0.7 seconds. The microphone listens for the sound; hand distance does not trigger it.",
    live: "TWO CLAPS · WITHIN 0.7 SECONDS", fingers: [1, 1, 1, 1, 1], secondFingers: [1, 1, 1, 1, 1],
  },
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
let guitarHologram;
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
let voiceLocked = false;
let voiceLockGestureStartedAt = 0;
let voiceLockGestureAnchor = null;
let voiceLockGestureFired = false;
let voiceGestureKey = null;
let voiceGestureStartedAt = 0;
let voiceGestureAnchor = null;
let voiceGestureFired = false;
let voicePaintMode = false;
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
  if (musicActive) {
    setSessionLabel("MUSIC MODE", "is-playing");
    showHint(strings.length ? "SWIPE ACROSS A STRING TO PLAY" : "PINCH BOTH HANDS CLOSE · STRETCH FAR · RELEASE", "⌁", 3600);
  } else {
    setSessionLabel("CLAP TO PLAY", "is-ready");
    showHint("CLAP TO STEP INTO MUSIC MODE", "⌁", 0);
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

function academyHandMarkup(fingers, x, y, scale = 1) {
  const extended = fingers || [1, 1, 1, 1, 1];
  const fingerX = [-32, -16, 0, 16, 32];
  const digits = fingerX.map((finger, index) => {
    const length = extended[index] ? 57 : 20;
    const width = index === 0 ? 7 : 6;
    return `<path class="academy-hand-line" d="M ${finger} 13 Q ${finger - 1} 7 ${finger - 1} 0 L ${finger - 1} ${-length + 8} Q ${finger - 1} ${-length} ${finger + 5} ${-length} Q ${finger + 11} ${-length} ${finger + 11} ${-length + 8} L ${finger + 11} 18" stroke-width="${width}"/>`;
  }).join("");
  return `<g class="academy-hand" transform="translate(${x} ${y}) scale(${scale})"><path class="academy-hand-line academy-palm-line" d="M -37 19 L -37 55 Q -37 69 -24 73 L 24 73 Q 38 69 38 55 L 38 20"/><path class="academy-hand-line" d="M -37 43 Q -52 43 -51 34 Q -50 27 -44 29 L -33 40" stroke-width="8"/>${digits}<path class="academy-hand-line academy-wrist-line" d="M -22 71 L -19 91 M 22 71 L 19 91"/></g>`;
}

function academyInstrumentMarkup(kind) {
  if (kind === "guitar" || kind === "bass" || kind === "metal") {
    const metal = kind === "metal";
    const body = metal
      ? "M -47 -15 L -23 -10 L -10 -31 L 1 -15 Q 26 -29 47 -12 L 35 1 L 52 18 L 25 17 L 13 35 L 0 18 L -24 31 L -21 8 L -49 5 L -37 -5 Z"
      : "M -42 -11 C -58 -35 -29 -44 -14 -26 C 0 -45 34 -37 28 -12 C 54 -1 38 35 16 26 C 0 47 -32 39 -28 14 C -49 13 -57 1 -42 -11 Z";
    const count = kind === "bass" ? 4 : 6;
    const stringsMarkup = Array.from({ length: count }, (_, index) => {
      const offset = index * 4 - (count - 1) * 2;
      return `<path d="M ${offset} 4 L ${offset + (metal ? 118 : 128)} -119"/>`;
    }).join("");
    const fretLines = Array.from({ length: 6 }, (_, index) => {
      const y = -104 + index * 12;
      return `<path d="M -15 ${y} L 15 ${y - 8}"/>`;
    }).join("");
    return `<g class="academy-instrument-shape academy-${kind}" transform="translate(0 38) rotate(7)"><path class="academy-object-outline" d="M -10 7 L -18 -110 L -22 -124 L 22 -132 L 25 -116 L 15 5"/><path class="academy-object-outline" d="M -22 -124 L -28 -141 L 25 -151 L 30 -135"/>${fretLines}<path class="academy-object-outline" d="${body}"/><ellipse cx="0" cy="-2" rx="12" ry="16"/><path class="academy-object-detail" d="M -23 2 L 24 0 M -19 13 L 20 12 M -11 -20 L 11 -19"/>${stringsMarkup}</g>`;
  }
  if (kind === "synth" || kind === "piano") {
    const piano = kind === "piano";
    const keys = Array.from({ length: 12 }, (_, index) => `<path d="M ${-73 + index * 12} 38 L ${-73 + index * 12} 88"/>`).join("");
    const blackKeys = Array.from({ length: 7 }, (_, index) => `<path class="academy-black-key" d="M ${-62 + index * 24} 38 L ${-62 + index * 24} 65"/>`).join("");
    return `<g class="academy-instrument-shape academy-${kind}" transform="translate(0 0)"><path class="academy-object-outline" d="M -83 36 Q -83 28 -74 28 L 74 28 Q 83 28 83 36 L 83 91 Q 83 98 74 98 L -74 98 Q -83 98 -83 91 Z"/>${keys}${blackKeys}<path class="academy-object-outline" d="M -72 12 L 72 12 L 72 27 L -72 27 Z"/><path class="academy-object-detail" d="M -60 19 L 22 19 M 41 19 L 59 19"/><circle cx="32" cy="19" r="3"/></g>`;
  }
  return `<g class="academy-instrument-shape academy-drums"><ellipse class="academy-object-outline" cx="0" cy="43" rx="42" ry="36"/><ellipse class="academy-object-outline" cx="0" cy="43" rx="34" ry="29"/><path class="academy-object-outline" d="M -70 17 L -29 17 L -29 45 L -70 45 Z M 26 7 L 63 7 L 63 43 L 26 43 Z M -51 15 L -51 -18 M 44 5 L 44 -25 M -76 -19 Q -48 -31 -20 -19 M 23 -26 Q 44 -37 67 -26 M -37 -55 Q 0 -70 37 -55 L 27 -50 Q 0 -57 -27 -50 Z"/><path class="academy-object-detail" d="M -51 -18 L -70 -34 M 44 -25 L 66 -37 M -57 48 L -61 91 M 48 44 L 53 87 M -25 73 L -32 96 M 25 73 L 32 96"/></g>`;
}

function academyArtMarkup(lesson) {
  const voice = lesson.type === "voice" ? lesson.voice : lesson.type === "lock" ? activeVoice : null;
  let hands = "";
  let props = "";
  if (voice) {
    const fingers = lesson.type === "lock" ? lesson.fingers : academyVoiceArt[voice].fingers;
    hands = academyHandMarkup(fingers, 112, 139, 0.86);
    props = `<g class="academy-instrument" transform="translate(310 127) scale(.68)">${academyInstrumentMarkup(voice)}</g>`;
  } else if (lesson.type === "create") {
    hands = `${academyHandMarkup([1, 0, 0, 0, 0], 104, 143, .7)}${academyHandMarkup([1, 0, 0, 0, 0], 240, 143, .7)}`;
    props = `<path class="academy-string-demo" d="M 113 130 Q 170 118 231 130"/><path class="academy-action-arrow" d="M 143 69 L 83 69 M 83 69 L 94 61 M 83 69 L 94 77 M 201 69 L 261 69 M 261 69 L 250 61 M 261 69 L 250 77"/>`;
  } else if (lesson.type === "move") {
    hands = `${academyHandMarkup(lesson.fingers, 105, 143, .7)}${academyHandMarkup(lesson.secondFingers, 240, 143, .7)}`;
    props = `<path class="academy-string-demo" d="M 89 93 Q 174 82 258 93"/><path class="academy-action-arrow" d="M 128 54 L 229 54 M 229 54 L 218 46 M 229 54 L 218 62"/>`;
  } else if (lesson.type === "trash") {
    hands = academyHandMarkup(lesson.fingers, 116, 143, .78);
    props = `<g class="academy-trash-drawing" transform="translate(291 120)"><path d="M -25 -15 L 25 -15 M -14 -15 L -11 -27 L 11 -27 L 14 -15 M -19 -11 L -15 35 L 15 35 L 19 -11 M -7 -3 L -6 27 M 7 -3 L 6 27"/><path class="academy-action-arrow" d="M -88 -5 L -43 -5 M -43 -5 L -54 -13 M -43 -5 L -54 3"/></g>`;
  } else if (lesson.type === "clear") {
    hands = `${academyHandMarkup(lesson.fingers, 67, 146, .66)}${academyHandMarkup(lesson.secondFingers, 362, 146, .66)}`;
    props = `<path class="academy-action-arrow" d="M 121 66 L 46 66 M 46 66 L 58 58 M 46 66 L 58 74 M 309 66 L 385 66 M 385 66 L 373 58 M 385 66 L 373 74"/>`;
  } else if (lesson.type === "clap") {
    hands = `${academyHandMarkup(lesson.fingers, 153, 151, .7)}${academyHandMarkup(lesson.secondFingers, 250, 151, .7)}`;
    props = `<path class="academy-action-arrow" d="M 185 43 L 203 29 L 221 43 M 191 26 L 203 13 L 215 26"/>`;
  }
  return `<svg viewBox="0 0 430 220" role="img" aria-label="White holographic ${lesson.title.toLowerCase()} gesture illustration"><defs><filter id="academy-glow"><feGaussianBlur stdDeviation="2.4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#academy-glow)">${props}${hands}</g><circle class="academy-art-orbit" cx="215" cy="110" r="100"/><path class="academy-art-scan" d="M 24 194 L 406 194"/></svg>`;
}

function setAcademyStatus(message, passed = false) {
  academyStatusCopy.textContent = message;
  academyStatus.classList.toggle("is-success", passed);
  if (passed) {
    academyLessonPassed = true;
    academyNextButton.disabled = false;
    academyNextButton.textContent = academyLessonIndex === academyLessons.length - 1 ? "FINISH ACADEMY" : "NEXT GESTURE";
    academyArt.classList.remove("is-success");
    requestAnimationFrame(() => academyArt.classList.add("is-success"));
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
  academyArt.innerHTML = academyArtMarkup(lesson);
  academyArt.classList.remove("is-success");
  academyPanel.classList.toggle("is-trash-lesson", lesson.type === "trash");
  setAcademyStatus(lesson.live);
}

function showAcademyComplete() {
  academyLessonPassed = true;
  academyEyebrow.textContent = "GESTURE ACADEMY · COMPLETE";
  academyTitle.textContent = "Ready to play.";
  academyCopy.textContent = "You practiced every instrument pose, string action, voice lock, and clap gesture with the live camera.";
  academyProgressLabel.textContent = `${String(academyLessons.length).padStart(2, "0")} / ${String(academyLessons.length).padStart(2, "0")}`;
  academyProgress.style.width = "100%";
  academyArt.innerHTML = `<svg viewBox="0 0 430 220" role="img" aria-label="Completed gesture training"><circle class="academy-complete-ring" cx="215" cy="110" r="62"/><path class="academy-complete-check" d="M 182 111 L 205 133 L 250 86"/><circle class="academy-art-orbit" cx="215" cy="110" r="100"/></svg>`;
  academyArt.classList.add("is-success");
  academyPanel.classList.remove("is-trash-lesson");
  setAcademyStatus("ALL GESTURES LEARNED", true);
  academyNextButton.disabled = false;
  academyNextButton.textContent = "REPLAY ACADEMY";
}

function startAcademy() {
  academyMode = true;
  academyLessonIndex = 0;
  academyPanel.classList.add("is-open");
  academyPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-academy-mode");
  showAcademyLesson();
  setSessionLabel("GESTURE ACADEMY", "is-ready");
  showHint("FOLLOW THE WHITE HAND GUIDE", "✧", 0);
}

function exitAcademy() {
  academyMode = false;
  musicActive = false;
  activeMode = "air-strings";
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
    button.querySelector("[data-start-label]").textContent = button === startButton ? "OPEN AIR STRINGS" : button === guitarModeButton ? "GUITAR MODE" : "GESTURE ACADEMY";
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

function holdAcademyGesture(hand, now, statusCopy) {
  if (!academyLessonState.holdStartedAt || !academyLessonState.anchor
    || Math.hypot(hand.palm.x - academyLessonState.anchor.x, hand.palm.y - academyLessonState.anchor.y) > 72) {
    academyLessonState.holdStartedAt = now;
    academyLessonState.anchor = { ...hand.palm };
  }
  const elapsed = now - academyLessonState.holdStartedAt;
  if (elapsed >= 720) setAcademyStatus("GESTURE RECOGNIZED · NICE HOLD", true);
  else setAcademyStatus(`${statusCopy} · ${Math.max(1, Math.ceil((720 - elapsed) / 100) / 10).toFixed(1)}S`);
}

function updateAcademyLesson(currentHands, now) {
  const lesson = academyLessons[academyLessonIndex];
  if (!lesson || academyLessonPassed) return;
  if (lesson.type === "voice" || lesson.type === "lock") {
    const candidate = lesson.type === "voice"
      ? currentHands.find((hand) => lesson.gesture.matches(hand))
      : currentHands.find((hand) => hand.threeFingerSign);
    if (candidate) holdAcademyGesture(candidate, now, lesson.live);
    else {
      academyLessonState.holdStartedAt = 0;
      academyLessonState.anchor = null;
      setAcademyStatus(lesson.live);
    }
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
        setAcademyStatus("STRING SHAPE READY · RELEASE BOTH HANDS");
      } else if (academyLessonState.startedNear) setAcademyStatus("GOOD START · KEEP STRETCHING APART");
      else setAcademyStatus("START BOTH PINCHES CLOSE TOGETHER");
      return;
    }
    if (academyLessonState.stretched && currentHands.length >= 2 && currentHands.every((hand) => !hand.pinched)) {
      setAcademyStatus("TWO PINCHES · STRETCH · RELEASE · LEARNED", true);
    } else if (academyLessonState.startedNear) setAcademyStatus("KEEP BOTH PINCHES · STRETCH FAR · RELEASE");
    return;
  }
  if (lesson.type === "move") {
    const openHand = currentHands.find((hand) => hand.openPalm);
    const pinchHand = currentHands.find((hand) => hand.pinched);
    if (openHand && pinchHand && openHand.id !== pinchHand.id) {
      const point = pinchHand.index;
      if (!academyLessonState.moveAnchor) academyLessonState.moveAnchor = { ...point };
      const distance = Math.hypot(point.x - academyLessonState.moveAnchor.x, point.y - academyLessonState.moveAnchor.y);
      if (distance >= 52) setAcademyStatus("OPEN PALM + PINCH MOVE · LEARNED", true);
      else setAcademyStatus("KEEP THE PALM OPEN · MOVE YOUR PINCH");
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
      if (!academyLessonState.selected) setAcademyStatus(`HOLD TO SELECT · ${Math.max(0, (1000 - (now - academyLessonState.pinchStartedAt)) / 1000).toFixed(1)}S`);
      else setAcademyStatus(academyLessonState.enteredBin ? "IN THE BIN · RELEASE TO DROP" : "SELECTED · MOVE INTO THE WHITE BIN");
    } else if (academyLessonState.selected && academyLessonState.enteredBin) {
      trashZone.classList.remove("is-targeted");
      setAcademyStatus("PINCH · DRAG · RELEASE · LEARNED", true);
    }
    else {
      academyLessonState.dropStarted = false;
      trashZone.classList.remove("is-targeted");
      setAcademyStatus(lesson.live);
    }
    return;
  }
  if (lesson.type === "clear") {
    const fists = currentHands.filter((hand) => hand.closedFist).slice(0, 2).sort((a, b) => a.palm.x - b.palm.x);
    const farApart = fists.length === 2 && fists[0].palm.x < window.innerWidth * .23 && fists[1].palm.x > window.innerWidth * .77;
    if (!farApart) {
      academyLessonState.fistsAt = 0;
      setAcademyStatus(lesson.live);
      return;
    }
    if (!academyLessonState.fistsAt) academyLessonState.fistsAt = now;
    const elapsed = now - academyLessonState.fistsAt;
    if (elapsed >= 2000) setAcademyStatus("TWO EDGE FISTS · LEARNED", true);
    else setAcademyStatus(`HOLD TWO EDGE FISTS · ${(Math.max(0, (2000 - elapsed) / 1000)).toFixed(1)}S`);
    return;
  }
}

function handleClapSound(now) {
  if (activeMode !== "air-strings") return;
  const clapWindow = 720;
  if (academyMode) {
    if (academyLessons[academyLessonIndex]?.type !== "clap" || academyLessonPassed) return;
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
  voiceLockStatus.textContent = voiceLocked ? `LOCKED · ${voiceNames[activeVoice]}` : "3 FINGERS · UNLOCKED";
  voiceLockStatus.classList.toggle("is-locked", voiceLocked);
  voiceLockStatus.title = voiceLocked
    ? "Hold three fingers up to unlock the selected instrument"
    : "Hold three fingers up to lock the selected instrument";
}

function setVoice(voice) {
  if (voiceLocked && voice !== activeVoice) {
    showHint(`VOICE LOCKED · THREE FINGERS TO UNLOCK`, "♙", 1400);
    return;
  }
  if (voice === activeVoice) return;
  activeVoice = voice;
  for (const button of voiceButtons) {
    const selected = button.dataset.voice === voice;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  updateVoicePaintUI();
  updateVoiceLockUI();
  const label = voice === "metal" ? "METAL GUITAR" : voice.toUpperCase();
  showHint(voicePaintMode ? `${label} BRUSH · PINCH A SECTION` : `${label} VOICE`, voiceMarks[voice], 1500);
}

function resetVoiceGesture() {
  voiceGestureKey = null;
  voiceGestureStartedAt = 0;
  voiceGestureAnchor = null;
  voiceGestureFired = false;
}

function updateVoiceLockGesture(currentHands, now) {
  if (activeMode !== "air-strings" || !musicActive || draft || drag || currentHands.some((hand) => hand.pinched)) {
    voiceLockGestureStartedAt = 0;
    voiceLockGestureAnchor = null;
    voiceLockGestureFired = false;
    return false;
  }
  const lockHand = currentHands.find((hand) => hand.threeFingerSign);
  if (!lockHand) {
    voiceLockGestureStartedAt = 0;
    voiceLockGestureAnchor = null;
    voiceLockGestureFired = false;
    return false;
  }
  if (!voiceLockGestureAnchor || Math.hypot(lockHand.palm.x - voiceLockGestureAnchor.x, lockHand.palm.y - voiceLockGestureAnchor.y) > 54) {
    voiceLockGestureStartedAt = now;
    voiceLockGestureAnchor = { ...lockHand.palm };
    voiceLockGestureFired = false;
    showHint(voiceLocked ? "HOLD THREE FINGERS · UNLOCK VOICE" : "HOLD THREE FINGERS · LOCK VOICE", "Ⅲ", 0);
    return true;
  }
  if (!voiceLockGestureFired && now - voiceLockGestureStartedAt >= 720) {
    voiceLockGestureFired = true;
    voiceLocked = !voiceLocked;
    updateVoiceLockUI();
    showHint(voiceLocked ? `${voiceNames[activeVoice]} VOICE LOCKED` : "VOICE UNLOCKED", "Ⅲ", 1600);
  }
  return true;
}

function updateVoiceGesture(currentHands, now) {
  const bothFists = currentHands.length >= 2 && currentHands.filter((hand) => hand.closedFist).length >= 2;
  if (activeMode !== "air-strings" || !musicActive || voiceLocked || draft || drag || currentHands.some((hand) => hand.pinched) || bothFists) {
    resetVoiceGesture();
    return;
  }
  let match = null;
  for (const hand of currentHands) {
    match = voiceGestureMap.find((gesture) => gesture.matches(hand));
    if (match) break;
  }
  if (!match) {
    resetVoiceGesture();
    return;
  }
  const matchingHand = currentHands.find((hand) => match.matches(hand));
  if (match.key !== voiceGestureKey || !voiceGestureAnchor
    || Math.hypot(matchingHand.palm.x - voiceGestureAnchor.x, matchingHand.palm.y - voiceGestureAnchor.y) > 54) {
    voiceGestureKey = match.key;
    voiceGestureStartedAt = now;
    voiceGestureAnchor = { ...matchingHand.palm };
    voiceGestureFired = false;
    showHint(`HOLD ${match.label} · ${voiceNames[match.voice]}`, voiceMarks[match.voice], 0);
    return;
  }
  if (voiceGestureFired || now - voiceGestureStartedAt < 720) return;
  voiceGestureFired = true;
  if (activeVoice === match.voice) {
    showHint(`${voiceNames[match.voice]} VOICE READY`, voiceMarks[match.voice], 1400);
  } else {
    setVoice(match.voice);
  }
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
guitarToneButtons.forEach((button) => button.addEventListener("click", () => setGuitarTone(button.dataset.guitarTone)));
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

function playDrumHit(frequency, velocity) {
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

function playNote(frequency, voice = activeVoice, loopReplay = false, velocity = 1) {
  if (!audioContext || !masterGain) return;
  velocity = Math.max(0.42, Math.min(1.35, velocity));
  const selectedGuitarTone = activeMode === "guitar" && voice === "guitar" ? guitarTone : "clean";
  lastInstrumentAt = performance.now();
  if (recording && !loopReplay) recordedNotes.push({ at: lastInstrumentAt - recordStartedAt, frequency, voice, velocity });
  if (voice === "drums") {
    playDrumHit(frequency, velocity);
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

function updateGuitarPaletteGesture(currentHands, now, stringSegments) {
  const showingTwo = currentHands.some((hand) => hand.peaceSign
    && stringSegments.every((segment) => pointSegmentDistance(hand.palm, segment.start, segment.end).distance > 78));
  if (!showingTwo) {
    guitarPaletteHoldAt = null;
    return;
  }
  if (guitarPaletteHoldAt === null) guitarPaletteHoldAt = now;
  if (now - guitarPaletteHoldAt < 720 || now - guitarPaletteLastToggleAt < 1150) return;
  guitarPaletteLastToggleAt = now;
  guitarPaletteHoldAt = now;
  const nextPalette = guitarHologram?.getPalette() === "blue" ? "white" : "blue";
  guitarHologram?.setPalette(nextPalette);
  guitarPaletteCopy.textContent = `${nextPalette === "blue" ? "ICE BLUE" : "PEARL WHITE"} · SHOW ✌ TO SWITCH`;
  showHint(`${nextPalette === "blue" ? "ICE BLUE" : "PEARL WHITE"} HOLOGRAM`, "✦", 1300);
}

function tryGuitarBodyTap(hand, now) {
  if (!hand?.tipDepths || !hand.previousTipDepths || !hand.fingertips || !hand.previousFingertips) return;
  if (now - guitarBodyTapLastAt < 360) return;
  const bodyOutline = guitarHologram.getBodyOutline();
  const currentTips = hand.fingertips.slice(0, 2);
  const previousTips = hand.previousFingertips.slice(0, 2);
  if (currentTips.length < 2 || previousTips.length < 2) return;
  const bothInside = currentTips.every((point) => pointInPolygon(point, bodyOutline));
  if (!bothInside) return;
  const fingertipGap = Math.hypot(currentTips[0].x - currentTips[1].x, currentTips[0].y - currentTips[1].y);
  if (fingertipGap > hand.palmSpan * 0.68) return;
  const depthApproach = hand.tipDepths.every((depth, index) => hand.previousTipDepths[index] - depth > 0.013);
  const elapsed = Math.max(16, now - (hand.previousIndexAt || now));
  const entrySpeed = currentTips.reduce((sum, point, index) => sum + Math.hypot(point.x - previousTips[index].x, point.y - previousTips[index].y), 0) * 500 / elapsed;
  const wasBothInside = previousTips.every((point) => pointInPolygon(point, bodyOutline));
  const quickDoubleFingerEntry = !wasBothInside && entrySpeed > 185;
  if (!depthApproach && !quickDoubleFingerEntry) return;
  const velocity = Math.max(0.48, Math.min(1.3, 0.56 + entrySpeed / 1050));
  guitarBodyTapLastAt = now;
  playWoodTap(velocity);
  guitarHologram.triggerBodyTap();
  guitarNoteCopy.textContent = "WOOD BODY · TAP";
}

function updateGuitarModeGestures(currentHands, now) {
  if (!guitarHologram) return;
  const fretHand = currentHands.find((hand) => hand.id === "left");
  const strumHand = currentHands.find((hand) => hand.id === "right");
  const handGap = fretHand?.palm && strumHand?.palm
    ? Math.hypot(fretHand.palm.x - strumHand.palm.x, fretHand.palm.y - strumHand.palm.y)
    : 0;
  const torsoVisible = Boolean(bodyPose && now - bodyPoseSeenAt < 340 && bodyPose.confidence > 0.34);
  guitarPoseReady = Boolean(fretHand && strumHand && torsoVisible && handGap > 112);
  if (!guitarPoseReady) {
    guitarPaletteHoldAt = null;
    guitarFrets = Array(6).fill(0);
    guitarFretCandidates = Array(6).fill(0);
    guitarFretCandidateAt = Array(6).fill(-Infinity);
    guitarFretCandidateContacts = Array(6).fill(null);
    guitarFretContacts = Array(6).fill(null);
    guitarHologram.setFretting([]);
    guitarFretCopy.textContent = torsoVisible
      ? "HOLD LEFT HAND AT NECK · RIGHT BY BODY"
      : "KEEP SHOULDERS + TORSO IN CAMERA";
    if (guitarNoteCopy.textContent === "WOOD BODY · TAP") guitarNoteCopy.textContent = "GUITAR READY";
    return;
  }

  const mixPoint = (point, target, amount) => ({
    x: point.x * (1 - amount) + target.x * amount,
    y: point.y * (1 - amount) + target.y * amount,
  });
  const neckAnchor = mixPoint(fretHand.palm, bodyPose.neckRest, 0.08);
  const bodyAnchor = mixPoint(strumHand.palm, bodyPose.bodyRest, 0.12);
  guitarHologram.setPose({
    neck: neckAnchor,
    body: bodyAnchor,
    torso: { leftShoulder: bodyPose.leftShoulder, rightShoulder: bodyPose.rightShoulder },
  });
  const stringSegments = guitarHologram.getStringSegments();
  updateGuitarPaletteGesture(currentHands, now, stringSegments);
  const rawFrets = Array(6).fill(0);
  const rawContacts = Array(6).fill(null);
  const possibleContacts = [];
  const fretTouchRadius = Math.max(13, Math.min(29, fretHand.palmSpan * 0.34));
  for (const [fingerIndex, finger] of (fretHand.fingertips || []).entries()) {
    stringSegments.forEach((segment, stringIndex) => {
      const hit = pointSegmentDistance(finger, segment.start, segment.end);
      if (hit.t <= 0.67 && hit.distance <= fretTouchRadius) {
        possibleContacts.push({ ...hit, fingerIndex, stringIndex, fret: fretForPosition(hit.t) });
      }
    });
  }
  const usedFingers = new Set();
  const usedStrings = new Set();
  possibleContacts.sort((a, b) => a.distance - b.distance).forEach((contact) => {
    if (usedFingers.has(contact.fingerIndex) || usedStrings.has(contact.stringIndex)) return;
    usedFingers.add(contact.fingerIndex);
    usedStrings.add(contact.stringIndex);
    rawFrets[contact.stringIndex] = contact.fret;
    rawContacts[contact.stringIndex] = contact;
  });

  for (let stringIndex = 0; stringIndex < guitarFrets.length; stringIndex += 1) {
    if (rawFrets[stringIndex] !== guitarFretCandidates[stringIndex]) {
      guitarFretCandidates[stringIndex] = rawFrets[stringIndex];
      guitarFretCandidateAt[stringIndex] = now;
      guitarFretCandidateContacts[stringIndex] = rawContacts[stringIndex];
    } else if (rawContacts[stringIndex]) {
      guitarFretCandidateContacts[stringIndex] = rawContacts[stringIndex];
    }
    const settleTime = guitarFretCandidates[stringIndex] === 0 ? 135 : 85;
    if (now - guitarFretCandidateAt[stringIndex] < settleTime || guitarFrets[stringIndex] === guitarFretCandidates[stringIndex]) continue;
    const previousFret = guitarFrets[stringIndex];
    const nextFret = guitarFretCandidates[stringIndex];
    guitarFrets[stringIndex] = nextFret;
    guitarFretContacts[stringIndex] = guitarFretCandidateContacts[stringIndex];
    if (now - guitarStringLastPluckedAt[stringIndex] < 820) {
      const frequency = guitarTuning[stringIndex] * 2 ** (nextFret / 12);
      const technique = nextFret > previousFret ? "HAMMER-ON" : "PULL-OFF";
      playNote(frequency, "guitar", false, 0.62);
      guitarHologram.pluckString(stringIndex, 0.68);
      guitarStringLastPlayedAt[stringIndex] = now;
      guitarStringLastPluckedAt[stringIndex] = now;
      guitarLastNote = `${guitarStringNames[stringIndex]} · ${guitarNoteName(frequency)} · ${technique}`;
      guitarNoteCopy.textContent = guitarLastNote;
    }
  }
  guitarHologram.setFretting(guitarFretContacts.filter(Boolean));
  const frets = guitarFrets;
  guitarFretCopy.textContent = frets.some((fret) => fret > 0)
    ? `FRETTED · ${frets.map((fret, index) => fret > 0 ? `${guitarStringNames[index]} ${fret}` : "").filter(Boolean).join(" · ")} · STRUM TO PLAY`
    : "LEFT HAND FRETS · RIGHT STRUMS · TAP WOOD";
  tryGuitarBodyTap(strumHand, now);

  const strums = [];
  const hand = strumHand;
  if (!hand.pinched && hand.previousIndex) {
    const distanceMoved = Math.hypot(hand.index.x - hand.previousIndex.x, hand.index.y - hand.previousIndex.y);
    if (distanceMoved >= 3) {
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
  }

  strums.sort((a, b) => a.movementT - b.movementT);
  strums.forEach(({ stringIndex, velocity }, order) => {
    const frequency = guitarTuning[stringIndex] * 2 ** (frets[stringIndex] / 12);
    window.setTimeout(() => {
      playNote(frequency, "guitar", false, velocity);
      guitarHologram.pluckString(stringIndex, velocity);
    }, order * 13);
    guitarStringLastPluckedAt[stringIndex] = now;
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

  const twoClosedHands = currentHands.length >= 2 && currentHands[0].closedFist && currentHands[1].closedFist;
  const handsByScreenX = currentHands.slice(0, 2).sort((a, b) => a.palm.x - b.palm.x);
  const twoOuterFists = twoClosedHands
    && handsByScreenX[0].palm.x < window.innerWidth * 0.23
    && handsByScreenX[1].palm.x > window.innerWidth * 0.77;
  if (twoOuterFists) {
    fistEdgeHintShown = false;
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
  if (twoClosedHands) {
    if (!fistEdgeHintShown) {
      showHint("MOVE ONE FIST TO EACH FAR SIDE TO CLEAR", "↔", 1900);
      fistEdgeHintShown = true;
    }
  } else {
    fistEdgeHintShown = false;
  }
  if (updateVoiceLockGesture(currentHands, now)) resetVoiceGesture();
  else updateVoiceGesture(currentHands, now);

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
  if (guitarHologram) guitarHologram.render(now);
  for (const string of strings) drawString(string, now);
  if (draft) drawString(draft, now, true);
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && landmarker) {
    const result = landmarker.detectForVideo(video, now);
    if (activeMode === "guitar" && poseLandmarker && now - lastPoseDetectionAt >= 66) {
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
    drawHandOcclusion(result.landmarks || [], now);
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
      const tipDepths = [landmarks[8].z, landmarks[12].z];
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
        threeFingerSign: isThreeFingerSign(landmarks),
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
  if (activeMode === "guitar") {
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

async function initializeGuitarMode() {
  const module = await import("./guitar-renderer.js");
  guitarHologram = await module.createGuitarHologram(guitarCanvas);
  guitarCanvas.classList.add("is-visible");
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
  modeStartButtons.forEach((button) => {
    button.disabled = true;
    button.querySelector("[data-start-label]").textContent = button === sourceButton
      ? "OPENING CAMERA…"
      : button === guitarModeButton ? "GUITAR MODE" : button === academyModeButton ? "GESTURE ACADEMY" : "OPEN AIR STRINGS";
  });
  permissionError.textContent = "";
  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({
      audio: mode !== "guitar" ? { echoCancellation: true, noiseSuppression: false, autoGainControl: true } : false,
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
    if (mode !== "guitar") startClapDetection(microphoneStream);
    video.classList.add("is-live");
    launchScreen.classList.add("is-dismissed");
    document.body.classList.toggle("is-guitar-mode", mode === "guitar");
    document.body.classList.toggle("is-academy-mode", enteringAcademy);
    guitarCanvas.classList.toggle("is-visible", mode === "guitar" && Boolean(guitarHologram));
    guitarHud.classList.toggle("is-visible", mode === "guitar");
    controlDeck.classList.toggle("is-guitar-mode", mode === "guitar");
    controlDeck.classList.toggle("is-visible", !enteringAcademy);
    musicActive = mode === "guitar" || enteringAcademy;
    centerMessage.classList.toggle("is-visible", mode === "air-strings" && strings.length === 0);
    if (mode === "guitar") {
      guitarFrets = Array(6).fill(0);
      guitarStringLastPlayedAt = Array(6).fill(0);
      guitarStringLastPluckedAt = Array(6).fill(-Infinity);
      guitarFretCandidates = Array(6).fill(0);
      guitarFretCandidateAt = Array(6).fill(-Infinity);
      guitarFretCandidateContacts = Array(6).fill(null);
      guitarFretContacts = Array(6).fill(null);
      guitarLastNote = "OPEN STRINGS";
      guitarPoseReady = false;
      guitarPaletteHoldAt = null;
      guitarBodyTapLastAt = -Infinity;
      guitarHologram?.setPalette("blue");
      guitarPaletteCopy.textContent = "ICE BLUE · SHOW ✌ TO SWITCH";
      setGuitarTone("clean");
      updateGuitarHud();
      micCopy.textContent = "TORSO + HANDS TRACKING · LEFT FRET / RIGHT STRUM";
    } else if (enteringAcademy) {
      micCopy.textContent = "LIVE CAMERA + MIC · FOLLOW WHITE HAND GUIDE";
      startAcademy();
    } else {
      micCopy.textContent = "MIC LISTENING FOR A CLAP";
    }
    if (!enteringAcademy) setSessionLabel("LOADING HAND TRACKING");
    if (!enteringAcademy) showHint(mode === "guitar" ? "KEEP TORSO IN VIEW · LEFT HAND NECK · RIGHT BODY" : "CLAP TO STEP INTO MUSIC MODE", mode === "guitar" ? "ϟ" : "⌁", 0);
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
      setSessionLabel(enteringAcademy ? "GESTURE ACADEMY · LIVE" : mode === "guitar" ? "GUITAR MODE" : "CLAP TO PLAY", mode === "guitar" ? "is-playing" : "is-ready");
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
      showHint(mode === "guitar" ? "BODY + HAND TRACKING COULD NOT LOAD · CHECK YOUR CONNECTION" : "HAND TRACKING COULD NOT LOAD · CHECK YOUR CONNECTION", "!", 0);
    }
  } catch (error) {
    academyMode = false;
    document.body.classList.remove("is-academy-mode");
    console.error("Could not start the camera and microphone", error);
    const permissionDenied = error.name === "NotAllowedError" || error.name === "SecurityError";
    permissionError.textContent = permissionDenied
      ? mode === "guitar" ? "Camera access is needed. Allow it in Chrome, then try again." : "Camera and microphone access are needed. Allow them in Chrome, then try again."
      : "Could not open the camera. Check that it is connected and not being used by another app.";
    modeStartButtons.forEach((button) => {
      button.disabled = false;
      button.querySelector("[data-start-label]").textContent = button === sourceButton
        ? "TRY AGAIN"
        : button === guitarModeButton ? "GUITAR MODE" : button === academyModeButton ? "GESTURE ACADEMY" : "OPEN AIR STRINGS";
    });
  }
}

startButton.addEventListener("click", () => startStage("air-strings", startButton));
guitarModeButton.addEventListener("click", () => startStage("guitar", guitarModeButton));
academyModeButton.addEventListener("click", () => startStage("academy", academyModeButton));
academyNextButton.addEventListener("click", advanceAcademy);
document.querySelector("#academy-home-button").addEventListener("click", exitAcademy);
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
updateVoicePaintUI();

