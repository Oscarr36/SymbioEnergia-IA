from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from config.app_config import AppConfig
from config.db_config import DB_CONFIG

db = SQLAlchemy()

def createApp():
    app = Flask(
        __name__,
        template_folder="views",
        static_folder="../public",
        static_url_path="/static",
    )
    app.config.from_object(AppConfig)
    app.config.update(DB_CONFIG)

    db.init_app(app)

    from src.routes.web_routes import web_router
    from src.routes.api_routes import api_router

    app.register_blueprint(web_router)
    app.register_blueprint(api_router, url_prefix="/api")

    from src.middleware import registerErrorHandlers
    registerErrorHandlers(app)

    with app.app_context():
        from src.models import company_model, analysis_model
        db.create_all()

    return app
