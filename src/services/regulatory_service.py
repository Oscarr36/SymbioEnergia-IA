import datetime


def getActiveSubventions():
    today = datetime.date.today()
    return [
        {
            "name": "Ayudas STEP Descarbonización Industrial",
            "source": "BOA - Gobierno de Aragón",
            "maxAmount": 500000,
            "requirements": "PYME industrial en Aragón. Proyecto de autoconsumo renovable.",
            "deadline": "2026-09-30",
            "daysRemaining": (datetime.date(2026, 9, 30) - today).days,
            "compatibleWith": ["Fondo NextGen EU", "PERTE Descarbonización"],
        },
        {
            "name": "Programa MOVES III",
            "source": "IDAE / MITECO",
            "maxAmount": 15000,
            "requirements": "Instalaciones de autoconsumo renovable en sector industrial.",
            "deadline": "2026-12-31",
            "daysRemaining": (datetime.date(2026, 12, 31) - today).days,
            "compatibleWith": ["Ayudas STEP", "Deducciones IRPF"],
        },
        {
            "name": "PERTE de Descarbonización Industrial",
            "source": "MITECO - Gobierno de España",
            "maxAmount": 250000,
            "requirements": "Proyecto de reducción de emisiones > 30% en proceso industrial.",
            "deadline": "2026-11-15",
            "daysRemaining": (datetime.date(2026, 11, 15) - today).days,
            "compatibleWith": ["Ayudas STEP", "Fondo NextGen EU"],
        },
        {
            "name": "Deducción Fiscal Instalaciones Renovables",
            "source": "Agencia Tributaria",
            "maxAmount": 0,
            "requirements": "Deducción del 20-40% del IRPF/IS por inversión en renovables.",
            "deadline": "2027-06-30",
            "daysRemaining": (datetime.date(2027, 6, 30) - today).days,
            "compatibleWith": ["Todas las anteriores"],
        },
    ]


def getLegislationSummary():
    return {
        "rdLey7_2026": {
            "title": "Real Decreto-ley 7/2026",
            "description": (
                "Ampliación del radio de autoconsumo compartido de 500 m a 5 km. "
                "Permite a empresas en polígonos industriales compartir excedentes "
                "de energía renovable sin penalización."
            ),
            "keyPoints": [
                "Radio de 5 km para comunidades energéticas",
                "Simplificación administrativa para instalaciones < 100 kW",
                "Compensación de excedentes sin peajes",
                "Aplicable a polígonos industriales y parques empresariales",
            ],
            "publicationDate": "2026-03-15",
            "effectiveDate": "2026-04-01",
        },
        "odsImpact": {
            "ods7": "Energía asequible y no contaminante",
            "ods9": "Industria, innovación e infraestructura",
            "ods13": "Acción por el clima",
            "description": (
                "Cada informe incluye cálculo automático del impacto en ODS. "
                "Documentación lista para memorias de sostenibilidad."
            ),
        },
    }
