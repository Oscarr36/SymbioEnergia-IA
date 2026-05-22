import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export class HeroScene {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.controls = null;
    this.clock = new THREE.Clock();
    this.energyParticles = null;
    this.panelGroup = null;
    this.sunMesh = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    this.scene = new THREE.Scene();
    var bgCanvas = document.createElement('canvas'); bgCanvas.width = 2; bgCanvas.height = 512;
    var bgCtx = bgCanvas.getContext('2d');
    var grad = bgCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0a1628'); grad.addColorStop(0.4, '#0f1f3a'); grad.addColorStop(0.7, '#0d2a2a'); grad.addColorStop(1, '#080c18');
    bgCtx.fillStyle = grad; bgCtx.fillRect(0, 0, 2, 512);
    var bgTex = new THREE.CanvasTexture(bgCanvas);
    this.scene.background = bgTex;
    this.scene.fog = new THREE.FogExp2(0x0a1628, 0.006);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    this.camera.position.set(6, 4, 9);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2.5;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 25;
    this.controls.target.set(0, 0, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.8;
    this.controls.update();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.4, 0.85);
    this.composer.addPass(bloom);
    this.composer.addPass(new OutputPass());

    this._buildLights();
    this._buildGround();
    this._buildPanels();
    this._buildCenterOrb();
    this._buildEnergyParticles();
    this._buildEnergyRings();
    this._buildFloatingShapes();
    this._buildSun();

    this.initialized = true;
    this._animate();

    window.addEventListener('resize', () => this.resize());
  }

  _buildLights() {
    const ambient = new THREE.AmbientLight(0x224488, 0.3);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x4488cc, 0x0a0e17, 0.6);
    this.scene.add(hemi);

    const light = new THREE.DirectionalLight(0xffeedd, 1.5);
    light.position.set(5, 12, 8);
    light.castShadow = true;
    light.shadow.mapSize.width = 1024;
    light.shadow.mapSize.height = 1024;
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 25;
    this.scene.add(light);
  }

  _buildGround() {
    var canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080c18'; ctx.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 5000; i++) {
      var v = Math.floor(Math.random() * 30) - 15;
      ctx.fillStyle = 'rgb(' + (8 + v) + ',' + (12 + v) + ',' + (24 + v) + ')';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 1, 1);
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);

    var geo = new THREE.CircleGeometry(14, 64);
    var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
    var ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.scene.add(ground);

    var glowRingMat = new THREE.MeshBasicMaterial({ color: 0x1a8aba, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false });
    for (var i = 1; i <= 4; i++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(i * 1.2 - 0.02, i * 1.2 + 0.02, 64), glowRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.002;
      this.scene.add(ring);
    }

    var dotMat = new THREE.PointsMaterial({ color: 0x1a8aba, size: 0.03, transparent: true, opacity: 0.3, sizeAttenuation: true });
    var dp = new Float32Array(200 * 3);
    for (var i = 0; i < 200; i++) {
      var a = Math.random() * Math.PI * 2;
      var r = 1.5 + Math.random() * 10;
      dp[i * 3] = Math.cos(a) * r;
      dp[i * 3 + 1] = 0.005;
      dp[i * 3 + 2] = Math.sin(a) * r;
    }
    var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.scene.add(new THREE.Points(dg, dotMat));
  }

  _buildPanels() {
    this.panelGroup = new THREE.Group();

    var cellMat = function (color, emissive) {
      return new THREE.MeshPhysicalMaterial({
        color: color, roughness: 0.15, metalness: 0.2,
        clearcoat: 0.4, clearcoatRoughness: 0.15,
        emissive: emissive, emissiveIntensity: 0.15,
      });
    };
    var darkMat = cellMat(0x0f3460, 0x000000);
    var glowMat = cellMat(0x1a6aba, 0x1a8aba);
    var brightMat = cellMat(0x1a8aba, 0x2abada);

    var rows = 9; var cols = 9;
    var spacing = 0.5;
    var start = -(rows - 1) * spacing / 2;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var g = new THREE.Group();
        var x = start + c * spacing + (r % 2 === 0 ? 0 : spacing / 2);
        var z = start + r * spacing * 0.866;

        var mat = darkMat;
        var dist = Math.sqrt(x * x + z * z);
        if (dist < 1.2) mat = brightMat;
        else if (dist < 2.5 && ((r + c) % 3 === 0)) mat = glowMat;
        else if ((r + c) % 4 === 0) mat = glowMat;

        var cell = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.015, 0.4), mat);
        cell.castShadow = true;
        g.add(cell);

        var rim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.005, 0.44),
          new THREE.MeshPhysicalMaterial({ color: 0x3a5a7a, roughness: 0.3, metalness: 0.6, transparent: true, opacity: 0.3 }));
        rim.position.y = 0.006;
        g.add(rim);

        var line1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.003, 0.005),
          new THREE.MeshPhysicalMaterial({ color: 0x7a9aba, roughness: 0.2, metalness: 0.7, transparent: true, opacity: 0.2 }));
        line1.position.y = 0.009;
        g.add(line1);
        var line2 = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.003, 0.36),
          new THREE.MeshPhysicalMaterial({ color: 0x7a9aba, roughness: 0.2, metalness: 0.7, transparent: true, opacity: 0.2 }));
        line2.position.y = 0.009;
        g.add(line2);

        g.position.set(x, 0, z);
        this.panelGroup.add(g);
      }
    }

    var bandMat = new THREE.MeshBasicMaterial({ color: 0x1a8aba, transparent: true, opacity: 0.04, depthWrite: false });
    for (var i = 0; i < 3; i++) {
      var band = new THREE.Mesh(new THREE.RingGeometry(1.0 + i * 0.8, 1.2 + i * 0.8, 48), bandMat);
      band.rotation.x = -Math.PI / 2;
      band.position.y = 0.05;
      this.panelGroup.add(band);
    }

    this.panelGroup.position.y = 0.08;
    this.scene.add(this.panelGroup);
  }

  _buildEnergyParticles() {
    const count = 800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];

    const rows = 9; const cols = 9;
    const spacing = 0.5;
    const start = -(rows - 1) * spacing / 2;

    for (let i = 0; i < count; i++) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      const px = start + c * spacing + (r % 2 === 0 ? 0 : spacing / 2) + (Math.random() - 0.5) * 0.15;
      const pz = start + r * spacing * 0.866 + (Math.random() - 0.5) * 0.15;

      positions[i * 3] = px;
      positions[i * 3 + 1] = 0.08 + Math.random() * 0.04;
      positions[i * 3 + 2] = pz;

      var dist = Math.sqrt(px * px + pz * pz);
      colors[i * 3] = 0.0 + Math.random() * 0.1;
      colors[i * 3 + 1] = 0.4 + Math.random() * 0.4;
      colors[i * 3 + 2] = 0.5 + Math.random() * 0.4;

      velocities.push({
        x: (Math.random() - 0.5) * 0.004,
        y: 0.004 + Math.random() * 0.012,
        z: (Math.random() - 0.5) * 0.004,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.energyParticles = new THREE.Points(geo, mat);
    this.particleVelocities = velocities;
    this.particleBasePositions = new Float32Array(positions);
    this.scene.add(this.energyParticles);
  }

  _buildCenterOrb() {
    var orbMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.5,
      roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.6,
    });
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), orbMat);
    orb.position.set(0, 0.08, 0);
    this.scene.add(orb);
    this.centerOrb = orb;

    var glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.06, depthWrite: false }));
    glow.position.set(0, 0.08, 0);
    this.scene.add(glow);
    this.orbGlow = glow;
  }

  _buildEnergyRings() {
    var ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false });
    for (var i = 0; i < 3; i++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.3 + i * 0.5, 0.32 + i * 0.5, 48), ringMat);
      ring.rotation.x = -Math.PI / 2 + (i % 2 === 0 ? 0.1 : -0.1);
      ring.position.y = 0.08;
      this.scene.add(ring);
      ring.userData = { idx: i };
      if (!this.energyRings) this.energyRings = [];
      this.energyRings.push(ring);
    }
  }

  _buildFloatingShapes() {
    this.floatingShapes = [];
    var positions = [
      { x: -4, z: -3, s: 0.3, ry: 0.2 }, { x: 4.5, z: -2.5, s: 0.25, ry: -0.3 },
      { x: -3.5, z: 4, s: 0.2, ry: 0.4 }, { x: 5, z: 3.5, s: 0.35, ry: -0.2 },
    ];
    for (var i = 0; i < positions.length; i++) {
      var p = positions[i];
      var mat = new THREE.MeshPhysicalMaterial({
        color: 0x1a6aba, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.12,
        envMapIntensity: 0.3, side: THREE.DoubleSide,
      });
      var geo = i % 2 === 0 ? new THREE.IcosahedronGeometry(p.s, 1) : new THREE.OctahedronGeometry(p.s, 0);
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, 0.5 + Math.random() * 0.5, p.z);
      mesh.userData = { ry: p.ry, rx: (Math.random() - 0.5) * 0.3, phase: Math.random() * 6.28, baseY: mesh.position.y };
      this.scene.add(mesh);
      this.floatingShapes.push(mesh);
    }
  }

  _buildSun() {
    const group = new THREE.Group();

    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), sunMat);
    group.add(sun);

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16), glowMat);
    group.add(glow);

    const glowMat2 = new THREE.MeshBasicMaterial({
      color: 0xffaa44,
      transparent: true,
      opacity: 0.04,
      depthWrite: false,
    });
    const glow2 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 16, 16), glowMat2);
    group.add(glow2);

    group.position.set(3, 6, 4);
    this.sunMesh = group;
    this.scene.add(group);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const delta = this.clock.getDelta();
    const time = this.clock.getElapsedTime();

    if (this.panelGroup) {
      this.panelGroup.position.y = 0.1 + Math.sin(time * 0.3) * 0.02;
    }

    if (this.energyParticles) {
      const pos = this.energyParticles.geometry.attributes.position;
      const count = pos.count;
      const base = this.particleBasePositions;

      for (let i = 0; i < count; i++) {
        const v = this.particleVelocities[i];
        const i3 = i * 3;

        const floatY = Math.sin(time * 1.5 + v.phase) * 0.3 + 0.3;
        pos.array[i3] = base[i3] + Math.sin(time * 0.5 + v.phase) * v.x * 20;
        pos.array[i3 + 1] = base[i3 + 1] + floatY;
        pos.array[i3 + 2] = base[i3 + 2] + Math.cos(time * 0.5 + v.phase) * v.z * 20;
      }
      pos.needsUpdate = true;
    }

    if (this.sunMesh) {
      this.sunMesh.position.y = 6 + Math.sin(time * 0.2) * 0.5;
      this.sunMesh.position.x = 3 + Math.cos(time * 0.1) * 0.5;
    }

    if (this.centerOrb) {
      this.centerOrb.scale.setScalar(1 + Math.sin(time * 1.5) * 0.15);
      this.centerOrb.material.emissiveIntensity = 0.3 + Math.sin(time * 1.2) * 0.2;
    }
    if (this.orbGlow) {
      this.orbGlow.scale.setScalar(1 + Math.sin(time * 0.8) * 0.1);
    }
    if (this.energyRings) {
      for (var i = 0; i < this.energyRings.length; i++) {
        var r = this.energyRings[i];
        var s = 1 + Math.sin(time * 0.6 + i * 0.8) * 0.3;
        r.scale.set(s, s, s);
        r.material.opacity = 0.06 + Math.sin(time * 0.8 + i * 0.6) * 0.04;
      }
    }

    if (this.floatingShapes) {
      for (var i = 0; i < this.floatingShapes.length; i++) {
        var s = this.floatingShapes[i];
        s.position.y = s.userData.baseY + Math.sin(time * 0.4 + s.userData.phase) * 0.2;
        s.rotation.y += 0.003;
        s.rotation.x += 0.001;
      }
    }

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
