from flask import Blueprint, render_template, request, redirect, url_for, current_app, session
from src.controllers import auth_controller

web_bp = Blueprint('web', __name__)


@web_bp.route('/')
def landing():
    return render_template('pages/landing.html')


@web_bp.route('/mapa')
def dashboard():
    return render_template('pages/dashboard.html',
                           mapbox_token=current_app.config.get('MAPBOX_TOKEN', ''))


@web_bp.route('/estudio')
def estudio():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return redirect(url_for('web.estudio', lat=40.364, lon=-1.102))
    return render_template('pages/estudio.html', lat=lat, lon=lon,
                           logged_in=bool(session.get('user_id')))


@web_bp.route('/geo')
def geo():
    return render_template('pages/geo_analysis.html')


@web_bp.route('/clima')
def clima():
    return render_template('pages/climate_analysis.html')


@web_bp.route('/simbiosis')
def simbiosis():
    return render_template('pages/symbiosis.html')


@web_bp.route('/normativa')
def normativa():
    return render_template('pages/regulatory.html')


@web_bp.route('/financiero')
def financiero():
    return render_template('pages/financial.html')


# ── Autenticación ──────────────────────────────────────────────────────────────

@web_bp.route('/login', methods=['GET', 'POST'])
def login():
    return auth_controller.login()


@web_bp.route('/registro', methods=['GET', 'POST'])
def registro():
    return auth_controller.registro()


@web_bp.route('/logout')
def logout():
    return auth_controller.logout()


@web_bp.route('/mi-empresa')
def mi_empresa():
    return auth_controller.mi_empresa()


@web_bp.route('/verificar-email')
def verificar_email_pendiente():
    from flask import render_template
    return render_template('pages/verificar_email.html', state='pending',
                           email=None, email_sent=False, dev_url=None)


@web_bp.route('/verificar-email/<token>')
def verificar_email(token):
    return auth_controller.verificar_email(token)


@web_bp.route('/reenviar-verificacion', methods=['POST'])
def reenviar_verificacion():
    return auth_controller.reenviar_verificacion()


# ── Recuperación de contraseña ─────────────────────────────────────────────

@web_bp.route('/recuperar-contraseña', methods=['GET', 'POST'])
def recuperar_contraseña():
    return auth_controller.recuperar_contraseña()


@web_bp.route('/recuperar-contraseña/<token>')
def reset_contraseña(token):
    return auth_controller.reset_contraseña(token)


@web_bp.route('/restablecer-contraseña', methods=['POST'])
def procesar_reset():
    return auth_controller.procesar_reset()
