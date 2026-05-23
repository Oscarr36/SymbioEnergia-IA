from datetime import datetime
from src import db


class Company(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200))
    lat = db.Column(db.Float)
    lon = db.Column(db.Float)
    annual_kwh = db.Column(db.Float)
    # Campos ampliados
    sector = db.Column(db.String(100))
    solar_capacity_kwp = db.Column(db.Float)
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)
    contact_email = db.Column(db.String(200))
