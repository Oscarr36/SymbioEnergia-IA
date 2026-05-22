from src.services.lidar_service import getBuildingMesh, getShadowAnalysis, getClimateData, getPVGISEstimation

def getGeoAnalysis(latitude: float, longitude: float, roofAreaM2: float,
                   footprint: list = None, height: float = None):
    mesh = getBuildingMesh(latitude, longitude, roofAreaM2, footprint, height)
    shadow = getShadowAnalysis(latitude, longitude, roofAreaM2)
    climate = getClimateData(latitude, longitude)
    pvgis = getPVGISEstimation(latitude, longitude, max(10, roofAreaM2 * 0.15))

    return {
        "buildingMesh": mesh,
        "shadowAnalysis": shadow,
        "climateSummary": climate,
        "pvProduction": pvgis,
        "roofAreaM2": roofAreaM2,
        "analysedAt": "2026-05-19T12:00:00Z",
    }
