from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from config.app_config import Config

db = SQLAlchemy()

def create_app() -> Flask:
    app = Flask(__name__, template_folder='views', static_folder='../public')
    app.config.from_object(Config)
    db.init_app(app)

    from src.routes.web_routes import web_bp
    from src.routes.api_routes import api_bp
    app.register_blueprint(web_bp)
    app.register_blueprint(api_bp, url_prefix='/api')

    @app.after_request
    def _security_headers(response):
        response.headers['X-Frame-Options'] = 'SAMEORIGIN'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-XSS-Protection'] = '1; mode=block'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'geolocation=(self), microphone=()'
        return response

    with app.app_context():
        from src.models import (  # noqa: F401 — registra todas las tablas
            company_model, user_model, analysis_model,
            agent_results_model, invoice_model, llm_report_model,
        )
        try:
            db.create_all()
            _seed_demo_user()
        except Exception as exc:
            import logging
            logging.getLogger(__name__).warning(
                "BD no disponible al arrancar (¿MySQL apagado?): %s — "
                "La app arranca en modo degradado: agentes IA y mapa funcionan, "
                "BD no disponible.", exc
            )

    return app


def _seed_demo_user():
    from src.models.user_model import User
    from sqlalchemy import select
    demo_email = 'noreply@symbioenergy.es'
    if not db.session.execute(select(User).filter_by(email=demo_email)).scalar_one_or_none():
        demo = User(
            email=demo_email,
            company_name='SymbioEnergia Demo',
            lat=40.364,
            lon=-1.102,
            solar_capacity_kwp=120.0,
            annual_savings_eur=14800.0,
            payback_years=5.4,
            subsidy_eur=54000.0,
            surface_m2=650.0,
            email_verified=True,
        )
        demo.set_password('noreplyluciayoscar')
        db.session.add(demo)
        db.session.commit()
