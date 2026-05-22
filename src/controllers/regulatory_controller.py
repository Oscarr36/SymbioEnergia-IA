from src.services.regulatory_service import getActiveSubventions, getLegislationSummary


def getRegulatoryInfo():
    subventions = getActiveSubventions()
    legislation = getLegislationSummary()

    return {
        "subventions": subventions,
        "legislation": legislation,
    }
