-- SymbioEnergia IA — DB Export — 2026-05-24 03:00:53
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
  KEY `idx_ar_company` (`company_id`),
  CONSTRAINT `fk_ar_company` FOREIGN KEY (`company_id`) REFERENCES `company` (`id`) ON DELETE SET NULL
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
  `analyzed_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_ba_user` (`user_id`),
  KEY `idx_ba_company` (`company_id`),
  KEY `idx_ba_coords` (`lat`,`lon`),
  CONSTRAINT `fk_ba_company` FOREIGN KEY (`company_id`) REFERENCES `company` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ba_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `building_analysis`
--

LOCK TABLES `building_analysis` WRITE;
/*!40000 ALTER TABLE `building_analysis` DISABLE KEYS */;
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
  KEY `idx_climate_analysis` (`analysis_id`),
  CONSTRAINT `fk_climate_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `climate_result`
--

LOCK TABLES `climate_result` WRITE;
/*!40000 ALTER TABLE `climate_result` DISABLE KEYS */;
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
  `user_id` int(11) DEFAULT NULL,
  `name` varchar(200) NOT NULL,
  `lat` float DEFAULT NULL,
  `lon` float DEFAULT NULL,
  `annual_kwh` float DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `solar_capacity_kwp` float DEFAULT NULL,
  `contact_email` varchar(200) DEFAULT NULL,
  `registered_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_company_user` (`user_id`),
  KEY `idx_company_coords` (`lat`,`lon`),
  CONSTRAINT `fk_company_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company`
--

LOCK TABLES `company` WRITE;
/*!40000 ALTER TABLE `company` DISABLE KEYS */;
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
  KEY `idx_fin_analysis` (`analysis_id`),
  CONSTRAINT `fk_fin_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `financial_result`
--

LOCK TABLES `financial_result` WRITE;
/*!40000 ALTER TABLE `financial_result` DISABLE KEYS */;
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
  KEY `idx_geo_analysis` (`analysis_id`),
  CONSTRAINT `fk_geo_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `geo_result`
--

LOCK TABLES `geo_result` WRITE;
/*!40000 ALTER TABLE `geo_result` DISABLE KEYS */;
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
  `uploaded_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_invoice_user` (`user_id`),
  KEY `idx_invoice_analysis` (`analysis_id`),
  CONSTRAINT `fk_invoice_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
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
  `entities_anonymized` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_llm_analysis` (`analysis_id`),
  KEY `idx_llm_user` (`user_id`),
  CONSTRAINT `fk_llm_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_llm_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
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
  `is_registered` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_neighbor_sym` (`symbiosis_result_id`),
  CONSTRAINT `fk_neighbor_sym` FOREIGN KEY (`symbiosis_result_id`) REFERENCES `symbiosis_result` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_neighbor`
--

LOCK TABLES `symbiosis_neighbor` WRITE;
/*!40000 ALTER TABLE `symbiosis_neighbor` DISABLE KEYS */;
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
  KEY `idx_sym_analysis` (`analysis_id`),
  CONSTRAINT `fk_sym_analysis` FOREIGN KEY (`analysis_id`) REFERENCES `building_analysis` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `symbiosis_result`
--

LOCK TABLES `symbiosis_result` WRITE;
/*!40000 ALTER TABLE `symbiosis_result` DISABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES (1,'noreply@symbioenergy.es','scrypt:32768:8:1$p3TPmwgcE5TAoJj6$4da8a7cf545ae5d9223aa7291d0ff50d8f1e7fabe6504ccabbc2c14578b8e6d78d19cf883409fac458d8f96cc56f61a9b0c42ccfc91be646615066b5d55cf25e','SymbioEnergia Demo',40.364,-1.102,120,14800,5.4,54000,650,'2026-05-24 02:33:56',1,NULL,NULL);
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

-- Dump completed on 2026-05-24  3:00:54
