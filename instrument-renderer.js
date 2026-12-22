import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

const MODES = ["guitar", "synth", "metal", "piano", "bass", "drums"];

function makeGlass() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: 0xeaf4ff,
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.46,
    transmission: 0.12,
    thickness: 0.4,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.13,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

function createOutline(geometry) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 18),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 }),
  );
}

function addBox(group, size, position, material, outlined = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (outlined) {
    const outline = createOutline(mesh.geometry);
    outline.position.copy(mesh.position);
    outline.rotation.copy(mesh.rotation);
    outline.scale.copy(mesh.scale);
    group.add(outline);
  }
  return mesh;
}

function addCylinder(group, radiusTop, radiusBottom, height, position, rotation, material, radialSegments = 24) {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1, false);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  group.add(mesh);
  const outline = createOutline(geometry);
  outline.position.copy(mesh.position);
  outline.rotation.copy(mesh.rotation);
  group.add(outline);
  return mesh;
}

function addSphere(group, radius, position, material, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  group.add(mesh);
  return mesh;
}

function addShape(group, shape, depth, material) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.04, bevelThickness: 0.035, curveSegments: 16 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = -depth / 2;
  mesh.castShadow = true;
  group.add(mesh);
  const outline = createOutline(geometry);
  outline.position.z = -depth / 2;
  group.add(outline);
  return mesh;
}

function bodyShape(kind) {
  const shape = new THREE.Shape();
  if (kind === "metal") {
    shape.moveTo(-0.3, 0.05);
    shape.lineTo(-0.76, 0.42);
    shape.lineTo(-1.32, -0.92);
    shape.lineTo(-0.72, -0.76);
    shape.lineTo(-0.42, -1.83);
    shape.lineTo(0, -1.36);
    shape.lineTo(0.42, -1.83);
    shape.lineTo(0.72, -0.76);
    shape.lineTo(1.32, -0.92);
    shape.lineTo(0.76, 0.42);
    shape.lineTo(0.3, 0.05);
    shape.closePath();
    return shape;
  }
  const bass = kind === "bass";
  const width = bass ? 1.1 : 1;
  shape.moveTo(-0.4 * width, -1.72);
  shape.bezierCurveTo(-1.14 * width, -1.92, -1.44 * width, -1.32, -1.12 * width, -0.88);
  shape.bezierCurveTo(-1.42 * width, -0.4, -1.08 * width, 0.03, -0.68 * width, -0.13);
  shape.bezierCurveTo(-0.43 * width, -0.23, -0.37 * width, 0.08, -0.18 * width, 0.16);
  shape.lineTo(0.18 * width, 0.16);
  shape.bezierCurveTo(0.37 * width, 0.08, 0.43 * width, -0.23, 0.68 * width, -0.13);
  shape.bezierCurveTo(1.08 * width, 0.03, 1.42 * width, -0.4, 1.12 * width, -0.88);
  shape.bezierCurveTo(1.44 * width, -1.32, 1.14 * width, -1.92, 0.4 * width, -1.72);
  shape.bezierCurveTo(0.16 * width, -1.64, -0.16 * width, -1.64, -0.4 * width, -1.72);
  return shape;
}

