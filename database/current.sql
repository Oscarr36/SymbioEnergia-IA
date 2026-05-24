-- SymbioEnergia IA — DB Export — 2026-05-24 01:43:32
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `building_analysis`
--

LOCK TABLES `building_analysis` WRITE;
/*!40000 ALTER TABLE `building_analysis` DISABLE KEYS */;
INSERT INTO `building_analysis` VALUES (1,2,NULL,40.364,-1.102,NULL,NULL,'2026-05-23 23:39:37');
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
  `confidence_level` varchar(30) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `climate_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `climate_result`
--

LOCK TABLES `climate_result` WRITE;
/*!40000 ALTER TABLE `climate_result` DISABLE KEYS */;
INSERT INTO `climate_result` VALUES (1,1,1685.83,'[80.84, 100.84, 137.66, 158.63, 184.52, 205.42, 209.48, 191.48, 151.58, 110.73, 82.81, 71.84]',12.6,2765,62,3.8,'media (fallback Aragón, datos ','Interpolación estaciones AEMET Aragón (Teruel/Zaragoza/Huesca)');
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
INSERT INTO `company` VALUES (1,'Nave Industrial · 40.3519°N 1.1092°O',40.3519,-1.10919,NULL,NULL,371.8,NULL,'2026-05-23 23:15:34',NULL),(2,'Nave Industrial · 40.3640°N 1.1020°O',40.364,-1.102,NULL,NULL,371.8,NULL,'2026-05-23 23:39:53',2);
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `financial_result`
--

LOCK TABLES `financial_result` WRITE;
/*!40000 ALTER TABLE `financial_result` DISABLE KEYS */;
INSERT INTO `financial_result` VALUES (1,1,65.8,69090,27636,41454,110928,13810.5,12774.1,5.4,3.2,106281,31.4,29017.8,12436.2,5106.1,7,5.5);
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
  `confidence_level` varchar(30) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  `municipio` varchar(200) DEFAULT NULL,
  `provincia` varchar(200) DEFAULT NULL,
  `footprint_json` longtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `geo_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `geo_result`
--

LOCK TABLES `geo_result` WRITE;
/*!40000 ALTER TABLE `geo_result` DISABLE KEYS */;
INSERT INTO `geo_result` VALUES (1,1,'Nave Industrial · 40.3640°N 1.1020°O',2267.1,1859,12,180,371.8,9,'media (simulación)','Simulación Geométrica Procedimental','Teruel','Teruel','[{\"lat\": 40.3638, \"lon\": -1.1023}, {\"lat\": 40.3638, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1017000000000001}, {\"lat\": 40.3642, \"lon\": -1.1023}]');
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `llm_report`
--

LOCK TABLES `llm_report` WRITE;
/*!40000 ALTER TABLE `llm_report` DISABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_neighbor`
--

LOCK TABLES `symbiosis_neighbor` WRITE;
/*!40000 ALTER TABLE `symbiosis_neighbor` DISABLE KEYS */;
INSERT INTO `symbiosis_neighbor` VALUES (1,1,'Nave Industrial · 40.3519°N 1.1092°O','Industrial',40.3519,-1.10919,90,0,1.48,'Empresa registrada en la red SymbioEnergia con datos reales verificados. Capacidad solar: 371.8 kWp.','registered',1),(2,1,'Frio Industrial Teruel S.L.','Alimentación / Frío',40.368,-1.105,95,480000,0.51,'Consumo diurno masivo en verano para refrigeración. Acople perfecto con solar fotovoltaica.','simulation',0),(3,1,'Talleres Metalúrgicos Teruel','Metalúrgico',40.356,-1.096,82,310000,1.02,'Consumo en horario laboral diurno constante. Alta compatibilidad.','simulation',0),(4,1,'Cerámicas del Turia','Materiales de Construcción',40.379,-1.09,74,950000,1.95,'Consumo base elevado de 24 horas. Aprovecha excedentes fines de semana.','simulation',0),(5,1,'Logística Teruel Exprés','Transporte / Logística',40.362,-1.111,60,180000,0.8,'Carga de carretillas eléctricas a mediodía. Gran potencial de flexibilidad.','simulation',0);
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
  `confidence_level` varchar(30) DEFAULT NULL,
  `data_source` varchar(300) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `analysis_id` (`analysis_id`),
  CONSTRAINT `symbiosis_result_ibfk_1` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_result`
--

LOCK TABLES `symbiosis_result` WRITE;
/*!40000 ALTER TABLE `symbiosis_result` DISABLE KEYS */;
INSERT INTO `symbiosis_result` VALUES (1,1,92,'Los perfiles de consumo vecinal se estiman usando la base de datos industrial del Gobierno de Aragón y OpenStreetMap. Margen de confianza de la estimación de demanda: +/- 15%. Empresas registradas en la red: 1.',288000,'alta','BD SymbioEnergia (1 registradas) + Motor de simulación de polígonos industriales de Aragón');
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
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`),
  KEY `idx_verification_token` (`verification_token`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES (1,'noreply@symbioenergy.es','scrypt:32768:8:1$RYaNKbtg3zM3NkXW$67016ff4420ed9b467f75aefc963baa4911f1289f45dd1475aac6f17f3044aea86579ad09bdfd97bfe2a5f41e3e396656c9c3a4cc982bbc3d899fb54dd266af2','SymbioEnergia Demo',40.364,-1.102,120,14800,5.4,54000,650,'2026-05-24 01:10:35',1,NULL,NULL),(2,'blascooscar36@gmail.com','scrypt:32768:8:1$9924SmCDV8GeAK3j$78b072939d799ba350b5c31e3675b40397562bff765b0038a74afa84e7638f67c857807f09ba2af80334ee6071bc1a513a67c636c786f672e07d752402e79376','Nave Industrial · 40.3519°N 1.1092°O',40.364,-1.102,371.8,12774,3.2,27636,2267.1,'2026-05-23 23:12:44',1,NULL,NULL);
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

-- Dump completed on 2026-05-24  1:43:33
