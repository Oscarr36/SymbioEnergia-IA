from flask import Blueprint, render_template, request, redirect, url_for

web_bp = Blueprint('web', __name__)

@web_bp.route('/')
def dashboard():
    return render_template('pages/dashboard.html')

@web_bp.route('/estudio')
def estudio():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return redirect(url_for('web.estudio', lat=40.364, lon=-1.102))
    return render_template('pages/estudio.html', lat=lat, lon=lon)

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

