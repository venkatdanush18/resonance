import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

const cyan = 0x70eaff;
const paleCyan = 0xb9f7ff;
const blue = 0x42a9ff;
const white = 0xe8f8ff;

function addLine(group, points, material, loop = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = loop ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
  group.add(line);
  return line;
}

function addBox(group, width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function buildGuitar(group) {
  const glass = new THREE.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.105, side: THREE.DoubleSide, depthWrite: false });
  const glassBright = new THREE.MeshBasicMaterial({ color: paleCyan, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const wire = new THREE.LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.78 });
  const fineWire = new THREE.LineBasicMaterial({ color: paleCyan, transparent: true, opacity: 0.56 });
  const stringMaterial = new THREE.LineBasicMaterial({ color: white, transparent: true, opacity: 0.96 });
  const shell = new THREE.MeshStandardMaterial({ color: 0x0d3c77, emissive: 0x062c62, emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.38, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const fretboard = new THREE.MeshStandardMaterial({ color: 0x092c58, emissive: 0x0a4382, emissiveIntensity: 0.58, roughness: 0.24, metalness: 0.42, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const scanMaterials = [blue, cyan, white].map((color, index) => new THREE.LineBasicMaterial({ color, transparent: true, opacity: index === 2 ? 0.38 : 0.48 }));

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.68, -1.76);
  bodyShape.bezierCurveTo(-1.25, -1.96, -1.58, -1.45, -1.22, -0.98);
  bodyShape.bezierCurveTo(-1.49, -0.56, -1.21, -0.08, -0.77, -0.24);
  bodyShape.bezierCurveTo(-0.54, -0.32, -0.49, 0.05, -0.28, 0.14);
  bodyShape.lineTo(0.28, 0.14);
  bodyShape.bezierCurveTo(0.49, 0.05, 0.54, -0.32, 0.77, -0.24);
  bodyShape.bezierCurveTo(1.21, -0.08, 1.49, -0.56, 1.22, -0.98);
  bodyShape.bezierCurveTo(1.58, -1.45, 1.25, -1.96, 0.68, -1.76);
  bodyShape.bezierCurveTo(0.24, -1.63, -0.24, -1.63, -0.68, -1.76);
  const bodyGeometry = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.16, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.045, bevelThickness: 0.05, curveSegments: 16 });
  const body = new THREE.Mesh(bodyGeometry, shell);
  body.position.z = -0.08;
  group.add(body);
  addLine(group, bodyShape.getPoints(72).map((point) => new THREE.Vector3(point.x, point.y, 0.17)), wire, true);

  const grainRows = [
    { y: -1.55, half: 0.76, phase: 0.05 }, { y: -1.39, half: 1.02, phase: 0.12 },
    { y: -1.22, half: 1.16, phase: 0.2 }, { y: -1.05, half: 1.19, phase: 0.31 },
    { y: -0.88, half: 1.13, phase: 0.16 }, { y: -0.7, half: 1.0, phase: 0.34 },
    { y: -0.52, half: 0.77, phase: 0.22 }, { y: -0.35, half: 0.54, phase: 0.42 },
  ];
  grainRows.forEach(({ y, half, phase }, row) => {
    const points = Array.from({ length: 15 }, (_, index) => {
      const u = index / 14;
      const x = (u * 2 - 1) * half;
      const curve = Math.sin(u * Math.PI * 2 + phase + row * 0.22) * 0.018;
      return new THREE.Vector3(x, y + curve, 0.185);
    });
    addLine(group, points, scanMaterials[row % scanMaterials.length]);
  });

  const neck = addBox(group, 0.58, 3.08, 0.15, 0, 1.10, 0.12, fretboard);
  neck.rotation.z = -0.012;
  addLine(group, [new THREE.Vector3(-0.3, -0.44, 0.2), new THREE.Vector3(-0.3, 2.64, 0.2)], wire);
  addLine(group, [new THREE.Vector3(0.3, -0.44, 0.2), new THREE.Vector3(0.3, 2.64, 0.2)], wire);

  const headShape = new THREE.Shape();
  headShape.moveTo(-0.29, 2.57);
  headShape.lineTo(-0.37, 3.11);
  headShape.quadraticCurveTo(-0.39, 3.31, -0.22, 3.37);
  headShape.lineTo(0.25, 3.37);
  headShape.quadraticCurveTo(0.41, 3.29, 0.34, 3.1);
  headShape.lineTo(0.29, 2.57);
  const headGeometry = new THREE.ExtrudeGeometry(headShape, { depth: 0.13, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.025, curveSegments: 10 });
  const head = new THREE.Mesh(headGeometry, fretboard);
  head.position.z = 0.04;
  group.add(head);
  addLine(group, headShape.getPoints(32).map((point) => new THREE.Vector3(point.x, point.y, 0.19)), wire, true);

  const nutY = 2.59;
  const bridgeY = -1.25;
  const stringXs = Array.from({ length: 6 }, (_, index) => -0.225 + index * 0.09);
  const stringLines = [];
  for (const [index, x] of stringXs.entries()) {
    const geometry = new THREE.BufferGeometry();
    const sampleCount = 17;
    const positions = new Float32Array(sampleCount * 3);
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const t = sample / (sampleCount - 1);
      positions[sample * 3] = x;
      positions[sample * 3 + 1] = nutY + 0.09 + (bridgeY - nutY - 0.09) * t;
      positions[sample * 3 + 2] = 0.245;
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    const material = stringMaterial.clone();
    const line = new THREE.Line(geometry, material);
    group.add(line);
    stringLines.push({ x, material, geometry, pulseAt: -Infinity, velocity: 0 });
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), glassBright);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(index % 2 ? 0.46 : -0.46, 2.92 - Math.floor(index / 2) * 0.18, 0.11);
    group.add(peg);
    const pegRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 6, 14), wire);
    pegRing.position.copy(peg.position);
    group.add(pegRing);
  }

  const scaleLength = nutY - bridgeY;
  const markerMaterials = [];
  for (let fret = 1; fret <= 17; fret += 1) {
    const y = nutY - scaleLength * (1 - 2 ** (-fret / 12));
    addLine(group, [new THREE.Vector3(-0.3, y, 0.218), new THREE.Vector3(0.3, y, 0.218)], fineWire);
    if ([3, 5, 7, 9, 12, 15, 17].includes(fret)) {
      const markerX = fret === 12 ? -0.1 : 0;
      const markerMaterial = new THREE.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.42, depthWrite: false });
      markerMaterials.push(markerMaterial);
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), markerMaterial);
      marker.position.set(markerX, y - 0.09, 0.225);
      group.add(marker);
    }
  }

  const chrome = new THREE.MeshStandardMaterial({ color: 0xbce9ff, emissive: 0x387db8, emissiveIntensity: 0.24, metalness: 0.78, roughness: 0.2 });
  const pickup = new THREE.MeshStandardMaterial({ color: 0x092b57, emissive: 0x0b4b8d, emissiveIntensity: 0.48, metalness: 0.66, roughness: 0.22 });
  addBox(group, 0.64, 0.095, 0.14, 0, -1.25, 0.18, chrome);
  addBox(group, 0.76, 0.14, 0.11, 0, -0.46, 0.21, pickup);
  addBox(group, 0.66, 0.19, 0.12, 0, -0.8, 0.2, pickup);
  addBox(group, 0.66, 0.19, 0.12, 0, -0.12, 0.2, pickup);
  for (const y of [-0.46, -0.8, -0.12]) {
    for (const x of stringXs) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 10), chrome);
      pole.position.set(x, y, 0.277);
      group.add(pole);
    }
  }
  addBox(group, 0.38, 0.04, 0.065, 0, 0.04, 0.235, chrome);

  for (const [x, y] of [[0.78, -1.22], [0.94, -1.42], [0.71, -1.52]]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 18), glassBright);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, y, 0.2);
    group.add(knob);
    const knobRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.008, 6, 18), wire);
    knobRing.position.copy(knob.position);
    group.add(knobRing);
  }

  for (const [x, y] of [[-0.92, -1.55], [0.92, -1.55], [0, 0.04]]) {
    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 14), chrome);
    button.rotation.x = Math.PI / 2;
    button.position.set(x, y, 0.16);
    group.add(button);
  }

  const innerBody = new THREE.Shape();
  innerBody.moveTo(-0.89, -1.5);
  innerBody.bezierCurveTo(-1.19, -1.32, -1.02, -0.69, -0.7, -0.55);
  innerBody.bezierCurveTo(-0.36, -0.42, 0.36, -0.42, 0.7, -0.55);
  innerBody.bezierCurveTo(1.02, -0.69, 1.19, -1.32, 0.89, -1.5);
  addLine(group, innerBody.getPoints(52).map((point) => new THREE.Vector3(point.x, point.y, 0.16)), fineWire, true);

  return {
    stringXs, nutY, bridgeY, scaleLength, bodyOutline: bodyShape.getPoints(72), stringLines,
    paletteMaterials: { wire, fineWire, glass, glassBright, markers: markerMaterials },
  };
}

