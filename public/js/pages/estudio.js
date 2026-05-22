// estudio.js — Controlador de la página de estudio del edificio
// Flujo: inicializar scene3d → lanzar 5 peticiones API en paralelo → renderizar resultados

import { SymbioScene } from '../components/scene3d.js';

const lat = new URLSearchParams(window.location.search).get('lat');
const lon = new URLSearchParams(window.location.search).get('lon');

const scene = new SymbioScene('viewer-3d');

async function loadAnalysis() {
  const [geo, climate, symbiosis, regulatory, financial] = await Promise.all([
    fetch(`/api/geo?lat=${lat}&lon=${lon}`).then(r => r.json()),
    fetch(`/api/climate?lat=${lat}&lon=${lon}`).then(r => r.json()),
    fetch(`/api/symbiosis?lat=${lat}&lon=${lon}`).then(r => r.json()),
    fetch(`/api/regulatory?lat=${lat}&lon=${lon}`).then(r => r.json()),
    fetch(`/api/financial?lat=${lat}&lon=${lon}`).then(r => r.json()),
  ]);
  // TODO: renderizar resultados en la sidebar
}

loadAnalysis();
