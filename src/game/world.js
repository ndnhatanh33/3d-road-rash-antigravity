import * as THREE from 'three';
import {
  createRoadTextures,
  createTerrainTexture,
  createSkyTexture,
  createBuildingTexture,
  createHighwaySignTexture
} from './textures.js';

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
    this.terrainTex = createTerrainTexture(trackConfig.theme);
    this.skyTex = createSkyTexture(trackConfig.skyTop, trackConfig.skyMid, trackConfig.skyHorizon);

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

  getRoadX(z) {
    const d = -z;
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
    this.scene.fog = new THREE.FogExp2(this.track.fogColor, 0.0028);

    const skyGeo = new THREE.SphereGeometry(540, 36, 24);
    const skyMat = new THREE.MeshBasicMaterial({ map: this.skyTex, side: THREE.BackSide, fog: false });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyDome);

    const sunColor = this.track.theme === 'neon' ? 0x38bdf8 : 0xfef08a;
    this.sunMesh = new THREE.Mesh(
      new THREE.CircleGeometry(36, 36),
      new THREE.MeshBasicMaterial({ color: sunColor, fog: false })
    );
    this.group.add(this.sunMesh);

    const hemi = new THREE.HemisphereLight(this.track.sunColor, this.track.ambientColor, 1.0);
    this.group.add(hemi);

    const dirLight = new THREE.DirectionalLight(this.track.sunColor, 2.4);
    dirLight.position.set(45, 70, -60);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 200;
    const d = 30;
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
      this.track.theme === 'coastal' ? 0x0e4f66 : this.track.theme === 'neon' ? 0x050811 : 0x5c2810;
    const floorGeo = new THREE.PlaneGeometry(1400, 1400);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: this.track.hasOcean ? 0.14 : 0.9,
      metalness: this.track.hasOcean ? 0.72 : 0.05
    });
    this.waterMesh = new THREE.Mesh(floorGeo, floorMat);
    this.waterMesh.position.y = -6.5;
    this.group.add(this.waterMesh);
  }

  _buildSegments() {
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex.map,
      roughnessMap: this.roadTex.roughnessMap,
      normalMap: this.roadTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: this.track.theme === 'neon' ? 0.36 : 0.62,
      metalness: 0.16,
      envMapIntensity: 1.25
    });

    const shoulderMat = new THREE.MeshStandardMaterial({
      map: this.terrainTex,
      roughness: 0.92,
      metalness: 0.02
    });

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.25
    });

    const postMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.38
    });

    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: this.track.theme === 'neon' ? 0x38bdf8 : 0xfef08a,
      emissiveIntensity: 3.2
    });

    const buildingTex = createBuildingTexture(this.track.theme === 'neon' ? '#22d3ee' : '#fb923c');
    const buildingMat = new THREE.MeshStandardMaterial({
      map: buildingTex,
      emissiveMap: buildingTex,
      emissive: 0xffffff,
      emissiveIntensity: this.track.theme === 'neon' ? 0.95 : 0.45,
      roughness: 0.35
    });

    const signLabel =
      this.track.theme === 'coastal'
        ? 'PACIFIC COAST HWY 1'
        : this.track.theme === 'neon'
        ? 'METROPOLIS EXPRESSWAY'
        : 'RED ROCK CANYON 66';
    const signMat = new THREE.MeshStandardMaterial({
      map: createHighwaySignTexture(signLabel),
      emissive: 0xffffff,
      emissiveIntensity: 0.22,
      roughness: 0.35
    });

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 });

    for (let i = 0; i < VISIBLE_SEGS + BACK_SEGS; i++) {
      const segGroup = new THREE.Group();

      // Road mesh
      const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, SEG_LENGTH, 4, 4);
      roadGeo.rotateX(-Math.PI / 2);
      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.receiveShadow = true;
      segGroup.add(roadMesh);

      // Left & Right Ground Shoulders / Embankments (26m wide each side)
      const shGeoL = new THREE.PlaneGeometry(26, SEG_LENGTH, 2, 4);
      shGeoL.rotateX(-Math.PI / 2);
      const shoulderL = new THREE.Mesh(shGeoL, shoulderMat);
      shoulderL.receiveShadow = true;

      const shGeoR = new THREE.PlaneGeometry(26, SEG_LENGTH, 2, 4);
      shGeoR.rotateX(-Math.PI / 2);
      const shoulderR = new THREE.Mesh(shGeoR, shoulderMat);
      shoulderR.receiveShadow = true;
      segGroup.add(shoulderL, shoulderR);

      // Guardrails
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, SEG_LENGTH + 0.4), railMat);
      const railR = railL.clone();
      segGroup.add(railL, railR);

      // Streetlamps
      const hasLamp = i % 2 === 0;
      let lampL = null;
      let lampR = null;
      if (hasLamp) {
        const makeLamp = (side) => {
          const lg = new THREE.Group();
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.4, 8), postMat);
          pole.position.y = 3.2;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.1), postMat);
          arm.position.set(-side * 0.95, 6.3, 0);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.3), lampGlowMat);
          bulb.position.set(-side * 1.65, 6.22, 0);
          lg.add(pole, arm, bulb);
          return lg;
        };
        lampL = makeLamp(-1);
        lampR = makeLamp(1);
        segGroup.add(lampL, lampR);
      }

      // Overhead Highway Gantry every 9 segments
      let gantry = null;
      if (i % 9 === 4) {
        gantry = new THREE.Group();
        for (const side of [-1, 1]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.6, 10), postMat);
          p.position.set(side * (ROAD_HALF_WIDTH + 1.2), 3.8, 0);
          gantry.add(p);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 2.8, 0.35, 0.35), postMat);
        beam.position.y = 7.5;
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.8, 0.16), signMat);
        signBoard.position.set(0, 7.2, 0.25);
        gantry.add(beam, signBoard);
        segGroup.add(gantry);
      }

      // Scenery Props
      const props = [];
      if (this.track.theme === 'neon') {
        for (const side of [-1, 1]) {
          const h = 28 + Math.random() * 48;
          const w = 11 + Math.random() * 10;
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), buildingMat);
          b.userData = { side, baseOffset: 17 + Math.random() * 14, yOffset: h / 2 - 4 };
          segGroup.add(b);
          props.push(b);
        }
      } else if (this.track.theme === 'coastal') {
        const palmSide = i % 2 === 0 ? -1 : 1;
        const palm = new THREE.Group();
        for (let k = 0; k < 5; k++) {
          const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - k * 0.025, 0.28 - k * 0.025, 1.6, 8), trunkMat);
          seg.position.set(palmSide * (k * 0.18), 0.8 + k * 1.45, 0);
          seg.rotation.z = palmSide * -0.1;
          palm.add(seg);
        }
        for (let f = 0; f < 7; f++) {
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 3.1), leafMat);
          frond.position.set(palmSide * 0.72, 7.3, 0);
          frond.rotation.y = (f * Math.PI * 2) / 7;
          frond.rotation.x = 0.42;
          palm.add(frond);
        }
        palm.userData = { side: palmSide, baseOffset: 10.8, yOffset: 0 };
        segGroup.add(palm);
        props.push(palm);
      } else {
        for (const side of [-1, 1]) {
          const h = 16 + Math.random() * 28;
          const mesa = new THREE.Mesh(
            new THREE.CylinderGeometry(5 + Math.random() * 5, 12 + Math.random() * 6, h, 8),
            rockMat
          );
          mesa.userData = { side, baseOffset: 22 + Math.random() * 14, yOffset: h / 2 - 3 };
          segGroup.add(mesa);
          props.push(mesa);
        }
      }

      this.group.add(segGroup);
      this.segments.push({
        segGroup,
        roadMesh,
        shoulderL,
        shoulderR,
        railL,
        railR,
        lampL,
        lampR,
        gantry,
        props
      });
    }
  }

  _buildFinishArch() {
    const arch = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.5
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
    this.skyDome.position.set(this.getRoadX(playerZ), 0, playerZ);
    this.waterMesh.position.set(this.getRoadX(playerZ), -8.5, playerZ - 150);
    this.sunMesh.position.set(this.getRoadX(playerZ) + 35, 48, playerZ - 390);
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

      // Update road vertices
      const pos = seg.roadMesh.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const localX = ((v % 5) / 4 - 0.5) * (ROAD_HALF_WIDTH * 2);
        const row = Math.floor(v / 5);
        const fracZ = row / 4;
        const worldZ = THREE.MathUtils.lerp(zStart, zEnd, fracZ);
        pos.setXYZ(v, this.getRoadX(worldZ) + localX, this.getRoadY(worldZ), worldZ);
      }
      pos.needsUpdate = true;
      seg.roadMesh.geometry.computeVertexNormals();

      // Update left & right shoulders seamlessly
      const updateShoulder = (mesh, side) => {
        const sPos = mesh.geometry.attributes.position;
        for (let v = 0; v < sPos.count; v++) {
          const col = v % 3;
          const row = Math.floor(v / 3);
          const fracZ = row / 4;
          const worldZ = THREE.MathUtils.lerp(zStart, zEnd, fracZ);
          const innerX = side * ROAD_HALF_WIDTH;
          const outerX = side * (ROAD_HALF_WIDTH + 26);
          const localX = THREE.MathUtils.lerp(side < 0 ? outerX : innerX, side < 0 ? innerX : outerX, col / 2);
          const dropY = col === (side < 0 ? 0 : 2) ? -1.4 : -0.04;
          sPos.setXYZ(v, this.getRoadX(worldZ) + localX, this.getRoadY(worldZ) + dropY, worldZ);
        }
        sPos.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
      };
      updateShoulder(seg.shoulderL, -1);
      updateShoulder(seg.shoulderR, 1);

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

      if (seg.gantry) {
        seg.gantry.position.set(xMid, yMid, zMid);
        seg.gantry.rotation.y = yaw;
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
    this.roadTex.normalMap.dispose();
    this.terrainTex.dispose();
    this.skyTex.dispose();
  }
}
