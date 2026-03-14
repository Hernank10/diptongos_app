from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from datetime import datetime, timedelta
import json
import unicodedata
import random
from werkzeug.security import generate_password_hash, check_password_hash
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'tu_clave_secreta_aqui_cambiala_en_produccion'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///usuarios.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Modelos de Base de Datos
class Usuario(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    fecha_registro = db.Column(db.DateTime, default=datetime.utcnow)
    nivel = db.Column(db.Integer, default=1)
    experiencia = db.Column(db.Integer, default=0)
    puntos_totales = db.Column(db.Integer, default=0)
    racha_actual = db.Column(db.Integer, default=0)
    racha_maxima = db.Column(db.Integer, default=0)
    ultima_actividad = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relaciones
    progreso = db.relationship('ProgresoEjercicio', backref='usuario', lazy=True)
    logros = db.relationship('LogroUsuario', backref='usuario', lazy=True)
    estadisticas = db.relationship('Estadistica', backref='usuario', uselist=False)

class ProgresoEjercicio(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), nullable=False)
    ejercicio_id = db.Column(db.Integer, nullable=False)
    completado = db.Column(db.Boolean, default=False)
    correcto = db.Column(db.Boolean, default=False)
    intentos = db.Column(db.Integer, default=0)
    tiempo_respuesta = db.Column(db.Float, default=0)  # en segundos
    fecha_intento = db.Column(db.DateTime, default=datetime.utcnow)

class Logro(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    descripcion = db.Column(db.String(200), nullable=False)
    icono = db.Column(db.String(50), nullable=False)
    puntos_requeridos = db.Column(db.Integer, default=0)
    ejercicios_requeridos = db.Column(db.Integer, default=0)
    racha_requerida = db.Column(db.Integer, default=0)

class LogroUsuario(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), nullable=False)
    logro_id = db.Column(db.Integer, db.ForeignKey('logro.id'), nullable=False)
    fecha_obtenido = db.Column(db.DateTime, default=datetime.utcnow)

class Estadistica(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), nullable=False)
    total_ejercicios = db.Column(db.Integer, default=0)
    correctas = db.Column(db.Integer, default=0)
    incorrectas = db.Column(db.Integer, default=0)
    tiempo_promedio = db.Column(db.Float, default=0)
    ejercicios_por_dificultad = db.Column(db.Text, default='{"facil":0,"media":0,"dificil":0}')
    aciertos_por_tipo = db.Column(db.Text, default='{"Diptongo":0,"Triptongo":0,"Hiato":0}')

# Cargar ejercicios
with open('ejercicios.json', 'r', encoding='utf-8') as f:
    ejercicios_data = json.load(f)
    EJERCICIOS = ejercicios_data['ejercicios']

# Funciones de utilidad
def eliminar_acentos(texto):
    texto = texto.lower()
    return ''.join(c for c in unicodedata.normalize('NFD', texto) 
                  if unicodedata.category(c) != 'Mn')

def es_vocal_abierta(c):
    return c in 'aeoáéíóú'

def es_vocal_cerrada(c):
    return c in 'iuü'

