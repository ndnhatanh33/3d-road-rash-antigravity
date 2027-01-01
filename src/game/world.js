import * as THREE from 'three';
import { createRoadTextures, createSkyTexture, createBuildingTexture } from './textures.js';

export const ROAD_HALF_WIDTH = 7.4;
const SEG_LENGTH = 16;
const VISIBLE_SEGS = 28;
const BACK_SEGS = 3;

export class RaceWorld {
  constructor(scene, trackConfig) {
    this.scene = scene;
    this.track = trackConfig;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.roadTex = createRoadTextures(trackConfig.theme);
    this.roadTex.map.repeat.set(1, 1);
    this.roadTex.roughnessMap.repeat.set(1, 1);

    this.segments = [];
    this.finishArch = null;
    this.skyDome = null;
    this.waterMesh = null;
    this.sunMesh = null;
    this.lastBaseIdx = -999;

    this._buildSkyAndLighting();
    this._buildGroundAndWater();
    this._buildSegments();
    this._buildFinishArch();
  }

  // Analytical smooth curves & rolling hills
  getRoadX(z) {
    const d = -z; // forward is -z
    if (d < 120) return 0;
    const t = d - 120;
    if (this.track.theme === 'coastal') {
      return Math.sin(t * 0.0042) * 26 + Math.sin(t * 0.0017) * 18;
    } else if (this.track.theme === 'neon') {
      return Math.sin(t * 0.0055) * 22 + Math.cos(t * 0.0024) * 16;
    }
    return Math.sin(t * 0.0048) * 30 + Math.sin(t * 0.0021) * 20;
  }

  getRoadSlopeX(z) {
    const eps = 0.5;
    return (this.getRoadX(z - eps) - this.getRoadX(z + eps)) / (2 * eps);
  }

  getRoadY(z) {
    const d = -z;
    if (d < 150) return 0;
    const t = d - 150;
    if (this.track.theme === 'neon') {
      return Math.sin(t * 0.006) * 2.2;
    }
    return Math.sin(t * 0.005) * 4.2 + Math.sin(t * 0.011) * 1.4;
  }

  _buildSkyAndLighting() {
    this.scene.fog = new THREE.FogExp2(this.track.fogColor, 0.0034);

    const skyTex = createSkyTexture(this.track.skyTop, this.track.skyMid, this.track.skyHorizon);
    const skyGeo = new THREE.SphereGeometry(520, 32, 24);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyDome);

    // Glowing Sun / Moon disc on the horizon
    const sunColor = this.track.theme === 'neon' ? 0x38bdf8 : 0xfde047;
    this.sunMesh = new THREE.Mesh(
      new THREE.CircleGeometry(38, 32),
      new THREE.MeshBasicMaterial({ color: sunColor, fog: false })
    );
    this.group.add(this.sunMesh);

    const hemi = new THREE.HemisphereLight(this.track.sunColor, this.track.ambientColor, 1.15);
    this.group.add(hemi);