function buildElectric(group, kind, glass, bright) {
  const bass = kind === "bass";
  const strings = bass ? 4 : 6;
  const scale = bass ? 1.1 : 1;
  addShape(group, bodyShape(kind), 0.22, glass);
  addBox(group, [0.48 * scale, bass ? 3.7 : 3.25, 0.16], [0, bass ? 1.18 : 1.05, 0.04], glass);
  addBox(group, [0.58 * scale, 0.42, 0.19], [0, bass ? 3.1 : 2.88, 0.05], glass);
  addBox(group, [0.53 * scale, 0.1, 0.025], [0, 2.7, 0.15], bright);
  const stringXs = Array.from({ length: strings }, (_, index) => (index - (strings - 1) / 2) * (bass ? 0.12 : 0.085));
  for (let fret = 1; fret <= 18; fret += 1) {
    const length = bass ? 3.55 : 3.05;
    const y = 2.55 - length * (1 - 2 ** (-fret / 12));
    const fretBar = addBox(group, [0.5 * scale, 0.023, 0.025], [0, y, 0.155], bright, false);
    fretBar.material = bright;
  }
  stringXs.forEach((x, index) => {
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 2.56, 0.18), new THREE.Vector3(x, -1.26, 0.18)]);
    const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geometry, material);
    group.add(line);
    const pegX = index % 2 ? 0.33 : -0.33;
    addCylinder(group, 0.045, 0.045, 0.12, [pegX, 2.96 - Math.floor(index / 2) * 0.17, 0.04], [Math.PI / 2, 0, 0], bright, 12);
  });
  const fretMarkers = stringXs.map((x) => {
    const marker = addSphere(group, 0.1, [x, 0, 0.28], bright, [1.2, 1, 0.44]);
    marker.visible = false;
    return marker;
  });
  addBox(group, [0.66, 0.11, 0.18], [0, -1.28, 0.1], bright);
  addBox(group, [0.72, 0.13, 0.12], [0, -0.64, 0.17], glass);
  addBox(group, [0.64, 0.12, 0.12], [0, -0.2, 0.17], glass);
  [-0.78, 0, 0.78].forEach((x, index) => addCylinder(group, 0.075, 0.075, 0.06, [x * scale, -1.28 + (index === 1 ? -0.2 : 0), 0.19], [Math.PI / 2, 0, 0], bright, 14));
  return { stringXs, topY: 2.56, bottomY: -1.26, stringCount: strings, fretMarkers };
}

function buildSynth(group, glass, bright) {
  addBox(group, [4.5, 0.45, 1.15], [0, -0.15, 0], glass);
  addBox(group, [4.2, 0.14, 0.82], [0, -0.37, 0.18], bright);
  const keys = [];
  const keyCount = 25;
  for (let index = 0; index < keyCount; index += 1) {
    const x = -1.9 + index * 0.158;
    const key = addBox(group, [0.145, 0.16, 0.56], [x, -0.24, 0.82], index % 12 === 1 || index % 12 === 3 || index % 12 === 6 || index % 12 === 8 || index % 12 === 10 ? glass : bright);
    keys.push(key);
  }
  for (let index = 0; index < keyCount; index += 1) {
    if ([1, 3, 6, 8, 10].includes(index % 12)) {
      const x = -1.9 + index * 0.158;
      addBox(group, [0.09, 0.16, 0.34], [x - 0.055, -0.09, 1.16], glass);
    }
  }
  addBox(group, [1.25, 0.3, 0.22], [-1.28, 0.22, 0.48], glass);
  addBox(group, [0.54, 0.28, 0.22], [0.28, 0.22, 0.48], bright);
  addBox(group, [0.42, 0.28, 0.22], [1.07, 0.22, 0.48], glass);
  [-1.7, -1.25, -0.8, -0.2, 0.55, 1.15, 1.72].forEach((x, index) => addCylinder(group, 0.075, 0.075, 0.14, [x, 0.47, 0.42], [Math.PI / 2, 0, 0], index % 2 ? bright : glass, 18));
  return { keys, keyCount, keyStart: -1.9, keyStep: 0.158 };
}

function buildPiano(group, glass, bright) {
  addBox(group, [4.9, 1.55, 0.9], [0, 0.36, -0.08], glass);
  addBox(group, [4.65, 0.24, 0.84], [0, -0.55, 0.02], bright);
  addBox(group, [4.8, 0.14, 0.82], [0, 1.04, 0.2], glass);
  [-1.9, 1.9].forEach((x) => addBox(group, [0.22, 1.18, 0.68], [x, -1.05, -0.02], glass));
  addBox(group, [3.8, 0.18, 0.66], [0, 1.68, -0.28], glass);
  const keyCount = 36;
  const keys = [];
  for (let index = 0; index < keyCount; index += 1) {
    const x = -2.12 + index * 0.121;
    keys.push(addBox(group, [0.112, 0.09, 0.76], [x, -0.52, 0.46], bright));
  }
  for (let index = 0; index < keyCount; index += 1) {
    if ([1, 3, 6, 8, 10].includes(index % 12)) {
      const x = -2.12 + index * 0.121 - 0.052;
      addBox(group, [0.075, 0.16, 0.43], [x, -0.4, 0.9], glass);
    }
  }
  const musicRest = addBox(group, [1.8, 0.06, 0.06], [0, 0.98, 0.63], bright);
  musicRest.rotation.z = -0.03;
  return { keys, keyCount, keyStart: -2.12, keyStep: 0.121 };
}

