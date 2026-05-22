import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const SPAIN_CENTER_LAT = 40.0;
const SPAIN_CENTER_LON = -3.0;
const SCALE = 4.2;
const GROUND_SIZE = 120;

function project(lat, lon) {
  const x = (lon - SPAIN_CENTER_LON) * SCALE;
  const z = (lat - SPAIN_CENTER_LAT) * SCALE;
  return { x, z };
}

const CITIES = [
  { name: 'Madrid', lat: 40.4168, lon: -3.7038, size: 0.7 },
  { name: 'Barcelona', lat: 41.3874, lon: 2.1686, size: 0.6 },
  { name: 'Valencia', lat: 39.4699, lon: -0.3763, size: 0.5 },
  { name: 'Zaragoza', lat: 41.6488, lon: -0.8891, size: 0.45 },
  { name: 'Sevilla', lat: 37.3891, lon: -5.9845, size: 0.5 },
  { name: 'Bilbao', lat: 43.2630, lon: -2.9350, size: 0.45 },
  { name: 'M\u00e1laga', lat: 36.7213, lon: -4.4214, size: 0.4 },
  { name: 'Murcia', lat: 37.9922, lon: -1.1307, size: 0.35 },
  { name: 'Alicante', lat: 38.3452, lon: -0.4810, size: 0.35 },
  { name: 'Huesca', lat: 42.1382, lon: -0.4089, size: 0.3 },
  { name: 'Teruel', lat: 40.3450, lon: -1.1070, size: 0.4 },
  { name: 'Alca\u00f1iz', lat: 41.0500, lon: -0.1333, size: 0.35 },
  { name: 'Pamplona', lat: 42.8125, lon: -1.6458, size: 0.35 },
  { name: 'Valladolid', lat: 41.6523, lon: -4.7245, size: 0.35 },
  { name: 'La Coru\u00f1a', lat: 43.3714, lon: -8.3960, size: 0.35 },
  { name: 'Granada', lat: 37.1773, lon: -3.5986, size: 0.35 },
];

const SPAIN_OUTLINE = [
  [43.8, -8.6],[43.6, -8.2],[43.5, -7.8],[43.5, -7.3],[43.5, -6.8],
  [43.5, -6.2],[43.5, -5.5],[43.5, -5.0],[43.4, -4.5],[43.3, -4.0],
  [43.2, -3.5],[43.1, -3.0],[43.0, -2.5],[42.9, -2.0],[42.8, -1.5],
  [42.7, -1.0],[42.6, -0.5],[42.5, 0.0],[42.4, 0.5],[42.3, 1.0],
  [42.2, 1.5],[42.0, 2.0],[41.8, 2.5],[41.6, 3.0],[41.4, 3.2],
  [41.0, 3.3],[40.5, 3.2],[40.0, 3.0],[39.8, 2.5],[39.6, 2.0],
  [39.5, 1.5],[39.4, 1.0],[39.3, 0.5],[39.2, 0.0],[39.1, -0.5],
  [39.0, -1.0],[38.9, -1.5],[38.8, -2.0],[38.7, -2.5],[38.6, -3.0],
  [38.5, -3.5],[38.4, -4.0],[38.3, -4.5],[38.0, -5.0],
  [37.5, -5.5],[37.3, -6.0],[37.2, -6.5],[37.1, -7.0],
  [37.0, -7.5],[36.8, -7.8],[36.6, -8.0],[36.4, -8.3],[36.2, -8.5],
  [36.0, -8.7],[36.2, -8.9],[36.5, -9.0],[36.8, -9.2],[37.0, -9.5],
  [37.2, -9.3],[37.5, -9.0],[37.8, -8.8],[38.0, -8.6],
  [38.5, -8.5],[39.0, -8.5],[39.5, -8.6],[39.8, -8.7],[40.0, -8.8],
  [40.2, -8.9],[40.5, -9.0],[40.8, -9.1],[41.0, -9.0],
  [41.2, -8.8],[41.4, -8.7],[41.6, -8.8],[41.8, -8.9],
  [42.0, -8.8],[42.2, -8.6],[42.4, -8.5],[42.6, -8.6],[42.8, -8.7],
  [43.0, -8.8],[43.2, -8.7],[43.4, -8.6],[43.6, -8.8],[43.8, -8.6],
];

