import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.163.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.163.0/examples/jsm/controls/OrbitControls.js';

export class SymbioScene {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) {
      console.error(`Contenedor #${containerId} no encontrado.`);
      return;
    }

    // 1. Inicializar Escena, Cámara y Renderer
    this.scene = new THREE.Scene();
    
    // Altamente estético: niebla azul noche profunda
    this.scene.background = null; // Transparente para usar el fondo del layout CSS
    this.scene.fog = new THREE.FogExp2(0x0a0e1a, 0.015);

    this.camera = new THREE.PerspectiveCamera(50, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
    this.camera.position.set(40, 35, 50);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 2. Controles de Órbita
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2.1; // Evitar pasar por debajo del suelo
    this.controls.minDistance = 10;
    this.controls.maxDistance = 150;

    // 3. Luces
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(this.ambientLight);

    // Luz solar (Directiva con sombras)
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
    this.sunLight.position.set(30, 45, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 150;
    const d = 40;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    // Luz de relleno cibernética
    this.fillLight = new THREE.DirectionalLight(0x7c3aed, 0.6);
    this.fillLight.position.set(-20, 20, -20);
    this.scene.add(this.fillLight);

    // 4. Grid de suelo y plano
    this.grid = new THREE.GridHelper(100, 50, 0x00d4ff, 0x1f2937);
    this.grid.position.y = -0.05;
    // Hacer el grid ligeramente transparente para estética premium
    this.grid.material.opacity = 0.25;
    this.grid.material.transparent = true;
    this.scene.add(this.grid);

    // Plano de sombra
    const floorGeo = new THREE.PlaneGeometry(200, 200);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.4 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 5. Contenedores de mallas
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.buildingGroup);
    
    this.panelsGroup = new THREE.Group();
    this.scene.add(this.panelsGroup);

    this.lidarPoints = null;
    this.currentMode = 'general';

    // 6. Loop de Animación
    this.animate = this.animate.bind(this);
    this.animate();

    // 7. Redimensionamiento adaptativo
    window.addEventListener('resize', () => this.onWindowResize());
  }

  buildFromFootprint(footprintCoords, height, centerLat, centerLon) {
    // Vaciar grupo anterior
    while(this.buildingGroup.children.length > 0){
      this.buildingGroup.remove(this.buildingGroup.children[0]);
    }
    while(this.panelsGroup.children.length > 0){
      this.panelsGroup.remove(this.panelsGroup.children[0]);
    }
    if (this.lidarPoints) {
      this.scene.remove(this.lidarPoints);
      this.lidarPoints = null;
    }

    if (!footprintCoords || footprintCoords.length < 3) return;

    // 1. Convertir lat/lon a metros relativos
    const points2D = footprintCoords.map(pt => {
      const y = (pt.lat - centerLat) * 111132.0;
      const x = (pt.lon - centerLon) * 85000.0;
      return new THREE.Vector2(x, y);
    });

    // 2. Crear Shape de Three.js
    const shape = new THREE.Shape(points2D);

    // 3. Crear Geometría Extruida (con tejado a dos aguas simulado)
    const extrudeSettings = {
      depth: height,
      bevelEnabled: false
    };
    
    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // Girar geometría para que Z sea vertical (por defecto Extrude va en eje Z)
    geom.rotateX(-Math.PI / 2);

    // 4. Crear Materiales Premium (Glassmorphism oscuro)
    this.defaultMaterial = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.15,
      metalness: 0.9,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });

    // Material de Irradiación (Mapa de calor)
    this.irradiationMaterial = new THREE.MeshStandardMaterial({
      color: 0xff4500, // Por defecto naranja rojizo
      roughness: 0.3,
      metalness: 0.5,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });

    this.buildingMesh = new THREE.Mesh(geom, this.defaultMaterial);
    this.buildingMesh.castShadow = true;
    this.buildingMesh.receiveShadow = true;
    this.buildingGroup.add(this.buildingMesh);

    // 5. Bordes brillantes de Neón
    const edges = new THREE.EdgesGeometry(geom);
    this.edgeLine = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x00d4ff, linewidth: 2 }));
    this.buildingGroup.add(this.edgeLine);

    // 6. Colocar Paneles Solares procedimentales en el Tejado
    // Rellenamos el tejado con placas solares delgadas azules
    // Calculamos caja de límites
    geom.computeBoundingBox();
    const bbox = geom.boundingBox;
    const width = bbox.max.x - bbox.min.x;
    const depth = bbox.max.z - bbox.min.z;

    const panelGeo = new THREE.BoxGeometry(1.6, 0.08, 1.0);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0a1e3f,
      roughness: 0.1,
      metalness: 0.8,
      emissive: 0x003366
    });

    // Colocar filas de paneles
    const cols = Math.floor(width / 2.2);
    const rows = Math.floor(depth / 1.5);
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Ignorar un 20% aleatoriamente para simular chimeneas/claraboyas
        if (Math.random() < 0.18) continue;

        const panelMesh = new THREE.Mesh(panelGeo, panelMat);
        // Posición
        const px = bbox.min.x + 1.5 + c * 2.2;
        const pz = bbox.min.z + 1.0 + r * 1.5;
        // Tejado pitched a dos aguas en el centro
        const midX = (bbox.min.x + bbox.max.x) / 2.0;
        const distFromRidge = Math.abs(px - midX);
        const halfWidth = width / 2.0;
        const py = height + 1.8 - (distFromRidge / halfWidth) * 1.8;

        panelMesh.position.set(px, py, pz);
        // Inclinar ligeramente el panel según la caída del tejado
        if (px < midX) {
          panelMesh.rotation.z = 0.2; // Inclinación izquierda
        } else {
          panelMesh.rotation.z = -0.2; // Inclinación derecha
        }
        panelMesh.castShadow = true;
        this.panelsGroup.add(panelMesh);
      }
    }

    // Centrar la cámara en el edificio
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    this.controls.target.copy(center);
    this.camera.position.set(center.x + 40, center.y + 35, center.z + 50);
  }

  loadLidarPointCloud(pointCloud) {
    if (!pointCloud || pointCloud.length === 0) return;

    // Crear geometría de partículas
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];

    const colorHigh = new THREE.Color(0x00d4ff); // Neón cian para reflectividad alta
    const colorMed = new THREE.Color(0x7c3aed);  // Violeta para media
    const colorLow = new THREE.Color(0x1f2937);  // Gris oscuro para terreno

    pointCloud.forEach(pt => {
      const [x, y, z, intensity] = pt;
      positions.push(x, z, -y); // Ajustar sistema de coordenadas (Y de python a -Z de Three)

      // Color según intensidad
      let c;
      if (intensity > 110) {
        c = colorHigh;
      } else if (intensity > 50) {
        c = colorMed;
      } else {
        c = colorLow;
      }
      colors.push(c.r, c.g, c.b);
    });

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    // Material de partícula circular brillante
    const material = new THREE.PointsMaterial({
      size: 0.6,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true
    });

    this.lidarPoints = new THREE.Points(geometry, material);
    this.scene.add(this.lidarPoints);
    
    // Ocultar si no estamos en modo LiDAR
    if (this.currentMode !== 'lidar') {
      this.lidarPoints.visible = false;
    }
  }

  setMode(mode) {
    this.currentMode = mode;
    
    // Ocultar/Mostrar grupos
    this.buildingGroup.visible = (mode !== 'lidar');
    this.panelsGroup.visible = (mode === 'paneles');
    
    if (this.lidarPoints) {
      this.lidarPoints.visible = (mode === 'lidar');
    }

    // Modificar materiales
    if (mode === 'general' || mode === 'sombras' || mode === 'paneles') {
      if (this.buildingMesh) {
        this.buildingMesh.material = this.defaultMaterial;
        this.edgeLine.material.color.setHex(0x00d4ff); // Cian original
      }
    } else if (mode === 'irradiacion') {
      if (this.buildingMesh) {
        this.buildingMesh.material = this.irradiationMaterial;
        this.edgeLine.material.color.setHex(0xffaa00); // Neón naranja para irradiación
      }
    }

    // Ajustar Luces
    if (mode === 'sombras') {
      this.sunLight.castShadow = true;
    } else {
      this.sunLight.castShadow = false;
      this.sunLight.position.set(30, 45, 20); // Posición fija original
    }
  }

  animate() {
    requestAnimationFrame(this.animate);
    this.controls.update();

    // Animación del sol en modo 'sombras'
    if (this.currentMode === 'sombras') {
      const time = Date.now() * 0.0008;
      const radius = 45;
      this.sunLight.position.x = Math.cos(time) * radius;
      this.sunLight.position.z = Math.sin(time) * radius;
      this.sunLight.position.y = 20 + Math.abs(Math.sin(time * 0.5)) * 30;
    }

    // Rotar ligeramente las nubes de puntos de LiDAR para vivacidad dinámica
    if (this.currentMode === 'lidar' && this.lidarPoints) {
      this.lidarPoints.rotation.y += 0.001;
    }

    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }
}