function buildDrums(group, glass, bright) {
  const pads = [];
  const kick = addCylinder(group, 0.77, 0.77, 0.84, [0, -0.78, 0.5], [Math.PI / 2, 0, 0], glass, 40);
  pads.push({ id: "kick", mesh: kick, position: [0, -0.78, 0.95] });
  const snare = addCylinder(group, 0.48, 0.48, 0.4, [-1.05, 0.15, 0.55], [Math.PI / 2, 0, 0], bright, 32);
  pads.push({ id: "snare", mesh: snare, position: [-1.05, 0.15, 0.78] });
  const tomA = addCylinder(group, 0.43, 0.43, 0.42, [-0.36, 0.7, 0.3], [Math.PI / 2, 0, 0], glass, 32);
  pads.push({ id: "tom", mesh: tomA, position: [-0.36, 0.7, 0.54] });
  const tomB = addCylinder(group, 0.46, 0.46, 0.46, [0.58, 0.62, 0.28], [Math.PI / 2, 0, 0], bright, 32);
  pads.push({ id: "floor", mesh: tomB, position: [0.58, 0.62, 0.54] });
  const cymbal = addCylinder(group, 0.78, 0.2, 0.08, [1.4, 1.28, 0.13], [0, 0, 0], glass, 40);
  pads.push({ id: "cymbal", mesh: cymbal, position: [1.4, 1.28, 0.2] });
  const hiHat = addCylinder(group, 0.52, 0.16, 0.07, [-1.65, 1.05, 0.1], [0, 0, 0], bright, 36);
  pads.push({ id: "hat", mesh: hiHat, position: [-1.65, 1.05, 0.15] });
  [[-1.65, 1.05], [1.4, 1.28]].forEach(([x, y]) => addCylinder(group, 0.028, 0.028, 1.55, [x, y - 0.72, -0.2], [0, 0, 0], bright, 12));
  [-0.6, 0.6].forEach((x) => addBox(group, [0.08, 0.75, 0.08], [x, -1.53, 0], glass));
  addSphere(group, 0.12, [0, -0.78, 1], bright, [1, 1, 0.35]);
  return { pads };
}

