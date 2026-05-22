from flask import Blueprint, render_template, request

web_router = Blueprint("web", __name__)


@web_router.route("/")
def getDashboard():
    return render_template("pages/dashboard.html", title="Mapa 3D España")


@web_router.route("/geo")
def getGeoAnalysis():
    return render_template("pages/geo_analysis.html", title="Análisis LiDAR 3D")


@web_router.route("/estudio")
def getBuildingStudy():
    return render_template("pages/estudio.html", title="Estudio del Edificio")


@web_router.route("/clima")
def getClimateAnalysis():
    return render_template("pages/climate_analysis.html", title="Análisis Climático")


@web_router.route("/simbiosis")
def getSymbiosis():
    return render_template("pages/symbiosis.html", title="Simbiosis Industrial")


@web_router.route("/financiero")
def getFinancial():
    return render_template("pages/financial.html", title="Análisis Financiero")


@web_router.route("/normativa")
def getRegulatory():
    return render_template("pages/regulatory.html", title="Normativa y Subvenciones")