def calcular_nivel(experiencia):
    return (experiencia // 100) + 1

def verificar_logros(usuario):
    logros_nuevos = []
    estadisticas = usuario.estadisticas
    
    # Verificar logros por puntaje
    if usuario.puntos_totales >= 1000:
        logros_nuevos.append("Maestro Fonético")
    
    if usuario.racha_maxima >= 7:
        logros_nuevos.append("Racha de 7 días")
    
    if estadisticas and estadisticas.correctas >= 50:
        logros_nuevos.append("50 Respuestas Correctas")
    
    if estadisticas and estadisticas.aciertos_por_tipo:
        tipos = json.loads(estadisticas.aciertos_por_tipo)
        if all(v >= 10 for v in tipos.values()):
            logros_nuevos.append("Experto en todos los tipos")
    
    return logros_nuevos

@login_manager.user_loader
def load_user(user_id):
    return Usuario.query.get(int(user_id))

# Rutas principales
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/registro', methods=['GET', 'POST'])
def registro():
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        
        if Usuario.query.filter_by(username=username).first():
            return render_template('registro.html', error="El usuario ya existe")
        
        usuario = Usuario(
            username=username,
            email=email,
            password_hash=generate_password_hash(password)
        )
        db.session.add(usuario)
        
        # Crear estadísticas iniciales
        estadisticas = Estadistica(usuario=usuario)
        db.session.add(estadisticas)
        
        db.session.commit()
        login_user(usuario)
        return redirect(url_for('dashboard'))
    
    return render_template('registro.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        usuario = Usuario.query.filter_by(username=username).first()
        
        if usuario and check_password_hash(usuario.password_hash, password):
            login_user(usuario)
            usuario.ultima_actividad = datetime.utcnow()
            db.session.commit()
            return redirect(url_for('dashboard'))
        
        return render_template('login.html', error="Usuario o contraseña incorrectos")
    
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    usuario = current_user
    estadisticas = usuario.estadisticas
    
    # Calcular progreso
    ejercicios_completados = ProgresoEjercicio.query.filter_by(
        usuario_id=usuario.id, completado=True
    ).count()
    
    ejercicios_correctos = ProgresoEjercicio.query.filter_by(
        usuario_id=usuario.id, correcto=True
    ).count()
    
    # Calcular porcentaje de progreso
    progreso_total = (ejercicios_completados / 100) * 100 if ejercicios_completados else 0
    
    # Preparar datos para gráficos
    tipos_aciertos = json.loads(estadisticas.aciertos_por_tipo) if estadisticas else {}
    
    return render_template('dashboard.html',
                         usuario=usuario,
                         ejercicios_completados=ejercicios_completados,
                         ejercicios_correctos=ejercicios_correctos,
                         progreso_total=progreso_total,
                         tipos_aciertos=tipos_aciertos)

@app.route('/practica')
@login_required
def practica():
    # Obtener ejercicios no completados o aleatorios
    ejercicios_completados = [p.ejercicio_id for p in 
                             ProgresoEjercicio.query.filter_by(
                                 usuario_id=current_user.id, completado=True
                             ).all()]
    
    ejercicios_disponibles = [e for e in EJERCICIOS 
                             if e['id'] not in ejercicios_completados]
    
    if not ejercicios_disponibles:
        ejercicios_disponibles = EJERCICIOS  # Repasar todos si ya completó
    
    # Seleccionar 10 ejercicios aleatorios
    ejercicios_seleccionados = random.sample(ejercicios_disponibles, 
                                            min(10, len(ejercicios_disponibles)))
    
    return render_template('practica.html', ejercicios=ejercicios_seleccionados)

@app.route('/api/verificar_respuesta', methods=['POST'])
@login_required
def verificar_respuesta():
    data = request.get_json()
    ejercicio_id = data.get('ejercicio_id')
    respuesta = data.get('respuesta')
    tiempo = data.get('tiempo', 0)
    
    ejercicio = next((e for e in EJERCICIOS if e['id'] == ejercicio_id), None)
    
    if not ejercicio:
        return jsonify({'error': 'Ejercicio no encontrado'}), 404
    
    correcto = respuesta == ejercicio['correcta']
    
    # Registrar progreso
    progreso = ProgresoEjercicio.query.filter_by(
        usuario_id=current_user.id,
        ejercicio_id=ejercicio_id
    ).first()
    
    if not progreso:
        progreso = ProgresoEjercicio(
            usuario_id=current_user.id,
            ejercicio_id=ejercicio_id
        )
        db.session.add(progreso)
    
    progreso.intentos += 1
    progreso.tiempo_respuesta = tiempo
    progreso.fecha_intento = datetime.utcnow()
    
    if correcto and not progreso.completado:
        progreso.completado = True
        progreso.correcto = True
        
        # Actualizar estadísticas
        stats = current_user.estadisticas
        stats.total_ejercicios += 1
        stats.correctas += 1
        
        # Actualizar puntos y experiencia
        puntos_base = 10
        if ejercicio['dificultad'] == 'media':
            puntos_base = 20
        elif ejercicio['dificultad'] == 'dificil':
            puntos_base = 30
        
        # Bonus por rapidez
        if tiempo < 5:
            puntos_base = int(puntos_base * 1.5)
        
        current_user.puntos_totales += puntos_base
        current_user.experiencia += puntos_base
        
        # Actualizar aciertos por tipo
        tipos = json.loads(stats.aciertos_por_tipo)
        tipos[ejercicio['correcta']] = tipos.get(ejercicio['correcta'], 0) + 1
        stats.aciertos_por_tipo = json.dumps(tipos)
        
        # Actualizar ejercicios por dificultad
        dificultades = json.loads(stats.ejercicios_por_dificultad)
        dificultades[ejercicio['dificultad']] = dificultades.get(ejercicio['dificultad'], 0) + 1
        stats.ejercicios_por_dificultad = json.dumps(dificultades)
        
        # Actualizar nivel
        current_user.nivel = calcular_nivel(current_user.experiencia)
        
        # Actualizar racha
        hoy = datetime.utcnow().date()
        if current_user.ultima_actividad.date() == hoy - timedelta(days=1):
            current_user.racha_actual += 1
            if current_user.racha_actual > current_user.racha_maxima:
                current_user.racha_maxima = current_user.racha_actual
        elif current_user.ultima_actividad.date() < hoy - timedelta(days=1):
            current_user.racha_actual = 1
        else:
            # Mismo día, no cambiar racha
            pass
        
        current_user.ultima_actividad = datetime.utcnow()
        
        # Verificar logros
        logros_nuevos = verificar_logros(current_user)
    
    else:
        stats = current_user.estadisticas
        stats.incorrectas += 1
    
    db.session.commit()
    
    # Calcular puntos ganados
    puntos_ganados = puntos_base if correcto and not progreso.completado else 0
    
    return jsonify({
        'correcto': correcto,
        'respuesta_correcta': ejercicio['correcta'],
        'explicacion': ejercicio.get('pista', ''),
        'puntos_ganados': puntos_ganados,
        'experiencia_total': current_user.experiencia,
        'nivel': current_user.nivel,
        'racha': current_user.racha_actual
    })

@app.route('/flashcards')
@login_required
def flashcards():
    return render_template('flashcards.html', ejercicios=EJERCICIOS)

@app.route('/teoria')
def teoria():
    return render_template('teoria.html')

@app.route('/analizar', methods=['POST'])
@login_required
def analizar():
    palabra = request.form.get('palabra', '').strip()
    
    if not palabra:
        return render_template('analisis.html', error="Por favor, ingresa una palabra.")
    
    resultado = analizar_palabra_completa(palabra)
    return render_template('analisis.html', resultado=resultado)

def analizar_palabra_completa(palabra):
    # Función de análisis existente
    grupos = encontrar_grupos_vocalicos(palabra)
    resultados = []
    
    for grupo in grupos:
        clasificacion = clasificar_grupo_vocalico(grupo)
        resultados.append({
            **grupo,
            **clasificacion
        })
    
    return {
        'palabra_original': palabra,
        'grupos_vocalicos': resultados,
        'total_grupos': len(resultados)
    }

def encontrar_grupos_vocalicos(palabra):
    palabra_sin_acentos = eliminar_acentos(palabra)
    grupos = []
    i = 0
    
    while i < len(palabra_sin_acentos):
        if es_vocal(palabra_sin_acentos[i]):
            inicio = i
            while i < len(palabra_sin_acentos) and es_vocal(palabra_sin_acentos[i]):
                i += 1
            grupos.append({
                'texto': palabra_sin_acentos[inicio:i],
                'posicion': inicio,
                'longitud': i - inicio
            })
        else:
            i += 1
    
    return grupos

def clasificar_grupo_vocalico(grupo):
    texto = grupo['texto']
    abiertas = sum(1 for c in texto if es_vocal_abierta(c))
    cerradas = sum(1 for c in texto if es_vocal_cerrada(c))
    
    if len(texto) == 2:
        if cerradas == 2:
            return {
                'tipo': 'Diptongo homogéneo',
                'descripcion': 'Dos vocales cerradas',
                'clase_css': 'diptongo',
                'color': 'success'
            }
        elif abiertas == 1 and cerradas == 1:
            return {
                'tipo': 'Diptongo',
                'descripcion': 'Vocal abierta + cerrada o viceversa',
                'clase_css': 'diptongo',
                'color': 'success'
            }
    
    elif len(texto) == 3:
        if (es_vocal_cerrada(texto[0]) and 
            es_vocal_abierta(texto[1]) and 
            es_vocal_cerrada(texto[2])):
            return {
                'tipo': 'Triptongo',
                'descripcion': 'Cerrada + abierta + cerrada',
                'clase_css': 'triptongo',
                'color': 'primary'
            }
    
    if 'ü' in texto:
        return {
            'tipo': 'Hiato (diéresis)',
            'descripcion': 'La diéresis indica que la u se pronuncia',
            'clase_css': 'hiato',
            'color': 'warning'
        }
    
    if abiertas >= 2:
        return {
            'tipo': 'Hiato',
            'descripcion': 'Dos vocales abiertas consecutivas',
            'clase_css': 'hiato',
            'color': 'warning'
        }
    
    return {
        'tipo': 'Indeterminado',
        'descripcion': 'Requiere análisis silábico adicional',
        'clase_css': 'indeterminado',
        'color': 'secondary'
    }

def es_vocal(c):
    return es_vocal_abierta(c) or es_vocal_cerrada(c)

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)