function makeTeacherHand(gesture, x, mirror, glass) {
  const hand = new THREE.Group();
  hand.position.set(x, -1.8, 0.65);
  hand.scale.setScalar(0.78);
  const addJoint = (point, radius = 0.062) => addSphere(hand, radius, [point.x, point.y, 0.035], glass, [1, 1, 0.78]);
  const addSegment = (start, end, radius = 0.055) => {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const distance = Math.hypot(dx, dy);
    const segment = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.015, distance - radius * 1.8), 4, 10), glass);
    segment.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, 0.025);
    segment.rotation.z = -Math.atan2(dx, dy);
    hand.add(segment);
    addJoint(start, radius * 0.98);
    addJoint(end, radius * 0.95);
  };
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 20), glass);
  palm.scale.set(0.83, 1.12, 0.44);
  palm.position.y = -0.02;
  hand.add(palm);
  const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.48, 6, 14), glass);
  wrist.position.set(0, -0.57, 0);
  hand.add(wrist);

  const baseXs = [-0.31, -0.105, 0.105, 0.31];
  const fingerSpecs = gesture === "guitar" || gesture === "point" ? ["up", "curl", "curl", "curl"]
    : gesture === "synth" ? ["up", "up", "curl", "curl"]
      : gesture === "metal" ? ["up", "up", "up", "curl"]
        : gesture === "rock" ? ["up", "curl", "curl", "up"]
          : gesture === "bass" || gesture === "thumb" ? ["curl", "curl", "curl", "curl"]
            : gesture === "pinch" ? ["pinch", "curl", "curl", "curl"]
          : ["piano", "piano", "piano", "piano"];
  fingerSpecs.forEach((pose, index) => {
    const x = baseXs[index];
    const spread = (index - 1.5) * 0.035;
    const start = { x, y: 0.26 };
    let points;
    if (gesture === "fist" || pose === "curl") {
      points = [start, { x: x + spread, y: 0.45 }, { x: x * 0.54, y: 0.41 }, { x: x * 0.23, y: 0.27 }];
    } else if (gesture === "fretting") {
      points = [start, { x: x + spread * 0.35, y: 0.48 }, { x: x + spread, y: 0.4 }, { x: x + spread * 1.3, y: 0.25 }];
    } else if (gesture === "pinch" && index === 0) {
      points = [start, { x: x + 0.12, y: 0.45 }, { x: 0.05, y: 0.58 }, { x: 0.13, y: 0.61 }];
    } else {
      const height = index === 1 ? 0.91 : index === 3 ? 0.78 : 0.85;
      points = [start, { x: x + spread * 0.35, y: 0.48 }, { x: x + spread * 0.72, y: 0.69 }, { x: x + spread, y: height }];
    }
    for (let segment = 0; segment < points.length - 1; segment += 1) addSegment(points[segment], points[segment + 1], segment === 0 ? 0.06 : 0.052);
    const nail = addSphere(hand, 0.034, [points[3].x, points[3].y, 0.07], glass, [1.2, 0.7, 0.55]);
    nail.userData.tip = true;
  });

  const thumbSide = mirror ? 1 : -1;
  const thumbStart = { x: thumbSide * 0.35, y: 0.08 };
  const thumbPath = gesture === "bass" || gesture === "thumb"
    ? [thumbStart, { x: thumbSide * 0.5, y: 0.31 }, { x: thumbSide * 0.61, y: 0.62 }, { x: thumbSide * 0.58, y: 0.88 }]
    : gesture === "pinch"
      ? [thumbStart, { x: thumbSide * 0.2, y: 0.15 }, { x: 0.12, y: 0.41 }, { x: 0.14, y: 0.59 }]
      : [thumbStart, { x: thumbSide * 0.52, y: 0.15 }, { x: thumbSide * 0.58, y: 0.28 }, { x: thumbSide * 0.52, y: 0.39 }];
  for (let segment = 0; segment < thumbPath.length - 1; segment += 1) addSegment(thumbPath[segment], thumbPath[segment + 1], 0.068);
  hand.userData.pose = gesture;
  return hand;
}

