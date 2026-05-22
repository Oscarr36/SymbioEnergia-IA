import os
from dotenv import load_dotenv

load_dotenv()

class AppConfig:
    SECRET_KEY = os.getenv("SECRET_KEY", "symbioenergia-dev-key-2026")
    DEBUG = os.getenv("DEBUG", "True").lower() == "true"
    HOST = os.getenv("HOST", "127.0.0.1")
    PORT = int(os.getenv("PORT", 5000))
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024

    LIDAR_DATA_DIR = os.getenv("LIDAR_DATA_DIR", "data/lidar")
    AEMET_API_KEY = os.getenv("AEMET_API_KEY", "")
    OMIE_API_URL = os.getenv("OMIE_API_URL", "https://www.omie.es/es/file-download")

    SYMBIOSIS_RADIUS_KM = 5
    STEP_MAX_GRANT = 500000
    PVGIS_API_URL = "https://re.jrc.ec.europa.eu/api/v5_2/"
