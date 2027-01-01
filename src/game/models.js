import * as THREE from 'three';
import { createCarbonTexture } from './textures.js';

let sharedCarbonTex = null;
function getCarbonTex() {
  if (!sharedCarbonTex) sharedCarbonTex = createCarbonTexture();
  return sharedCarbonTex;
}

function makeTireWheel(radius, tube, rimColor, isFront = false) {
  const group = new THREE.Group();

  // Smooth high-segment rubber tire
  const tireGeo = new THREE.TorusGeometry(radius - tube * 0.45, tube, 24, 42);
  tireGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.72,
    metalness: 0.08
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  // Inner alloy rim
  const rimRadius = radius - tube * 1.05;
  const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, tube * 1.15, 28, 1, true);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    metalness: 0.88,
    roughness: 0.2,
    side: THREE.DoubleSide
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  group.add(rim);

  // Glowing rim stripe
  const stripeGeo = new THREE.TorusGeometry(rimRadius * 0.96, 0.014, 10, 36);
  stripeGeo.rotateY(Math.PI / 2);
  const stripeMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    emissive: rimColor,
    emissiveIntensity: 0.75,
    roughness: 0.2
  });
  const stripeL = new THREE.Mesh(stripeGeo, stripeMat);
  stripeL.position.x = tube * 0.56;
  const stripeR = stripeL.clone();
  stripeR.position.x = -tube * 0.56;
  group.add(stripeL, stripeR);

  // 5 Y-spokes
  const spokeGeo = new THREE.BoxGeometry(tube * 0.35, rimRadius * 1.85, 0.035);
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    metalness: 0.85,
    roughness: 0.25
  });
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.x = (i * Math.PI) / 5;
    group.add(spoke);
  }

  // Brake rotor disc + caliper
  const discGeo = new THREE.RingGeometry(rimRadius * 0.38, rimRadius * 0.76, 28);
  discGeo.rotateY(Math.PI / 2);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.95,
    roughness: 0.22,
    side: THREE.DoubleSide
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.x = isFront ? 0.085 : -0.085;
  group.add(disc);

  // Axle hub
  const hubGeo = new THREE.CylinderGeometry(0.06, 0.06, tube * 1.6, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, spokeMat);
  group.add(hub);

  return group;
}

export function createWeaponMesh(weaponId) {
  const group = new THREE.Group();
  if (weaponId === 'bat') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.042, 0.78, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
    );
    shaft.position.y = 0.39;
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.8 })
    );
    grip.position.y = 0.11;
    group.add(shaft, grip);
  } else if (weaponId === 'chain') {
    const linkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.25 });
    for (let i = 0; i < 8; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 16), linkMat);
      link.position.y = 0.07 * i + 0.05;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      group.add(link);
    }
  } else if (weaponId === 'taser') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    body.position.y = 0.32;
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.2,
        roughness: 0.1
      })
    );
    tip.position.y = 0.68;
    group.add(body, tip);
  }
  return group;
}

