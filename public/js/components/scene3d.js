import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export class SymbioScene {
  constructor(containerId, options) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.options = Object.assign({
      backgroundColor: 0x87CEEB,
      groundColor: 0x9aa8b8,
      buildingColor: 0x8a9aaa,
      panelColor: 0x1a6a9a,
      sunColor: 0xffeedd,
      ambientIntensity: 0.28,
      sunIntensity: 1.8,
    }, options);

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.controls = null;
    this.building = null;
    this.panels = [];
    this.panelMeshes = [];
    this.sunLight = null;
    this.sunSphere = null;
    this.lidarPoints = null;
    this.lidarTarget = 0;
    this.clock = new THREE.Clock();
    this.sunAngle = 0.45;
    this.clickableObjects = [];
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.onPanelClick = null;
    this.onAnimate = null;
    this.onTimeChange = null;
    this.mode = 'default';
    this.initialized = false;
    this.envMap = null;
    this.buildings = [];
    this.selectedBuildingIndex = -1;
    this.buildingPanelGroup = null;
    this.buildingHighlight = null;
    this.onBuildingSelect = null;

    this.layers = {
      terrain: null,
      terrainVisible: false,
      solarPath: null,
      solarPathVisible: true,
      shadowAnalysis: null,
      shadowAnalysisVisible: false,
      irradiation: null,
      irradiationVisible: false,
      grid: null,
      gridVisible: true,
    };

    this.timeOfDay = 0.5;
    this.monthIndex = 5;

    this._onClick = (event) => {
      const rect = this.container.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this._handleClick();
    };
  }

  async init() {
    if (this.initialized) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb8cfe0);
    this.scene.fog = new THREE.FogExp2(new THREE.Color(0xc4d8e8), 0.0004);

    this.camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 250);
    this.camera.position.set(20, 38, 15);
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
    this.controls.maxPolarAngle = Math.PI / 2.5;
    this.controls.minPolarAngle = Math.PI / 6;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 80;
    this.controls.target.set(0, 0, 0);
    this.controls.update();

    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.04, 0.3, 0.85
    );
    this.composer.addPass(bloomPass);
    this.composer.addPass(new OutputPass());

    this._buildLights();
    this._buildGround();
    this._buildEnvironment();
    this._buildSun();
    this._buildLidarPointCloud();

    this._buildTerrainLayer();
    this._buildSolarPathLayer();
    this._buildShadowAnalysisLayer();
    this._buildIrradiationLayer();

    this.container.addEventListener('click', this._onClick);

    this.initialized = true;
    this._animate();

    window.addEventListener('resize', () => { this.resize(); });
  }

  _buildLights() {
    const ambient = new THREE.AmbientLight(0x8090a8, 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x9ab0c4, 0x3a4830, 0.38);
    this.scene.add(hemi);
  }

  _buildGround() {
    const groundGeo = new THREE.CircleGeometry(90, 80);

    const groundMat = new THREE.MeshStandardMaterial({
      map: this._genGroundTex(),
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const gridHelper = new THREE.GridHelper(90, 70, 0x3a4a5a, 0x2a3a4a);
    gridHelper.position.y = 0.005;
    this.scene.add(gridHelper);
    this.layers.grid = gridHelper;

    this._buildRoads();
  }

  _buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x4a4a4a,
      roughness: 0.95,
      metalness: 0.0,
    });

    const r1 = new THREE.Mesh(new THREE.PlaneGeometry(4, 60), roadMat);
    r1.rotation.x = -Math.PI / 2;
    r1.position.set(-18, 0.01, 0);
    r1.receiveShadow = true;
    this.scene.add(r1);

    const r2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 60), roadMat);
    r2.rotation.x = -Math.PI / 2;
    r2.position.set(18, 0.01, 0);
    r2.receiveShadow = true;
    this.scene.add(r2);

    const r3 = new THREE.Mesh(new THREE.PlaneGeometry(50, 3), roadMat);
    r3.rotation.x = -Math.PI / 2;
    r3.position.set(0, 0.01, -20);
    r3.receiveShadow = true;
    this.scene.add(r3);

    const centerLineMat = new THREE.MeshBasicMaterial({ color: 0xd4d4d4, transparent: true, opacity: 0.4 });
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 55), centerLineMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(-18, 0.015, 0);
    this.scene.add(d1);
    const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 55), centerLineMat);
    d2.rotation.x = -Math.PI / 2;
    d2.position.set(18, 0.015, 0);
    this.scene.add(d2);

    const parkingMat = new THREE.MeshStandardMaterial({
      color: 0x6a6a6a,
      roughness: 0.95,
      metalness: 0.0,
    });
    const pk = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), parkingMat);
    pk.rotation.x = -Math.PI / 2;
    pk.position.set(-24, 0.01, 5);
    pk.receiveShadow = true;
    this.scene.add(pk);

    for (let i = -4; i <= 4; i += 2) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.5), centerLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(-24 + i, 0.015, 9.5);
      this.scene.add(line);
      const line2 = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.5), centerLineMat);
      line2.rotation.x = -Math.PI / 2;
      line2.position.set(-24 + i, 0.015, 5.5);
      this.scene.add(line2);
    }
  }

  _buildEnvironment() {
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xd4dce4);

    var skySeg = 48;
    var skyGeo = new THREE.SphereGeometry(100, skySeg, skySeg);
    var skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true });
    var col = new Float32Array(skyGeo.attributes.position.count * 3);
    var top = new THREE.Color(0xb0c0d0);
    var mid = new THREE.Color(0xc8d4dc);
    var bot = new THREE.Color(0xdce4ec);
    for (var i = 0; i < skyGeo.attributes.position.count; i++) {
      var y = skyGeo.attributes.position.getY(i);
      var t = (y / 100 + 1) / 2;
      var c;
      if (t > 0.5) { var p = (t - 0.5) * 2; c = top.clone().lerp(mid, p); }
      else { var p = t * 2; c = mid.clone().lerp(bot, p); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var skyMesh = new THREE.Mesh(skyGeo, skyMat);
    envScene.add(skyMesh);

    var groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshBasicMaterial({ color: 0xbcc4cc, side: THREE.DoubleSide })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.5;
    envScene.add(groundPlane);

    var l1 = new THREE.DirectionalLight(0xfff8f0, 2.0); l1.position.set(15, 30, 15); envScene.add(l1);
    var l2 = new THREE.DirectionalLight(0xc8d8ee, 0.6); l2.position.set(-15, 15, -15); envScene.add(l2);
    var l3 = new THREE.DirectionalLight(0xd0d8e4, 0.3); l3.position.set(0, 5, -20); envScene.add(l3);
    var l4 = new THREE.DirectionalLight(0xd0e0d0, 0.15); l4.position.set(0, -1, 0); envScene.add(l4);

    this.envMap = pmremGenerator.fromScene(envScene, 0, 0.1, 100).texture;
    pmremGenerator.dispose();
  }

  _buildBuilding() {
    const group = new THREE.Group();

    const B = 24;
    const W = 10;
    const H = 6;
    const roofPitch = 0.18;

    const wallMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0f0f0,
      roughness: 0.6,
      metalness: 0.05,
      envMap: this.envMap,
      envMapIntensity: 0.2,
    });

    const roofMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaeaea,
      roughness: 0.7,
      metalness: 0.0,
      envMap: this.envMap,
      envMapIntensity: 0.15,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x88bbee,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.3,
      envMap: this.envMap,
      envMapIntensity: 0.5,
    });

    var ridgeY = H + W / 2 * roofPitch;
    var rh = ridgeY - H;

    var body = new THREE.Mesh(new THREE.BoxGeometry(B, H, W), wallMat);
    body.position.set(0, H / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    var rShape = new THREE.Shape();
    rShape.moveTo(-W / 2, 0); rShape.lineTo(0, rh); rShape.lineTo(W / 2, 0); rShape.closePath();
    var rGeom = new THREE.ExtrudeGeometry(rShape, { depth: B, bevelEnabled: false });
    rGeom.translate(0, H, -B / 2);
    var roof = new THREE.Mesh(rGeom, roofMat);
    roof.rotation.y = -Math.PI / 2;
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    var slabMat = new THREE.MeshPhysicalMaterial({ color: 0x5a5a5a, roughness: 0.9, metalness: 0.0 });
    var slab = new THREE.Mesh(new THREE.BoxGeometry(B + 0.6, 0.2, W + 0.6), slabMat);
    slab.position.set(0, -0.1, 0);
    slab.receiveShadow = true;
    group.add(slab);

    var doorMat = new THREE.MeshPhysicalMaterial({ color: 0x4a5a6a, roughness: 0.7, metalness: 0.2, envMap: this.envMap, envMapIntensity: 0.2 });
    var door = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 0.15), doorMat);
    door.position.set(0, 1.75, -W / 2 - 0.08);
    group.add(door);

    var ridgeMat = new THREE.MeshPhysicalMaterial({ color: 0x5a6a7a, roughness: 0.5, metalness: 0.4 });
    var ridge = new THREE.Mesh(new THREE.BoxGeometry(B + 0.6, 0.05, 0.2), ridgeMat);
    ridge.position.set(0, ridgeY + 0.025, 0);
    group.add(ridge);

    var dwallMat = new THREE.MeshPhysicalMaterial({ color: 0x7a8a9a, roughness: 0.7, metalness: 0.05, envMap: this.envMap, envMapIntensity: 0.2 });

    for (var side = 0; side < 4; side++) {
      var isFront = side === 0, isBack = side === 1, isLeft = side === 2, isRight = side === 3;
      var nwins = isFront || isBack ? 7 : 3;
      var spacingX = isFront || isBack ? 3.2 : 3.2;
      var offsetX = isFront || isBack ? -B / 2 + 1.5 : -W / 2 + 1.2;
      var limit = isFront || isBack ? B : W;
      var cols = 2;

      for (var row = 0; row < cols; row++) {
        for (var i = 0; i < nwins; i++) {
          var wx = offsetX + i * spacingX;
          if (wx > offsetX + limit - 1.5) continue;
          var wy = H * 0.35 + row * 2.0;
          var win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 0.03), glassMat);
          var winF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, 0.04), dwallMat);
          if (isFront) { win.position.set(wx, wy, -W / 2 - 0.02); winF.position.set(wx, wy, -W / 2 - 0.04); }
          else if (isBack) { win.position.set(wx, wy, W / 2 + 0.02); winF.position.set(wx, wy, W / 2 + 0.04); }
          else if (isLeft) { win.position.set(-B / 2 - 0.02, wy, wx); winF.position.set(-B / 2 - 0.04, wy, wx); }
          else { win.position.set(B / 2 + 0.02, wy, wx); winF.position.set(B / 2 + 0.04, wy, wx); }
          winF.rotation.y = isLeft || isRight ? Math.PI / 2 : 0;
          win.rotation.y = isLeft || isRight ? Math.PI / 2 : 0;
          group.add(winF);
          group.add(win);
        }
      }
    }

    var eaveMat = new THREE.MeshPhysicalMaterial({ color: 0x5a6a7a, roughness: 0.6, metalness: 0.2, envMap: this.envMap, envMapIntensity: 0.2 });
    var eaveGeom = new THREE.BoxGeometry(B + 0.8, 0.08, 0.5);
    for (var e = -1; e <= 1; e += 2) {
      var eave = new THREE.Mesh(eaveGeom, eaveMat);
      eave.position.set(0, H + 0.04, e * (W / 2 + 0.25));
      group.add(eave);
    }
    var eaveSideGeom = new THREE.BoxGeometry(0.5, 0.08, W + 0.8);
    for (var e = -1; e <= 1; e += 2) {
      var eave = new THREE.Mesh(eaveSideGeom, eaveMat);
      eave.position.set(e * (B / 2 + 0.25), H + 0.04, 0);
      group.add(eave);
    }

    var cornerMat = new THREE.MeshPhysicalMaterial({ color: 0x5a6a7a, roughness: 0.5, metalness: 0.3, envMap: this.envMap, envMapIntensity: 0.3 });
    for (var ci = 0; ci < 4; ci++) {
      var cx = ci < 2 ? -B / 2 : B / 2;
      var cz = ci % 2 === 0 ? -W / 2 : W / 2;
      var corner = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, 0.12), cornerMat);
      corner.position.set(cx, H / 2, cz);
      group.add(corner);
    }

    var curbMat = new THREE.MeshPhysicalMaterial({ color: 0x6a6a6a, roughness: 0.95, metalness: 0.0 });
    var curb = new THREE.Mesh(new THREE.BoxGeometry(B + 2, 0.15, W + 2), curbMat);
    curb.position.set(0, -0.025, 0);
    curb.receiveShadow = true;
    group.add(curb);

    var loadDoorMat = new THREE.MeshPhysicalMaterial({ color: 0x6a7a8a, roughness: 0.7, metalness: 0.2, envMap: this.envMap, envMapIntensity: 0.2 });
    var loadDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.08), loadDoorMat);
    loadDoor.position.set(-3, 1.9, W / 2 + 0.04);
    group.add(loadDoor);
    var loadDoor2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.08), loadDoorMat);
    loadDoor2.position.set(4, 1.9, W / 2 + 0.04);
    group.add(loadDoor2);

    this.scene.add(group);
    this.building = group;
    this._buildPanels();
  }

  _buildPanels() {
    const B = 24;
    const W = 10;
    const H = 6;
    const roofPitch = 0.18;
    const ridgeY = H + W / 2 * roofPitch;
    const rh = ridgeY - H;

    const rows = 4;
    const cols = 9;
    const panelW = 2.0;
    const panelH = 1.0;
    const gapX = 0.3;
    const gapZ = 0.3;

    const startX = -B / 2 + (panelW + gapX) / 2 + 0.5;
    const slopeLen = Math.sqrt((W / 2) * (W / 2) + rh * rh);
    const usableSlope = slopeLen - 0.3;
    const stepSlope = (usableSlope - panelH) / Math.max(1, rows - 1);
    const roofAngle = Math.atan2(rh, W / 2);

    var roofOriginZ = -W / 2;
    var roofDirZ = Math.cos(roofAngle);
    var roofDirY = Math.sin(roofAngle);

    const panelMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a6a9a,
      roughness: 0.25,
      metalness: 0.3,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMap: this.envMap,
      envMapIntensity: 0.8,
    });

    const panelMatGlow = new THREE.MeshPhysicalMaterial({
      color: 0x2a8aba,
      roughness: 0.2,
      metalness: 0.3,
      clearcoat: 0.5,
      clearcoatRoughness: 0.15,
      emissive: 0x1a6a9a,
      emissiveIntensity: 0.15,
      envMap: this.envMap,
      envMapIntensity: 0.8,
    });

    const gridMat = new THREE.MeshPhysicalMaterial({
      color: 0x5a6a7a,
      roughness: 0.3,
      metalness: 0.6,
      envMap: this.envMap,
      envMapIntensity: 0.3,
    });

    this.panels = [];
    this.panelMeshes = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const panelGroup = new THREE.Group();

        const cx = startX + c * (panelW + gapX);
        const t = (r / Math.max(1, rows - 1));
        const distSlope = t * usableSlope;
        const pz = roofOriginZ + distSlope * roofDirZ;
        const py = H + distSlope * roofDirY;

        const cellGeo = new THREE.BoxGeometry(panelW * 0.94, 0.025, panelH * 0.94);
        const cellMat = (r + c) % 2 === 0 ? panelMat : panelMatGlow;
        const cell = new THREE.Mesh(cellGeo, cellMat);
        cell.position.y = 0;
        cell.castShadow = true;
        cell.receiveShadow = true;
        panelGroup.add(cell);

        const gridLine1 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.96, 0.015, 0.015), gridMat);
        gridLine1.position.y = 0.015;
        panelGroup.add(gridLine1);
        const gridLine2 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.96, 0.015, 0.015), gridMat);
        gridLine2.position.set(0, 0.015, panelH * 0.3);
        panelGroup.add(gridLine2);
        const gridLine3 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.96, 0.015, 0.015), gridMat);
        gridLine3.position.set(0, 0.015, -panelH * 0.3);
        panelGroup.add(gridLine3);

        panelGroup.position.set(cx, py, pz);
        panelGroup.rotation.x = -roofAngle;

        const panelData = {
          id: `panel-${r}-${c}`,
          row: r,
          col: c,
          production: 380 + Math.floor(Math.random() * 180),
          efficiency: (0.19 + Math.random() * 0.04).toFixed(2),
          temperature: 28 + Math.floor(Math.random() * 18),
          voltage: 32 + Math.floor(Math.random() * 8),
          current: 9 + Math.floor(Math.random() * 4),
          status: Math.random() > 0.08 ? 'active' : 'warning',
        };
        panelGroup.userData = { panelData, isPanel: true, index: this.panelMeshes.length };
        this.panelMeshes.push(panelGroup);
        this.clickableObjects.push(panelGroup);
        this.panels.push(panelData);
        this.scene.add(panelGroup);
      }
    }
  }

  _buildSun() {
    const sunGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const sunMat = new THREE.MeshBasicMaterial({ color: this.options.sunColor });
    this.sunSphere = new THREE.Mesh(sunGeo, sunMat);
    this.scene.add(this.sunSphere);

    const glowMat = new THREE.MeshBasicMaterial({
      color: this.options.sunColor,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 24), glowMat);
    this.sunSphere.add(glowMesh);

    const glowMat2 = new THREE.MeshBasicMaterial({
      color: 0xffaa44,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    });
    const glowMesh2 = new THREE.Mesh(new THREE.SphereGeometry(3.5, 24, 24), glowMat2);
    this.sunSphere.add(glowMesh2);

    this.sunLight = new THREE.DirectionalLight(0xfff8f0, this.options.sunIntensity);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.camera.left = -25;
    this.sunLight.shadow.camera.right = 25;
    this.sunLight.shadow.camera.top = 25;
    this.sunLight.shadow.camera.bottom = -25;
    this.sunLight.shadow.bias = -0.001;
    this.scene.add(this.sunLight);

    const target = new THREE.Object3D();
    target.position.set(0, 0, 0);
    this.scene.add(target);
    this.sunLight.target = target;

    this._updateSunPosition(this.sunAngle);
  }

  _updateSunPosition(angle) {
    this.sunAngle = angle;
    const radius = 40;
    const height = 28;
    const a = angle * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    let y = Math.sin(angle * Math.PI) * height + 1;
    if (y < 0.3) y = 0.3;

    this.sunSphere.position.set(x, y, z);
    this.sunLight.position.set(x, y, z);
    this.sunLight.target.position.set(0, 0, 0);

    const intensity = Math.max(0, Math.min(1, (y - 0.3) / 18));
    this.sunLight.intensity = intensity * this.options.sunIntensity;

    this._updateProductionDisplay();
  }

  _updateProductionDisplay() {
    var el = document.getElementById('solarProduction');
    if (!el || this.panels.length === 0) return;
    var sp = this.sunSphere.position;
    var dist = Math.sqrt(sp.x * sp.x + sp.y * sp.y + sp.z * sp.z);
    var cosTheta = Math.max(0, sp.y / dist);
    var totalW = 0;
    for (var i = 0; i < this.panels.length; i++) {
      totalW += this.panels[i].production * cosTheta;
    }
    el.textContent = (totalW / 1000).toFixed(1) + ' kW';
  }

  _genWallTex() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#8a9aaa'; x.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 512; i += 6) {
      var depth = Math.sin(i * 0.18) * 24 + Math.sin(i * 0.09) * 8;
      var v = 138 + Math.floor(depth);
      var r = v + Math.floor(Math.random() * 6 - 3);
      var g = 154 + Math.floor(depth * 0.5) + Math.floor(Math.random() * 6 - 3);
      var b = 170 + Math.floor(depth * 0.3) + Math.floor(Math.random() * 6 - 3);
      x.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      x.fillRect(i, 0, 6, 256);
      var hi = Math.sin(i * 0.36) * 3;
      x.fillStyle = 'rgba(255,255,255,' + (0.04 + hi * 0.01) + ')';
      x.fillRect(i + 1, 0, 1, 256);
      x.fillStyle = 'rgba(0,0,0,' + (0.06 - hi * 0.01) + ')';
      x.fillRect(i + 4, 0, 1, 256);
    }
    for (var r = 0; r < 12; r++) {
      var y = 10 + r * 20 + Math.floor(Math.random() * 4);
      x.fillStyle = 'rgba(0,0,0,0.06)';
      x.fillRect(0, y, 512, 1);
      x.fillStyle = 'rgba(255,255,255,0.03)';
      x.fillRect(0, y + 1, 512, 1);
    }
    for (var k = 0; k < 5000; k++) {
      x.fillStyle = 'rgba(0,0,0,' + (0.005 + Math.random() * 0.025) + ')';
      x.fillRect(Math.random() * 512, Math.random() * 256, 1, 1);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); t.anisotropy = 4;
    return t;
  }

  _genRoofTex() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#5a6a7a'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 256; i += 6) {
      var v = 90 + Math.floor(Math.sin(i * 0.25) * 15);
      x.fillStyle = 'rgb(' + v + ',' + (v + 8) + ',' + (v + 16) + ')';
      x.fillRect(i, 0, 6, 256);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 8); t.anisotropy = 4;
    return t;
  }

  _genGroundTex() {
    var S = 1024;
    var c = document.createElement('canvas'); c.width = S; c.height = S;
    var x = c.getContext('2d');

    function rect(col, px, py, w, h) { x.fillStyle = col; x.fillRect(px, py, w, h); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function randInt(a, b) { return Math.floor(rand(a, b)); }

    rect('#7a8a6a', 0, 0, S, S);

    for (var i = 0; i < 120; i++) {
      var px = rand(0, S), py = rand(0, S), r = rand(8, 40);
      var g = x.createRadialGradient(px, py, 0, px, py, r);
      var v = randInt(-15, 15);
      g.addColorStop(0, 'rgba(' + (122 + v) + ',' + (138 + v) + ',' + (106 + v) + ',0.5)');
      g.addColorStop(1, 'rgba(122,138,106,0)');
      x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
    }

    for (var f = 0; f < 60; f++) {
      var px = rand(0, S), py = rand(0, S), r = rand(3, 12);
      var bv = randInt(-10, 20);
      x.fillStyle = 'rgb(' + (100 + bv) + ',' + (120 + bv) + ',' + (80 + bv) + ')';
      x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }

    var roads = [
      { x: 0, y: S * 0.45, w: S, h: 8 }, { x: 0, y: S * 0.48, w: S, h: 6 },
      { x: 0, y: S * 0.52, w: S, h: 8 }, { x: 0, y: S * 0.56, w: S, h: 6 },
      { x: S * 0.3, y: 0, w: 8, h: S }, { x: S * 0.5, y: 0, w: 8, h: S },
      { x: S * 0.7, y: 0, w: 6, h: S },
    ];
    for (var i = 0; i < roads.length; i++) {
      var ri = roads[i];
      rect('#4a4a4a', ri.x, ri.y, ri.w, ri.h);
      rect('#666666', ri.x + ri.w * 0.1, ri.y + 1, ri.w * 0.8, ri.h - 2);
    }

    var buildings = [
      { x: 0.32, y: 0.2, w: 120, h: 50 }, { x: 0.34, y: 0.22, w: 80, h: 40 },
      { x: 0.36, y: 0.25, w: 60, h: 35 }, { x: 0.38, y: 0.21, w: 90, h: 45 },
      { x: 0.4, y: 0.28, w: 70, h: 50 }, { x: 0.44, y: 0.22, w: 100, h: 38 },
      { x: 0.46, y: 0.26, w: 65, h: 42 }, { x: 0.48, y: 0.2, w: 85, h: 48 },
      { x: 0.52, y: 0.23, w: 110, h: 40 }, { x: 0.54, y: 0.27, w: 75, h: 35 },
      { x: 0.56, y: 0.21, w: 95, h: 50 }, { x: 0.58, y: 0.25, w: 60, h: 38 },
      { x: 0.22, y: 0.22, w: 70, h: 40 }, { x: 0.25, y: 0.26, w: 50, h: 35 },
      { x: 0.28, y: 0.2, w: 60, h: 45 },
      { x: 0.62, y: 0.5, w: 80, h: 50 }, { x: 0.65, y: 0.55, w: 70, h: 40 },
      { x: 0.68, y: 0.5, w: 90, h: 45 }, { x: 0.72, y: 0.52, w: 75, h: 38 },
      { x: 0.74, y: 0.56, w: 85, h: 42 }, { x: 0.78, y: 0.5, w: 60, h: 48 },
      { x: 0.34, y: 0.5, w: 100, h: 45 }, { x: 0.37, y: 0.52, w: 85, h: 38 },
      { x: 0.4, y: 0.55, w: 70, h: 42 }, { x: 0.43, y: 0.5, w: 95, h: 48 },
      { x: 0.46, y: 0.54, w: 60, h: 35 }, { x: 0.5, y: 0.5, w: 80, h: 50 },
      { x: 0.52, y: 0.53, w: 110, h: 38 }, { x: 0.56, y: 0.5, w: 75, h: 44 },
      { x: 0.14, y: 0.5, w: 65, h: 40 }, { x: 0.17, y: 0.53, w: 55, h: 35 },
      { x: 0.2, y: 0.48, w: 70, h: 42 },
    ];

    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var bx = b.x * S, by = b.y * S, bw = b.w, bh = b.h;
      var roofCol = 'hsl(0,0%,' + randInt(72, 92) + '%)';
      rect(roofCol, bx, by, bw, bh);
      rect('rgba(0,0,0,0.08)', bx + 2, by + 2, bw, bh);
      for (var j = 0; j < 4; j++) {
        var vx = bx + rand(3, bw - 6), vy = by + rand(3, bh - 6);
        rect('rgba(80,90,100,0.5)', vx, vy, 3 + rand(0, 4), 3 + rand(0, 4));
      }
      var shadow = bx + bh * 0.08;
      rect('rgba(0,0,0,0.12)', bx + 2, by + bh - 2, bw, bh * 0.12);
    }

    var pLots = [
      { x: 0.3, y: 0.36, w: 0.08, h: 0.04 }, { x: 0.5, y: 0.36, w: 0.06, h: 0.04 },
      { x: 0.44, y: 0.15, w: 0.07, h: 0.03 }, { x: 0.33, y: 0.42, w: 0.05, h: 0.03 },
      { x: 0.55, y: 0.42, w: 0.06, h: 0.03 }, { x: 0.65, y: 0.1, w: 0.05, h: 0.03 },
    ];
    for (var i = 0; i < pLots.length; i++) {
      var p = pLots[i];
      rect('#888888', p.x * S, p.y * S, p.w * S, p.h * S);
      for (var r = 0; r < 6; r++) {
        for (var c = 0; c < 8; c++) {
          rect('#666666', p.x * S + 4 + c * (p.w * S - 8) / 8, p.y * S + 3 + r * (p.h * S - 6) / 6, 4, 2);
        }
      }
    }

    for (var i = 0; i < 120; i++) {
      var px = rand(0, S), py = rand(0, S), r = rand(3, 12);
      var g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(90,110,70,0.3)'); g.addColorStop(1, 'rgba(90,110,70,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }

    for (var i = 0; i < 300; i++) {
      var px = rand(0, S), py = rand(0, S), r = rand(0.5, 1.5);
      var v = randInt(-5, 5);
      x.fillStyle = 'rgb(' + (100 + v) + ',' + (96 + v) + ',' + (90 + v) + ')';
      x.fillRect(px, py, r, r);
    }

    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8;
    return t;
  }

  _buildLidarPointCloud() {
    const B = 24;
    const W = 10;
    const H = 6;
    const roofPitch = 0.18;
    const ridgeY = H + W / 2 * roofPitch;

    const count = 18000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      let px, py, pz;
      const surface = Math.random();

      if (surface < 0.15) {
        px = (Math.random() - 0.5) * (B + 0.6);
        py = Math.random() * H;
        pz = -W / 2;
      } else if (surface < 0.3) {
        px = (Math.random() - 0.5) * (B + 0.6);
        py = Math.random() * H;
        pz = W / 2;
      } else if (surface < 0.4) {
        px = -B / 2;
        py = Math.random() * H;
        pz = (Math.random() - 0.5) * W;
      } else if (surface < 0.5) {
        px = B / 2;
        py = Math.random() * H;
        pz = (Math.random() - 0.5) * W;
      } else if (surface < 0.65) {
        const t = Math.random();
        pz = -W / 2 + t * W;
        py = H + t * ridgeY * roofPitch * 0.5;
        px = (Math.random() - 0.5) * B;
      } else if (surface < 0.8) {
        const t = Math.random();
        pz = -W / 2 + t * W;
        py = H + t * ridgeY * roofPitch * 0.5;
        px = (Math.random() - 0.5) * (B - 1);
      } else {
        px = (Math.random() - 0.5) * (B + 10);
        pz = (Math.random() - 0.5) * (W + 10);
        py = Math.random() * 0.3;
      }

      const noise = 0.03;
      px += (Math.random() - 0.5) * noise;
      py += (Math.random() - 0.5) * noise;
      pz += (Math.random() - 0.5) * noise;

      const hNorm = Math.min(1, py / ridgeY);
      const r = 0.2 + hNorm * 0.6;
      const g = 0.3 + hNorm * 0.5;
      const b = 0.5 + hNorm * 0.4;

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      sizes[i] = 0.03 + Math.random() * 0.04;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.lidarPoints = new THREE.Points(geo, mat);
    this.lidarPoints.visible = false;
    this.scene.add(this.lidarPoints);
    this.lidarTarget = 0;
  }

  _buildTerrainLayer() {
    const size = 50;
    const segments = 80;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const dist = Math.sqrt(x * x + z * z);
      const elevation = Math.sin(dist * 0.12) * 0.2
        + Math.sin(x * 0.25) * 0.1
        + Math.cos(z * 0.2) * 0.08;

      pos.setY(i, elevation - 0.05);

      const elevNorm = (elevation + 0.35) / 0.7;
      if (elevNorm < 0.33) {
        const t = elevNorm / 0.33;
        colors[i * 3] = 0.15 + t * 0.2;
        colors[i * 3 + 1] = 0.25 + t * 0.2;
        colors[i * 3 + 2] = 0.1 + t * 0.1;
      } else if (elevNorm < 0.66) {
        const t = (elevNorm - 0.33) / 0.33;
        colors[i * 3] = 0.35 + t * 0.15;
        colors[i * 3 + 1] = 0.45 + t * 0.15;
        colors[i * 3 + 2] = 0.2 + t * 0.1;
      } else {
        const t = (elevNorm - 0.66) / 0.34;
        colors[i * 3] = 0.5 + t * 0.2;
        colors[i * 3 + 1] = 0.6 + t * 0.1;
        colors[i * 3 + 2] = 0.3 + t * 0.05;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });

    this.layers.terrain = new THREE.Mesh(geo, mat);
    this.layers.terrain.receiveShadow = false;
    this.layers.terrain.visible = false;
    this.scene.add(this.layers.terrain);
  }

  _buildSolarPathLayer() {
    const group = new THREE.Group();

    const arcPoints = [];
    const radius = 40;
    const height = 28;
    const steps = 40;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      const y = Math.sin(t * Math.PI) * height + 1;
      if (y > 0.3) {
        arcPoints.push(new THREE.Vector3(x, y, z));
      }
    }

    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const arcMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const arcLine = new THREE.Line(arcGeo, arcMat);
    group.add(arcLine);

    const dottedMat = new THREE.LineDashedMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.15,
      dashSize: 0.5,
      gapSize: 0.3,
      depthWrite: false,
    });
    const dottedLine = new THREE.Line(arcGeo.clone(), dottedMat);
    dottedLine.computeLineDistances();
    group.add(dottedLine);

    for (let h = 6; h <= 18; h += 2) {
      const t = h / 24;
      const a = t * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      const y = Math.sin(t * Math.PI) * height + 1;

      if (y > 0.3) {
        const dotMat = new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.5,
        });
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), dotMat);
        dot.position.set(x, y, z);
        group.add(dot);

        const lx = Math.cos(a) * (radius + 1.5);
        const lz = Math.sin(a) * (radius + 1.5);
        const ly = y + 0.5;

        const lineTo = new THREE.Vector3(lx, ly + 0.3, lz);
        const start = new THREE.Vector3(x, y, z);
        const connGeo = new THREE.BufferGeometry().setFromPoints([start, lineTo]);
        const connMat = new THREE.LineBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.15,
        });
        const conn = new THREE.Line(connGeo, connMat);
        group.add(conn);
      }
    }

    this.scene.add(group);
    this.layers.solarPath = group;
  }

  _buildShadowAnalysisLayer() {
    const group = new THREE.Group();
    const shadowCount = 40;

    for (let i = 0; i < shadowCount; i++) {
      const t = 0.2 + (i / shadowCount) * 0.6;
      const a = t * Math.PI * 2 - Math.PI / 2;
      const radius = 40;
      const height = 28;
      const y = Math.sin(t * Math.PI) * height + 1;

      if (y > 0.5) {
        const lightAngle = a;
        const lx = Math.cos(lightAngle) * radius;
        const lz = Math.sin(lightAngle) * radius;

        const shadowLen = 5 + (1 - Math.min(1, y / 12)) * 14;
        const dirX = -lx / radius;
        const dirZ = -lz / radius;

        const poly = [
          new THREE.Vector3(-12 + dirZ * 1.0, 0.01, -5 + dirX * 1.0),
          new THREE.Vector3(12 + dirZ * 1.0, 0.01, -5 - dirX * 1.0),
          new THREE.Vector3(12 + dirZ * 1.0 + dirX * shadowLen, 0.01, -5 - dirX * 1.0 + dirZ * shadowLen),
          new THREE.Vector3(-12 + dirZ * 1.0 + dirX * shadowLen, 0.01, 5 + dirX * 1.0 + dirZ * shadowLen),
        ];

        const shapeGeo = new THREE.BufferGeometry().setFromPoints(poly);
        const shapeMat = new THREE.MeshBasicMaterial({
          color: 0x000000,
          transparent: true,
          opacity: 0.04 + (1 - t) * 0.06,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.MultiplyBlending,
        });
        const shadowMesh = new THREE.Mesh(shapeGeo, shapeMat);
        shadowMesh.userData = { shadowTime: t };
        group.add(shadowMesh);
      }
    }

    group.visible = false;
    this.scene.add(group);
    this.layers.shadowAnalysis = group;
  }

  _buildIrradiationLayer() {
    const group = new THREE.Group();

    const B = 24;
    const W = 10;
    const H = 6;
    const roofPitch = 0.18;
    const ridgeY = H + W / 2 * roofPitch;

    const rows = 12;
    const cols = 12;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -B / 2 + (c / (cols - 1)) * B;
        const z = -W / 2 + (r / (rows - 1)) * W;
        const py = H + (z + W / 2) * roofPitch * 0.5;

        const centerDist = Math.sqrt(x * x + (z + 1) * (z + 1)) / 8;
        const val = 0.95 - centerDist * 0.35 + Math.sin(x * 0.5) * 0.06 + Math.cos(z * 0.4) * 0.05;
        const irrad = Math.max(0.1, Math.min(1.0, val));

        const hue = 0.08 - irrad * 0.08;
        const sat = 0.6 + irrad * 0.3;
        const light = 0.2 + irrad * 0.4;

        const cellMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color().setHSL(hue, sat, light),
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });

        const cellW = B / (cols - 1) * 0.9;
        const cellD = W / (rows - 1) * 0.9;
        const cellGeo = new THREE.PlaneGeometry(cellW, cellD);
        cellGeo.rotateX(-Math.PI / 2);
        const cell = new THREE.Mesh(cellGeo, cellMat);
        cell.position.set(x, py + 0.02, z);
        cell.userData = { irrad };
        group.add(cell);
      }
    }

    this.layers.irradiation = group;
    this.scene.add(group);
  }

  setTimeOfDay(value) {
    this.timeOfDay = Math.max(0, Math.min(1, value));

    const sunrise = 0.15;
    const sunset = 0.85;
    const sunPos = sunrise + this.timeOfDay * (sunset - sunrise);
    this.sunAngle = sunPos;

    this._updateSunPosition(sunPos);
    if (this.layers.shadowAnalysis && this.layers.shadowAnalysis.visible) {
      this._updateShadowOpacity(sunPos);
    }
  }

  _updateShadowOpacity(sunAngle) {
    const meshes = this.layers.shadowAnalysis.children;
    for (let i = 0; i < meshes.length; i++) {
      const mesh = meshes[i];
      if (mesh.isMesh && mesh.userData.shadowTime !== undefined) {
        const diff = Math.abs(mesh.userData.shadowTime - sunAngle);
        const opacity = Math.max(0, 0.15 - diff * 0.5);
        mesh.material.opacity = opacity;
      }
    }
  }

  toggleLayer(layerName, visible) {
    switch (layerName) {
      case 'terrain':
        this.layers.terrainVisible = visible;
        if (this.layers.terrain) this.layers.terrain.visible = visible;
        break;
      case 'solar':
        this.layers.solarPathVisible = visible;
        if (this.layers.solarPath) this.layers.solarPath.visible = visible;
        break;
      case 'shadow':
        this.layers.shadowAnalysisVisible = visible;
        if (this.layers.shadowAnalysis) {
          this.layers.shadowAnalysis.visible = visible;
          if (visible) {
            this._updateShadowOpacity(this.sunAngle);
          }
        }
        break;
      case 'irradiation':
        this.layers.irradiationVisible = visible;
        if (this.layers.irradiation) {
          this.layers.irradiation.visible = visible;
          if (visible) {
            const children = this.layers.irradiation.children;
            for (let i = 0; i < children.length; i++) {
              if (children[i].isMesh) {
                children[i].material.opacity = 0.35;
              }
            }
          }
        }
        break;
      case 'grid':
        this.layers.gridVisible = visible;
        if (this.layers.grid) this.layers.grid.visible = visible;
        break;
    }
  }

  _handleClick() {
    if (!this.initialized) return;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);

    if (intersects.length > 0) {
      for (let i = 0; i < intersects.length; i++) {
        let obj = intersects[i].object;
        while (obj) {
          if (obj.userData && obj.userData.isPanel) {
            if (this.onPanelClick) this.onPanelClick(obj.userData.panelData);
            return;
          }
          if (obj.userData && obj.userData.isBuilding) {
            this.selectBuilding(obj.userData.buildingIndex);
            return;
          }
          obj = obj.parent;
        }
      }
    }

    if (this.onPanelClick) this.onPanelClick(null);
  }

  selectBuilding(index) {
    if (index < 0 || index >= this.buildings.length) return;
    if (index === this.selectedBuildingIndex) return;

    if (this.selectedBuildingIndex >= 0) {
      var prev = this.buildings[this.selectedBuildingIndex];
      prev.mesh.material.emissive.setHex(0x000000);
      prev.mesh.material.emissiveIntensity = 0;
    }

    var bld = this.buildings[index];
    bld.mesh.material.emissive = new THREE.Color(0x10b981);
    bld.mesh.material.emissiveIntensity = 0.15;
    this.selectedBuildingIndex = index;

    if (this.buildingPanelGroup) {
      this.scene.remove(this.buildingPanelGroup);
      this.buildingPanelGroup = null;
    }

    this._addPanelsToBuilding(bld.config);

    if (this.onBuildingSelect) {
      var roofArea = bld.config.w * bld.config.d;
      this.onBuildingSelect({
        index: index,
        name: bld.config.name,
        width: bld.config.w,
        depth: bld.config.d,
        height: bld.config.h,
        roofArea: roofArea,
      });
    }
  }

  _addPanelsToBuilding(config) {
    var panels = new THREE.Group();
    var rows = Math.max(2, Math.floor(config.d / 1.3));
    var cols = Math.max(2, Math.floor(config.w / 1.3));
    var panelW = config.w / cols * 0.92;
    var panelD = config.d / rows * 0.92;
    var gapW = config.w / cols * 0.08;
    var gapD = config.d / rows * 0.08;
    var panelH = 0.025;

    var startX = config.x - config.w / 2 + (panelW + gapW) / 2;
    var startZ = config.z - config.d / 2 + (panelD + gapD) / 2;
    var roofY = config.h + 0.05;

    var cellMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a6a9a, roughness: 0.25, metalness: 0.3,
      clearcoat: 0.4, clearcoatRoughness: 0.2, envMap: this.envMap, envMapIntensity: 0.8,
    });
    var glowMat = new THREE.MeshPhysicalMaterial({
      color: 0x2a8aba, roughness: 0.2, metalness: 0.3,
      clearcoat: 0.5, clearcoatRoughness: 0.15,
      emissive: 0x1a6a9a, emissiveIntensity: 0.15, envMap: this.envMap, envMapIntensity: 0.8,
    });
    var gridMat = new THREE.MeshPhysicalMaterial({
      color: 0x5a6a7a, roughness: 0.3, metalness: 0.6, envMap: this.envMap, envMapIntensity: 0.3,
    });

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cx = startX + c * (panelW + gapW);
        var cz = startZ + r * (panelD + gapD);

        var cell = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, panelD), (r + c) % 2 === 0 ? cellMat : glowMat);
        cell.position.set(cx, roofY, cz);
        cell.castShadow = true;
        cell.receiveShadow = true;
        panels.add(cell);

        var g1 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 1.02, 0.01, 0.01), gridMat);
        g1.position.set(cx, roofY + 0.01, cz);
        panels.add(g1);
        var g2 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 1.02, 0.01, 0.01), gridMat);
        g2.position.set(cx, roofY + 0.01, cz - panelD * 0.25);
        panels.add(g2);
        var g3 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 1.02, 0.01, 0.01), gridMat);
        g3.position.set(cx, roofY + 0.01, cz + panelD * 0.25);
        panels.add(g3);
      }
    }

    this.buildingPanelGroup = panels;
    this.scene.add(panels);
  }

  setMode(mode) {
    this.mode = mode;

    if (mode === 'lidar') {
      this.lidarTarget = 0;
      if (this.lidarPoints) {
        this.lidarPoints.visible = true;
        this.lidarPoints.material.opacity = 0.0;
        this.lidarPoints.material.size = 0.09;
      }
      if (this.lidarScanPlane) this.lidarScanPlane.visible = true;
      if (this.building) this.building.visible = false;
      if (this.panelGroup) this.panelGroup.visible = false;
      if (this.surroundingsGroup) this.surroundingsGroup.visible = false;
      if (this.scene) this.scene.background = new THREE.Color(0x060a12);
      if (this.scene && this.scene.fog) this.scene.fog.color.set(0x060a12);
    } else {
      if (this.lidarPoints) this.lidarPoints.visible = false;
      if (this.lidarScanPlane) this.lidarScanPlane.visible = false;
      if (this.building) this.building.visible = true;
      if (this.panelGroup) this.panelGroup.visible = true;
      if (this.surroundingsGroup) this.surroundingsGroup.visible = true;
      if (this.scene) this.scene.background = new THREE.Color(0xb8cfe0);
      if (this.scene && this.scene.fog) this.scene.fog.color.set(0xc4d8e8);
    }

    for (let i = 0; i < this.panelMeshes.length; i++) {
      const panel = this.panelMeshes[i];
      const pd = panel.userData.panelData;
      const children = panel.children;

      if (mode === 'irradiance') {
        const hue = 0.25 + ((pd.production - 300) / 300) * 0.35;
        for (let j = 0; j < children.length; j++) {
          if (children[j].isMesh && children[j].material.color) {
            children[j].material.color.setHSL(hue, 0.7, 0.35);
          }
        }
      } else if (mode === 'shadow') {
        const dark = 0.15 + Math.random() * 0.35;
        for (let j = 0; j < children.length; j++) {
          if (children[j].isMesh && children[j].material.color) {
            children[j].material.color.setRGB(dark, dark, dark + 0.08);
          }
        }
      } else if (mode === 'panels') {
        for (let j = 0; j < children.length; j++) {
          if (children[j].isMesh && children[j].material.color) {
            if (pd.status === 'active') {
              children[j].material.color.setHex(0x2a8aba);
            } else {
              children[j].material.color.setHex(0xba8a2a);
            }
          }
        }
      } else {
        for (let j = 0; j < children.length; j++) {
          if (children[j].isMesh && children[j].material.color) {
            children[j].material.color.setHex(this.options.panelColor);
          }
        }
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => { this._animate(); });

    const delta = this.clock.getDelta();

    if (!this.layers.solarPathVisible && !this.layers.shadowAnalysisVisible) {
      this.sunAngle = (this.sunAngle + delta * 0.015) % 1;
      this._updateSunPosition(this.sunAngle);

      if (this.layers.shadowAnalysis && this.layers.shadowAnalysis.visible) {
        this._updateShadowOpacity(this.sunAngle);
      }
    }

    if (this.lidarPoints && this.lidarPoints.visible) {
      this.lidarTarget += delta * 0.22;
      if (this.lidarTarget > 1) this.lidarTarget = 0;

      const scanHeight = this.currentBuildingHeight || 7;
      const scanPos = this.lidarTarget * (scanHeight + 2);

      const phase = this.lidarTarget;
      const baseOpacity = Math.min(1, phase * 1.8) * 0.9;
      this.lidarPoints.material.opacity = baseOpacity;
      this.lidarPoints.material.size = 0.09 + Math.sin(phase * Math.PI) * 0.04;
      this.lidarPoints.material.needsUpdate = true;

      if (this.lidarScanPlane) {
        this.lidarScanPlane.position.y = scanPos;
        this.lidarScanPlane.material.opacity = 0.35 * (1 - Math.abs(phase - 0.5) * 2);
      }
    }

    if (this.controls) this.controls.update();
    if (this.composer) this.composer.render();

    if (this.onAnimate) this.onAnimate(delta);
  }

  updateLocation(lat) {
    var s = 0.7 + ((lat || 40) - 36) / 20;
    s = Math.max(0.5, Math.min(1.5, s));
    this.camera.position.set(20 * s, 38, 15 * s);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  setBuildingDimensions(area, levels) {
  }

  setPanelsVisible(visible) {
    if (this.panelGroup) this.panelGroup.visible = visible;
  }

  getAzimuthDeg() {
    if (!this.camera || !this.controls) return 0;
    var dx = this.camera.position.x - this.controls.target.x;
    var dz = this.camera.position.z - this.controls.target.z;
    return (Math.atan2(dx, dz) * 180 / Math.PI + 360) % 360;
  }

  _rebuildLidarForFootprint(localPts, h, bounds) {
    if (this.lidarPoints) {
      this.scene.remove(this.lidarPoints);
      if (this.lidarPoints.geometry) this.lidarPoints.geometry.dispose();
      if (this.lidarPoints.material) this.lidarPoints.material.dispose();
    }

    var bw = bounds.maxX - bounds.minX;
    var bd = bounds.maxZ - bounds.minZ;
    var count = 22000;
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);
    var sizes = new Float32Array(count);
    var idx = 0;

    var addPoint = function (px, py, pz, r, g, b, sz) {
      if (idx >= count) return;
      positions[idx * 3] = px + (Math.random() - 0.5) * 0.04;
      positions[idx * 3 + 1] = py + (Math.random() - 0.5) * 0.04;
      positions[idx * 3 + 2] = pz + (Math.random() - 0.5) * 0.04;
      colors[idx * 3] = r; colors[idx * 3 + 1] = g; colors[idx * 3 + 2] = b;
      sizes[idx] = sz || 0.04;
      idx++;
    };

    var nPts = localPts.length;
    var wallPts = Math.floor(count * 0.35);
    for (var i = 0; i < wallPts; i++) {
      var ei = Math.floor(Math.random() * nPts);
      var cur = localPts[ei], nxt = localPts[(ei + 1) % nPts];
      var t2 = Math.random();
      var wx = cur.x + (nxt.x - cur.x) * t2;
      var wz = -(cur.y + (nxt.y - cur.y) * t2);
      var wy = Math.random() * h;
      var hNorm = wy / h;
      addPoint(wx, wy, wz, 0.15 + hNorm * 0.2, 0.55 + hNorm * 0.35, 0.65 + hNorm * 0.25, 0.03 + Math.random() * 0.03);
    }

    var roofPts = Math.floor(count * 0.45);
    for (var i = 0; i < roofPts; i++) {
      var rx = bounds.minX + Math.random() * bw;
      var rz2 = bounds.minZ + Math.random() * bd;
      if (!this._pointInPolygon(rx, rz2, localPts)) continue;
      addPoint(rx, h + Math.random() * 0.05, -rz2, 0.85 + Math.random() * 0.15, 0.7 + Math.random() * 0.3, 0.1 + Math.random() * 0.2, 0.025 + Math.random() * 0.02);
    }

    var groundPts = Math.floor(count * 0.2);
    for (var i = 0; i < groundPts; i++) {
      var gx = bounds.minX - bw * 0.3 + Math.random() * bw * 1.6;
      var gz = bounds.minZ - bd * 0.3 + Math.random() * bd * 1.6;
      addPoint(gx, Math.random() * 0.15, -gz, 0.1 + Math.random() * 0.15, 0.3 + Math.random() * 0.2, 0.15 + Math.random() * 0.1, 0.02);
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions.slice(0, idx * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors.slice(0, idx * 3), 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes.slice(0, idx), 1));

    var mat = new THREE.PointsMaterial({
      size: 0.06, vertexColors: true,
      transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false, sizeAttenuation: true,
    });

    this.lidarPoints = new THREE.Points(geo, mat);
    this.lidarPoints.visible = false;
    this.scene.add(this.lidarPoints);

    // Scan plane indicator
    if (this.lidarScanPlane) {
      this.scene.remove(this.lidarScanPlane);
      this.lidarScanPlane.geometry.dispose();
      this.lidarScanPlane.material.dispose();
    }
    var scanPlaneMat = new THREE.MeshBasicMaterial({
      color: 0x00ff88, transparent: true, opacity: 0.0,
      side: THREE.DoubleSide, depthWrite: false,
    });
    var scanPlaneGeo = new THREE.PlaneGeometry(bw * 2.2, bd * 2.2);
    this.lidarScanPlane = new THREE.Mesh(scanPlaneGeo, scanPlaneMat);
    this.lidarScanPlane.rotation.x = -Math.PI / 2;
    this.lidarScanPlane.position.y = 0;
    this.lidarScanPlane.visible = false;
    this.scene.add(this.lidarScanPlane);
  }

  _genWallTex(hexColor, bType) {
    var canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    var ctx = canvas.getContext('2d');
    var col = new THREE.Color(hexColor);
    var r = Math.round(col.r * 255), g = Math.round(col.g * 255), b = Math.round(col.b * 255);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.fillRect(0, 0, 512, 512);

    if (bType === 'industrial' || bType === 'factory' || bType === 'warehouse') {
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2;
      for (var y = 0; y < 512; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1;
      for (var y2 = 14; y2 < 512; y2 += 28) { ctx.beginPath(); ctx.moveTo(0, y2); ctx.lineTo(512, y2); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 3;
      for (var x = 0; x < 512; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    } else if (bType === 'office' || bType === 'commercial' || bType === 'hotel' || bType === 'retail') {
      ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 2;
      for (var y3 = 0; y3 < 512; y3 += 60) { ctx.beginPath(); ctx.moveTo(0, y3); ctx.lineTo(512, y3); ctx.stroke(); }
      for (var x2 = 0; x2 < 512; x2 += 60) { ctx.beginPath(); ctx.moveTo(x2, 0); ctx.lineTo(x2, 512); ctx.stroke(); }
      ctx.fillStyle = 'rgba(100,155,210,0.07)';
      for (var row3 = 0; row3 < 9; row3++) for (var col3 = 0; col3 < 9; col3++) { ctx.fillRect(col3*60+4, row3*60+4, 52, 52); }
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (var row4 = 0; row4 < 9; row4++) for (var col4 = 0; col4 < 9; col4++) { ctx.fillRect(col4*60+4, row4*60+4, 52, 14); }
    } else if (bType === 'house' || bType === 'apartments' || bType === 'residential') {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      var bW = 38, bH = 16, mortar = 3;
      for (var row5 = 0; row5 * bH < 512; row5++) {
        var off = (row5 % 2) * (bW / 2);
        ctx.fillRect(0, row5 * bH, 512, mortar);
        for (var col5 = -1; col5 * bW < 512; col5++) { ctx.fillRect(col5 * bW + off, row5 * bH, mortar, bH); }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (var row6 = 0; row6 * bH < 512; row6++) {
        var off2 = (row6 % 2) * (bW / 2);
        for (var col6 = -1; col6 * bW < 512; col6++) { ctx.fillRect(col6 * bW + off2 + mortar, row6 * bH + mortar, bW - mortar, 4); }
      }
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 2;
      for (var y4 = 0; y4 < 512; y4 += 70) { ctx.beginPath(); ctx.moveTo(0, y4); ctx.lineTo(512, y4); ctx.stroke(); }
      ctx.lineWidth = 1.5;
      for (var x3 = 0; x3 < 512; x3 += 110) { ctx.beginPath(); ctx.moveTo(x3, 0); ctx.lineTo(x3, 512); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (var i = 0; i < 120; i++) { ctx.fillRect(Math.random()*512, Math.random()*512, 2+Math.random()*5, 2+Math.random()*3); }
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      for (var i2 = 0; i2 < 80; i2++) { ctx.fillRect(Math.random()*512, Math.random()*512, 4+Math.random()*10, 1); }
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  _simplifyPolygon(pts, minDist) {
    if (pts.length <= 5) return pts;
    minDist = minDist || 0.5;
    var result = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) {
      var dx = pts[i].x - result[result.length - 1].x;
      var dz = pts[i].y - result[result.length - 1].y;
      if (dx * dx + dz * dz >= minDist * minDist) {
        result.push(pts[i]);
      }
    }
    var lastDx = pts[pts.length - 1].x - result[result.length - 1].x;
    var lastDz = pts[pts.length - 1].y - result[result.length - 1].y;
    if (lastDx * lastDx + lastDz * lastDz >= minDist * minDist) {
      result.push(pts[pts.length - 1]);
    }
    if (result.length < 3) result = pts;
    return result;
  }

  buildFromFootprint(footprintCoords, height, options) {
    if (!this.initialized || !footprintCoords || footprintCoords.length < 3) return;

    var existingGroups = ['building', 'surroundingsGroup', 'panelGroup'];
    existingGroups.forEach(function (key) {
      if (this[key]) {
        this.scene.remove(this[key]);
        this[key].traverse(function (c) {
          if (c.geometry) c.geometry.dispose();
          if (c.material) { if (Array.isArray(c.material)) c.material.forEach(function(m){m.dispose();}); else c.material.dispose(); }
        });
        this[key] = null;
      }
    }.bind(this));
    this.panelMeshes = [];
    this.panels = [];
    this.clickableObjects = [];
    this.panelGroup = null;

    var pts = footprintCoords.map(function (c) { return { x: c[0], z: c[1] }; });
    var cx = 0, cz = 0;
    for (var i = 0; i < pts.length; i++) { cx += pts[i].x; cz += pts[i].z; }
    cx /= pts.length; cz /= pts.length;

    var localPts = pts.map(function (p) { return new THREE.Vector2(p.x - cx, p.z - cz); });
    if (localPts.length > 30) {
      localPts = this._simplifyPolygon(localPts, 1.0);
    }

    var bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    localPts.forEach(function (p) {
      if (p.x < bounds.minX) bounds.minX = p.x;
      if (p.x > bounds.maxX) bounds.maxX = p.x;
      if (p.y < bounds.minZ) bounds.minZ = p.y;
      if (p.y > bounds.maxZ) bounds.maxZ = p.y;
    });
    var bw = bounds.maxX - bounds.minX;
    var bd = bounds.maxZ - bounds.minZ;
    var bColor = (options && options.color) || 0xc8c4b8;
    var bType = (options && options.buildingType) || 'yes';
    var nVerts = localPts.length;
    var isSimple = nVerts <= 8 && bw * bd < 400;
    var isTall = (height || 0) > 10;

    var h = height || Math.max(3, Math.min(15, Math.sqrt(bw * bd) * 0.15));
    this.currentBuildingHeight = h;

    var group = new THREE.Group();

    var wallTex = this._genWallTex(bColor, bType);
    var wallMat = new THREE.MeshPhysicalMaterial({
      color: bColor, roughness: 0.72, metalness: 0.04,
      map: wallTex,
      envMap: this.envMap, envMapIntensity: 0.12,
    });

    var shape = new THREE.Shape(localPts);
    var bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: h, bevelEnabled: false
    });
    bodyGeo.computeVertexNormals();
    var body = new THREE.Mesh(bodyGeo, wallMat);
    body.rotation.x = -Math.PI / 2;
    body.position.y = 0;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    var nFloors = Math.max(1, Math.round(h / 3));
    var floorH = h / nFloors;
    var edgePts = localPts.slice();
    var bandMat = new THREE.MeshPhysicalMaterial({
      color: 0xb8b8b8, roughness: 0.5, metalness: 0.1,
    });
    for (var fl = 1; fl < nFloors; fl++) {
      var by = fl * floorH;
      for (var ei = 0; ei < edgePts.length; ei++) {
        var cur = edgePts[ei], nxt = edgePts[(ei + 1) % edgePts.length];
        var bdx = nxt.x - cur.x, bdz = nxt.y - cur.y;
        var blen = Math.sqrt(bdx * bdx + bdz * bdz);
        if (blen < 0.3) continue;
        var bandSeg = new THREE.Mesh(
          new THREE.BoxGeometry(blen + 0.2, 0.04, 0.08), bandMat
        );
        bandSeg.position.set((cur.x + nxt.x) / 2, by, -(cur.y + nxt.y) / 2);
        bandSeg.rotation.y = Math.atan2(bdx, -bdz);
        group.add(bandSeg);
      }
    }

    var roofCol = bType === 'industrial' || bType === 'factory' || bType === 'warehouse'
      ? 0x8090a0 : 0xb8b4ac;
    var roofMat = new THREE.MeshPhysicalMaterial({
      color: roofCol, roughness: 0.88, metalness: 0.08,
      envMap: this.envMap, envMapIntensity: 0.08,
    });
    var roofGeo = new THREE.ShapeGeometry(shape);
    roofGeo.computeVertexNormals();
    var roof = new THREE.Mesh(roofGeo, roofMat);
    roof.rotation.x = -Math.PI / 2;
    roof.position.y = h + 0.02;
    group.add(roof);

    var slabMat = new THREE.MeshPhysicalMaterial({ color: 0x5a5a5a, roughness: 0.9, metalness: 0.0 });
    var slab = new THREE.Mesh(new THREE.ShapeGeometry(shape), slabMat);
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = -0.08;
    group.add(slab);

    // HVAC units on roof for any building with meaningful area
    if (bw * bd > 35) {
      var hvacMat = new THREE.MeshStandardMaterial({ color: 0x7a8a96, roughness: 0.75, metalness: 0.4 });
      var hvacCapMat = new THREE.MeshStandardMaterial({ color: 0x5a6a72, roughness: 0.6, metalness: 0.55 });
      var hvacN = Math.min(6, Math.max(1, Math.floor(bw * bd / 110)));
      var _self = this;
      for (var hi = 0; hi < hvacN; hi++) {
        var hx = bounds.minX + (0.18 + Math.random() * 0.64) * bw;
        var hz = bounds.minZ + (0.18 + Math.random() * 0.64) * bd;
        if (!_self._pointInPolygon(hx, hz, localPts)) continue;
        var hs = 0.9 + Math.random() * 0.55;
        var hvac = new THREE.Mesh(new THREE.BoxGeometry(2.0 + Math.random() * 0.8, hs, 1.4 + Math.random() * 0.4), hvacMat);
        hvac.position.set(hx, h + hs * 0.5, -hz);
        hvac.castShadow = true;
        group.add(hvac);
        var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.13, 7), hvacCapMat);
        cap.position.set(hx, h + hs + 0.07, -hz);
        group.add(cap);
      }
    }

    if (isSimple) {
      var parapetMat = new THREE.MeshPhysicalMaterial({
        color: 0xcccccc, roughness: 0.5, metalness: 0.1,
      });
      for (var ei = 0; ei < localPts.length; ei++) {
        var curr = localPts[ei];
        var next = localPts[(ei + 1) % localPts.length];
        var pdx = next.x - curr.x, pdz = next.y - curr.y;
        var plen = Math.sqrt(pdx * pdx + pdz * pdz);
        if (plen < 0.5) continue;
        var parapet = new THREE.Mesh(
          new THREE.BoxGeometry(plen + 0.02, 0.25, 0.08), parapetMat
        );
        parapet.position.set((curr.x + next.x) / 2, h + 0.14, -(curr.y + next.y) / 2);
        parapet.rotation.y = Math.atan2(pdx, -pdz);
        group.add(parapet);
      }
    }

    if (isSimple && !isTall) {
      var edgePts = localPts.slice();
      var wallColor = new THREE.Color(bColor);
      var isLight = wallColor.getHSL({}).l > 0.5;
      var frameMat = new THREE.MeshPhysicalMaterial({
        color: isLight ? 0x5a6a7a : 0x8a9aaa, roughness: 0.5, metalness: 0.3,
      });
      var glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x88bbee, roughness: 0.1, metalness: 0.05,
        transparent: true, opacity: 0.3, envMap: this.envMap, envMapIntensity: 0.5,
      });

      var winW = Math.min(1.6, bw * 0.06);
      var winH = Math.min(1.2, h * 0.2);
      var winSpacing = winW + 0.6;

      for (var e2 = 0; e2 < edgePts.length; e2++) {
        var c = edgePts[e2], n2 = edgePts[(e2 + 1) % edgePts.length];
        var sdx = n2.x - c.x, sdz = n2.y - c.y;
        var slen = Math.sqrt(sdx * sdx + sdz * sdz);
        if (slen < 3) continue;

        var nrx = -sdz / slen, nrz = sdx / slen;
        var nWins = Math.floor((slen - 1) / winSpacing);
        if (nWins < 1) continue;
        var step = (slen - 1) / (nWins + 1);
        var nRows = Math.min(2, Math.floor((h - 1.5) / (winH + 0.5)));

        for (var row = 0; row < nRows; row++) {
          for (var wi = 0; wi < nWins; wi++) {
            var t = 0.5 + (wi + 1) * step;
            var wx = c.x + (sdx / slen) * t + nrx * 0.01;
            var wz = -(c.y + (sdz / slen) * t + nrz * 0.01);
            var wy = 0.8 + row * (winH + 0.5);

            var frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, winH + 0.1, 0.04), frameMat);
            frame.position.set(wx, wy, wz);
            if (sdz !== 0) frame.rotation.y = Math.atan2(sdx, -sdz);
            group.add(frame);

            var glass = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.015), glassMat);
            glass.position.set(wx + nrx * 0.015, wy, wz - nrz * 0.015);
            if (sdz !== 0) glass.rotation.y = Math.atan2(sdx, -sdz);
            group.add(glass);
          }
        }
      }
    }

    this.building = group;
    this.scene.add(group);

    this._buildAdaptedSurroundings(bw, bd, h);
    this._buildPanelsOnFootprint(localPts, h, bounds);
    this._rebuildLidarForFootprint(localPts, h, bounds);
    this._updateProductionDisplay();

    var size = Math.max(bw, bd);
    var dist = Math.max(size * 1.4, 12);
    this.camera.position.set(dist * 0.65, dist * 0.55 + h * 1.2, dist * 0.65);
    this.controls.target.set(0, h * 0.5, 0);
    this.controls.minDistance = size * 0.25;
    this.controls.maxDistance = size * 4;
    this.controls.update();
  }

  _buildAdaptedSurroundings(bw, bd, h) {
    var group = new THREE.Group();

    var treeCount = 5 + Math.floor(Math.random() * 4);
    for (var ti = 0; ti < treeCount; ti++) {
      var angle = Math.random() * Math.PI * 2;
      var rad = Math.max(bw, bd) * 0.6 + 3 + Math.random() * 5;
      var tx = Math.cos(angle) * rad;
      var tz = Math.sin(angle) * rad;
      this._buildTreeAt(tx, tz, 0.7 + Math.random() * 0.4, group);
    }

    this.surroundingsGroup = group;
    this.scene.add(group);
  }

  _buildTreeAt(x, z, scale, parent) {
    var s = scale || 1;
    var trunkMat = new THREE.MeshPhysicalMaterial({ color: 0x4a3a2a, roughness: 0.9, metalness: 0.0 });
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.15 * s, 0.6 * s, 6), trunkMat);
    trunk.position.set(x, 0.3 * s, z);
    trunk.castShadow = true;
    parent.add(trunk);

    var hue = 0.28 + Math.random() * 0.08;
    var crownMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setHSL(hue, 0.6, 0.3), roughness: 0.9, metalness: 0.0,
    });
    var cps = [[0, 0.7, 0], [0.25, 0.5, 0.25], [-0.25, 0.5, 0.25], [0.25, 0.5, -0.25], [-0.25, 0.5, -0.25], [0, 1.0, 0]];
    for (var i = 0; i < cps.length; i++) {
      var crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.3 * s * (0.8 + Math.random() * 0.4), 6, 6), crownMat
      );
      crown.position.set(x + cps[i][0] * s, cps[i][1] * s, z + cps[i][2] * s);
      crown.castShadow = true;
      parent.add(crown);
    }
  }

  _buildPanelsOnFootprint(local, h, bounds) {
    this.panelMeshes = [];
    this.panels = [];
    var bw = bounds.maxX - bounds.minX;
    var bd = bounds.maxZ - bounds.minZ;
    if (bw < 2 || bd < 2) return;

    var maxPanels = 1500;
    var cols = Math.max(2, Math.floor(bw / 2.2));
    var rows = Math.max(2, Math.floor(bd / 1.4));
    if (cols * rows > maxPanels) {
      var ratio = Math.sqrt(maxPanels / (cols * rows));
      cols = Math.max(2, Math.floor(cols * ratio));
      rows = Math.max(2, Math.floor(rows * ratio));
    }
    var panelW = bw / cols * 0.88;
    var panelD = bd / rows * 0.88;

    var panelMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a5a8a, roughness: 0.2, metalness: 0.35,
      clearcoat: 0.6, clearcoatRoughness: 0.15,
      envMap: this.envMap, envMapIntensity: 1.0,
    });
    var glowMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e6fa8, roughness: 0.18, metalness: 0.35,
      clearcoat: 0.7, clearcoatRoughness: 0.12,
      emissive: new THREE.Color(0x0a3a60), emissiveIntensity: 0.12,
      envMap: this.envMap, envMapIntensity: 1.0,
    });
    var frameMat = new THREE.MeshPhysicalMaterial({
      color: 0xaabbcc, roughness: 0.4, metalness: 0.7,
      envMap: this.envMap, envMapIntensity: 0.5,
    });
    var gridMat = new THREE.MeshPhysicalMaterial({
      color: 0x4a5a6a, roughness: 0.3, metalness: 0.65,
      envMap: this.envMap, envMapIntensity: 0.4,
    });

    var panelGroup = new THREE.Group();
    var tilt = 0.18;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cx = bounds.minX + (c + 0.5) * (bw / cols);
        var cz = bounds.minZ + (r + 0.5) * (bd / rows);
        var hw = panelW * 0.5, hd = panelD * 0.5;
        if (!this._pointInPolygon(cx - hw, cz - hd, local)) continue;
        if (!this._pointInPolygon(cx + hw, cz - hd, local)) continue;
        if (!this._pointInPolygon(cx - hw, cz + hd, local)) continue;
        if (!this._pointInPolygon(cx + hw, cz + hd, local)) continue;

        var pg = new THREE.Group();

        var cell = new THREE.Mesh(
          new THREE.BoxGeometry(panelW * 0.92, 0.03, panelD * 0.92),
          (r + c) % 3 === 0 ? glowMat : panelMat
        );
        cell.castShadow = true;
        cell.receiveShadow = true;
        pg.add(cell);

        var frameBox = new THREE.Mesh(
          new THREE.BoxGeometry(panelW, 0.018, panelD), frameMat
        );
        frameBox.position.y = -0.005;
        pg.add(frameBox);

        var g1 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.94, 0.008, 0.012), gridMat);
        g1.position.y = 0.016;
        pg.add(g1);
        var g2 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.94, 0.008, 0.012), gridMat);
        g2.position.set(0, 0.016, panelD * 0.28);
        pg.add(g2);
        var g3 = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.94, 0.008, 0.012), gridMat);
        g3.position.set(0, 0.016, -panelD * 0.28);
        pg.add(g3);
        var g4 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, panelD * 0.94), gridMat);
        g4.position.set(panelW * 0.28, 0.016, 0);
        pg.add(g4);
        var g5 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, panelD * 0.94), gridMat);
        g5.position.set(-panelW * 0.28, 0.016, 0);
        pg.add(g5);

        pg.position.set(cx, h + 0.04, -cz);
        pg.rotation.x = tilt;

        var panelData = {
          id: 'panel-' + r + '-' + c, row: r, col: c,
          production: 360 + Math.floor(Math.random() * 200),
          efficiency: (0.19 + Math.random() * 0.04).toFixed(2),
          status: Math.random() > 0.07 ? 'active' : 'warning',
        };
        pg.userData = { isPanel: true, panelData: panelData };
        panelGroup.add(pg);
        this.panelMeshes.push(pg);
        this.clickableObjects.push(pg);
        this.panels.push(panelData);
      }
    }

    this.panelGroup = panelGroup;
    this.scene.add(panelGroup);
  }

  _pointInPolygon(px, pz, polygon) {
    var inside = false;
    for (var i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      var xi = polygon[i].x, zi = polygon[i].y;
      var xj = polygon[j].x, zj = polygon[j].y;
      if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) {
        inside = !inside;
      }
    }
    return inside;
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
    this.container.removeEventListener('click', this._onClick);
    if (this.renderer) {
      this.renderer.dispose();
      const canvas = this.renderer.domElement;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    this.initialized = false;
  }
}
