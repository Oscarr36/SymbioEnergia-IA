from src import db
import json

class AnalysisResult(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    company_id = db.Column(db.Integer, db.ForeignKey('company.id'))
    agent = db.Column(db.String(50))   # geo | climate | symbiosis | regulatory | financial
    result_json = db.Column(db.Text)

    def set_result(self, data: dict) -> None:
        self.result_json = json.dumps(data)

    def get_result(self) -> dict:
        return json.loads(self.result_json) if self.result_json else {}
