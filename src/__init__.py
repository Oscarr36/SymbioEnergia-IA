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

    with app.app_context():
        from src.models import company_model, user_model  # noqa: F401 — register tables
        db.create_all()

    return app