export class SpainMapScene {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.controls = null;
    this.clock = new THREE.Clock();
    this.cityMarkers = [];
    this.buildingMeshes = [];
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.clickableObjects = [];
    this.currentBuildings = [];
    this.onBuildingClick = null;
    this.onSearchResult = null;
    this.initialized = false;
    this.flyAnimating = false;
    this.buildingLabels = [];
  }

  async init() {
    if (this.initialized) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060a12);
    this.scene.fog = new THREE.FogExp2(0x060a12, 0.003);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    this.camera.position.set(0, 55, 45);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2.2;
    this.controls.minPolarAngle = Math.PI / 6;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 90;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.2, 0.85);
    this.composer.addPass(bloom);
    this.composer.addPass(new OutputPass());

    this._buildLights();
    this._buildGround();
    this._buildSpainOutline();
    this._buildCityMarkers();
    this._buildConnectionLines();
    this._buildAtmosphere();

    this.container.addEventListener('click', (e) => this._handleClick(e));
    this.initialized = true;
    this._animate();

    window.addEventListener('resize', () => this.resize());
  }

  _buildLights() {
    const ambient = new THREE.AmbientLight(0x223355, 0.4);
    this.scene.add(ambient);
    const hemi = new THREE.HemisphereLight(0x4488cc, 0x0a0e17, 0.3);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0x88bbff, 0.6);
    dir.position.set(20, 40, 10);
    this.scene.add(dir);
  }

  _buildGround() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(512, 512, 0, 512, 512, 512);
    grad.addColorStop(0, 'rgba(8,16,30,1)');
    grad.addColorStop(0.6, 'rgba(5,12,25,0.95)');
    grad.addColorStop(1, 'rgba(2,6,15,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 8000; i++) {
      const v = Math.floor(Math.random() * 20) - 10;
      ctx.fillStyle = `rgb(${8+v},${14+v},${26+v})`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1, 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(GROUND_SIZE, 80),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(GROUND_SIZE * 1.6, 40, 0x1a2a3a, 0x0d1a2a);
    grid.position.y = 0.001;
    grid.material.transparent = true;
    grid.material.opacity = 0.3;
    this.scene.add(grid);
  }

  _buildSpainOutline() {
    const points = SPAIN_OUTLINE.map(([lat, lon]) => {
      const p = project(lat, lon);
      return new THREE.Vector3(p.x, 0.01, p.z);
    });

    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.25,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);

    const innerPoints = points.map(p => p.clone());
    const shapeGeo = new THREE.BufferGeometry().setFromPoints(innerPoints);
    const shapeMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shape = new THREE.Mesh(shapeGeo, shapeMat);
    shape.position.y = 0.005;
    this.scene.add(shape);

    const glowMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.08,
    });
    const glowLine = new THREE.Line(geo.clone(), glowMat);
    glowLine.position.y = -0.02;
    glowLine.scale.set(1.02, 1, 1.02);
    this.scene.add(glowLine);
  }

  _buildCityMarkers() {
    CITIES.forEach((city, idx) => {
      const p = project(city.lat, city.lon);
      const group = new THREE.Group();
      group.position.set(p.x, 0.02, p.z);

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(city.size * 0.15, 12, 12),
        new THREE.MeshBasicMaterial({ color: idx === 10 ? 0x10b981 : 0x34d399 })
      );
      core.position.y = 0.3;
      group.add(core);

      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(city.size * 0.35, 12, 12),
        new THREE.MeshBasicMaterial({
          color: idx === 10 ? 0x10b981 : 0x34d399,
          transparent: true,
          opacity: 0.15,
          depthWrite: false,
        })
      );
      glow.position.y = 0.3;
      group.add(glow);

      if (idx === 10) {
        const highlight = new THREE.Mesh(
          new THREE.SphereGeometry(city.size * 0.6, 12, 12),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.06,
            depthWrite: false,
          })
        );
        highlight.position.y = 0.3;
        group.add(highlight);
      }

      if (city.size > 0.3) {
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 256;
        labelCanvas.height = 64;
        const lctx = labelCanvas.getContext('2d');
        lctx.fillStyle = 'rgba(0,0,0,0)';
        lctx.fillRect(0, 0, 256, 64);
        lctx.font = 'bold 28px Inter, system-ui, sans-serif';
        lctx.textAlign = 'center';
        lctx.textBaseline = 'middle';
        lctx.fillStyle = idx === 10 ? '#10b981' : 'rgba(148,163,184,0.7)';
        lctx.fillText(city.name, 128, 36);

        const labelTex = new THREE.CanvasTexture(labelCanvas);
        labelTex.needsUpdate = true;
        const spriteMat = new THREE.SpriteMaterial({
          map: labelTex,
          transparent: true,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(p.x, 0.8 + city.size * 0.5, p.z);
        sprite.scale.set(3 + city.size, 0.8, 1);
        this.scene.add(sprite);
      }

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.015, 0.3, 4),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.2 })
      );
      pole.position.y = 0.15;
      group.add(pole);

      group.userData = { isCity: true, cityIndex: idx, cityData: city };
      this.clickableObjects.push(group);
      this.scene.add(group);
      this.cityMarkers.push(group);
    });
  }

  _buildConnectionLines() {
    const nearby = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 8], [1, 11],
      [2, 3], [2, 8],
      [3, 5], [3, 10], [3, 11],
      [4, 13], [4, 5],
      [5, 6], [5, 13],
      [6, 7], [6, 8],
      [7, 9], [7, 10],
      [9, 10], [9, 3],
      [10, 11],
    ];

    nearby.forEach(([a, b]) => {
      const pa = project(CITIES[a].lat, CITIES[a].lon);
      const pb = project(CITIES[b].lat, CITIES[b].lon);
      const points = [
        new THREE.Vector3(pa.x, 0.02, pa.z),
        new THREE.Vector3(pb.x, 0.02, pb.z),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({
        color: 0x1a6a9a,
        transparent: true,
        opacity: 0.06,
      });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
    });
  }

  _buildAtmosphere() {
    const starsGeo = new THREE.BufferGeometry();
    const starsCount = 1500;
    const starsPos = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount * 3; i++) {
      starsPos[i] = (Math.random() - 0.5) * 400;
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starsGeo, starsMat);
    stars.position.y = 30;
    this.scene.add(stars);
  }

  flyTo(lat, lon, zoomLevel) {
    const p = project(lat, lon);
    const target = new THREE.Vector3(p.x, 0, p.z);
    zoomLevel = zoomLevel || 16;
    const dist = Math.max(5, 50 - zoomLevel * 2.5);

    const startPos = this.camera.position.clone();
    const endPos = new THREE.Vector3(p.x, dist * 0.6, p.z + dist * 0.5);
    const startTarget = this.controls.target.clone();
    const duration = 1500;
    const startTime = Date.now();

    this.flyAnimating = true;

    const animateFly = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3);

      this.camera.position.lerpVectors(startPos, endPos, ease);
      this.controls.target.lerpVectors(startTarget, target, ease);
      this.controls.update();

      if (t < 1) {
        requestAnimationFrame(animateFly);
      } else {
        this.flyAnimating = false;
      }
    };
    animateFly();
  }

  showBuildings(buildings) {
    this._clearBuildings();
    this.currentBuildings = buildings || [];

    (buildings || []).forEach((b, idx) => {
      const p = project(b.lat, b.lon);
      const area = b.area || 400;
      const size = Math.max(1.5, Math.sqrt(area) * 0.04);
      const height = Math.max(0.5, size * 0.3);

      const group = new THREE.Group();
      group.position.set(p.x, 0.01, p.z);

      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x34d399,
        roughness: 0.4,
        metalness: 0.2,
        transparent: true,
        opacity: 0.7,
      });

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size, height, size * 0.7),
        mat
      );
      mesh.position.y = height / 2;
      mesh.castShadow = true;
      group.add(mesh);

      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
      });
      const outline = new THREE.Mesh(
        new THREE.BoxGeometry(size * 1.02, height * 1.02, size * 0.72),
        outlineMat
      );
      outline.position.y = height / 2;
      group.add(outline);

      const glowPulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.8,
        })
      );
      glowPulse.position.y = height + 0.1;
      group.add(glowPulse);

      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 512;
      labelCanvas.height = 64;
      const lctx = labelCanvas.getContext('2d');
      lctx.clearRect(0, 0, 512, 64);
      lctx.font = 'bold 26px Inter, system-ui, sans-serif';
      lctx.textAlign = 'center';
      lctx.textBaseline = 'middle';
      lctx.fillStyle = 'rgba(16,185,129,0.9)';
      lctx.fillText(b.name || `Edificio ${idx+1}`, 256, 36);

      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.needsUpdate = true;
      const spriteMat = new THREE.SpriteMaterial({
        map: labelTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(0, height + 0.8, 0);
      sprite.scale.set(4, 0.6, 1);
      group.add(sprite);

      group.userData = {
        isBuilding: true,
        buildingIndex: idx,
        buildingData: b,
        baseHeight: height,
      };
      this.clickableObjects.push(group);
      this.scene.add(group);
      this.buildingMeshes.push(group);
    });
  }

  _clearBuildings() {
    this.buildingMeshes.forEach(m => {
      this.scene.remove(m);
      m.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    });
    this.buildingMeshes = [];
    this.clickableObjects = this.clickableObjects.filter(o => !o.userData.isBuilding);
  }

  _handleClick(event) {
    if (this.flyAnimating) return;
    const rect = this.container.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);

    if (intersects.length > 0) {
      let obj = intersects[0].object;
      while (obj) {
        if (obj.userData && obj.userData.isBuilding) {
          const b = obj.userData.buildingData;
          if (this.onBuildingClick) this.onBuildingClick(b);
          return;
        }
        if (obj.userData && obj.userData.isCity) {
          const city = obj.userData.cityData;
          if (this.onSearchResult) {
            this.onSearchResult(city.name, city.lat, city.lon);
          }
          return;
        }
        obj = obj.parent;
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const time = this.clock.getElapsedTime();

    this.cityMarkers.forEach((marker, i) => {
      const core = marker.children[0];
      const glow = marker.children[1];
      if (core && glow) {
        const s = 1 + Math.sin(time * 1.5 + i * 0.5) * 0.15;
        core.scale.setScalar(s);
        glow.scale.setScalar(1 + Math.sin(time * 1.2 + i * 0.7) * 0.2);
        glow.material.opacity = 0.1 + Math.sin(time * 1.3 + i * 0.5) * 0.05;
      }
    });

    this.buildingMeshes.forEach((g, i) => {
      const pulse = g.children[2];
      if (pulse && pulse.isMesh) {
        const s = 1 + Math.sin(time * 2 + i) * 0.3;
        pulse.scale.setScalar(s);
        pulse.material.opacity = 0.4 + Math.sin(time * 2.5 + i) * 0.4;
      }
    });

    if (this.controls) this.controls.update();
    if (this.composer) this.composer.render();
  }

  resize() {
    if (!this.initialized) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  destroy() {
    if (this.renderer) {
      this.renderer.dispose();
      const canvas = this.renderer.domElement;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    this.initialized = false;
  }
}
