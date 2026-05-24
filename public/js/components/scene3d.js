import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.163.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.163.0/examples/jsm/controls/OrbitControls.js';

export class SymbioScene {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1c1a17);
    this.scene.fog = new THREE.FogExp2(0x1c1a17, 0.006);

    this.camera = new THREE.PerspectiveCamera(48, this.container.clientWidth / this.container.clientHeight, 0.1, 800);
    this.camera.position.set(45, 32, 55);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 180;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.45;

    // Iluminación — luz hemisférica cielo cálido + suelo tierra
    const hemiLight = new THREE.HemisphereLight(0xfde9c8, 0x2d2820, 0.55);
    this.scene.add(hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xfff3e0, 0.35);
    this.scene.add(this.ambientLight);

    // Sol principal (cálido, ángulo de tarde)
    this.sunLight = new THREE.DirectionalLight(0xffd580, 1.6);
    this.sunLight.position.set(35, 50, 25);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 200;
    const d = 60;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.001;
    this.scene.add(this.sunLight);

    // Luz de relleno (cielo opuesto — azul frío suave)
    this.fillLight = new THREE.DirectionalLight(0x9ecdf2, 0.4);
    this.fillLight.position.set(-30, 20, -25);
    this.scene.add(this.fillLight);

    // Suelo: plano oscuro granulado
    const floorGeo = new THREE.PlaneGeometry(300, 300);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1a1710,
      roughness: 0.95,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Grid sutil en tonos tierra
    this.grid = new THREE.GridHelper(200, 80, 0x3d3830, 0x2a261f);
    this.grid.material.opacity = 0.55;
    this.grid.material.transparent = true;
    this.grid.position.y = 0.01;
    this.scene.add(this.grid);

    // Materiales del edificio — hormigón industrial cálido
    this._buildMaterials();

    this.buildingGroup = new THREE.Group();
    this.scene.add(this.buildingGroup);
    this.panelsGroup = new THREE.Group();
    this.scene.add(this.panelsGroup);

    this.lidarPoints = null;
    this.currentMode = 'general';
    this.buildingMesh = null;
    this.roofMesh = null;
    this.edgeLine = null;
    this._defaultBuilding = null;

    this.animate = this.animate.bind(this);
    this.animate();

    this._buildDefaultBuilding();

    window.addEventListener('resize', () => this.onWindowResize());
  }

  _buildMaterials() {
    // Paredes: hormigón industrial cálido
    this.defaultMaterial = new THREE.MeshStandardMaterial({
      color: 0xc8bfb0,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    // Tejado: chapa metálica oscura (acero galvanizado)
    this.roofMaterial = new THREE.MeshStandardMaterial({
      color: 0x2e2b27,
      roughness: 0.45,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });

    // Modo irradiación: mapa de calor coral→amarillo
    this.irradiationMaterial = new THREE.MeshStandardMaterial({
      color: 0xf45d48,
      roughness: 0.35,
      metalness: 0.1,
      emissive: new THREE.Color(0xf45d48),
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
  }

  _buildDefaultBuilding() {
    const w = 40, d = 24, h = 8;
    const group = new THREE.Group();

    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    const body = new THREE.Mesh(bodyGeo, this.defaultMaterial);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roofGeo = new THREE.BoxGeometry(w + 0.5, 0.4, d + 0.5);
    const roof = new THREE.Mesh(roofGeo, this.roofMaterial);
    roof.position.y = h + 0.2;
    roof.castShadow = true;
    group.add(roof);

    const edgeGeo = new THREE.EdgesGeometry(bodyGeo);
    edgeGeo.translate(0, h / 2, 0);
    const edge = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: 0x078080, transparent: true, opacity: 0.45 })
    );
    group.add(edge);

    // Paneles decorativos sobre tejado por defecto
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0a1628, roughness: 0.08, metalness: 0.75,
      emissive: new THREE.Color(0x001a4d), emissiveIntensity: 0.25,
    });
    const cols = 8, rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const pg = new THREE.BoxGeometry(1.65, 0.06, 1.0);
        const pm = new THREE.Mesh(pg, panelMat);
        pm.position.set(-w / 2 + 3 + c * 4.5, h + 0.35, -d / 2 + 2.5 + r * 4.5);
        pm.rotation.x = 0.18;
        group.add(pm);
      }
    }

    this._defaultBuilding = group;
    this.buildingGroup.add(group);
    this.controls.target.set(0, h / 2, 0);
    this.camera.position.set(50, 28, 55);
    this.controls.update();
  }

  buildFromFootprint(footprintCoords, height, centerLat, centerLon) {
    this.controls.autoRotate = false;
    this._clearScene();

    if (!footprintCoords || footprintCoords.length < 3) return;

    // Convertir lat/lon → metros locales
    const points2D = footprintCoords.map(pt => {
      const y = (pt.lat - centerLat) * 111132.0;
      const x = (pt.lon - centerLon) * 85000.0;
      return new THREE.Vector2(x, y);
    });

    const shape = new THREE.Shape(points2D);

    // Cuerpo del edificio (extrusión vertical)
    const extrudeSettings = { depth: height, bevelEnabled: false };
    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geom.rotateX(-Math.PI / 2);

    this.buildingMesh = new THREE.Mesh(geom, this.defaultMaterial);
    this.buildingMesh.castShadow = true;
    this.buildingMesh.receiveShadow = true;
    this.buildingGroup.add(this.buildingMesh);

    // Tejado plano separado con material metálico
    const roofGeom = new THREE.ShapeGeometry(shape);
    roofGeom.rotateX(-Math.PI / 2);
    this.roofMesh = new THREE.Mesh(roofGeom, this.roofMaterial);
    this.roofMesh.position.y = height + 0.02;
    this.roofMesh.castShadow = true;
    this.roofMesh.receiveShadow = true;
    this.buildingGroup.add(this.roofMesh);

    // Aristas sutiles en teal
    const edges = new THREE.EdgesGeometry(geom);
    this.edgeLine = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x078080, linewidth: 1.5, transparent: true, opacity: 0.7 })
    );
    this.buildingGroup.add(this.edgeLine);

    // Paneles solares en tejado
    geom.computeBoundingBox();
    const bbox = geom.boundingBox;
    this._placePanels(bbox, height, shape);

    // Centrar cámara
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    this.controls.target.set(center.x, height / 2, center.z);
    const diag = Math.max(bbox.max.x - bbox.min.x, bbox.max.z - bbox.min.z);
    const camDist = diag * 1.4 + 20;
    this.camera.position.set(center.x + camDist * 0.6, height + camDist * 0.55, center.z + camDist * 0.7);
    this.controls.update();
  }

  _placePanels(bbox, roofHeight, shape) {
    const panelW = 1.65;
    const panelD = 1.0;
    const gapW = 0.15;
    const gapD = 0.25;

    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0a1628,
      roughness: 0.08,
      metalness: 0.75,
      emissive: new THREE.Color(0x001a4d),
      emissiveIntensity: 0.25,
    });

    // Líneas de celda sobre el panel (líneas sutiles)
    const cellMat = new THREE.LineBasicMaterial({ color: 0x1a3a6e, transparent: true, opacity: 0.5 });

    const cols = Math.floor((bbox.max.x - bbox.min.x - 2) / (panelW + gapW));
    const rows = Math.floor((bbox.max.z - bbox.min.z - 2) / (panelD + gapD));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() < 0.12) continue;

        const px = bbox.min.x + 1.2 + c * (panelW + gapW) + panelW / 2;
        const pz = bbox.min.z + 1.2 + r * (panelD + gapD) + panelD / 2;

        // Comprobar que el panel cae dentro del footprint
        if (!this._pointInShape(shape, px, pz)) continue;

        const panelGeo = new THREE.BoxGeometry(panelW, 0.06, panelD);
        const panel = new THREE.Mesh(panelGeo, panelMat);
        panel.position.set(px, roofHeight + 0.25, pz);
        panel.rotation.x = 0.18; // inclinación sur ~10°
        panel.castShadow = true;
        this.panelsGroup.add(panel);

        // Marco del panel
        const frameGeo = new THREE.EdgesGeometry(panelGeo);
        const frame = new THREE.LineSegments(frameGeo, cellMat);
        frame.position.copy(panel.position);
        frame.rotation.copy(panel.rotation);
        this.panelsGroup.add(frame);
      }
    }
  }

  // Test punto-en-polígono 2D (rayo horizontal)
  _pointInShape(shape, x, z) {
    const pts = shape.getPoints();
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, zi = pts[i].y;
      const xj = pts[j].x, zj = pts[j].y;
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  _clearScene() {
    [this.buildingGroup, this.panelsGroup].forEach(g => {
      while (g.children.length) g.remove(g.children[0]);
    });
    if (this.lidarPoints) {
      this.scene.remove(this.lidarPoints);
      this.lidarPoints = null;
    }
    this.buildingMesh = null;
    this.roofMesh = null;
    this.edgeLine = null;
    this._defaultBuilding = null;
  }

  loadLidarPointCloud(pointCloud) {
    if (!pointCloud || pointCloud.length === 0) return;

    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];

    const colorRoof   = new THREE.Color(0xf45d48);
    const colorWall   = new THREE.Color(0x078080);
    const colorGround = new THREE.Color(0x7a6e62);

    pointCloud.forEach(pt => {
      const [x, y, z, intensity] = pt;
      positions.push(x, z, -y);
      const c = intensity > 110 ? colorRoof : intensity > 50 ? colorWall : colorGround;
      colors.push(c.r, c.g, c.b);
    });

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color',    new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });

    this.lidarPoints = new THREE.Points(geometry, material);
    this.scene.add(this.lidarPoints);
    if (this.currentMode !== 'lidar') this.lidarPoints.visible = false;
  }

  setMode(mode) {
    this.currentMode = mode;

    this.buildingGroup.visible = (mode !== 'lidar');
    this.panelsGroup.visible   = (mode === 'paneles');
    if (this.lidarPoints) this.lidarPoints.visible = (mode === 'lidar');

    if (this.buildingMesh) {
      if (mode === 'irradiacion') {
        this.buildingMesh.material = this.irradiationMaterial;
        if (this.roofMesh) this.roofMesh.material = this.irradiationMaterial;
        if (this.edgeLine) this.edgeLine.material.color.setHex(0xffaa00);
      } else {
        this.buildingMesh.material = this.defaultMaterial;
        if (this.roofMesh) this.roofMesh.material = this.roofMaterial;
        if (this.edgeLine) this.edgeLine.material.color.setHex(0x078080);
      }
    }

    this.sunLight.castShadow = (mode === 'sombras');
    if (mode !== 'sombras') this.sunLight.position.set(35, 50, 25);
  }

  animate() {
    requestAnimationFrame(this.animate);
    this.controls.update();

    if (this.currentMode === 'sombras') {
      const t = Date.now() * 0.0006;
      const r = 50;
      this.sunLight.position.set(Math.cos(t) * r, 20 + Math.abs(Math.sin(t * 0.5)) * 35, Math.sin(t) * r);
    }

    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }
}
