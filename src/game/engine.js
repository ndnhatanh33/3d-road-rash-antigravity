import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BIKES, WEAPONS, TRACKS, RIVAL_PROFILES } from './data.js';
import { createMotorcycleModel, createRiderModel, createTrafficCar } from './models.js';
import { createStudioEnvTexture } from './textures.js';
import { RaceWorld, ROAD_HALF_WIDTH } from './world.js';

export class GameEngine {
  constructor(canvas, sound, onHudUpdate, onRaceEnd) {
    this.canvas = canvas;
    this.sound = sound;
    this.onHudUpdate = onHudUpdate;
    this.onRaceEnd = onRaceEnd;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.studioEnvTex = createStudioEnvTexture();
    this.studioEnvRT = this.pmrem.fromEquirectangular(this.studioEnvTex);
    this.trackEnvRT = null;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 650);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42,
      0.35,
      0.86
    );
    this.composer.addPass(this.bloomPass);

    this.useBloom = true;
    this.mode = 'garage';
    this.lastTime = performance.now();
    this.hitstopTimer = 0;
    this.shakeAmount = 0;

    this.input = {
      steer: 0,
      throttle: true,
      brake: false,
      nitro: false
    };

    this.garageGroup = new THREE.Group();
    this.garageBike = null;
    this.garageAngle = 0.55;

    this.world = null;
    this.player = null;
    this.rivals = [];
    this.traffic = [];
    this.police = [];
    this.particles = [];
    this.raceConfig = null;
    this.saveState = null;

    this.countdownTimer = 0;
    this.lastCountdownInt = 4;
    this.raceTime = 0;
    this.takedowns = 0;
    this.heat = 0;

    this._projVec = new THREE.Vector3();
    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this._setupGarageScene();
    this._loop = this._animate.bind(this);
    requestAnimationFrame(this._loop);
  }

  setBloom(enabled) {
    this.useBloom = enabled;
  }

  _handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  _setupGarageScene() {
    this.garageGroup.clear();
    this.scene.background = new THREE.Color(0x060911);
    this.scene.fog = new THREE.FogExp2(0x060911, 0.042);

    const ambient = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.7);
    this.garageGroup.add(ambient);

    const keyLight = new THREE.SpotLight(0xffffff, 80, 25, Math.PI / 4, 0.4, 1.4);
    keyLight.position.set(3.5, 5.5, 3.5);
    keyLight.castShadow = true;
    this.garageGroup.add(keyLight);

    const rimCyan = new THREE.PointLight(0x06b6d4, 24, 12);
    rimCyan.position.set(-3.2, 2.2, -2.5);
    this.garageGroup.add(rimCyan);

    const rimAmber = new THREE.PointLight(0xf97316, 20, 12);
    rimAmber.position.set(3.0, 1.8, -2.2);
    this.garageGroup.add(rimAmber);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 48),
      new THREE.MeshStandardMaterial({ color: 0x0b101b, roughness: 0.18, metalness: 0.82 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.garageGroup.add(floor);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.66, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    this.garageGroup.add(ring);

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.68, 0.1, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.18 })
    );
    platform.position.y = 0.05;
    platform.receiveShadow = true;
    this.garageGroup.add(platform);

    this.scene.add(this.garageGroup);
  }

  showGarage(saveState) {
    this._clearRace();
    this.mode = 'garage';
    this.saveState = saveState;
    this.garageGroup.visible = true;
    this.scene.environment = this.studioEnvRT.texture;
    this.scene.background = new THREE.Color(0x060911);
    this.scene.fog = new THREE.FogExp2(0x060911, 0.042);

    if (this.garageBike) this.garageGroup.remove(this.garageBike);
    const bikeCfg = BIKES.find((b) => b.id === saveState.selectedBike) || BIKES[0];
    const bikeModel = createMotorcycleModel(bikeCfg);
    const riderModel = createRiderModel(0x1e293b, bikeCfg.color, saveState.selectedWeapon);
    bikeModel.bikeTilt.add(riderModel.rider);
    bikeModel.root.position.y = 0.1;
    this.garageBike = bikeModel.root;
    this.garageGroup.add(this.garageBike);

    this.camera.fov = 46;
    this.camera.rotation.z = 0;
    this.camera.updateProjectionMatrix();
    this.sound.updateRaceAudio(0, false, false, 0);
  }

  startRace(saveState) {
    this._clearRace();
    this.garageGroup.visible = false;
    this.saveState = saveState;

    const trackCfg = TRACKS.find((t) => t.id === saveState.selectedTrack) || TRACKS[0];
    const bikeCfg = BIKES.find((b) => b.id === saveState.selectedBike) || BIKES[0];
    const weaponCfg = WEAPONS.find((w) => w.id === saveState.selectedWeapon) || WEAPONS[0];
    this.raceConfig = trackCfg;

    this.scene.background = new THREE.Color(trackCfg.fogColor);
    this.world = new RaceWorld(this.scene, trackCfg);

    if (this.trackEnvRT) this.trackEnvRT.dispose();
    this.trackEnvRT = this.pmrem.fromEquirectangular(this.world.skyTex);
    this.scene.environment = this.trackEnvRT.texture;

    const upg = saveState.upgrades;
    const speedMult = 1 + upg.engine * 0.05;
    const maxHp = bikeCfg.maxHp + upg.armor * 18;
    const maxNitro = 100 + upg.nitro * 15;

    const pModel = createMotorcycleModel(bikeCfg);
    const pRider = createRiderModel(0x111827, bikeCfg.accent, weaponCfg.id);
    pModel.bikeTilt.add(pRider.rider);

    const spot = new THREE.SpotLight(0xe0f2fe, 18, 60, Math.PI / 5, 0.5, 1.2);
    spot.position.set(0, 1.0, -0.8);
    spot.target.position.set(0, 0, -20);
    pModel.bikeTilt.add(spot, spot.target);
    this.scene.add(pModel.root);

    this.player = {
      model: pModel,
      rider: pRider,
      cfg: bikeCfg,
      z: 0,
      laneX: 0,
      vx: 0,
      heading: 0,
      speed: 0,
      maxSpeed: bikeCfg.maxSpeedMs * speedMult,
      accel: bikeCfg.accelRate * speedMult,
      hp: maxHp,
      maxHp,
      nitro: maxNitro,
      maxNitro,
      weaponId: weaponCfg.id,
      attackCooldown: 0,
      attackAnim: 0,
      attackSide: 1,
      attackType: 'strike',
      parryTimer: 0,
      knockdownTimer: 0,
      invulnTimer: 0,
      lean: 0,
      pitch: 0
    };

    // Spawn 8 Rivals
    this.rivals = RIVAL_PROFILES.map((prof, idx) => {
      const rCfg = BIKES[idx % BIKES.length];
      const rModel = createMotorcycleModel({ ...rCfg, color: prof.color, accent: prof.color });
      const rRider = createRiderModel(prof.jacket, prof.color, prof.weapon);
      rModel.bikeTilt.add(rRider.rider);
      this.scene.add(rModel.root);

      const laneSlot = ((idx % 4) - 1.5) * 3.1;
      return {
        id: idx,
        name: prof.name,
        model: rModel,
        rider: rRider,
        z: -(10 + idx * 14),
        laneX: laneSlot,
        targetLaneX: laneSlot,
        speed: 0,
        baseMaxSpeed:
          bikeCfg.maxSpeedMs * (0.9 + prof.skill * 0.14) * (1 + (trackCfg.difficulty - 1) * 0.06),
        hp: 85 + trackCfg.difficulty * 15,
        maxHp: 85 + trackCfg.difficulty * 15,
        weaponId: prof.weapon,
        attackCooldown: 1 + Math.random() * 2,
        windupTimer: 0,
        windupSide: 1,
        attackAnim: 0,
        knockdownTimer: 0,
        ejectVx: 0,
        ejectVy: 0,
        laneTimer: 1 + Math.random() * 2,
        lean: 0
      };
    });

    // Traffic pool (spawned far enough ahead so countdown is clean)
    const carColors = [0xe2e8f0, 0x3b82f6, 0xef4444, 0xf59e0b, 0x10b981, 0x64748b];
    const trafficCount = Math.round(14 * trackCfg.trafficDensity);
    this.traffic = [];
    for (let i = 0; i < trafficCount; i++) {
      const type = i % 3 === 0 ? 'suv' : 'sedan';
      const car = createTrafficCar(type, carColors[i % carColors.length], false);
      this.scene.add(car.group);
      const laneIdx = i % 4;
      const lanePositions = [-5.2, -1.8, 1.8, 5.2];
      const oncoming = laneIdx < 2;
      this.traffic.push({
        ...car,
        z: -(140 + i * 38 + Math.random() * 18),
        laneX: lanePositions[laneIdx],
        oncoming,
        speed: oncoming ? -(22 + Math.random() * 8) : 26 + Math.random() * 10
      });
    }

    this.police = [];
    for (let i = 0; i < 2; i++) {
      const cop = createTrafficCar('sedan', 0x0f172a, true);
      cop.group.visible = false;
      this.scene.add(cop.group);
      this.police.push({
        ...cop,
        active: false,
        z: 40,
        laneX: i === 0 ? -3.5 : 3.5,
        speed: 0
      });
    }

    this.countdownTimer = 3.2;
    this.lastCountdownInt = 4;
    this.raceTime = 0;
    this.takedowns = 0;
    this.heat = 0;
    this.mode = 'countdown';
    this.camera.fov = 72;
    this.camera.updateProjectionMatrix();
    this.world.update(0);
    this.sound.startMusic();
  }

  _clearRace() {
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    if (this.player) {
      this.scene.remove(this.player.model.root);
      this.player = null;
    }
    for (const r of this.rivals) this.scene.remove(r.model.root);
    this.rivals = [];
    for (const t of this.traffic) this.scene.remove(t.group);
    this.traffic = [];
    for (const p of this.police) this.scene.remove(p.group);
    this.police = [];
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];
  }

  togglePause() {
    if (this.mode === 'racing') {
      this.mode = 'paused';
      this.sound.updateRaceAudio(0, false, false, 0);
      return true;
    } else if (this.mode === 'paused') {
      this.mode = 'racing';
      return false;
    }
    return false;
  }

  triggerAttack(side = 'auto', type = 'strike') {
    if (this.mode !== 'racing' || !this.player || this.player.knockdownTimer > 0) return;
    if (this.player.attackCooldown > 0) return;

    const wCfg = WEAPONS.find((w) => w.id === this.player.weaponId) || WEAPONS[0];
    this.player.attackCooldown = type === 'kick' ? 0.4 : wCfg.cooldown;
    this.player.attackAnim = 0.28;
    this.player.attackType = type;

    let chosenSide = side === 'left' ? -1 : 1;
    let bestRival = null;
    let bestDist = Infinity;

    for (const r of this.rivals) {
      if (r.knockdownTimer > 0) continue;
      const dz = Math.abs(r.z - this.player.z);
      const dx = r.laneX - this.player.laneX;
      if (dz < 2.8 && Math.abs(dx) < wCfg.reach + 0.7) {
        if (side === 'auto' || Math.sign(dx || 1) === chosenSide) {
          const dist = dz + Math.abs(dx);
          if (dist < bestDist) {
            bestDist = dist;
            bestRival = r;
          }
        }
      }
    }

    if (side === 'auto' && bestRival) {
      chosenSide = bestRival.laneX >= this.player.laneX ? 1 : -1;
    }
    this.player.attackSide = chosenSide;
    this.sound.playSwing();

    // Flash visible 3D slash arc on the attacked side
    const arc = this.player.model.slashArc;
    arc.visible = true;
    arc.rotation.y = chosenSide < 0 ? Math.PI * 0.55 : -Math.PI * 0.45;
    arc.material.color.setHex(this.player.weaponId === 'taser' ? 0x38bdf8 : 0xfbbf24);

    if (bestRival) {
      const combatMult = 1 + (this.saveState?.upgrades?.combat || 0) * 0.12;
      const dmg = (type === 'kick' ? 18 : wCfg.damage) * combatMult;
      const push = type === 'kick' ? 10.5 : wCfg.knockback;

      bestRival.hp -= dmg;
      bestRival.targetLaneX += chosenSide * (push * 0.34);
      bestRival.laneX += chosenSide * (push * 0.28);
      bestRival.windupTimer = 0;

      this.sound.playHit(this.player.weaponId);
      this.shakeAmount = 0.36;
      this.hitstopTimer = 0.042;
      this._spawnSparks(
        this.world.getRoadX(bestRival.z) + bestRival.laneX,
        this.world.getRoadY(bestRival.z) + 1.0,
        bestRival.z,
        this.player.weaponId === 'taser' ? 0x38bdf8 : 0xfbbf24,
        16
      );

      this.player.nitro = Math.min(this.player.maxNitro, this.player.nitro + 12);
      this.heat = Math.min(3, this.heat + 0.35 * (this.raceConfig?.policeAggro || 1));

      if (bestRival.hp <= 0) {
        this._knockdownRival(bestRival, chosenSide, true);
      }
    }
  }

  triggerParry() {
    if (this.mode !== 'racing' || !this.player || this.player.knockdownTimer > 0) return;
    if (this.player.parryTimer > 0) return;
    const bonus = (this.saveState?.upgrades?.combat || 0) * 0.04;
    this.player.parryTimer = 0.5 + bonus;
    this.sound.playSwing();
  }

  _knockdownRival(rival, dir, byPlayer = false) {
    rival.knockdownTimer = 2.1;
    rival.ejectVx = dir * (6 + Math.random() * 4);
    rival.ejectVy = 7.5;
    rival.speed *= 0.32;
    this.sound.playCrash();
    this._spawnSparks(
      this.world.getRoadX(rival.z) + rival.laneX,
      this.world.getRoadY(rival.z) + 0.8,
      rival.z,
      0xf97316,
      26
    );
    if (byPlayer) {
      this.takedowns++;
      this.heat = Math.min(3, this.heat + 0.75);
      this.player.nitro = Math.min(this.player.maxNitro, this.player.nitro + 30);
      this.onHudUpdate({ event: `HẠ GỤC ${rival.name}! +$150` });
    }
  }

  _knockdownPlayer() {
    if (this.player.invulnTimer > 0 || this.player.knockdownTimer > 0) return;
    this.player.knockdownTimer = 1.65;
    this.player.invulnTimer = 2.8;
    this.player.speed *= 0.28;
    this.player.vx = 0;
    this.player.heading = 0;
    this.player.hp = Math.max(25, this.player.hp - 22);
    this.shakeAmount = 0.7;
    this.sound.playCrash();
    this._spawnSparks(
      this.world.getRoadX(this.player.z) + this.player.laneX,
      this.world.getRoadY(this.player.z) + 0.7,
      this.player.z,
      0xef4444,
      26
    );
    this.onHudUpdate({ event: 'NGÃ XE! ĐANG HỒI PHỤC...' });
  }

  _spawnSparks(x, y, z, color, count = 12) {
    const geo = new THREE.BoxGeometry(0.07, 0.07, 0.32);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 15,
        vy: 3 + Math.random() * 9,
        vz: (Math.random() - 0.5) * 10,
        life: 0.35 + Math.random() * 0.25
      });
    }
  }

  _animate(now) {
    requestAnimationFrame(this._loop);
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.mode === 'garage') {
      this._updateGarage(rawDt);
    } else if (this.mode === 'countdown' || this.mode === 'racing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= rawDt;
      } else {
        this._updateRace(rawDt);
      }
    }

    if (this.useBloom) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _updateGarage(dt) {
    this.garageAngle += dt * 0.36;
    const radius = 3.35;
    this.camera.position.set(
      Math.sin(this.garageAngle) * radius,
      1.38,
      Math.cos(this.garageAngle) * radius
    );
    this.camera.lookAt(0, 0.7, 0);
  }

  _updateRace(dt) {
    const p = this.player;
    if (!p || !this.world) return;

    if (this.mode === 'countdown') {
      this.countdownTimer -= dt;
      const cInt = Math.ceil(this.countdownTimer);
      if (cInt < this.lastCountdownInt && cInt >= 1) {
        this.lastCountdownInt = cInt;
        this.sound.playCountdown(false);
        this.onHudUpdate({ countdown: cInt });
      }
      if (this.countdownTimer <= 0) {
        this.mode = 'racing';
        this.sound.playCountdown(true);
        this.onHudUpdate({ countdown: 'GO!' });
      }
      this._positionEntityOnRoad(p.model.root, p.z, p.laneX, 0);
      this._updateChaseCamera(dt, 0, false);
      return;
    }

    this.raceTime += dt;
    this.heat = Math.max(0, this.heat - dt * 0.04);

    // 1. Realistic Motorcycle Physics (Heading, Lateral Momentum, Suspension, Lean)
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.attackAnim > 0) {
      p.attackAnim -= dt;
      if (p.attackAnim <= 0) p.model.slashArc.visible = false;
    }
    if (p.parryTimer > 0) p.parryTimer -= dt;

    const usingNitro = this.input.nitro && p.nitro > 1 && p.knockdownTimer <= 0 && !this.input.brake;
    if (usingNitro) {
      const nitroDrain = 25 / (1 + (this.saveState?.upgrades?.nitro || 0) * 0.1);
      p.nitro = Math.max(0, p.nitro - nitroDrain * dt);
    } else {
      p.nitro = Math.min(p.maxNitro, p.nitro + 4.8 * dt);
    }

    if (p.knockdownTimer > 0) {
      p.knockdownTimer -= dt;
      p.speed = Math.max(8, p.speed - 28 * dt);
      p.z -= p.speed * dt;
      p.model.bikeTilt.rotation.z += dt * 9;
      p.model.bikeTilt.position.y = Math.abs(Math.sin(p.knockdownTimer * 8)) * 0.55;
      p.rider.rider.position.y = Math.sin((1.65 - p.knockdownTimer) * 2.5) * 1.4;
      if (p.knockdownTimer <= 0) {
        p.model.bikeTilt.rotation.z = 0;
        p.model.bikeTilt.position.y = 0;
        p.rider.rider.position.y = 0;
        p.hp = p.maxHp;
      }
    } else {
      const targetMax = p.maxSpeed * (usingNitro ? 1.28 : 1.0);
      if (this.input.brake) {
        p.speed = Math.max(12, p.speed - 48 * dt);
      } else if (this.input.throttle) {
        const accelBoost = usingNitro ? p.accel * 1.95 : p.accel;
        if (p.speed < targetMax) {
          p.speed = Math.min(targetMax, p.speed + accelBoost * dt);
        } else {
          p.speed = THREE.MathUtils.lerp(p.speed, targetMax, dt * 2.5);
        }
      } else {
        p.speed = Math.max(0, p.speed - 12 * dt);
      }

      // Smooth motorcycle heading & lateral momentum instead of linear rail-sliding
      const steerInput = this.input.steer;
      const targetHeading = -steerInput * 0.24 * (this.input.brake ? 1.35 : 1.0);
      p.heading = THREE.MathUtils.lerp(p.heading, targetHeading, dt * 8.5);
      const targetVx = -Math.sin(p.heading) * Math.max(22, p.speed * 0.85) * (p.cfg.turnSpeed / 2.35);
      p.vx = THREE.MathUtils.lerp(p.vx, targetVx, dt * 9.5);
      p.laneX += p.vx * dt;
      p.z -= Math.cos(p.heading) * p.speed * dt;

      // Turn front forks & handlebars
      p.model.frontSteering.rotation.y = THREE.MathUtils.lerp(
        p.model.frontSteering.rotation.y,
        -steerInput * 0.28,
        dt * 14
      );

      // Guardrail collision & off-shoulder shake
      const limit = ROAD_HALF_WIDTH - 0.72;
      if (Math.abs(p.laneX) > limit) {
        p.laneX = Math.sign(p.laneX) * limit;
        p.vx *= -0.35;
        p.heading *= 0.2;
        p.speed *= 0.96;
        this.shakeAmount = Math.max(this.shakeAmount, 0.16);
        if (Math.random() < 0.45) {
          this._spawnSparks(
            this.world.getRoadX(p.z) + p.laneX,
            this.world.getRoadY(p.z) + 0.4,
            p.z,
            0xfbbf24,
            3
          );
        }
      }

      // Deep realistic lean + suspension pitch (nose dive on brake, wheelie on nitro)
      const targetLean = -steerInput * 0.52;
      p.lean = THREE.MathUtils.lerp(p.lean, targetLean, dt * 11);
      p.model.bikeTilt.rotation.z = p.lean;

      const targetPitch = usingNitro ? 0.13 : this.input.brake ? -0.09 : p.parryTimer > 0 ? -0.08 : 0;
      p.pitch = THREE.MathUtils.lerp(p.pitch, targetPitch, dt * 9);
      p.model.bikeTilt.rotation.x = p.pitch;

      // Subtle high-speed suspension micro-bob
      p.model.bikeTilt.position.y = Math.sin(this.raceTime * 28) * 0.012 * (p.speed / p.maxSpeed);
      p.model.root.visible = p.invulnTimer > 0 ? Math.floor(p.invulnTimer * 16) % 2 === 0 : true;
    }

    for (const flame of p.model.nitroFlames) {
      flame.visible = usingNitro;
      if (usingNitro) flame.scale.set(1, 0.8 + Math.random() * 0.65, 1);
    }
    p.model.frontWheel.rotation.x -= p.speed * dt * 2.5;
    p.model.rearWheel.rotation.x -= p.speed * dt * 2.5;

    this._animateRiderCombat(p.rider, p.attackAnim, p.attackSide, p.attackType, p.parryTimer > 0);
    this._positionEntityOnRoad(p.model.root, p.z, p.laneX, p.heading);

    // 2. Rivals AI + Pack-Fighting + Ragdoll Ejection + Projected HUD Markers
    let threatLeft = false;
    let threatRight = false;
    let threatRear = false;
    const rivalMarkers = [];

    for (const r of this.rivals) {
      if (r.knockdownTimer > 0) {
        r.knockdownTimer -= dt;
        r.z -= r.speed * dt;
        r.model.bikeTilt.rotation.z += dt * 8.5;
        r.model.bikeTilt.position.y = Math.abs(Math.sin(r.knockdownTimer * 7)) * 0.35;
        // Separate rider ejection arc!
        r.rider.rider.position.x += r.ejectVx * dt * 0.45;
        r.rider.rider.position.y = Math.max(0, r.rider.rider.position.y + r.ejectVy * dt);
        r.ejectVy -= 18 * dt;
        r.rider.rider.rotation.x += dt * 6;
        if (r.knockdownTimer <= 0) {
          r.model.bikeTilt.rotation.z = 0;
          r.model.bikeTilt.position.y = 0;
          r.rider.rider.position.set(0, 0, 0);
          r.rider.rider.rotation.set(0, 0, 0);
          r.hp = r.maxHp;
          r.z = Math.min(r.z, p.z + 25);
        }
        this._positionEntityOnRoad(r.model.root, r.z, r.laneX, 0);
        continue;
      }

      const distDiff = p.z - r.z; // positive if rival is ahead
      let targetSpeed = r.baseMaxSpeed;
      if (distDiff < -40) targetSpeed *= 1.2;
      else if (distDiff > 60) targetSpeed *= 0.84;

      // Road Redemption style pack-fighting: briefly match speed when side-by-side
      if (Math.abs(distDiff) < 3.0 && Math.abs(r.laneX - p.laneX) < 3.2 && !usingNitro) {
        targetSpeed = THREE.MathUtils.lerp(targetSpeed, p.speed, 0.55);
      }

      r.speed = THREE.MathUtils.lerp(r.speed, targetSpeed, dt * 2.0);
      r.z -= r.speed * dt;

      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.4 + Math.random() * 2.0;
        r.targetLaneX = (Math.random() - 0.5) * (ROAD_HALF_WIDTH * 1.6);
      }

      for (const car of this.traffic) {
        const dz = r.z - car.z;
        if (dz > 0 && dz < 28 && Math.abs(r.laneX - car.laneX) < 1.9) {
          r.targetLaneX = car.laneX > 0 ? car.laneX - 3.0 : car.laneX + 3.0;
        }
      }

      const prevX = r.laneX;
      r.laneX = THREE.MathUtils.lerp(
        r.laneX,
        THREE.MathUtils.clamp(r.targetLaneX, -ROAD_HALF_WIDTH + 0.9, ROAD_HALF_WIDTH - 0.9),
        dt * 2.3
      );
      const vx = (r.laneX - prevX) / Math.max(dt, 0.001);
      r.lean = THREE.MathUtils.lerp(r.lean, THREE.MathUtils.clamp(-vx * 0.06, -0.42, 0.42), dt * 8);
      r.model.bikeTilt.rotation.z = r.lean;
      r.model.frontWheel.rotation.x -= r.speed * dt * 2.5;
      r.model.rearWheel.rotation.x -= r.speed * dt * 2.5;

      // Rival vs Player side-to-side physical bump
      const dzP = r.z - p.z;
      const dxP = r.laneX - p.laneX;
      if (Math.abs(dzP) < 1.7 && Math.abs(dxP) < 0.85 && p.knockdownTimer <= 0) {
        const pushDir = Math.sign(dxP || 1);
        r.laneX += pushDir * 0.45;
        p.laneX -= pushDir * 0.25;
        this.shakeAmount = Math.max(this.shakeAmount, 0.14);
      }

      if (dzP > 1.5 && dzP < 18 && Math.abs(dxP) < 3.2) threatRear = true;
      if (Math.abs(dzP) < 2.7 && Math.abs(dxP) < 2.8) {
        if (dxP < 0) threatLeft = true;
        else threatRight = true;

        if (r.attackCooldown > 0) r.attackCooldown -= dt;
        if (r.windupTimer > 0) {
          r.windupTimer -= dt;
          if (r.windupTimer <= 0 && p.knockdownTimer <= 0) {
            r.attackAnim = 0.25;
            r.attackCooldown = 1.8 + Math.random() * 1.4;
            if (p.parryTimer > 0) {
              this.sound.playParry();
              p.weaponId = r.weaponId;
              p.rider.setWeapon(r.weaponId);
              r.weaponId = 'fist';
              r.rider.setWeapon('fist');
              r.hp -= 38;
              this.hitstopTimer = 0.048;
              this._spawnSparks(
                this.world.getRoadX(r.z) + r.laneX,
                this.world.getRoadY(r.z) + 1.0,
                r.z,
                0x38bdf8,
                18
              );
              this.onHudUpdate({ event: `ĐỠ ĐÒN & CƯỚP VŨ KHÍ!`, weaponId: p.weaponId });
              if (r.hp <= 0) this._knockdownRival(r, dxP >= 0 ? 1 : -1, true);
            } else if (p.invulnTimer <= 0) {
              const armorFactor = 1 - (this.saveState?.upgrades?.armor || 0) * 0.07;
              p.hp -= 14 * armorFactor;
              p.laneX -= Math.sign(dxP || 1) * 1.1;
              this.shakeAmount = 0.42;
              this.sound.playHit(r.weaponId);
              if (p.hp <= 0) this._knockdownPlayer();
            }
          }
        } else if (r.attackCooldown <= 0 && p.knockdownTimer <= 0) {
          r.windupTimer = 0.52;
          r.windupSide = dxP > 0 ? -1 : 1;
        }
      }

      if (r.attackAnim > 0) r.attackAnim -= dt;
      this._animateRiderCombat(r.rider, r.attackAnim, r.windupSide, 'strike', false, r.windupTimer > 0);
      this._positionEntityOnRoad(r.model.root, r.z, r.laneX, 0);

      // Project nearby rival nameplate + HP bar to screen coordinates
      if (p.z - r.z > -4 && p.z - r.z < 36) {
        this._projVec.set(
          this.world.getRoadX(r.z) + r.laneX,
          this.world.getRoadY(r.z) + 2.05,
          r.z
        );
        this._projVec.project(this.camera);
        if (this._projVec.z < 1) {
          const sx = (this._projVec.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-this._projVec.y * 0.5 + 0.5) * window.innerHeight;
          rivalMarkers.push({
            id: r.id,
            name: r.name,
            hpPct: Math.max(0, r.hp / r.maxHp),
            windingUp: r.windupTimer > 0,
            x: sx,
            y: sy
          });
        }
      }
    }

    // 3. Traffic & Collisions
    for (const car of this.traffic) {
      car.z -= car.speed * dt;
      if (car.z > p.z + 35) {
        car.z = p.z - (220 + Math.random() * 140);
      } else if (car.z < p.z - 380) {
        car.z = p.z - (180 + Math.random() * 80);
      }

      const yaw = car.oncoming ? Math.PI : 0;
      this._positionEntityOnRoad(car.group, car.z, car.laneX, yaw);

      if (p.knockdownTimer <= 0 && p.invulnTimer <= 0) {
        const dz = Math.abs(p.z - car.z);
        const dx = Math.abs(p.laneX - car.laneX);
        if (dz < car.length * 0.5 + 0.7 && dx < car.width * 0.5 + 0.35) {
          this._knockdownPlayer();
        }
      }

      for (const r of this.rivals) {
        if (r.knockdownTimer > 0) continue;
        const dz = Math.abs(r.z - car.z);
        const dx = Math.abs(r.laneX - car.laneX);
        if (dz < car.length * 0.5 + 0.65 && dx < car.width * 0.5 + 0.3) {
          this._knockdownRival(r, r.laneX > car.laneX ? 1 : -1, Math.abs(r.laneX - p.laneX) < 4);
        }
      }
    }

    // 4. Police Pursuit
    let policeProx = 0;
    const activeCops = this.heat >= 1 ? (this.heat >= 2 ? 2 : 1) : 0;
    for (let i = 0; i < this.police.length; i++) {
      const cop = this.police[i];
      if (i < activeCops) {
        if (!cop.active) {
          cop.active = true;
          cop.group.visible = true;
          cop.z = p.z + 42 + i * 18;
          cop.speed = p.speed + 10;
        }
        const dz = cop.z - p.z;
        const targetS = dz > 6 ? p.maxSpeed * 1.18 : p.speed + 3;
        cop.speed = THREE.MathUtils.lerp(cop.speed, targetS, dt * 2.5);
        cop.z -= cop.speed * dt;
        cop.laneX = THREE.MathUtils.lerp(cop.laneX, p.laneX + (i === 0 ? -1.4 : 1.4), dt * 1.6);

        const flash = Math.floor(this.raceTime * 10) % 2 === 0;
        if (cop.sirenL) cop.sirenL.material.emissiveIntensity = flash ? 4.5 : 0.2;
        if (cop.sirenR) cop.sirenR.material.emissiveIntensity = flash ? 0.2 : 4.5;

        this._positionEntityOnRoad(cop.group, cop.z, cop.laneX, 0);

        const dist = Math.abs(cop.z - p.z);
        if (dist < 45) policeProx = Math.max(policeProx, 1 - dist / 45);
        if (dist < 14 && cop.z > p.z) threatRear = true;

        if (p.knockdownTimer <= 0 && p.invulnTimer <= 0 && dist < 2.6 && Math.abs(cop.laneX - p.laneX) < 1.35) {
          p.hp -= 18;
          p.laneX += p.laneX > cop.laneX ? 1.5 : -1.5;
          this.shakeAmount = 0.5;
          this.sound.playCrash();
          if (p.hp <= 0) this._knockdownPlayer();
        }
      } else {
        cop.active = false;
        cop.group.visible = false;
      }
    }

    // 5. Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 22 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 2));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    this.world.update(p.z);
    this._updateChaseCamera(dt, p.speed / p.maxSpeed, usingNitro);
    this.sound.updateRaceAudio(p.speed / p.maxSpeed, usingNitro, true, policeProx);

    const dist = Math.min(this.raceConfig.length, Math.max(0, -p.z));
    let rank = 1;
    for (const r of this.rivals) {
      if (r.z < p.z) rank++;
    }

    this.onHudUpdate({
      speedKmh: Math.round(p.speed * 3.6),
      gear: Math.min(6, Math.max(1, Math.ceil((p.speed / p.maxSpeed) * 6))),
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      nitro: Math.round(p.nitro),
      maxNitro: p.maxNitro,
      rank,
      totalRacers: this.rivals.length + 1,
      progress: dist / this.raceConfig.length,
      heat: Math.floor(this.heat),
      takedowns: this.takedowns,
      weaponId: p.weaponId,
      usingNitro,
      threatLeft,
      threatRight,
      threatRear,
      rivalMarkers
    });

    if (-p.z >= this.raceConfig.length) {
      this.mode = 'finished';
      this.sound.updateRaceAudio(0, false, false, 0);
      this.sound.playParry();
      this.onRaceEnd({
        rank,
        time: this.raceTime,
        takedowns: this.takedowns,
        track: this.raceConfig
      });
    }
  }

  _animateRiderCombat(rider, animTimer, side, type, isParry, isWindup = false) {
    if (isParry) {
      rider.torsoPivot.rotation.x = -0.95;
      rider.leftArm.rotation.x = -0.5;
      rider.rightArm.rotation.x = -0.5;
      return;
    }
    rider.torsoPivot.rotation.x = -0.52;

    if (isWindup) {
      const arm = side < 0 ? rider.leftArm : rider.rightArm;
      arm.rotation.z = side * 1.15;
      arm.rotation.x = -0.85;
      return;
    }

    if (animTimer > 0) {
      const swing = Math.sin((animTimer / 0.28) * Math.PI);
      if (type === 'kick') {
        const leg = side < 0 ? rider.leftLeg : rider.rightLeg;
        leg.rotation.z = side * swing * 1.2;
        rider.leftArm.rotation.z = 0;
        rider.rightArm.rotation.z = 0;
      } else {
        const arm = side < 0 ? rider.leftArm : rider.rightArm;
        arm.rotation.z = side * swing * 1.4;
        arm.rotation.x = swing * 0.65;
        rider.leftLeg.rotation.z = 0;
        rider.rightLeg.rotation.z = 0;
      }
    } else {
      rider.leftArm.rotation.set(0, 0, 0);
      rider.rightArm.rotation.set(0, 0, 0);
      rider.leftLeg.rotation.set(0, 0, 0);
      rider.rightLeg.rotation.set(0, 0, 0);
    }
  }

  _positionEntityOnRoad(obj, z, laneX, extraYaw = 0) {
    const cx = this.world.getRoadX(z);
    const cy = this.world.getRoadY(z);
    const slope = this.world.getRoadSlopeX(z);
    const roadYaw = -Math.atan(slope);
    obj.position.set(cx + laneX, cy, z);
    obj.rotation.y = roadYaw + extraYaw;
  }

  _updateChaseCamera(dt, speedRatio, isNitro) {
    const p = this.player;
    const roadX = this.world.getRoadX(p.z);
    const roadY = this.world.getRoadY(p.z);
    const slope = this.world.getRoadSlopeX(p.z);

    const targetFov = 72 + speedRatio * 14 + (isNitro ? 10 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
    this.camera.updateProjectionMatrix();

    if (this.shakeAmount > 0) {
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.2);
    }
    const sx = (Math.random() - 0.5) * this.shakeAmount * 0.45;
    const sy = (Math.random() - 0.5) * this.shakeAmount * 0.45;

    // Low, visceral Road-Rash-style chase camera
    const camBack = isNitro ? 3.35 : 3.75;
    const camZ = p.z + camBack;
    const camX = this.world.getRoadX(camZ) + p.laneX * 0.88 + sx;
    const camY = this.world.getRoadY(camZ) + 1.56 + sy;

    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 15));
    this.camera.lookAt(
      roadX + p.laneX * 0.92 - slope * 6,
      roadY + 1.05,
      p.z - 14
    );
    // Subtle camera lean into turns
    this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, -p.lean * 0.22, dt * 8);
  }
}
