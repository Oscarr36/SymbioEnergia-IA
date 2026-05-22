"""
Conectores a fuentes de datos abiertas utilizadas por los agentes.
Todas las fuentes son públicas y gratuitas.
"""

FUENTES = {
    "pnoa_lidar": {
        "nombre": "PNOA LiDAR — IGN",
        "url": "https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDAR",
        "descripcion": "Nube de puntos LiDAR, resolución 0,5 m (vuelos 2025)",
        "formato": "LAZ/LAS",
        "licencia": "CC BY 4.0",
    },
    "aemet": {
        "nombre": "AEMET OpenData",
        "url": "https://opendata.aemet.es",
        "descripcion": "Series climáticas históricas y datos en tiempo real",
        "formato": "JSON",
        "licencia": "Uso libre con registro",
        "requiere_api_key": True,
    },
    "pvgis": {
        "nombre": "PVGIS — EU Joint Research Centre",
        "url": "https://re.jrc.ec.europa.eu/pvg_tools",
        "descripcion": "Potencial solar y eólico por coordenada geográfica",
        "formato": "JSON",
        "licencia": "CC BY 4.0",
    },
    "boe": {
        "nombre": "BOE — Boletín Oficial del Estado",
        "url": "https://boe.es/datosabiertos/api.php",
        "descripcion": "API de datos abiertos del BOE para búsqueda de convocatorias",
        "formato": "JSON/XML",
        "licencia": "Datos abiertos — Reutilización libre",
    },
    "boa": {
        "nombre": "BOA — Boletín Oficial de Aragón",
        "url": "https://boe.es/legislacion/otras_ccaa/aragon.php",
        "descripcion": "Convocatorias de ayudas de la Comunidad Autónoma de Aragón",
        "formato": "HTML/PDF",
        "licencia": "Dominio público",
    },
    "omie": {
        "nombre": "OMIE — Operador del Mercado Ibérico de Energía",
        "url": "https://www.omie.es/es/datos-del-mercado",
        "descripcion": "Precios horarios del mercado diario de electricidad",
        "formato": "CSV",
        "licencia": "Libre descarga",
    },
    "catastro": {
        "nombre": "Catastro — Dirección General del Catastro",
        "url": "https://www.catastro.minhap.es/webinspire/index.html",
        "descripcion": "Geometría y superficie de parcelas catastrales (INSPIRE)",
        "formato": "GeoJSON/WFS",
        "licencia": "CC BY 4.0",
    },
}