export function createMotorcycleModel(config, isPolice = false) {
  const root = new THREE.Group();
  const bikeTilt = new THREE.Group();
  root.add(bikeTilt);

  const paintColor = isPolice ? 0xf8fafc : config.color;
  const accentColor = isPolice ? 0x2563eb : config.accent;
  const rimColor = isPolice ? 0x38bdf8 : config.rimColor;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: 0.65,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    map: getCarbonTex(),
    roughness: 0.45,
    metalness: 0.35
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.12
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.8,
    roughness: 0.32
  });

  // Wheels
  const frontWheel = makeTireWheel(0.34, 0.085, rimColor, true);
  frontWheel.position.set(0, 0.34, -0.76);
  const rearWheel = makeTireWheel(0.35, 0.115, rimColor, false);
  rearWheel.position.set(0, 0.35, 0.72);
  bikeTilt.add(frontWheel, rearWheel);

  // Rear swingarm
  const swingGeo = new THREE.BoxGeometry(0.24, 0.06, 0.65);
  const swingarm = new THREE.Mesh(swingGeo, darkMetalMat);
  swingarm.position.set(0, 0.36, 0.45);
  bikeTilt.add(swingarm);

  // Engine block & cooling fins
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.48), darkMetalMat);
  engine.position.set(0, 0.46, 0.02);
  engine.castShadow = true;
  bikeTilt.add(engine);

  // Twin curved chrome exhaust pipes (TubeGeometry)
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.38, -0.15),
      new THREE.Vector3(side * 0.19, 0.25, 0.22),
      new THREE.Vector3(side * 0.2, 0.34, 0.72),
      new THREE.Vector3(side * 0.21, 0.46, 0.96)
    ]);
    const pipeGeo = new THREE.TubeGeometry(curve, 20, 0.036, 12, false);
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.castShadow = true;
    bikeTilt.add(pipe);

    // Exhaust muffler canister
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.36, 16), carbonMat);
    muffler.rotation.x = Math.PI / 2 - 0.32;
    muffler.position.set(side * 0.205, 0.42, 0.85);
    bikeTilt.add(muffler);
  }

  // Sculpted Fuel Tank + Side Fairings (ExtrudeGeometry with smooth bevel)
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(-0.55, 0.45);
  fairingShape.quadraticCurveTo(-0.82, 0.72, -0.68, 0.92);
  fairingShape.quadraticCurveTo(-0.25, 0.98, 0.05, 0.88);
  fairingShape.quadraticCurveTo(0.45, 0.82, 0.86, 0.96);
  fairingShape.lineTo(0.92, 0.86);
  fairingShape.quadraticCurveTo(0.55, 0.65, 0.15, 0.56);
  fairingShape.lineTo(-0.45, 0.36);
  fairingShape.closePath();

  const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 5,
    curveSegments: 20
  });
  fairingGeo.center();
  // Rotate so shape X maps to Z (length) and Y stays Y
  fairingGeo.rotateY(Math.PI / 2);
  const fairing = new THREE.Mesh(fairingGeo, paintMat);
  fairing.position.set(0, 0.72, 0.04);
  fairing.castShadow = true;
  fairing.receiveShadow = true;
  bikeTilt.add(fairing);

  // Accent racing stripe on tank/fairing
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.045, 0.88), new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.25
  }));
  stripe.position.set(0, 0.76, -0.05);
  stripe.rotation.x = 0.08;
  bikeTilt.add(stripe);

  // Carbon racing seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.44), carbonMat);
  seat.position.set(0, 0.84, 0.32);
  seat.rotation.x = -0.1;
  bikeTilt.add(seat);

  // Inverted Front Forks
  for (const side of [-1, 1]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.72, 12), chromeMat);
    fork.position.set(side * 0.12, 0.65, -0.62);
    fork.rotation.x = -0.36;
    bikeTilt.add(fork);
  }

  // Handlebars
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 12), darkMetalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.98, -0.46);
  bikeTilt.add(bar);

  // Tinted aerodynamic windscreen
  const shieldGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.34, 18, 1, true, -Math.PI * 0.4, Math.PI * 0.8);
  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide
  });
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  shield.position.set(0, 1.05, -0.58);
  shield.rotation.x = -0.68;
  bikeTilt.add(shield);

  // Glowing LED Headlight
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.8,
    roughness: 0.1
  });
  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.06, 20), headlightMat);
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.85, -0.78);
  bikeTilt.add(headlight);

  // Glowing LED Tail light strip
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff0033,
    emissive: 0xff1144,
    emissiveIntensity: 3.0,
    roughness: 0.1
  });
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.05), tailMat);
  tailLight.position.set(0, 0.91, 0.95);
  bikeTilt.add(tailLight);

  // Twin Nitro Flame Cones (hidden until nitro active)
  const nitroFlames = [];
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (const side of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.72, 14), flameMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(side * 0.21, 0.46, 1.32);
    cone.visible = false;
    bikeTilt.add(cone);
    nitroFlames.push(cone);
  }

  // Police Lightbar if police bike
  let sirenL = null;
  let sirenR = null;
  if (isPolice) {
    sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3.5 })
    );
    sirenL.position.set(-0.1, 1.02, 0.82);
    sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 3.5 })
    );
    sirenR.position.set(0.1, 1.02, 0.82);
    bikeTilt.add(sirenL, sirenR);
  }

  return {
    root,
    bikeTilt,
    frontWheel,
    rearWheel,
    nitroFlames,
    sirenL,
    sirenR
  };
}