    const dirLight = new THREE.DirectionalLight(this.track.sunColor, 2.2);
    dirLight.position.set(45, 70, -60);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 220;
    const d = 32;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.dirLight = dirLight;
    this.group.add(dirLight);
    this.group.add(dirLight.target);
  }

  _buildGroundAndWater() {
    const floorColor =
      this.track.theme === 'coastal' ? 0x164e63 : this.track.theme === 'neon' ? 0x050811 : 0x451a03;
    const floorGeo = new THREE.PlaneGeometry(1200, 1200);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: this.track.hasOcean ? 0.18 : 0.9,
      metalness: this.track.hasOcean ? 0.65 : 0.05
    });
    this.waterMesh = new THREE.Mesh(floorGeo, floorMat);
    this.waterMesh.position.y = -8;
    this.group.add(this.waterMesh);
  }

  _buildSegments() {
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex.map,
      roughnessMap: this.roadTex.roughnessMap,
      roughness: this.track.theme === 'neon' ? 0.42 : 0.68,
      metalness: 0.12
    });

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.3
    });

    const postMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.6,
      roughness: 0.4
    });

    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: this.track.theme === 'neon' ? 0x38bdf8 : 0xfef08a,
      emissiveIntensity: 3.0
    });

    const buildingTex = createBuildingTexture(this.track.theme === 'neon' ? '#22d3ee' : '#fb923c');
    const buildingMat = new THREE.MeshStandardMaterial({
      map: buildingTex,
      emissiveMap: buildingTex,
      emissive: 0xffffff,
      emissiveIntensity: this.track.theme === 'neon' ? 0.9 : 0.4,
      roughness: 0.4
    });

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });

    for (let i = 0; i < VISIBLE_SEGS + BACK_SEGS; i++) {
      const segGroup = new THREE.Group();

      // Road quad mesh (we will update its vertices per segment!)
      const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, SEG_LENGTH, 4, 4);
      roadGeo.rotateX(-Math.PI / 2);
      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.receiveShadow = true;
      segGroup.add(roadMesh);

      // Guardrails left & right
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, SEG_LENGTH + 0.4), railMat);
      const railR = railL.clone();
      segGroup.add(railL, railR);

      // Streetlamp every 2 segments
      const hasLamp = i % 2 === 0;
      let lampL = null;
      let lampR = null;
      if (hasLamp) {
        const makeLamp = (side) => {
          const lg = new THREE.Group();
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), postMat);
          pole.position.y = 3.1;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), postMat);
          arm.position.set(-side * 0.85, 6.1, 0);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.28), lampGlowMat);
          bulb.position.set(-side * 1.5, 6.02, 0);
          lg.add(pole, arm, bulb);
          return lg;
        };
        lampL = makeLamp(-1);
        lampR = makeLamp(1);
        segGroup.add(lampL, lampR);
      }

      // Roadside Scenery
      const props = [];
      if (this.track.theme === 'neon') {
        for (const side of [-1, 1]) {
          const h = 24 + Math.random() * 44;
          const w = 10 + Math.random() * 10;
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), buildingMat);
          b.userData = { side, baseOffset: 16 + Math.random() * 14, yOffset: h / 2 - 4 };
          segGroup.add(b);
          props.push(b);
        }
      } else if (this.track.theme === 'coastal') {
        const palmSide = i % 2 === 0 ? -1 : 1;
        const palm = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 7, 10), trunkMat);
        trunk.position.y = 3.5;
        trunk.rotation.z = palmSide * -0.14;
        palm.add(trunk);
        for (let f = 0; f < 6; f++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 6), leafMat);
          frond.position.set(palmSide * 0.5, 6.9, 0);
          frond.rotation.z = Math.PI * 0.42;
          frond.rotation.y = (f * Math.PI * 2) / 6;
          palm.add(frond);
        }
        palm.userData = { side: palmSide, baseOffset: 10.5, yOffset: 0 };
        segGroup.add(palm);
        props.push(palm);
      } else {
        // Canyon mesas
        for (const side of [-1, 1]) {
          const h = 14 + Math.random() * 26;
          const mesa = new THREE.Mesh(new THREE.CylinderGeometry(6 + Math.random() * 5, 11 + Math.random() * 6, h, 7), rockMat);
          mesa.userData = { side, baseOffset: 22 + Math.random() * 14, yOffset: h / 2 - 3 };
          segGroup.add(mesa);
          props.push(mesa);
        }
      }

      this.group.add(segGroup);
      this.segments.push({ segGroup, roadMesh, railL, railR, lampL, lampR, props });
    }
  }

  _buildFinishArch() {
    const arch = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2
    });

    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.5, 0.9), pillarMat);
      p.position.set(side * (ROAD_HALF_WIDTH + 0.8), 4.25, 0);
      arch.add(p);
    }

    const banner = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 2.5, 1.8, 0.7), pillarMat);
    banner.position.y = 8.0;
    arch.add(banner);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 1.8, 0.35, 0.8), glowMat);
    strip.position.y = 7.3;
    arch.add(strip);

    const finishZ = -this.track.length;
    arch.position.set(this.getRoadX(finishZ), this.getRoadY(finishZ), finishZ);
    arch.rotation.y = -Math.atan(this.getRoadSlopeX(finishZ));
    this.finishArch = arch;
    this.group.add(arch);
  }

  update(playerZ) {
    // Keep sky, sun, water, and directional shadow centered around player
    this.skyDome.position.set(this.getRoadX(playerZ), 0, playerZ);
    this.waterMesh.position.set(this.getRoadX(playerZ), -10, playerZ - 150);
    this.sunMesh.position.set(this.getRoadX(playerZ) + 35, 48, playerZ - 380);
    this.sunMesh.lookAt(this.getRoadX(playerZ), 4, playerZ);

    this.dirLight.position.set(this.getRoadX(playerZ) + 30, 55, playerZ - 30);
    this.dirLight.target.position.set(this.getRoadX(playerZ), 0, playerZ - 20);

    const baseIdx = Math.floor(-playerZ / SEG_LENGTH) - BACK_SEGS;
    if (baseIdx === this.lastBaseIdx) return;
    this.lastBaseIdx = baseIdx;

    for (let i = 0; i < this.segments.length; i++) {
      const segIdx = baseIdx + i;
      const zStart = -segIdx * SEG_LENGTH;
      const zEnd = -(segIdx + 1) * SEG_LENGTH;
      const zMid = (zStart + zEnd) * 0.5;

      const seg = this.segments[i];
      // Deform road vertices smoothly along getRoadX / getRoadY
      const pos = seg.roadMesh.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        // PlaneGeometry after rotateX(-PI/2) has local x in [-W/2, W/2], local z in [-SEG/2, SEG/2]
        const localX = ((v % 5) / 4 - 0.5) * (ROAD_HALF_WIDTH * 2);
        const row = Math.floor(v / 5);
        const fracZ = row / 4; // 0 to 1
        const worldZ = THREE.MathUtils.lerp(zStart, zEnd, fracZ);
        const cx = this.getRoadX(worldZ);
        const cy = this.getRoadY(worldZ);
        pos.setXYZ(v, cx + localX, cy, worldZ);
      }
      pos.needsUpdate = true;
      seg.roadMesh.geometry.computeVertexNormals();

      const xMid = this.getRoadX(zMid);
      const yMid = this.getRoadY(zMid);
      const yaw = -Math.atan(this.getRoadSlopeX(zMid));

      seg.railL.position.set(xMid - ROAD_HALF_WIDTH - 0.45, yMid + 0.5, zMid);
      seg.railL.rotation.y = yaw;
      seg.railR.position.set(xMid + ROAD_HALF_WIDTH + 0.45, yMid + 0.5, zMid);
      seg.railR.rotation.y = yaw;

      if (seg.lampL) {
        seg.lampL.position.set(xMid - ROAD_HALF_WIDTH - 1.1, yMid, zMid);
        seg.lampL.rotation.y = yaw;
        seg.lampR.position.set(xMid + ROAD_HALF_WIDTH + 1.1, yMid, zMid);
        seg.lampR.rotation.y = yaw;
      }

      for (const p of seg.props) {
        p.position.set(xMid + p.userData.side * p.userData.baseOffset, yMid + p.userData.yOffset, zMid);
        p.rotation.y = yaw;
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.roadTex.map.dispose();
    this.roadTex.roughnessMap.dispose();
  }
}
