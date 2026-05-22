from src import db


class Company(db.Model):
    __tablename__ = "companies"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    address = db.Column(db.String(300))
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    sector = db.Column(db.String(100))
    roof_area_m2 = db.Column(db.Float)
    monthly_consumption_kwh = db.Column(db.Float)
    annual_cost_eur = db.Column(db.Float)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    def toDict(self):
        return {
            "id": self.id,
            "name": self.name,
            "address": self.address,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "sector": self.sector,
            "roofAreaM2": self.roof_area_m2,
            "monthlyConsumptionKwh": self.monthly_consumption_kwh,
            "annualCostEur": self.annual_cost_eur,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