function createPointCloud(group, pixelRatio) {
  group.updateMatrixWorld(true);
  const groupInverse = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const triangles = [];
  let totalArea = 0;
  group.traverse((object) => {
    if (!object.isMesh) return;
    object.updateMatrixWorld(true);
    const position = object.geometry.getAttribute("position");
    if (!position) return;
    const relativeMatrix = new THREE.Matrix4().multiplyMatrices(groupInverse, object.matrixWorld);
    const index = object.geometry.index;
    const count = index ? index.count : position.count;
    for (let vertex = 0; vertex + 2 < count; vertex += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(vertex) : vertex).applyMatrix4(relativeMatrix);
      const b = new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(vertex + 1) : vertex + 1).applyMatrix4(relativeMatrix);
      const c = new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(vertex + 2) : vertex + 2).applyMatrix4(relativeMatrix);
      const area = b.clone().sub(a).cross(c.clone().sub(a)).length() * 0.5;
      if (area < 0.000001) continue;
      totalArea += area;
      triangles.push({ a, b, c, area, cumulative: totalArea });
    }
  });

  const pointCount = 42000;
  const positions = new Float32Array(pointCount * 3);
  const seeds = new Float32Array(pointCount);
  for (let point = 0; point < pointCount; point += 1) {
    const targetArea = Math.random() * totalArea;
    let low = 0;
    let high = triangles.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (triangles[middle].cumulative < targetArea) low = middle + 1;
      else high = middle;
    }
    const triangle = triangles[low];
    const root = Math.sqrt(Math.random());
    const second = Math.random();
    const weights = [1 - root, root * (1 - second), root * second];
    const offset = point * 3;
    positions[offset] = triangle.a.x * weights[0] + triangle.b.x * weights[1] + triangle.c.x * weights[2];
    positions[offset + 1] = triangle.a.y * weights[0] + triangle.b.y * weights[1] + triangle.c.y * weights[2];
    positions[offset + 2] = triangle.a.z * weights[0] + triangle.b.z * weights[1] + triangle.c.z * weights[2];
    seeds[point] = Math.random();
  }
  const cloudGeometry = new THREE.BufferGeometry();
  cloudGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  cloudGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  const cloudMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColorA: { value: new THREE.Color(blue) },
      uColorB: { value: new THREE.Color(white) },
      uOpacity: { value: 0.94 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aSeed;
      varying float vSeed;
      void main() {
        vSeed = aSeed;
        vec3 shimmerPosition = position;
        shimmerPosition += vec3(
          sin(uTime * 1.3 + aSeed * 47.0),
          cos(uTime * 1.1 + aSeed * 71.0),
          sin(uTime * 1.7 + aSeed * 29.0)
        ) * 0.006;
        vec4 viewPosition = modelViewMatrix * vec4(shimmerPosition, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = (1.35 + fract(aSeed * 43.71) * 1.65) * uPixelRatio * (10.4 / max(5.0, -viewPosition.z));
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uTime;
      varying float vSeed;
      void main() {
        vec2 centered = gl_PointCoord - vec2(0.5);
        float radius = length(centered) * 2.0;
        if (radius > 1.0) discard;
        float glint = 0.68 + 0.32 * sin(uTime * 3.6 + vSeed * 83.0);
        float colorChoice = step(0.66, fract(vSeed * 31.7));
        vec3 color = mix(uColorA, uColorB, colorChoice);
        float edge = 1.0 - smoothstep(0.2, 1.0, radius);
        gl_FragColor = vec4(color, uOpacity * edge * glint);
      }
    `,
  });
  const points = new THREE.Points(cloudGeometry, cloudMaterial);
  points.frustumCulled = false;
  group.add(points);
  return { points, material: cloudMaterial };
}

export async function createGuitarHologram(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10.4);
  scene.add(new THREE.AmbientLight(0x9bdfff, 1.15));
  const keyLight = new THREE.DirectionalLight(0xeaf7ff, 2.1);
  keyLight.position.set(-3, 4, 7);
  scene.add(keyLight);
  const blueLight = new THREE.PointLight(blue, 28, 10, 2);
  blueLight.position.set(-3, 0.2, 2.7);
  scene.add(blueLight);
  const guitar = new THREE.Group();
  guitar.visible = false;
  scene.add(guitar);
  const haloOuterMaterial = new THREE.MeshBasicMaterial({ color: blue, transparent: true, opacity: 0.22, depthWrite: false });
  const haloInnerMaterial = new THREE.LineDashedMaterial({ color: white, transparent: true, opacity: 0.28, dashSize: 0.065, gapSize: 0.105, depthWrite: false });
  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(3.92, 0.008, 3, 160), haloOuterMaterial);
  haloOuter.position.set(0, 0.9, -0.52);
  guitar.add(haloOuter);
  const haloPoints = Array.from({ length: 150 }, (_, index) => {
    const angle = (index / 149) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * 3.58, 0.9 + Math.sin(angle) * 3.58, -0.48);
  });
  const haloInner = new THREE.Line(new THREE.BufferGeometry().setFromPoints(haloPoints), haloInnerMaterial);
  haloInner.computeLineDistances();
  guitar.add(haloInner);
  const model = new THREE.Group();
  model.scale.set(0.72, 1.2, 1);
  guitar.add(model);
  const geometry = buildGuitar(model);
  const pointCloud = createPointCloud(model, renderer.getPixelRatio());
  const fretMarkerMaterial = new THREE.MeshBasicMaterial({ color: paleCyan, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const fretMarkers = Array.from({ length: 6 }, (_, index) => {
    const marker = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 7, 24), fretMarkerMaterial);
    const point = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), fretMarkerMaterial);
    marker.add(ring, point);
    marker.position.set(geometry.stringXs[index], geometry.nutY, 0.34);
    marker.visible = false;
    model.add(marker);
    return marker;
  });
  const tapRippleMaterial = new THREE.MeshBasicMaterial({ color: blue, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const tapRipple = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 7, 42), tapRippleMaterial);
  tapRipple.position.set(0.02, -0.83, 0.34);
  tapRipple.visible = false;
  model.add(tapRipple);
  let palette = "blue";
  let targetPose = null;
  let currentPose = null;
  let lastPoseAt = -Infinity;
  let bodyTapAt = -Infinity;

  function applyPalette(nextPalette) {
    palette = nextPalette === "white" ? "white" : "blue";
    const primary = palette === "blue" ? blue : white;
    const secondary = palette === "blue" ? white : blue;
    geometry.paletteMaterials.wire.color.setHex(primary);
    geometry.paletteMaterials.fineWire.color.setHex(secondary);
    geometry.paletteMaterials.glass.color.setHex(primary);
    geometry.paletteMaterials.glassBright.color.setHex(secondary);
    geometry.paletteMaterials.markers.forEach((material) => material.color.setHex(secondary));
    geometry.stringLines.forEach((line) => line.material.color.setHex(secondary));
    fretMarkerMaterial.color.setHex(secondary);
    pointCloud.material.uniforms.uColorA.value.setHex(primary);
    pointCloud.material.uniforms.uColorB.value.setHex(secondary);
    haloOuterMaterial.color.setHex(primary);
    haloInnerMaterial.color.setHex(secondary);
    blueLight.color.setHex(primary);
    tapRippleMaterial.color.setHex(primary);
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function project(x, y, z = 0.25) {
    const point = new THREE.Vector3(x, y, z);
    model.localToWorld(point);
    point.project(camera);
    return { x: (point.x + 1) * window.innerWidth / 2, y: (1 - point.y) * window.innerHeight / 2 };
  }

  function getStringSegments() {
    guitar.updateMatrixWorld(true);
    return geometry.stringXs.map((x) => ({
      start: project(x, geometry.nutY, 0.25),
      end: project(x, geometry.bridgeY, 0.25),
    }));
  }

  function getFretPoints() {
    guitar.updateMatrixWorld(true);
    return Array.from({ length: 18 }, (_, fret) => {
      const alongScale = geometry.scaleLength * (1 - 2 ** (-fret / 12));
      return project(0, geometry.nutY - alongScale, 0.28);
    });
  }

  function setPose(pose) {
    if (!pose?.body || !pose?.neck) return;
    const screenToWorld = (point) => {
      const distance = camera.position.z;
      const visibleHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const visibleWidth = visibleHeight * camera.aspect;
      return new THREE.Vector2((point.x / window.innerWidth - 0.5) * visibleWidth, (0.5 - point.y / window.innerHeight) * visibleHeight);
    };
    const bodyPoint = screenToWorld(pose.body);
    const neckPoint = screenToWorld(pose.neck);
    const dx = neckPoint.x - bodyPoint.x;
    const dy = neckPoint.y - bodyPoint.y;
    const handDistance = Math.hypot(dx, dy);
    if (handDistance < 0.8 || handDistance > 5.4) return;
    const bodyAnchorY = -0.52 * model.scale.y;
    const neckAnchorY = 1.72 * model.scale.y;
    const anchorSpan = neckAnchorY - bodyAnchorY;
    const handScale = handDistance / anchorSpan;
    const shoulderSpanWorld = pose.torso?.leftShoulder && pose.torso?.rightShoulder
      ? screenToWorld(pose.torso.leftShoulder).distanceTo(screenToWorld(pose.torso.rightShoulder))
      : 0;
    const bodyScale = shoulderSpanWorld / (3.16 * model.scale.x * 1.04);
    const scale = THREE.MathUtils.clamp(pose.torso ? handScale * 0.88 + bodyScale * 0.12 : handScale, 0.4, 1.6);
    const angle = Math.atan2(-dx, dy);
    const bodyOffset = new THREE.Vector2(0, bodyAnchorY * scale).rotateAround(new THREE.Vector2(0, 0), angle);
    targetPose = {
      x: bodyPoint.x - bodyOffset.x,
      y: bodyPoint.y - bodyOffset.y,
      angle,
      scale,
    };
    if (!currentPose) {
      currentPose = { ...targetPose };
      guitar.position.set(currentPose.x, currentPose.y, 0);
      guitar.rotation.set(0, 0, currentPose.angle);
      guitar.scale.setScalar(currentPose.scale);
      guitar.visible = true;
    }
    lastPoseAt = performance.now();
  }

  function getBodyOutline() {
    guitar.updateMatrixWorld(true);
    return geometry.bodyOutline.map((point) => project(point.x, point.y, 0.25));
  }

  function setFretting(contacts = []) {
    const byString = new Map(contacts.map((contact) => [contact.stringIndex, contact]));
    fretMarkers.forEach((marker, stringIndex) => {
      const contact = byString.get(stringIndex);
      marker.visible = Boolean(contact && contact.fret > 0);
      if (!marker.visible) return;
      const fretPosition = 1 - 2 ** (-contact.fret / 12);
      marker.position.y = geometry.nutY - geometry.scaleLength * fretPosition;
    });
  }

  function pluckString(index, velocity = 1) {
    const string = geometry.stringLines[index];
    if (!string) return;
    string.pulseAt = performance.now();
    string.velocity = THREE.MathUtils.clamp(velocity, 0.4, 1.4);
  }

  function triggerBodyTap() {
    bodyTapAt = performance.now();
  }

  function render(time) {
    pointCloud.material.uniforms.uTime.value = time * 0.001;
    haloOuterMaterial.opacity = 0.17 + (Math.sin(time * 0.0017) + 1) * 0.035;
    haloInnerMaterial.opacity = 0.2 + (Math.sin(time * 0.0019 + 2) + 1) * 0.045;
    if (targetPose) {
      const blend = currentPose ? 0.28 : 1;
      if (!currentPose) currentPose = { ...targetPose };
      else {
        const angleDelta = Math.atan2(Math.sin(targetPose.angle - currentPose.angle), Math.cos(targetPose.angle - currentPose.angle));
        currentPose.x += (targetPose.x - currentPose.x) * blend;
        currentPose.y += (targetPose.y - currentPose.y) * blend;
        currentPose.angle += angleDelta * blend;
        currentPose.scale += (targetPose.scale - currentPose.scale) * blend;
      }
      guitar.position.set(currentPose.x, currentPose.y, 0);
      guitar.rotation.set(0, 0, currentPose.angle);
      guitar.scale.setScalar(currentPose.scale);
    }
    guitar.visible = time - lastPoseAt < 500;

    const tapAge = time - bodyTapAt;
    if (tapAge >= 0 && tapAge < 420) {
      const progress = tapAge / 420;
      tapRipple.visible = guitar.visible;
      tapRipple.scale.setScalar(0.45 + progress * 2.4);
      tapRippleMaterial.opacity = (1 - progress) * 0.72;
    } else {
      tapRipple.visible = false;
      tapRippleMaterial.opacity = 0;
    }

    geometry.stringLines.forEach((string) => {
      const positions = string.geometry.attributes.position;
      const age = time - string.pulseAt;
      const active = age >= 0 && age < 310;
      const amount = active ? Math.sin((1 - age / 310) * Math.PI * 7) * (1 - age / 310) * 0.065 * string.velocity : 0;
      for (let sample = 0; sample < positions.count; sample += 1) {
        const t = sample / (positions.count - 1);
        const envelope = Math.sin(t * Math.PI);
        positions.setX(sample, string.x + Math.sin(age * 0.11 + t * Math.PI * 10) * envelope * amount);
      }
      positions.needsUpdate = true;
      string.material.opacity = active ? 0.86 + (1 - age / 310) * 0.14 : 0.92;
    });
    fretMarkers.forEach((marker, index) => {
      if (marker.visible) {
        const pulse = 0.92 + Math.sin(time * 0.009 + index) * 0.08;
        marker.scale.setScalar(pulse);
      }
    });
    guitar.updateMatrixWorld(true);
    renderer.render(scene, camera);
  }

  resize();
  render(0);
  window.addEventListener("resize", resize);
  applyPalette("blue");
  return { render, getStringSegments, getFretPoints, getBodyOutline, setPose, setFretting, pluckString, triggerBodyTap, setPalette: applyPalette, getPalette: () => palette };
}