export async function createInstrumentHologram(canvas, { teaching = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 10.8);
  scene.add(new THREE.HemisphereLight(0xf7fbff, 0x6d8297, 2.3));
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
  keyLight.position.set(-3.5, 5, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xcbdcf4, 2.2);
  rimLight.position.set(4, -2, -3);
  scene.add(rimLight);
  const fillLight = new THREE.PointLight(0xffffff, 14, 13, 2);
  fillLight.position.set(0, 1.5, 4);
  scene.add(fillLight);

  const glass = makeGlass();
  const bright = makeGlass();
  bright.color.setHex(0xffffff);
  bright.emissive.setHex(0xffffff);
  bright.emissiveIntensity = 0.36;
  bright.opacity = 0.7;
  bright.transmission = 0.06;
  bright.roughness = 0.11;
  const models = {};
  const info = {};
  for (const mode of MODES) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    if (["guitar", "metal", "bass"].includes(mode)) info[mode] = buildElectric(group, mode, glass, bright);
    else if (mode === "synth") info[mode] = buildSynth(group, glass, bright);
    else if (mode === "piano") info[mode] = buildPiano(group, glass, bright);
    else info[mode] = buildDrums(group, glass, bright);
    models[mode] = group;
  }
  const guideHands = [makeTeacherHand("piano", -1.0, false, bright), makeTeacherHand("piano", 1.0, true, bright)];
  guideHands.forEach((hand) => {
    hand.visible = false;
    scene.add(hand);
  });
  let currentMode = "guitar";
  let teachingGesture = null;
  let targetPose = null;
  let pressedKeys = new Map();
  let drumPulse = new Map();
  let lastPulseAt = -Infinity;

  function resize() {
    const width = Math.max(1, canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function screenToWorld(point) {
    const visibleHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const visibleWidth = visibleHeight * camera.aspect;
    const rect = canvas.getBoundingClientRect();
    return new THREE.Vector2(((point.x - rect.left) / rect.width - 0.5) * visibleWidth, (0.5 - (point.y - rect.top) / rect.height) * visibleHeight);
  }

  function project(point, model = models[currentMode]) {
    const world = new THREE.Vector3(...point).applyMatrix4(model.matrixWorld).project(camera);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (world.x + 1) * rect.width / 2, y: rect.top + (1 - world.y) * rect.height / 2 };
  }

  function setInstrument(mode) {
    currentMode = MODES.includes(mode) ? mode : "guitar";
    for (const [name, group] of Object.entries(models)) group.visible = name === currentMode;
    pressedKeys.clear();
    drumPulse.clear();
    targetPose = null;
    models[currentMode].position.set(0, currentMode === "drums" ? -0.55 : 0, 0);
    models[currentMode].rotation.set(0, 0, 0);
    models[currentMode].scale.setScalar(currentMode === "guitar" || currentMode === "metal" || currentMode === "bass" ? 0.82 : 0.8);
    info[currentMode]?.fretMarkers?.forEach((marker) => { marker.visible = false; });
  }

  function setPose(pose = {}) {
    if (teaching) return;
    const model = models[currentMode];
    if (["guitar", "metal", "bass"].includes(currentMode) && pose.body && pose.neck) {
      const body = screenToWorld(pose.body);
      const neck = screenToWorld(pose.neck);
      const dx = neck.x - body.x;
      const dy = neck.y - body.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.8 || distance > 7) return;
      const scale = THREE.MathUtils.clamp(distance / 4.0, 0.46, 1.45);
      const angle = Math.atan2(dx, dy);
      const bodyOffset = new THREE.Vector2(0, -1.25 * scale).rotateAround(new THREE.Vector2(), angle);
      targetPose = { x: body.x - bodyOffset.x, y: body.y - bodyOffset.y, angle, scale };
    } else if (pose.center) {
      const center = screenToWorld(pose.center);
      const shoulder = pose.shoulderSpan || Math.min(window.innerWidth, window.innerHeight) * 0.31;
      const widthWorld = shoulder / Math.max(1, canvas.clientWidth) * camera.position.z * 1.1;
      const baseWidth = currentMode === "piano" ? 4.9 : currentMode === "synth" ? 4.5 : currentMode === "drums" ? 4.6 : 2.8;
      const scale = THREE.MathUtils.clamp(widthWorld / baseWidth, 0.47, 1.18);
      targetPose = { x: center.x, y: center.y, angle: 0, scale };
    }
  }

  function getStringSegments() {
    const model = models[currentMode];
    const data = info[currentMode];
    if (!data?.stringXs) return [];
    model.updateMatrixWorld(true);
    return data.stringXs.map((x) => ({
      start: project([x, data.topY, 0.2], model),
      end: project([x, data.bottomY, 0.2], model),
    }));
  }

  function getKeyTargets() {
    const model = models[currentMode];
    const data = info[currentMode];
    if (!data?.keyCount) return [];
    model.updateMatrixWorld(true);
    return Array.from({ length: data.keyCount }, (_, index) => {
      const point = project([data.keyStart + index * data.keyStep, currentMode === "synth" ? -0.16 : -0.5, currentMode === "synth" ? 1.15 : 0.92], model);
      const next = project([data.keyStart + (index + 1) * data.keyStep, currentMode === "synth" ? -0.16 : -0.5, currentMode === "synth" ? 1.15 : 0.92], model);
      return { index, point, radius: Math.max(13, Math.hypot(next.x - point.x, next.y - point.y) * 0.48) };
    });
  }

  function getDrumTargets() {
    const model = models.drums;
    model.updateMatrixWorld(true);
    return info.drums.pads.map((pad) => ({ id: pad.id, point: project(pad.position, model), radius: Math.max(34, canvas.clientWidth * 0.045) }));
  }

  function hitTest(point, targets = getKeyTargets()) {
    let best = null;
    for (const target of targets) {
      const distance = Math.hypot(point.x - target.point.x, point.y - target.point.y);
      if (distance <= target.radius && (!best || distance < best.distance)) best = { ...target, distance };
    }
    return best;
  }

  function playKey(index, velocity = 1, pressed = true) {
    const key = info[currentMode]?.keys?.[index];
    if (!key) return;
    pressedKeys.set(index, { at: performance.now(), velocity, pressed });
    key.position.y = (currentMode === "synth" ? -0.24 : -0.52) - (pressed ? 0.075 : 0);
  }

  function releaseKeys() {
    for (const [index, state] of pressedKeys) {
      if (!state.pressed) continue;
      state.pressed = false;
      const key = info[currentMode]?.keys?.[index];
      if (key) key.position.y = currentMode === "synth" ? -0.24 : -0.52;
    }
  }

  function hitDrum(id, velocity = 1) {
    const target = info.drums.pads.find((pad) => pad.id === id);
    if (!target) return;
    drumPulse.set(id, { at: performance.now(), velocity });
  }

  function pluckString(index, velocity = 1) {
    lastPulseAt = performance.now();
    drumPulse.set(`string-${index}`, { at: lastPulseAt, velocity });
  }

  function setFretting(contacts = []) {
    const data = info[currentMode];
    const model = models[currentMode];
    if (!model || !data?.fretMarkers) return;
    const byString = new Map(contacts.map((contact) => [contact.stringIndex, contact]));
    data.fretMarkers.forEach((marker, index) => {
      const contact = byString.get(index);
      marker.visible = Boolean(contact);
      if (!contact) return;
      marker.position.set(data.stringXs[index], data.topY + (data.bottomY - data.topY) * contact.t, 0.29);
      const pulse = 1 + Math.sin(performance.now() * 0.007 + index) * 0.08;
      marker.scale.set(1.2 * pulse, pulse, 0.44);
    });
    model.userData.fretting = contacts;
  }

  function setLesson(gesture = "piano", mode = "piano") {
    setInstrument(mode);
    teachingGesture = gesture;
    targetPose = null;
    models[currentMode].position.set(0, -0.1, 0);
    models[currentMode].rotation.set(0, 0, currentMode === "guitar" || currentMode === "metal" || currentMode === "bass" ? -0.06 : 0);
    models[currentMode].scale.setScalar(currentMode === "drums" ? 0.65 : 0.72);
    const posePairs = {
      "guitar-play": ["fretting", "strum"],
      "metal-play": ["fretting", "rock"],
      "bass-play": ["fretting", "pinch"],
      "synth-play": ["pinch"],
      "piano-play": ["piano", "piano"],
      "drums-play": ["drum", "drum"],
      lock: ["thumb", "thumb"],
      "air-return": ["open", "open"],
      string: ["pinch", "pinch"],
      create: ["pinch", "pinch"],
      "air-play": ["point"],
      move: ["open", "pinch"],
      trash: ["pinch"],
      clear: ["clap", "clap"],
      complete: ["open", "open"],
    };
    const entryKey = gesture.replace("-entry", "");
    const entryStyles = { guitar: "guitar", synth: "synth", metal: "metal", piano: "piano", bass: "bass", drums: "fist" };
    const poses = posePairs[gesture] || (gesture.endsWith("-entry") ? [entryStyles[entryKey] || "open"] : ["open", "open"]);
    const oneHand = poses.length === 1;
    guideHands.forEach((hand) => {
      scene.remove(hand);
      hand.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
      });
    });
    // Rebuild the hand mesh from the lesson shape so the pose is clear in 3D.
    const first = makeTeacherHand(poses[0], -1.12, false, bright);
    const second = makeTeacherHand(poses[1] || "open", 1.12, true, bright);
    first.position.set(oneHand ? -0.15 : -1.15, -1.95, 0.8);
    second.position.set(1.15, -1.95, 0.8);
    first.userData.homeX = first.position.x;
    second.userData.homeX = second.position.x;
    first.userData.homeY = first.position.y;
    second.userData.homeY = second.position.y;
    first.visible = true;
    second.visible = !oneHand;
    scene.add(first, second);
    guideHands.splice(0, guideHands.length, first, second);
  }

  function render(time) {
    if (targetPose && !teaching) {
      const model = models[currentMode];
      const blend = 0.2;
      model.position.x += (targetPose.x - model.position.x) * blend;
      model.position.y += (targetPose.y - model.position.y) * blend;
      let angleDiff = Math.atan2(Math.sin(targetPose.angle - model.rotation.z), Math.cos(targetPose.angle - model.rotation.z));
      model.rotation.z += angleDiff * blend;
      const scale = model.scale.x + (targetPose.scale - model.scale.x) * blend;
      model.scale.setScalar(scale);
    }
    if (teaching) {
      const cycle = (Math.sin(time * 0.00115) + 1) / 2;
      guideHands.forEach((hand, index) => {
        hand.position.y = hand.userData.homeY + Math.sin(time * 0.0018 + index * 1.8) * 0.025;
        hand.position.x = hand.userData.homeX;
        hand.rotation.z = Math.sin(time * 0.0013 + index) * 0.018;
      });
      const leftHand = guideHands[0];
      const rightHand = guideHands[1];
      if (teachingGesture === "create") {
        const gap = 0.46 + cycle * 1.35;
        leftHand.position.x = -gap;
        rightHand.position.x = gap;
      } else if (teachingGesture === "clear") {
        const clapBeat = Math.max(0, Math.sin(time * 0.0025)) ** 3;
        leftHand.position.x = -1.15 + clapBeat * 0.73;
        rightHand.position.x = 1.15 - clapBeat * 0.73;
        leftHand.rotation.z = 0.18;
        rightHand.rotation.z = -0.18;
      } else if (teachingGesture === "synth-play") {
        leftHand.position.x = -0.15 + Math.sin(time * 0.00145) * 0.52;
        leftHand.rotation.z = Math.sin(time * 0.00145) * 0.12;
      } else if (["guitar-play", "metal-play"].includes(teachingGesture)) {
        rightHand.position.x += Math.sin(time * 0.004) * 0.12;
        rightHand.rotation.z = Math.sin(time * 0.004) * 0.2;
      } else if (teachingGesture === "bass-play") {
        rightHand.position.y += Math.max(0, Math.sin(time * 0.004) * 0.09);
      } else if (teachingGesture === "piano-play") {
        leftHand.position.y += Math.max(0, Math.sin(time * 0.003) * 0.075);
        rightHand.position.y += Math.max(0, Math.sin(time * 0.003 + 1.6) * 0.075);
      } else if (teachingGesture === "drums-play") {
        leftHand.position.y -= Math.max(0, Math.sin(time * 0.004) * 0.12);
        rightHand.position.y -= Math.max(0, Math.sin(time * 0.004 + 1.3) * 0.12);
      }
      const model = models[currentMode];
      model.rotation.y = Math.sin(time * 0.0005) * 0.045;
      model.rotation.x = Math.sin(time * 0.0008 + 1) * 0.022;
    }
    const data = info[currentMode];
    if (data?.keys) {
      for (const [index, state] of pressedKeys) {
        if (state.pressed && time - state.at > 170) {
          state.pressed = false;
          data.keys[index].position.y = currentMode === "synth" ? -0.24 : -0.52;
        }
      }
    }
    if (data?.pads) {
      data.pads.forEach((pad) => {
        const pulse = drumPulse.get(pad.id);
        if (!pulse) return;
        const age = time - pulse.at;
        if (age > 280) {
          pad.mesh.scale.set(1, 1, 1);
          drumPulse.delete(pad.id);
          return;
        }
        const strength = Math.sin(Math.max(0, age / 280) * Math.PI) * pulse.velocity * 0.12;
        pad.mesh.scale.set(1 + strength, 1 + strength, 1 + strength);
      });
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener("resize", resize);
    renderer.dispose();
  }

  setInstrument("guitar");
  resize();
  window.addEventListener("resize", resize);
  return { render, setInstrument, setPose, getStringSegments, getKeyTargets, getDrumTargets, hitTest, playKey, releaseKeys, hitDrum, pluckString, setFretting, setLesson, dispose, getInstrument: () => currentMode };
}
