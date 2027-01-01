import * as THREE from 'three';
import { createCarbonTexture } from './textures.js';

let sharedCarbonTex = null;
function getCarbonTex() {
  if (!sharedCarbonTex) sharedCarbonTex = createCarbonTexture();
  return sharedCarbonTex;
}

function makeTireWheel(radius, tube, rimColor, isFront = false) {
  const group = new THREE.Group();

  const tireGeo = new THREE.TorusGeometry(radius - tube * 0.45, tube, 28, 48);
  tireGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    roughness: 0.68,
    metalness: 0.1
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  const rimRadius = radius - tube * 1.04;
  const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, tube * 1.15, 32, 1, true);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    metalness: 0.92,
    roughness: 0.16,
    side: THREE.DoubleSide
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  group.add(rim);

  const stripeGeo = new THREE.TorusGeometry(rimRadius * 0.96, 0.012, 10, 40);
  stripeGeo.rotateY(Math.PI / 2);
  const stripeMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    emissive: rimColor,
    emissiveIntensity: 0.7,
    roughness: 0.2
  });
  const stripeL = new THREE.Mesh(stripeGeo, stripeMat);
  stripeL.position.x = tube * 0.56;
  const stripeR = stripeL.clone();
  stripeR.position.x = -tube * 0.56;
  group.add(stripeL, stripeR);

  const spokeGeo = new THREE.BoxGeometry(tube * 0.3, rimRadius * 1.88, 0.032);
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    metalness: 0.88,
    roughness: 0.22
  });
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.x = (i * Math.PI) / 6;
    group.add(spoke);
  }

  // Dual front brake rotors or single rear rotor + gold caliper
  const discGeo = new THREE.RingGeometry(rimRadius * 0.36, rimRadius * 0.78, 32);
  discGeo.rotateY(Math.PI / 2);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.96,
    roughness: 0.18,
    side: THREE.DoubleSide
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.x = isFront ? 0.085 : -0.085;
  group.add(disc);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.09, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
  );
  caliper.position.set(isFront ? 0.085 : -0.085, rimRadius * 0.55, 0.05);
  group.add(caliper);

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
      new THREE.CylinderGeometry(0.02, 0.042, 0.82, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.16 })
    );
    shaft.position.y = 0.41;
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 })
    );
    grip.position.y = 0.11;
    group.add(shaft, grip);
  } else if (weaponId === 'chain') {
    const linkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.94, roughness: 0.22 });
    for (let i = 0; i < 9; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 16), linkMat);
      link.position.y = 0.07 * i + 0.05;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      group.add(link);
    }
  } else if (weaponId === 'taser') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 })
    );
    body.position.y = 0.32;
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.18, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.6,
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
    metalness: 0.72,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.4
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    map: getCarbonTex(),
    roughness: 0.42,
    metalness: 0.4
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.98,
    roughness: 0.08,
    envMapIntensity: 1.6
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.85,
    roughness: 0.28
  });

  // Rear wheel & swingarm
  const rearWheel = makeTireWheel(0.35, 0.12, rimColor, false);
  rearWheel.position.set(0, 0.35, 0.72);
  bikeTilt.add(rearWheel);

  const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.65), darkMetalMat);
  swingarm.position.set(0, 0.36, 0.45);
  bikeTilt.add(swingarm);

  // Rear monoshock spring
  const shock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 })
  );
  shock.position.set(0, 0.52, 0.38);
  shock.rotation.x = 0.6;
  bikeTilt.add(shock);

  // Front steering assembly (forks + front wheel + handlebars + fender)
  const frontSteering = new THREE.Group();
  frontSteering.position.set(0, 0.85, -0.52);
  bikeTilt.add(frontSteering);

  const frontWheel = makeTireWheel(0.34, 0.088, rimColor, true);
  frontWheel.position.set(0, -0.51, -0.24);
  frontSteering.add(frontWheel);

  // Front Fender hugging tire
  const fender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.37, 0.18, 20, 1, true, -0.7, 1.3),
    paintMat
  );
  fender.rotation.z = Math.PI / 2;
  fender.position.set(0, -0.51, -0.24);
  frontSteering.add(fender);

  // Inverted Front Forks (gold/chrome)
  const goldForkMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.18 });
  for (const side of [-1, 1]) {
    const upperFork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 14), goldForkMat);
    upperFork.position.set(side * 0.12, -0.1, -0.06);
    upperFork.rotation.x = -0.36;
    const lowerFork = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.38, 14), chromeMat);
    lowerFork.position.set(side * 0.12, -0.34, -0.16);
    lowerFork.rotation.x = -0.36;
    frontSteering.add(upperFork, lowerFork);
  }

  // Handlebars + Grips + Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.64, 12), darkMetalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.13, 0.06);
  frontSteering.add(bar);

  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.025), darkMetalMat);
    mirror.position.set(side * 0.32, 0.24, -0.04);
    mirror.rotation.y = side * -0.25;
    frontSteering.add(mirror);
  }

  // Glowing Digital TFT Dash
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x020617, emissive: 0x0ea5e9, emissiveIntensity: 1.4 })
  );
  dash.position.set(0, 0.16, -0.02);
  dash.rotation.x = -0.6;
  frontSteering.add(dash);

  // Engine block + Radiator
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.34, 0.48), darkMetalMat);
  engine.position.set(0, 0.46, 0.02);
  engine.castShadow = true;
  bikeTilt.add(engine);

  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.06), darkMetalMat);
  radiator.position.set(0, 0.46, -0.32);
  radiator.rotation.x = -0.25;
  bikeTilt.add(radiator);

  // Twin curved chrome exhaust pipes
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.38, -0.15),
      new THREE.Vector3(side * 0.19, 0.25, 0.22),
      new THREE.Vector3(side * 0.2, 0.34, 0.72),
      new THREE.Vector3(side * 0.21, 0.46, 0.96)
    ]);
    const pipeGeo = new THREE.TubeGeometry(curve, 22, 0.036, 12, false);
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.castShadow = true;
    bikeTilt.add(pipe);

    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.36, 16), carbonMat);
    muffler.rotation.x = Math.PI / 2 - 0.32;
    muffler.position.set(side * 0.205, 0.42, 0.85);
    bikeTilt.add(muffler);
  }

  // Sculpted Fuel Tank + Side Fairings
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(-0.56, 0.45);
  fairingShape.quadraticCurveTo(-0.84, 0.72, -0.7, 0.94);
  fairingShape.quadraticCurveTo(-0.26, 1.0, 0.06, 0.9);
  fairingShape.quadraticCurveTo(0.46, 0.84, 0.88, 0.98);
  fairingShape.lineTo(0.94, 0.86);
  fairingShape.quadraticCurveTo(0.55, 0.64, 0.16, 0.56);
  fairingShape.lineTo(-0.45, 0.36);
  fairingShape.closePath();

  const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
    bevelSegments: 6,
    curveSegments: 24
  });
  fairingGeo.center();
  fairingGeo.rotateY(Math.PI / 2);
  const fairing = new THREE.Mesh(fairingGeo, paintMat);
  fairing.position.set(0, 0.72, 0.04);
  fairing.castShadow = true;
  fairing.receiveShadow = true;
  bikeTilt.add(fairing);

  // Racing stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.41, 0.04, 0.88),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.35,
      roughness: 0.2
    })
  );
  stripe.position.set(0, 0.77, -0.05);
  stripe.rotation.x = 0.08;
  bikeTilt.add(stripe);

  // Carbon seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.44), carbonMat);
  seat.position.set(0, 0.85, 0.32);
  seat.rotation.x = -0.1;
  bikeTilt.add(seat);

  // Tinted aerodynamic windscreen
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.34, 20, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.15,
      roughness: 0.04,
      transparent: true,
      opacity: 0.65,
      clearcoat: 1.0,
      side: THREE.DoubleSide
    })
  );
  shield.position.set(0, 1.06, -0.58);
  shield.rotation.x = -0.68;
  bikeTilt.add(shield);

  // Dual LED Headlights
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 3.0
  });
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.06), headlightMat);
    hl.position.set(side * 0.085, 0.86, -0.78);
    hl.rotation.z = side * -0.18;
    bikeTilt.add(hl);
  }

  // LED Tail light + Rear License Plate
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff1144, emissiveIntensity: 3.2 })
  );
  tailLight.position.set(0, 0.92, 0.96);
  bikeTilt.add(tailLight);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.11, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  plate.position.set(0, 0.72, 0.98);
  plate.rotation.x = 0.35;
  bikeTilt.add(plate);

  // Twin Nitro Flame Cones
  const nitroFlames = [];
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (const side of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.85, 14), flameMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(side * 0.21, 0.46, 1.38);
    cone.visible = false;
    bikeTilt.add(cone);
    nitroFlames.push(cone);
  }

  // Visible 3D Weapon Slash Arc (Left / Right)
  const slashGeo = new THREE.RingGeometry(0.75, 1.35, 18, 1, -0.6, 1.8);
  slashGeo.rotateX(-Math.PI / 2);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.position.set(0, 1.05, 0.0);
  slashArc.visible = false;
  bikeTilt.add(slashArc);

  let sirenL = null;
  let sirenR = null;
  if (isPolice) {
    sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3.8 })
    );
    sirenL.position.set(-0.1, 1.03, 0.84);
    sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 3.8 })
    );
    sirenR.position.set(0.1, 1.03, 0.84);
    bikeTilt.add(sirenL, sirenR);
  }

  return {
    root,
    bikeTilt,
    frontSteering,
    frontWheel,
    rearWheel,
    nitroFlames,
    slashArc,
    sirenL,
    sirenR
  };
}

