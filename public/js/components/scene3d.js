// scene3d.js — Three.js viewer del edificio en 3D
// Importar con: import { SymbioScene } from './scene3d.js'
// Requiere: import * as THREE from 'three' (via importmap)

export class SymbioScene {
  constructor(containerId) {
    // TODO: inicializar escena Three.js
  }

  buildFromFootprint(footprintCoords, height) {
    // TODO: extruir footprint OSM a sólido 3D
  }

  setBuildingDimensions(width, depth, height) {
    // TODO: ajustar dimensiones del edificio
  }

  setMode(mode) {
    // Modos: 'general' | 'irradiacion' | 'sombras' | 'paneles' | 'lidar'
    // TODO
  }
}
