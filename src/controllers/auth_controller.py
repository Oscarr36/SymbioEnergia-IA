from flask import request, redirect, url_for, session, render_template
from src import db
from src.models.user_model import User


def login():
    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        user = User.query.filter_by(email=email).first()
        if user and user.check_password(password):
            session['user_id'] = user.id
            session['user_email'] = user.email
            session['user_company'] = user.company_name or ''
            return redirect(url_for('web.mi_empresa'))
        return render_template('pages/login.html', error='Email o contraseña incorrectos', mode='login')
    return render_template('pages/login.html', mode='login')


def registro():
    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        company_name = request.form.get('company_name', '').strip()
        if not email or not password or len(password) < 6:
            return render_template('pages/login.html',
                                   error='Todos los campos son obligatorios (contraseña mín. 6 caracteres)',
                                   mode='registro')
        if User.query.filter_by(email=email).first():
            return render_template('pages/login.html',
                                   error='Ya existe una cuenta con ese email',
                                   mode='registro')
        user = User(email=email, company_name=company_name)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        session['user_id'] = user.id
        session['user_email'] = user.email
        session['user_company'] = user.company_name or ''
        return redirect(url_for('web.mi_empresa'))
    return render_template('pages/login.html', mode='registro')


def logout():
    session.clear()
    return redirect(url_for('web.dashboard'))


def mi_empresa():
    if 'user_id' not in session:
        return redirect(url_for('web.login'))
    user = User.query.get(session['user_id'])
    if not user:
        session.clear()
        return redirect(url_for('web.login'))
    return render_template('pages/mi_empresa.html', user=user)


def update_company_data():
    """Guarda datos de análisis en el perfil del usuario autenticado."""
    if 'user_id' not in session:
        from flask import jsonify
        return jsonify({'error': 'No autenticado'}), 401
    data = request.get_json(silent=True) or {}
    user = User.query.get(session['user_id'])
    if not user:
        from flask import jsonify
        return jsonify({'error': 'Usuario no encontrado'}), 404

    if data.get('lat') is not None:
        user.lat = data['lat']
    if data.get('lon') is not None:
        user.lon = data['lon']
    if data.get('company_name'):
        user.company_name = data['company_name']
    if data.get('solar_capacity_kwp') is not None:
        user.solar_capacity_kwp = data['solar_capacity_kwp']
    if data.get('annual_savings_eur') is not None:
        user.annual_savings_eur = data['annual_savings_eur']
    if data.get('payback_years') is not None:
        user.payback_years = data['payback_years']
    if data.get('subsidy_eur') is not None:
        user.subsidy_eur = data['subsidy_eur']
    if data.get('surface_m2') is not None:
        user.surface_m2 = data['surface_m2']

    db.session.commit()
    session['user_company'] = user.company_name or ''
    from flask import jsonify
    return jsonify({'ok': True})