export function createRiderModel(jacketColor, helmetColor, weaponId = 'fist') {
  const rider = new THREE.Group();

  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketColor,
    roughness: 0.5,
    metalness: 0.22
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.72,
    metalness: 0.1
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.32,
    metalness: 0.72
  });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: helmetColor,
    metalness: 0.55,
    roughness: 0.12,
    clearcoat: 1.0,
    envMapIntensity: 1.4
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    metalness: 0.95,
    roughness: 0.04,
    clearcoat: 1.0,
    envMapIntensity: 1.8
  });

  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.1, 10, 18), pantsMat);
  hips.position.set(0, 0.92, 0.24);
  hips.rotation.z = Math.PI / 2;
  rider.add(hips);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.96, 0.22);
  torsoPivot.rotation.x = -0.52;
  rider.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 12, 20), jacketMat);
  torso.position.y = 0.25;
  torso.scale.set(1.12, 1, 0.8);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.06), armorMat);
  spine.position.set(0, 0.26, 0.13);
  torsoPivot.add(spine);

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

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 0.44, 0.0);

    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), armorMat);
    shoulder.add(pad);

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

  const weaponHolder = new THREE.Group();
  weaponHolder.position.copy(rightArm.glove.position);
  weaponHolder.rotation.x = -0.35;
  rightArm.shoulder.add(weaponHolder);

  let weaponMesh = createWeaponMesh(weaponId);
  weaponHolder.add(weaponMesh);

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
    metalness: 0.65,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050811,
    metalness: 0.4,
    roughness: 0.04,
    clearcoat: 1.0,
    envMapIntensity: 1.7
  });

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.4 });

  const isSuv = type === 'suv';
  const length = isSuv ? 4.5 : 4.25;
  const width = isSuv ? 1.98 : 1.88;
  const lowerH = isSuv ? 0.72 : 0.56;

  // Sculpted aerodynamic silhouette (hood -> windshield -> roof -> trunk)
  const carProfile = new THREE.Shape();
  const hl = length / 2;
  carProfile.moveTo(-hl, 0.05);
  carProfile.lineTo(hl, 0.05);
  carProfile.lineTo(hl - 0.06, lowerH * 0.75);
  carProfile.lineTo(hl - 0.35, lowerH);
  carProfile.lineTo(0.85, lowerH);
  carProfile.lineTo(0.45, lowerH + (isSuv ? 0.56 : 0.46));
  carProfile.lineTo(-0.85, lowerH + (isSuv ? 0.56 : 0.44));
  carProfile.lineTo(-1.35, lowerH + 0.04);
  carProfile.lineTo(-hl + 0.08, lowerH * 0.82);
  carProfile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(carProfile, {
    depth: width - 0.16,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 12
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.position.y = 0.24 + (lowerH + (isSuv ? 0.56 : 0.46)) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Tinted windshield & side glass wrap
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.22, isSuv ? 0.44 : 0.36, 1.92),
    glassMat
  );
  glass.position.set(0, 0.24 + lowerH + (isSuv ? 0.24 : 0.18), 0.1);
  group.add(glass);

  // Police white doors
  if (isPolice) {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.01, lowerH * 0.82, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.2 })
    );
    door.position.y = 0.28 + lowerH / 2;
    group.add(door);
  }

  // Front & Rear bumpers + Grille
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.18, 0.14), trimMat);
  bumperF.position.set(0, 0.32, -hl);
  const bumperR = bumperF.clone();
  bumperR.position.z = hl;
  group.add(bumperF, bumperR);

  // Side mirrors
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.1), paintMat);
    m.position.set(side * (width * 0.52), 0.28 + lowerH + 0.05, -0.45);
    group.add(m);
  }

  // Wheels with rims
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 22);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.68 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });

  for (const x of [-width * 0.45, width * 0.45]) {
    for (const z of [-1.28, 1.28]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(x, 0.35, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.25, 14), rimMat);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      group.add(w);
    }
  }

  // Headlights & Taillights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff0033, emissive: 0xff1144, emissiveIntensity: 2.6 });

  for (const x of [-width * 0.34, width * 0.34]) {
    const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.06), headMat);
    hlMesh.position.set(x, 0.54, -hl - 0.02);
    const tlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.06), tailMat);
    tlMesh.position.set(x, 0.62, hl + 0.02);
    group.add(hlMesh, tlMesh);
  }

  let sirenL = null;
  let sirenR = null;
  if (isPolice) {
    const barY = 0.26 + lowerH + 0.54;
    sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.1, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 4.0 })
    );
    sirenL.position.set(-0.24, barY, 0.1);
    sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.1, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 4.0 })
    );
    sirenR.position.set(0.24, barY, 0.1);
    group.add(sirenL, sirenR);
  }

  return { group, sirenL, sirenR, width, length };
}