export function createRiderModel(jacketColor, helmetColor, weaponId = 'fist') {
  const rider = new THREE.Group();

  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketColor,
    roughness: 0.55,
    metalness: 0.18
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.75,
    metalness: 0.1
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.65
  });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: helmetColor,
    metalness: 0.5,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    metalness: 0.9,
    roughness: 0.05,
    clearcoat: 1.0
  });

  // Pelvis / Hips
  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.1, 8, 16), pantsMat);
  hips.position.set(0, 0.92, 0.24);
  hips.rotation.z = Math.PI / 2;
  rider.add(hips);

  // Torso (leaned forward in sporty tuck)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.96, 0.22);
  torsoPivot.rotation.x = -0.52;
  rider.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 10, 18), jacketMat);
  torso.position.y = 0.25;
  torso.scale.set(1.12, 1, 0.8);
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Back spine protector
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.06), armorMat);
  spine.position.set(0, 0.26, 0.13);
  torsoPivot.add(spine);

  // Helmet + Visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 20), helmetMat);
  head.position.set(0, 0.62, -0.04);
  head.scale.set(0.95, 1.04, 1.15);
  head.castShadow = true;
  torsoPivot.add(head);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 20, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.28, Math.PI * 0.34),
    visorMat
  );
  visor.rotation.y = Math.PI;
  head.add(visor);

  // Arms (left & right pivots at shoulders)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 0.44, 0.0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 8, 12), jacketMat);
    upper.position.set(0, -0.12, -0.12);
    upper.rotation.x = 0.85;
    shoulder.add(upper);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), armorMat);
    elbow.position.set(0, -0.22, -0.24);
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 8, 12), jacketMat);
    fore.position.set(-side * 0.03, -0.2, -0.4);
    fore.rotation.x = 1.45;
    shoulder.add(fore);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), armorMat);
    glove.position.set(-side * 0.04, -0.19, -0.55);
    shoulder.add(glove);

    return { shoulder, glove };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  // Weapon attachment on right glove
  const weaponHolder = new THREE.Group();
  weaponHolder.position.copy(rightArm.glove.position);
  weaponHolder.rotation.x = -0.35;
  rightArm.shoulder.add(weaponHolder);

  let weaponMesh = createWeaponMesh(weaponId);
  weaponHolder.add(weaponMesh);

  // Legs (gripping tank & footpegs)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.88, 0.22);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 8, 14), pantsMat);
    thigh.position.set(side * 0.03, -0.14, -0.14);
    thigh.rotation.x = 0.88;
    hip.add(thigh);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), armorMat);
    kneePad.position.set(side * 0.04, -0.26, -0.28);
    hip.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.28, 8, 12), pantsMat);
    shin.position.set(side * 0.02, -0.4, -0.18);
    shin.rotation.x = -0.45;
    hip.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), armorMat);
    boot.position.set(side * 0.02, -0.53, -0.14);
    hip.add(boot);

    return hip;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  rider.add(leftLeg, rightLeg);

  return {
    rider,
    torsoPivot,
    leftArm: leftArm.shoulder,
    rightArm: rightArm.shoulder,
    leftLeg,
    rightLeg,
    weaponHolder,
    setWeapon(newId) {
      weaponHolder.clear();
      weaponMesh = createWeaponMesh(newId);
      weaponHolder.add(weaponMesh);
    }
  };
}

export function createTrafficCar(type = 'sedan', color = 0x3b82f6, isPolice = false) {
  const group = new THREE.Group();
  const bodyColor = isPolice ? 0x0f172a : color;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.6,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    metalness: 0.3,
    roughness: 0.06,
    clearcoat: 1.0
  });

  const isSuv = type === 'suv';
  const length = isSuv ? 4.4 : 4.1;
  const width = isSuv ? 1.98 : 1.86;
  const lowerH = isSuv ? 0.72 : 0.58;

  // Lower chassis with beveled edges
  const shape = new THREE.Shape();
  const hl = length / 2;
  shape.moveTo(-hl, 0);
  shape.lineTo(hl, 0);
  shape.lineTo(hl - 0.12, lowerH);
  shape.lineTo(-hl + 0.08, lowerH);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.position.y = 0.28 + lowerH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Police white doors
  if (isPolice) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, lowerH * 0.85, 1.6), new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2
    }));
    door.position.y = 0.28 + lowerH / 2;
    group.add(door);
  }

  // Cabin
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.1, 0);
  cabinShape.lineTo(1.25, 0);
  cabinShape.lineTo(0.85, isSuv ? 0.62 : 0.5);
  cabinShape.lineTo(-0.55, isSuv ? 0.62 : 0.5);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: width - 0.34,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3
  });
  cabinGeo.center();
  cabinGeo.rotateY(Math.PI / 2);
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.position.set(0, 0.28 + lowerH + (isSuv ? 0.26 : 0.22), 0.12);
  cabin.castShadow = true;
  group.add(cabin);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });

  for (const x of [-width * 0.46, width * 0.46]) {
    for (const z of [-1.25, 1.25]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(x, 0.35, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), rimMat);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      group.add(w);
    }
  }

  // Headlights & Taillights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff1144, emissiveIntensity: 2.4 });

  for (const x of [-width * 0.34, width * 0.34]) {
    const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), headMat);
    hlMesh.position.set(x, 0.56, -length / 2 - 0.03);
    const tlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.06), tailMat);
    tlMesh.position.set(x, 0.62, length / 2 + 0.03);
    group.add(hlMesh, tlMesh);
  }

  let sirenL = null;
  let sirenR = null;
  if (isPolice) {
    const barY = 0.28 + lowerH + (isSuv ? 0.64 : 0.52);
    sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.1, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3.8 })
    );
    sirenL.position.set(-0.24, barY, 0.1);
    sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.1, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 3.8 })
    );
    sirenR.position.set(0.24, barY, 0.1);
    group.add(sirenL, sirenR);
  }

  return { group, sirenL, sirenR, width, length };
}
