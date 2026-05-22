from flask import Flask, jsonify


def registerErrorHandlers(app: Flask):
    @app.errorhandler(404)
    def notFound(error):
        return jsonify({
            "error": {"code": "NOT_FOUND", "message": "Recurso no encontrado"}
        }), 404

    @app.errorhandler(500)
    def serverError(error):
        return jsonify({
            "error": {"code": "INTERNAL_ERROR", "message": "Error interno del servidor"}
        }), 500

    @app.errorhandler(400)
    def badRequest(error):
        return jsonify({
            "error": {"code": "BAD_REQUEST", "message": "Solicitud inválida"}
        }), 400
