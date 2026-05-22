from src import db


class AnalysisResult(db.Model):
    __tablename__ = "analysis_results"

    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey("companies.id"))
    analysis_type = db.Column(db.String(50))
    result_data = db.Column(db.JSON)
    confidence_score = db.Column(db.Float)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    company = db.relationship("Company", backref="analyses")

    def toDict(self):
        return {
            "id": self.id,
            "companyId": self.company_id,
            "analysisType": self.analysis_type,
            "resultData": self.result_data,
            "confidenceScore": self.confidence_score,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
