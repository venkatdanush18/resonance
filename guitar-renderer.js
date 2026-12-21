import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

const cyan = 0x70eaff;
const paleCyan = 0xb9f7ff;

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
  const stringMaterial = new THREE.LineBasicMaterial({ color: 0xe3fcff, transparent: true, opacity: 0.88 });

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
  const body = new THREE.Mesh(bodyGeometry, glass);
  body.position.z = -0.08;
  group.add(body);
  addLine(group, bodyShape.getPoints(72).map((point) => new THREE.Vector3(point.x, point.y, 0.17)), wire, true);

  const neck = addBox(group, 0.58, 3.08, 0.15, 0, 1.10, 0.12, glassBright);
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
  const head = new THREE.Mesh(headGeometry, glassBright);
  head.position.z = 0.04;
  group.add(head);
  addLine(group, headShape.getPoints(32).map((point) => new THREE.Vector3(point.x, point.y, 0.19)), wire, true);

  const nutY = 2.59;
  const bridgeY = -1.25;
  const stringXs = Array.from({ length: 6 }, (_, index) => -0.225 + index * 0.09);
  for (const [index, x] of stringXs.entries()) {
    addLine(group, [new THREE.Vector3(x, nutY + 0.09, 0.245), new THREE.Vector3(x, bridgeY, 0.245)], stringMaterial);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), glassBright);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(index % 2 ? 0.46 : -0.46, 2.92 - Math.floor(index / 2) * 0.18, 0.11);
    group.add(peg);
    const pegRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 6, 14), wire);
    pegRing.position.copy(peg.position);
    group.add(pegRing);
  }

  const scaleLength = nutY - bridgeY;
  for (let fret = 1; fret <= 17; fret += 1) {
    const y = nutY - scaleLength * (1 - 2 ** (-fret / 12));
    addLine(group, [new THREE.Vector3(-0.3, y, 0.218), new THREE.Vector3(0.3, y, 0.218)], fineWire);
    if ([3, 5, 7, 9, 12, 15, 17].includes(fret)) {
      const markerX = fret === 12 ? -0.1 : 0;
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.42, depthWrite: false }));
      marker.position.set(markerX, y - 0.09, 0.225);
      group.add(marker);
    }
  }

  addBox(group, 0.6, 0.08, 0.12, 0, -1.25, 0.18, glassBright);
  addBox(group, 0.76, 0.14, 0.09, 0, -0.46, 0.21, glassBright);
  addBox(group, 0.66, 0.2, 0.1, 0, -0.8, 0.2, glass);
  addBox(group, 0.66, 0.2, 0.1, 0, -0.12, 0.2, glass);

  for (const [x, y] of [[0.78, -1.22], [0.94, -1.42], [0.71, -1.52]]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 18), glassBright);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, y, 0.2);
    group.add(knob);
    const knobRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.008, 6, 18), wire);
    knobRing.position.copy(knob.position);
    group.add(knobRing);
  }

  const innerBody = new THREE.Shape();
  innerBody.moveTo(-0.89, -1.5);
  innerBody.bezierCurveTo(-1.19, -1.32, -1.02, -0.69, -0.7, -0.55);
  innerBody.bezierCurveTo(-0.36, -0.42, 0.36, -0.42, 0.7, -0.55);
  innerBody.bezierCurveTo(1.02, -0.69, 1.19, -1.32, 0.89, -1.5);
  addLine(group, innerBody.getPoints(52).map((point) => new THREE.Vector3(point.x, point.y, 0.16)), fineWire, true);

  return { stringXs, nutY, bridgeY, scaleLength };
}

export async function createGuitarHologram(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10.4);
  const guitar = new THREE.Group();
  guitar.rotation.z = -0.53;
  guitar.scale.setScalar(1.08);
  scene.add(guitar);
  const geometry = buildGuitar(guitar);

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function project(x, y, z = 0.25) {
    guitar.updateMatrixWorld(true);
    const point = new THREE.Vector3(x, y, z);
    guitar.localToWorld(point);
    point.project(camera);
    return { x: (point.x + 1) * window.innerWidth / 2, y: (1 - point.y) * window.innerHeight / 2 };
  }

  function getStringSegments() {
    return geometry.stringXs.map((x) => ({
      start: project(x, geometry.nutY, 0.25),
      end: project(x, geometry.bridgeY, 0.25),
    }));
  }

  function getFretPoints() {
    return Array.from({ length: 18 }, (_, fret) => {
      const alongScale = geometry.scaleLength * (1 - 2 ** (-fret / 12));
      return project(0, geometry.nutY - alongScale, 0.28);
    });
  }

  function render(time) {
    guitar.position.y = Math.sin(time * 0.00055) * 0.06;
    guitar.rotation.x = Math.sin(time * 0.00042) * 0.025;
    guitar.updateMatrixWorld(true);
    renderer.render(scene, camera);
  }

  resize();
  render(0);
  window.addEventListener("resize", resize);
  return { render, getStringSegments, getFretPoints };
}
