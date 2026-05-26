-- SymbioEnergia IA — DB Export — 2026-05-26 23:13:15
-- Base de datos: symbioenergia

-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: symbioenergia
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `analysis_result`
--

DROP TABLE IF EXISTS `analysis_result`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `analysis_result` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) DEFAULT NULL,
  `agent` varchar(50) DEFAULT NULL,
  `result_json` longtext DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  CONSTRAINT `fk_analysis_company` FOREIGN KEY (`company_id`) REFERENCES `company` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `analysis_result`
--

LOCK TABLES `analysis_result` WRITE;
/*!40000 ALTER TABLE `analysis_result` DISABLE KEYS */;
/*!40000 ALTER TABLE `analysis_result` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `building_analysis`
--

DROP TABLE IF EXISTS `building_analysis`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `building_analysis` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `company_id` int(11) DEFAULT NULL,
  `lat` float NOT NULL,
  `lon` float NOT NULL,
  `kwh_annual_input` float DEFAULT NULL,
  `sector_input` varchar(100) DEFAULT NULL,
  `analyzed_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `company_id` (`company_id`),
  CONSTRAINT `building_analysis_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `building_analysis_ibfk_2` FOREIGN KEY (`company_id`) REFERENCES `company` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `building_analysis`
--

LOCK TABLES `building_analysis` WRITE;
/*!40000 ALTER TABLE `building_analysis` DISABLE KEYS */;
INSERT INTO `building_analysis` VALUES (1,2,NULL,40.364,-1.102,NULL,NULL,'2026-05-23 23:39:37'),(2,NULL,NULL,41.6607,-0.90623,NULL,NULL,'2026-05-24 10:05:11'),(3,NULL,NULL,41.6574,-0.902714,NULL,NULL,'2026-05-24 10:06:16'),(4,NULL,NULL,41.6478,-0.89505,NULL,NULL,'2026-05-24 10:40:38'),(5,NULL,NULL,40.364,-1.102,NULL,NULL,'2026-05-24 10:41:13'),(6,NULL,NULL,40.3644,-1.15431,NULL,NULL,'2026-05-24 10:43:19'),(7,2,NULL,40.364,-1.102,NULL,NULL,'2026-05-24 10:43:48'),(8,2,NULL,40.364,-1.102,NULL,NULL,'2026-05-24 10:47:18'),(9,2,NULL,41.649,-0.890992,NULL,NULL,'2026-05-24 11:04:29'),(10,2,NULL,41.6504,-0.889065,NULL,NULL,'2026-05-24 11:04:45'),(11,2,NULL,40.3501,-1.11869,500000,NULL,'2026-05-24 11:05:35'),(12,NULL,NULL,40.364,-1.102,500000,NULL,'2026-05-24 11:40:40'),(13,NULL,NULL,40.364,-1.102,500000,NULL,'2026-05-24 11:49:44'),(14,NULL,NULL,28.3102,-16.4232,NULL,NULL,'2026-05-25 01:48:01'),(15,NULL,NULL,40.364,-1.102,NULL,NULL,'2026-05-26 19:26:09'),(16,NULL,NULL,40.364,-1.102,NULL,NULL,'2026-05-26 19:27:16'),(17,NULL,NULL,41.6626,-0.912755,NULL,NULL,'2026-05-26 19:48:57'),(18,NULL,NULL,41.6549,-0.89185,NULL,NULL,'2026-05-26 19:49:48'),(19,NULL,NULL,41.6576,-0.903077,NULL,NULL,'2026-05-26 19:50:26'),(20,NULL,NULL,41.6565,-0.896755,NULL,NULL,'2026-05-26 19:50:59'),(21,NULL,NULL,41.6568,-0.897093,NULL,NULL,'2026-05-26 20:00:01');
/*!40000 ALTER TABLE `building_analysis` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `climate_result`
--

DROP TABLE IF EXISTS `climate_result`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `climate_result` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `analysis_id` int(11) NOT NULL,
  `solar_annual_kwh_per_kwp` float DEFAULT NULL,
  `solar_monthly_json` text DEFAULT NULL,
  `avg_temp_c` float DEFAULT NULL,
  `annual_hours_sun` float DEFAULT NULL,
  `precipitation_days` int(11) DEFAULT NULL,
  `wind_speed_m_s` float DEFAULT NULL,
  `confidence_level` varchar(200) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `climate_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `climate_result`
--

LOCK TABLES `climate_result` WRITE;
/*!40000 ALTER TABLE `climate_result` DISABLE KEYS */;
INSERT INTO `climate_result` VALUES (1,1,1685.83,'[80.84, 100.84, 137.66, 158.63, 184.52, 205.42, 209.48, 191.48, 151.58, 110.73, 82.81, 71.84]',12.6,2765,62,3.8,'media (fallback Aragón, datos ','Interpolación estaciones AEMET Aragón (Teruel/Zaragoza/Huesca)'),(2,2,1454.81,'[58.88, 78.52, 106.65, 148.82, 185.18, 182.09, 200.58, 175.11, 126.14, 85.82, 58.22, 48.8]',17.5,2115,60,3.6,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(3,3,1454.81,'[58.88, 78.52, 106.65, 148.82, 185.18, 182.09, 200.58, 175.11, 126.14, 85.82, 58.22, 48.8]',17.5,2115,60,3.6,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(4,4,1454.81,'[58.88, 78.52, 106.65, 148.82, 185.18, 182.09, 200.58, 175.11, 126.14, 85.82, 58.22, 48.8]',17.5,2115,60,3.6,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(5,5,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(6,6,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(7,7,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(8,8,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(9,9,1454.81,'[58.88, 78.52, 106.65, 148.82, 185.18, 182.09, 200.58, 175.11, 126.14, 85.82, 58.22, 48.8]',17.5,2115,60,3.6,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(10,10,1454.81,'[58.88, 78.52, 106.65, 148.82, 185.18, 182.09, 200.58, 175.11, 126.14, 85.82, 58.22, 48.8]',17.5,2115,60,3.6,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(11,11,1502.32,'[64.31, 82.85, 111.3, 154.89, 183.35, 183.34, 204.45, 177.75, 130.43, 92.81, 63.66, 53.18]',14.4,2184,66,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(12,12,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(13,13,1505.66,'[64.07, 82.94, 111.82, 155.3, 184.07, 183.85, 204.73, 178.28, 130.92, 93.13, 63.56, 52.99]',13.5,2188,67,2.8,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(14,14,1766.38,'[100.38, 110.46, 151.28, 175.25, 197.58, 185.05, 198.44, 180.09, 143.22, 130.76, 103.04, 90.83]',20,2567,55,3.2,'alta (Open-Meteo, datos reales','Open-Meteo Archive API (ERA5)'),(15,15,1519.74,'[100.41, 106.47, 132.12, 132.13, 143.39, 143.86, 156.01, 151.04, 135.48, 123.62, 98.56, 96.65]',13.5,2188,67,2.8,'máxima (PVGIS · Joint Research','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(16,16,1519.74,'[100.41, 106.47, 132.12, 132.13, 143.39, 143.86, 156.01, 151.04, 135.48, 123.62, 98.56, 96.65]',13.5,2188,67,2.8,'máxima (PVGIS · Joint Research','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(17,17,1553.3,'[99.24, 116.1, 138.66, 139.41, 148.24, 145.38, 157.95, 155.72, 139.75, 124.45, 98.88, 89.52]',17.5,2115,60,3.6,'máxima (PVGIS · Joint Research Centre · Comisión Europea)','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(18,18,1555.83,'[97.46, 116.49, 139.85, 139.95, 149.3, 145.98, 158.35, 156.19, 140.24, 124.41, 98.81, 88.8]',17.5,2115,60,3.6,'máxima (PVGIS · Joint Research Centre · Comisión Europea)','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(19,19,1537.61,'[93.2, 114.35, 138.44, 139.65, 148.89, 146.2, 158.64, 156.12, 139.7, 123.74, 95.3, 83.36]',17.5,2115,60,3.6,'máxima (PVGIS · Joint Research Centre · Comisión Europea)','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(20,20,1555.04,'[97.03, 116.42, 139.84, 139.96, 149.33, 146, 158.39, 156.21, 140.24, 124.39, 98.63, 88.57]',17.5,2115,60,3.6,'máxima (PVGIS · Joint Research Centre · Comisión Europea)','PVGIS · JRC Comisión Europea + Open-Meteo ERA5'),(21,21,1553.91,'[97.35, 116.32, 139.83, 139.99, 149.42, 146.17, 158.59, 156.31, 140.2, 124.3, 98.19, 87.24]',17.5,2115,60,3.6,'máxima (PVGIS · Joint Research Centre · Comisión Europea)','PVGIS · JRC Comisión Europea + Open-Meteo ERA5');
/*!40000 ALTER TABLE `climate_result` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company`
--

DROP TABLE IF EXISTS `company`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `company` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `lat` float DEFAULT NULL,
  `lon` float DEFAULT NULL,
  `annual_kwh` float DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `solar_capacity_kwp` float DEFAULT NULL,
  `contact_email` varchar(200) DEFAULT NULL,
  `registered_at` datetime NOT NULL DEFAULT current_timestamp(),
  `user_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_user` (`user_id`),
  CONSTRAINT `fk_company_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company`
--

LOCK TABLES `company` WRITE;
/*!40000 ALTER TABLE `company` DISABLE KEYS */;
INSERT INTO `company` VALUES (1,'Nave Industrial · 40.3519°N 1.1092°O',40.3519,-1.10919,NULL,NULL,371.8,NULL,'2026-05-23 23:15:34',NULL),(2,'Nave Industrial · 40.3501°N 1.1187°O',40.3501,-1.11869,NULL,NULL,371.8,NULL,'2026-05-23 23:39:53',2);
/*!40000 ALTER TABLE `company` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `financial_result`
--

DROP TABLE IF EXISTS `financial_result`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `financial_result` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `analysis_id` int(11) NOT NULL,
  `recommended_capacity_kwp` float DEFAULT NULL,
  `total_investment_eur` float DEFAULT NULL,
  `subsidy_amount_eur` float DEFAULT NULL,
  `net_investment_eur` float DEFAULT NULL,
  `annual_generation_kwh` float DEFAULT NULL,
  `annual_savings_gross_eur` float DEFAULT NULL,
  `annual_savings_net_eur` float DEFAULT NULL,
  `payback_without_subsidy` float DEFAULT NULL,
  `payback_with_subsidy` float DEFAULT NULL,
  `npv_15y_eur` float DEFAULT NULL,
  `irr_15y_percent` float DEFAULT NULL,
  `loan_amount_eur` float DEFAULT NULL,
  `own_capital_eur` float DEFAULT NULL,
  `annual_loan_payment_eur` float DEFAULT NULL,
  `loan_period_years` int(11) DEFAULT NULL,
  `loan_interest_rate_percent` float DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `financial_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `financial_result`
--

LOCK TABLES `financial_result` WRITE;
/*!40000 ALTER TABLE `financial_result` DISABLE KEYS */;
INSERT INTO `financial_result` VALUES (1,1,65.8,69090,27636,41454,110928,13810.5,12774.1,5.4,3.2,106281,31.4,29017.8,12436.2,5106.1,7,5.5),(2,2,76.3,80115,32046,48069,111002,13819.8,12618,6.3,3.8,97860.1,26.5,33648.3,14420.7,5920.9,7,5.5),(3,3,76.3,80115,32046,48069,111002,13819.8,12618,6.3,3.8,97860.1,26.5,33648.3,14420.7,5920.9,7,5.5),(4,4,76.3,80115,32046,48069,111002,13819.8,12618,6.3,3.8,97860.1,26.5,33648.3,14420.7,5920.9,7,5.5),(5,5,73.7,77385,30954,46431,110967,13815.4,12654.6,6.1,3.7,99921.5,27.6,32501.7,13929.3,5719.14,7,5.5),(6,6,73.7,77385,30954,46431,110967,13815.4,12654.6,6.1,3.7,99921.5,27.6,32501.7,13929.3,5719.14,7,5.5),(7,7,73.7,77385,30954,46431,110967,13815.4,12654.6,6.1,3.7,99921.5,27.6,32501.7,13929.3,5719.14,7,5.5),(8,8,73.7,77385,30954,46431,110967,13815.4,12654.6,6.1,3.7,99921.5,27.6,32501.7,13929.3,5719.14,7,5.5),(9,9,76.3,80115,32046,48069,111002,13819.8,12618,6.3,3.8,97860.1,26.5,33648.3,14420.7,5920.9,7,5.5),(10,10,76.3,80115,32046,48069,111002,13819.8,12618,6.3,3.8,97860.1,26.5,33648.3,14420.7,5920.9,7,5.5),(11,11,199.7,179730,71892,107838,300013,37351.7,34655.7,5.2,3.1,292960,32.8,75486.6,32351.4,13283,7,5.5),(12,12,199.2,179280,71712,107568,299927,37341,34651.8,5.2,3.1,293184,32.9,75297.6,32270.4,13249.7,7,5.5),(13,13,199.2,179280,71712,107568,299927,37341,34651.8,5.2,3.1,293184,32.9,75297.6,32270.4,13249.7,7,5.5),(14,14,62.8,65940,19782,46158,110929,13810.6,12821.5,5.1,3.6,102125,28.2,32310.6,13847.4,5685.52,7,5.5),(15,15,73,76650,30660,45990,110941,13812.2,12662.4,6.1,3.6,100452,27.9,32193,13797,5664.82,7,5.5),(16,16,73,76650,30660,45990,110941,13812.2,12662.4,6.1,3.6,100452,27.9,32193,13797,5664.82,7,5.5),(17,17,71.5,75075,30030,45045,111061,13827.1,12701,5.9,3.5,101843,28.6,31531.5,13513.5,5548.42,7,5.5),(18,18,71.3,74865,29946,44919,110931,13810.9,12687.9,5.9,3.5,101818,28.7,31443.3,13475.7,5532.9,7,5.5),(19,19,72.2,75810,30324,45486,111015,13821.4,12684.3,6,3.6,101209,28.3,31840.2,13645.8,5602.74,7,5.5),(20,20,71.4,74970,29988,44982,111030,13823.2,12698.7,5.9,3.5,101880,28.6,31487.4,13494.6,5540.66,7,5.5),(21,21,71.4,74970,29988,44982,110949,13813.2,12688.6,5.9,3.5,101764,28.6,31487.4,13494.6,5540.66,7,5.5);
/*!40000 ALTER TABLE `financial_result` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `geo_result`
--

DROP TABLE IF EXISTS `geo_result`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `geo_result` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `analysis_id` int(11) NOT NULL,
  `building_name` varchar(300) DEFAULT NULL,
  `total_area_m2` float DEFAULT NULL,
  `usable_area_m2` float DEFAULT NULL,
  `roof_slope_deg` float DEFAULT NULL,
  `roof_orientation_deg` float DEFAULT NULL,
  `solar_capacity_kwp` float DEFAULT NULL,
  `building_height_m` float DEFAULT NULL,
  `confidence_level` varchar(200) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  `municipio` varchar(200) DEFAULT NULL,
  `provincia` varchar(200) DEFAULT NULL,
  `footprint_json` longtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `geo_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `geo_result`
--

LOCK TABLES `geo_result` WRITE;
/*!40000 ALTER TABLE `geo_result` DISABLE KEYS */;
INSERT INTO `geo_result` VALUES (1,1,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(2,2,'Nave Industrial · 41.6607°N 0.9062°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.660495, \"lon\": -0.90653}, {\"lat\": 41.660495, \"lon\": -0.90593}, {\"lat\": 41.660895, \"lon\": -0.90593}, {\"lat\": 41.660895, \"lon\": -0.90653}]'),(3,3,'Nave Industrial · 41.6574°N 0.9027°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.657167, \"lon\": -0.903014}, {\"lat\": 41.657167, \"lon\": -0.902414}, {\"lat\": 41.657567, \"lon\": -0.902414}, {\"lat\": 41.657567, \"lon\": -0.903014}]'),(4,4,'Nave Industrial · 41.6478°N 0.8951°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.647638, \"lon\": -0.89535}, {\"lat\": 41.647638, \"lon\": -0.89475}, {\"lat\": 41.648038, \"lon\": -0.89475}, {\"lat\": 41.648038, \"lon\": -0.89535}]'),(5,5,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(6,6,'Nave Industrial · 40.3644°N 1.1543°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.364205, \"lon\": -1.1546079999999999}, {\"lat\": 40.364205, \"lon\": -1.154008}, {\"lat\": 40.364605, \"lon\": -1.154008}, {\"lat\": 40.364605, \"lon\": -1.1546079999999999}]'),(7,7,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(8,8,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(9,9,'Nave Industrial · 41.6490°N 0.8910°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.648816000000004, \"lon\": -0.891292}, {\"lat\": 41.648816000000004, \"lon\": -0.890692}, {\"lat\": 41.649216, \"lon\": -0.890692}, {\"lat\": 41.649216, \"lon\": -0.891292}]'),(10,10,'Nave Industrial · 41.6504°N 0.8891°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.650176, \"lon\": -0.889365}, {\"lat\": 41.650176, \"lon\": -0.888765}, {\"lat\": 41.650576, \"lon\": -0.888765}, {\"lat\": 41.650576, \"lon\": -0.889365}]'),(11,11,'Nave Industrial · 40.3501°N 1.1187°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.349923000000004, \"lon\": -1.118986}, {\"lat\": 40.349923000000004, \"lon\": -1.118386}, {\"lat\": 40.350323, \"lon\": -1.118386}, {\"lat\": 40.350323, \"lon\": -1.118986}]'),(12,12,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(13,13,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(14,14,'Nave Industrial · 28.3102°N 16.4232°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Güímar','Santa Cruz De Tenerife','[{\"lat\": 28.310044, \"lon\": -16.423482}, {\"lat\": 28.310044, \"lon\": -16.422882}, {\"lat\": 28.310444, \"lon\": -16.422882}, {\"lat\": 28.310444, \"lon\": -16.423482}]'),(15,15,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(16,16,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]'),(17,17,'Nave Industrial · 41.6626°N 0.9128°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.662415, \"lon\": -0.913055}, {\"lat\": 41.662415, \"lon\": -0.912455}, {\"lat\": 41.662815, \"lon\": -0.912455}, {\"lat\": 41.662815, \"lon\": -0.913055}]'),(18,18,'Nave Industrial · 41.6549°N 0.8919°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.654662, \"lon\": -0.89215}, {\"lat\": 41.654662, \"lon\": -0.8915500000000001}, {\"lat\": 41.655062, \"lon\": -0.8915500000000001}, {\"lat\": 41.655062, \"lon\": -0.89215}]'),(19,19,'Nave Industrial · 41.6575°N 0.9031°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.657349, \"lon\": -0.903377}, {\"lat\": 41.657349, \"lon\": -0.902777}, {\"lat\": 41.657749, \"lon\": -0.902777}, {\"lat\": 41.657749, \"lon\": -0.903377}]'),(20,20,'Nave Industrial · 41.6565°N 0.8968°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.656297, \"lon\": -0.8970549999999999}, {\"lat\": 41.656297, \"lon\": -0.896455}, {\"lat\": 41.656697, \"lon\": -0.896455}, {\"lat\": 41.656697, \"lon\": -0.8970549999999999}]'),(21,21,'Nave Industrial · 41.6568°N 0.8971°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Zaragoza','Zaragoza','[{\"lat\": 41.656566, \"lon\": -0.897393}, {\"lat\": 41.656566, \"lon\": -0.8967930000000001}, {\"lat\": 41.656966, \"lon\": -0.8967930000000001}, {\"lat\": 41.656966, \"lon\": -0.897393}]');
/*!40000 ALTER TABLE `geo_result` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoice_upload`
--

DROP TABLE IF EXISTS `invoice_upload`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `invoice_upload` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) DEFAULT NULL,
  `analysis_id` int(11) DEFAULT NULL,
  `kwh_annual` float DEFAULT NULL,
  `cost_annual_eur` float DEFAULT NULL,
  `tariff` varchar(50) DEFAULT NULL,
  `confidence` varchar(20) DEFAULT NULL,
  `source` varchar(100) DEFAULT NULL,
  `uploaded_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `invoice_upload_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `invoice_upload_ibfk_2` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoice_upload`
--

LOCK TABLES `invoice_upload` WRITE;
/*!40000 ALTER TABLE `invoice_upload` DISABLE KEYS */;
/*!40000 ALTER TABLE `invoice_upload` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `llm_report`
--

DROP TABLE IF EXISTS `llm_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `llm_report` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `analysis_id` int(11) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `analysis_type` varchar(100) DEFAULT NULL,
  `question` text DEFAULT NULL,
  `response_json` longtext DEFAULT NULL,
  `provider` varchar(50) DEFAULT NULL,
  `entities_anonymized` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `llm_report_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE SET NULL,
  CONSTRAINT `llm_report_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `llm_report`
--

LOCK TABLES `llm_report` WRITE;
/*!40000 ALTER TABLE `llm_report` DISABLE KEYS */;
INSERT INTO `llm_report` VALUES (1,2,NULL,'informe_ejecutivo',NULL,'{\"titulo\": \"Informe Solar Zaragoza\", \"nivel_oportunidad\": \"ALTO\", \"secciones\": [{\"tipo\": \"resumen\", \"titulo\": \"Resumen\", \"texto\": \"Proyecto solar en cubierta industrial en Zaragoza\", \"destacado\": \"371,8 kWp\", \"items\": null}, {\"tipo\": \"solar\", \"titulo\": \"Capacidad Solar\", \"texto\": \"Superficie utilizable de 1859 m\\u00b2 con pendiente de 12\\u00b0\", \"destacado\": \"76,3 kWp\", \"items\": null}, {\"tipo\": \"financiero\", \"titulo\": \"Inversi\\u00f3n y Payback\", \"texto\": \"Inversi\\u00f3n neta de 48.069 \\u20ac con payback de 3,8 a\\u00f1os\", \"destacado\": \"3,8 a\\u00f1os\", \"items\": null}, {\"tipo\": \"recomendaciones\", \"titulo\": \"Acciones\", \"texto\": null, \"destacado\": null, \"items\": [\"Implementar sistema solar\", \"Solicitar subvenciones STEP Arag\\u00f3n\"]}], \"conclusion\": \"Implementar proyecto solar para ahorrar costos energ\\u00e9ticos\"}','groq',0,'2026-05-24 10:05:42'),(2,3,NULL,'informe_ejecutivo',NULL,'{\"titulo\": \"Informe Solar Zaragoza\", \"nivel_oportunidad\": \"ALTO\", \"secciones\": [{\"tipo\": \"resumen\", \"titulo\": \"Resumen\", \"texto\": \"An\\u00e1lisis de proyecto fotovoltaico en cubierta industrial en Zaragoza\", \"destacado\": \"371,8 kWp\", \"items\": null}, {\"tipo\": \"solar\", \"titulo\": \"Capacidad Solar\", \"texto\": \"Superficie utilizable de 1859 m\\u00b2 con pendiente de 12\\u00b0\", \"destacado\": \"76,3 kWp\", \"items\": null}, {\"tipo\": \"financiero\", \"titulo\": \"Inversi\\u00f3n y Payback\", \"texto\": \"Inversi\\u00f3n neta de 48.069 \\u20ac con payback de 3,8 a\\u00f1os\", \"destacado\": \"3,8 a\\u00f1os\", \"items\": null}, {\"tipo\": \"recomendaciones\", \"titulo\": \"Acciones\", \"texto\": null, \"destacado\": null, \"items\": [\"Implementar sistema de seguimiento de producci\\u00f3n\", \"Optimizar consumo de energ\\u00eda en la industria\"]}], \"conclusion\": \"Implementar proyecto solar para reducir costos y mejorar eficiencia\"}','groq',0,'2026-05-24 10:06:27');
/*!40000 ALTER TABLE `llm_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `symbiosis_neighbor`
--

DROP TABLE IF EXISTS `symbiosis_neighbor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `symbiosis_neighbor` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `symbiosis_result_id` int(11) NOT NULL,
  `name` varchar(300) DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `lat` float DEFAULT NULL,
  `lon` float DEFAULT NULL,
  `complementarity_pct` int(11) DEFAULT NULL,
  `annual_kwh` float DEFAULT NULL,
  `distance_km` float DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `source` varchar(50) DEFAULT NULL,
  `is_registered` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `symbiosis_result_id` (`symbiosis_result_id`),
  CONSTRAINT `symbiosis_neighbor_ibfk_1` FOREIGN KEY (`symbiosis_result_id`) REFERENCES `symbiosis_result` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=100 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_neighbor`
--

LOCK TABLES `symbiosis_neighbor` WRITE;
/*!40000 ALTER TABLE `symbiosis_neighbor` DISABLE KEYS */;
INSERT INTO `symbiosis_neighbor` VALUES (1,1,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(2,1,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(3,1,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(4,1,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(5,1,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(6,2,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6647,-0.90923,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(7,2,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6527,-0.90023,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(8,2,'Cerámicas del Turia','Materiales de Construcción',41.6757,-0.89423,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(9,2,'Logística Teruel Exprés','Transporte / Logística',41.6587,-0.91523,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(10,3,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6614,-0.905714,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(11,3,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6494,-0.896714,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(12,3,'Cerámicas del Turia','Materiales de Construcción',41.6724,-0.890714,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(13,3,'Logística Teruel Exprés','Transporte / Logística',41.6554,-0.911714,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(14,4,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6518,-0.89805,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(15,4,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6398,-0.88905,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(16,4,'Cerámicas del Turia','Materiales de Construcción',41.6628,-0.88305,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(17,4,'Logística Teruel Exprés','Transporte / Logística',41.6458,-0.90405,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(18,5,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(19,5,'Nave Industrial · 40.3640°N 1.1020°O','Industrial',40.364,-1.102,90,0,0,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(20,5,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(21,5,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(22,5,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(23,5,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(24,6,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,4.07,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(25,6,'Nave Industrial · 40.3640°N 1.1020°O','Industrial',40.364,-1.102,90,0,4.43,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(26,6,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.3684,-1.15731,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(27,6,'Talleres Metalúrgicos Teruel','Metalúrgico',40.3564,-1.14831,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(28,6,'Cerámicas del Turia','Materiales de Construcción',40.3794,-1.14231,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(29,6,'Logística Teruel Exprés','Transporte / Logística',40.3624,-1.16331,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(30,7,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(31,7,'Nave Industrial · 40.3640°N 1.1020°O','Industrial',40.364,-1.102,90,0,0,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(32,7,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(33,7,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(34,7,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(35,7,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(36,8,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(37,8,'Nave Industrial · 40.3640°N 1.1020°O','Industrial',40.364,-1.102,90,0,0,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(38,8,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(39,8,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(40,8,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(41,8,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(42,9,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.653,-0.893992,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(43,9,'Talleres Metalúrgicos Teruel','Metalúrgico',41.641,-0.884992,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(44,9,'Cerámicas del Turia','Materiales de Construcción',41.664,-0.878992,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(45,9,'Logística Teruel Exprés','Transporte / Logística',41.647,-0.899992,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(46,10,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6544,-0.892065,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(47,10,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6424,-0.883065,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(48,10,'Cerámicas del Turia','Materiales de Construcción',41.6654,-0.877065,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(49,10,'Logística Teruel Exprés','Transporte / Logística',41.6484,-0.898065,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(50,11,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,0.83,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(51,11,'Nave Industrial · 40.3640°N 1.1020°O','Industrial',40.364,-1.102,90,0,2.09,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(52,11,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.3541,-1.12169,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(53,11,'Talleres Metalúrgicos Teruel','Metalúrgico',40.3421,-1.11269,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(54,11,'Cerámicas del Turia','Materiales de Construcción',40.3651,-1.10669,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(55,11,'Logística Teruel Exprés','Transporte / Logística',40.3481,-1.12769,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(56,12,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(57,12,'Nave Industrial · 40.3501°N 1.1187°O','Industrial',40.3501,-1.11869,90,0,2.09,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(58,12,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(59,12,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(60,12,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(61,12,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(62,13,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(63,13,'Nave Industrial · 40.3501°N 1.1187°O','Industrial',40.3501,-1.11869,90,0,2.09,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(64,13,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(65,13,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(66,13,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(67,13,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(68,14,'Frio Industrial Teruel S.L.','Alimentación / Frío',28.3142,-16.4262,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(69,14,'Talleres Metalúrgicos Teruel','Metalúrgico',28.3022,-16.4172,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(70,14,'Cerámicas del Turia','Materiales de Construcción',28.3252,-16.4112,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(71,14,'Logística Teruel Exprés','Transporte / Logística',28.3082,-16.4322,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(72,15,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(73,15,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(74,15,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(75,15,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(76,16,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(77,16,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(78,16,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(79,16,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(80,17,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6666,-0.915755,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(81,17,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6546,-0.906755,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(82,17,'Cerámicas del Turia','Materiales de Construcción',41.6776,-0.900755,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(83,17,'Logística Teruel Exprés','Transporte / Logística',41.6606,-0.921755,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(84,18,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6589,-0.89485,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(85,18,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6469,-0.88585,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(86,18,'Cerámicas del Turia','Materiales de Construcción',41.6699,-0.87985,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(87,18,'Logística Teruel Exprés','Transporte / Logística',41.6529,-0.90085,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(88,19,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6615,-0.906077,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(89,19,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6495,-0.897077,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(90,19,'Cerámicas del Turia','Materiales de Construcción',41.6726,-0.891077,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(91,19,'Logística Teruel Exprés','Transporte / Logística',41.6555,-0.912077,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(92,20,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6605,-0.899755,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(93,20,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6485,-0.890755,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(94,20,'Cerámicas del Turia','Materiales de Construcción',41.6715,-0.884755,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(95,20,'Logística Teruel Exprés','Transporte / Logística',41.6545,-0.905755,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0),(96,21,'Frio Industrial Teruel S.L.','Alimentación / Frío',41.6608,-0.900093,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(97,21,'Talleres Metalúrgicos Teruel','Metalúrgico',41.6488,-0.891093,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(98,21,'Cerámicas del Turia','Materiales de Construcción',41.6718,-0.885093,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(99,21,'Logística Teruel Exprés','Transporte / Logística',41.6548,-0.906093,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0);
/*!40000 ALTER TABLE `symbiosis_neighbor` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `symbiosis_result`
--

DROP TABLE IF EXISTS `symbiosis_result`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `symbiosis_result` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `analysis_id` int(11) NOT NULL,
  `hria_score` int(11) DEFAULT NULL,
  `hria_transparency` text DEFAULT NULL,
  `shared_potential_kwh` float DEFAULT NULL,
  `confidence_level` varchar(200) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `symbiosis_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_result`
--

LOCK TABLES `symbiosis_result` WRITE;
/*!40000 ALTER TABLE `symbiosis_result` DISABLE KEYS */;
INSERT INTO `symbiosis_result` VALUES (1,1,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 1.',288000,'alta','BD SymbioEnergia (1 registradas) + Motor de simulación de polígonos industriales de Aragón'),(2,2,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(3,3,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(4,4,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(5,5,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(6,6,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(7,7,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(8,8,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(9,9,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(10,10,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(11,11,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(12,12,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(13,13,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 2.',288000,'alta','BD SymbioEnergia (2 registradas) + Motor de simulación de polígonos industriales de Aragón'),(14,14,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(15,15,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(16,16,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(17,17,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(18,18,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(19,19,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(20,20,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón'),(21,21,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 0.',288000,'media','Motor de simulación de polígonos industriales de Aragón');
/*!40000 ALTER TABLE `symbiosis_result` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(200) NOT NULL,
  `password_hash` varchar(256) NOT NULL,
  `company_name` varchar(200) DEFAULT NULL,
  `lat` float DEFAULT NULL,
  `lon` float DEFAULT NULL,
  `solar_capacity_kwp` float DEFAULT NULL,
  `annual_savings_eur` float DEFAULT NULL,
  `payback_years` float DEFAULT NULL,
  `subsidy_eur` float DEFAULT NULL,
  `surface_m2` float DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `email_verified` tinyint(1) NOT NULL DEFAULT 0,
  `verification_token` varchar(64) DEFAULT NULL,
  `verification_token_expires` datetime DEFAULT NULL,
  `reset_token` varchar(64) DEFAULT NULL,
  `reset_token_expires` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`),
  KEY `idx_verification_token` (`verification_token`),
  KEY `ix_user_reset_token` (`reset_token`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES (1,'noreply@symbioenergy.es','scrypt:32768:8:1$RYaNKbtg3zM3NkXW$67016ff4420ed9b467f75aefc963baa4911f1289f45dd1475aac6f17f3044aea86579ad09bdfd97bfe2a5f41e3e396656c9c3a4cc982bbc3d899fb54dd266af2','SymbioEnergia Demo',40.364,-1.102,120,14800,5.4,54000,650,'2026-05-24 01:10:35',1,NULL,NULL,NULL,NULL),(2,'blascooscar36@gmail.com','scrypt:32768:8:1$9924SmCDV8GeAK3j$78b072939d799ba350b5c31e3675b40397562bff765b0038a74afa84e7638f67c857807f09ba2af80334ee6071bc1a513a67c636c786f672e07d752402e79376','Oscar Bussines',40.3501,-1.11869,371.8,34656,3.1,71892,2267.1,'2026-05-23 23:12:44',1,NULL,NULL,'1dghKPBFzVq4veW4x6kmUPYIc7nT9Wm3_LqTGjdM6uo','2026-05-25 11:48:15');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-26 23:13:15
