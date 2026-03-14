/**
 * practica.js - Funciones interactivas para la práctica de diptongos y triptongos
 * Versión: 2.0 con gamificación y efectos visuales
 */

// ==================== VARIABLES GLOBALES ====================
let tiempoInicio = null;
let temporizadorInterval = null;
let sonidosHabilitados = true;
let efectosVisuales = true;

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Módulo de práctica inicializado');
    
    // Inicializar tooltips de Bootstrap
    var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function(tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Configurar preferencias de usuario
    cargarPreferencias();
    
    // Inicializar efectos de sonido si están habilitados
    if (sonidosHabilitados) {
        precargarSonidos();
    }
});

// ==================== FUNCIONES DE NOTIFICACIÓN ====================

/**
 * Muestra una notificación flotante
 * @param {string} mensaje - Mensaje a mostrar
 * @param {string} tipo - Tipo de notificación (exito, error, info, warning)
 * @param {number} duracion - Duración en milisegundos
 */
function mostrarNotificacion(mensaje, tipo = 'info', duracion = 3000) {
    const notificacion = document.createElement('div');
    notificacion.className = `notificacion ${tipo} animate__animated animate__fadeInRight`;
    notificacion.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi ${getIconoNotificacion(tipo)} me-3 fs-4"></i>
            <div>
                <strong>${getTituloNotificacion(tipo)}</strong><br>
                <small>${mensaje}</small>
            </div>
        </div>
        <div class="progreso-notificacion" style="animation: progreso ${duracion}ms linear;"></div>
    `;
    
    document.body.appendChild(notificacion);
    
    // Reproducir sonido según tipo
    if (sonidosHabilitados) {
        reproducirSonido(tipo);
    }
    
    // Eliminar después de la duración
    setTimeout(() => {
        notificacion.classList.remove('animate__fadeInRight');
        notificacion.classList.add('animate__fadeOutRight');
        setTimeout(() => notificacion.remove(), 500);
    }, duracion);
}

/**
 * Obtiene el icono según el tipo de notificación
 */
function getIconoNotificacion(tipo) {
    const iconos = {
        'exito': 'bi-check-circle-fill text-success',
        'error': 'bi-x-circle-fill text-danger',
        'warning': 'bi-exclamation-triangle-fill text-warning',
        'info': 'bi-info-circle-fill text-info'
    };
    return iconos[tipo] || 'bi-bell-fill';
}

/**
 * Obtiene el título según el tipo de notificación
 */
function getTituloNotificacion(tipo) {
    const titulos = {
        'exito': '¡Excelente!',
        'error': '¡Intenta de nuevo!',
        'warning': '¡Atención!',
        'info': 'Información'
    };
    return titulos[tipo] || 'Notificación';
}

// ==================== EFECTOS DE CONFETI ====================

/**
 * Crea un efecto de confeti en la pantalla
 * @param {string} tipo - Tipo de confeti (victoria, logro, nivel)
 */
function confetiEfecto(tipo = 'victoria') {
    if (!efectosVisuales) return;
    
    const colores = {
        'victoria': ['#28a745', '#20c997', '#17a2b8'],
        'logro': ['#ffc107', '#fd7e14', '#dc3545'],
        'nivel': ['#007bff', '#6610f2', '#6f42c1']
    };
    
    const coloresSeleccionados = colores[tipo] || colores.victoria;
    const duracion = tipo === 'victoria' ? 3000 : 2000;
    
    // Crear canvas de confeti
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const particulas = [];
    const cantidad = tipo === 'victoria' ? 150 : 100;
    
    for (let i = 0; i < cantidad; i++) {
        particulas.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            color: coloresSeleccionados[Math.floor(Math.random() * coloresSeleccionados.length)],
            size: Math.random() * 8 + 2,
            speed: Math.random() * 5 + 2,
            rotation: Math.random() * 360
        });
    }
    
    let startTime = Date.now();
    
    function animarConfeti() {
        const tiempoActual = Date.now();
        const tiempoTranscurrido = tiempoActual - startTime;
        
        if (tiempoTranscurrido > duracion) {
            canvas.remove();
            return;
        }
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particulas.forEach(p => {
            p.y += p.speed;
            p.rotation += 1;
            
            if (p.y > canvas.height) {
                p.y = -10;
                p.x = Math.random() * canvas.width;
            }
            
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
        });
        
        requestAnimationFrame(animarConfeti);
    }
    
    animarConfeti();
}

// ==================== SISTEMA DE SONIDOS ====================

/**
 * Precarga los sonidos para evitar retrasos
 */
function precargarSonidos() {
    const sonidos = ['exito', 'error', 'logro', 'click'];
    sonidos.forEach(s => {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = getSonidoURL(s);
    });
}

/**
 * Obtiene URL del sonido (usando sonidos base64 o externos)
 */
function getSonidoURL(tipo) {
    // Usar sonidos gratuitos de Notification Sounds
    const sonidos = {
        'exito': 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3',
        'error': 'https://www.soundjay.com/misc/sounds/buzzer-or-wrong-answer-02.mp3',
        'logro': 'https://www.soundjay.com/misc/sounds/fanfare-01.mp3',
        'click': 'https://www.soundjay.com/misc/sounds/button-09.mp3'
    };
    return sonidos[tipo] || sonidos.click;
}

/**
 * Reproduce un sonido
 */
function reproducirSonido(tipo) {
    if (!sonidosHabilitados) return;
    
    try {
        const audio = new Audio(getSonidoURL(tipo));
        audio.volume = 0.5;
        audio.play().catch(e => console.log('Error reproduciendo sonido:', e));
    } catch (e) {
        console.log('Sonido no disponible');
    }
}

// ==================== GESTIÓN DE PREFERENCIAS ====================

/**
 * Carga las preferencias del usuario
 */
function cargarPreferencias() {
    const preferencias = localStorage.getItem('preferencias_practica');
    if (preferencias) {
        const pref = JSON.parse(preferencias);
        sonidosHabilitados = pref.sonidos !== false;
        efectosVisuales = pref.efectos !== false;
    }
}

/**
 * Guarda las preferencias del usuario
 */
function guardarPreferencias() {
    const preferencias = {
        sonidos: sonidosHabilitados,
        efectos: efectosVisuales
    };
    localStorage.setItem('preferencias_practica', JSON.stringify(preferencias));
}

/**
 * Alternar sonidos
 */
function toggleSonidos() {
    sonidosHabilitados = !sonidosHabilitados;
    guardarPreferencias();
    mostrarNotificacion(
        `Sonidos ${sonidosHabilitados ? 'activados' : 'desactivados'}`,
        'info'
    );
}

/**
 * Alternar efectos visuales
 */
function toggleEfectos() {
    efectosVisuales = !efectosVisuales;
    guardarPreferencias();
    mostrarNotificacion(
        `Efectos visuales ${efectosVisuales ? 'activados' : 'desactivados'}`,
        'info'
    );
}

// ==================== TEMPORIZADOR ====================

/**
 * Inicia el temporizador para una pregunta
 */
function iniciarTemporizador() {
    tiempoInicio = Date.now();
    
    // Crear y mostrar indicador visual de tiempo
    const temporizadorHTML = `
        <div class="temporizador-container mb-3">
            <div class="progress" style="height: 6px;">
                <div class="progress-bar bg-success temporizador-barra" 
                     role="progressbar" 
                     style="width: 100%; transition: width 30s linear;">
                </div>
            </div>
            <small class="text-muted">Tiempo restante: <span class="tiempo-restante">30s</span></small>
        </div>
    `;
    
    const contenedor = document.querySelector('.temporizador-placeholder');
    if (contenedor) {
        contenedor.innerHTML = temporizadorHTML;
        
        // Actualizar tiempo restante cada segundo
        let tiempoRestante = 30;
        temporizadorInterval = setInterval(() => {
            tiempoRestante--;
            const spanRestante = document.querySelector('.tiempo-restante');
            const barra = document.querySelector('.temporizador-barra');
            
            if (spanRestante) {
                spanRestante.textContent = `${tiempoRestante}s`;
            }
            
            if (barra) {
                const porcentaje = (tiempoRestante / 30) * 100;
                barra.style.width = `${porcentaje}%`;
                
                if (tiempoRestante <= 10) {
                    barra.classList.remove('bg-success');
                    barra.classList.add('bg-warning');
                }
                if (tiempoRestante <= 5) {
                    barra.classList.remove('bg-warning');
                    barra.classList.add('bg-danger');
                }
            }
            
            if (tiempoRestante <= 0) {
                clearInterval(temporizadorInterval);
            }
        }, 1000);
    }
}

/**
 * Detiene el temporizador
 */
function detenerTemporizador() {
    if (temporizadorInterval) {
        clearInterval(temporizadorInterval);
        temporizadorInterval = null;
    }
}

// ==================== ANIMACIONES DE RESPUESTA ====================

/**
 * Anima la respuesta correcta
 */
function animarRespuestaCorrecta(elemento) {
    if (!efectosVisuales) return;
    
    elemento.classList.add('correcta');
    
    // Crear efecto de partículas
    for (let i = 0; i < 10; i++) {
        const particula = document.createElement('div');
        particula.className = 'particula correcta';
        particula.style.left = Math.random() * 100 + '%';
        particula.style.top = Math.random() * 100 + '%';
        particula.style.animationDelay = Math.random() * 0.5 + 's';
        elemento.appendChild(particula);
        
        setTimeout(() => particula.remove(), 1000);
    }
}

/**
 * Anima la respuesta incorrecta
 */
function animarRespuestaIncorrecta(elemento) {
    if (!efectosVisuales) return;
    
    elemento.classList.add('incorrecta');
    elemento.style.animation = 'shake 0.5s ease';
    
    setTimeout(() => {
        elemento.style.animation = '';
    }, 500);
}

// ==================== SISTEMA DE LOGROS ====================

/**
 * Muestra un logro desbloqueado
 */
function mostrarLogro(nombreLogro, descripcion) {
    const logroHTML = `
        <div class="modal fade" id="logroModal" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered modal-sm">
                <div class="modal-content text-center">
                    <div class="modal-body p-4">
                        <i class="bi bi-trophy-fill display-1 text-warning mb-3"></i>
                        <h4>¡Logro Desbloqueado!</h4>
                        <h5 class="text-primary">${nombreLogro}</h5>
                        <p class="text-muted small">${descripcion}</p>
                        <button class="btn btn-primary btn-sm" data-bs-dismiss="modal">¡Genial!</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Eliminar modal anterior si existe
    const modalAnterior = document.getElementById('logroModal');
    if (modalAnterior) {
        modalAnterior.remove();
    }
    
    // Agregar nuevo modal
    document.body.insertAdjacentHTML('beforeend', logroHTML);
    
    // Mostrar modal
    const modal = new bootstrap.Modal(document.getElementById('logroModal'));
    modal.show();
    
    // Efectos
    if (efectosVisuales) {
        confetiEfecto('logro');
    }
    
    if (sonidosHabilitados) {
        reproducirSonido('logro');
    }
    
    // Eliminar modal después de cerrar
    document.getElementById('logroModal').addEventListener('hidden.bs.modal', function() {
        this.remove();
    });
}

// ==================== BARRA DE PROGRESO ====================

/**
 * Actualiza la barra de progreso
 */
function actualizarProgreso(actual, total) {
    const barra = document.getElementById('barraProgreso');
    const contador = document.getElementById('progresoContador');
    
    if (barra) {
        const porcentaje = (actual / total) * 100;
        barra.style.width = porcentaje + '%';
        
        // Cambiar color según progreso
        if (porcentaje >= 75) {
            barra.className = 'progress-bar bg-success';
        } else if (porcentaje >= 50) {
            barra.className = 'progress-bar bg-info';
        } else if (porcentaje >= 25) {
            barra.className = 'progress-bar bg-warning';
        } else {
            barra.className = 'progress-bar';
        }
    }
    
    if (contador) {
        contador.textContent = `${actual}/${total}`;
    }
}

// ==================== PUNTOS Y EXPERIENCIA ====================

/**
 * Anima la ganancia de puntos
 */
function animarPuntos(puntos, elemento) {
    const puntosDiv = document.createElement('div');
    puntosDiv.className = 'puntos-flotantes';
    puntosDiv.textContent = `+${puntos}`;
    puntosDiv.style.position = 'absolute';
    puntosDiv.style.color = '#28a745';
    puntosDiv.style.fontWeight = 'bold';
    puntosDiv.style.fontSize = '24px';
    puntosDiv.style.animation = 'floatUp 1s ease forwards';
    
    const rect = elemento.getBoundingClientRect();
    puntosDiv.style.left = rect.left + 'px';
    puntosDiv.style.top = rect.top + 'px';
    
    document.body.appendChild(puntosDiv);
    
    setTimeout(() => puntosDiv.remove(), 1000);
}

/**
 * Actualiza el contador de puntos
 */
function actualizarPuntos(puntos) {
    const contador = document.getElementById('puntosSesion');
    if (contador) {
        contador.textContent = puntos;
    }
}

/**
 * Actualiza la racha
 */
function actualizarRacha(racha) {
    const contador = document.getElementById('rachaActual');
    if (contador) {
        contador.textContent = racha;
        
        // Efecto visual si la racha es alta
        if (racha >= 5) {
            contador.classList.add('text-warning', 'fw-bold');
        }
    }
}

// ==================== TIPS Y AYUDAS ====================

/**
 * Muestra un tip de estudio
 */
function mostrarTip() {
    const tips = [
        '💡 Recuerda: vocal abierta + cerrada = diptongo',
        '💡 Dos vocales cerradas juntas siempre forman diptongo',
        '💡 La tilde en vocal cerrada rompe el diptongo',
        '💡 La "y" al final funciona como vocal',
        '💡 La diéresis (ü) hace que la "u" se pronuncie'
    ];
    
    const tipAleatorio = tips[Math.floor(Math.random() * tips.length)];
    
    const tipContainer = document.querySelector('.tip-container');
    if (tipContainer) {
        tipContainer.innerHTML = `
            <div class="alert alert-info animate__animated animate__pulse">
                <i class="bi bi-lightbulb"></i> ${tipAleatorio}
            </div>
        `;
    }
}

// ==================== EXPORTAR FUNCIONES ====================
// Hacer funciones disponibles globalmente
window.mostrarNotificacion = mostrarNotificacion;
window.confetiEfecto = confetiEfecto;
window.mostrarLogro = mostrarLogro;
window.animarRespuestaCorrecta = animarRespuestaCorrecta;
window.animarRespuestaIncorrecta = animarRespuestaIncorrecta;
window.iniciarTemporizador = iniciarTemporizador;
window.detenerTemporizador = detenerTemporizador;
window.actualizarProgreso = actualizarProgreso;
window.animarPuntos = animarPuntos;
window.actualizarPuntos = actualizarPuntos;
window.actualizarRacha = actualizarRacha;
window.mostrarTip = mostrarTip;
window.toggleSonidos = toggleSonidos;
window.toggleEfectos = toggleEfectos;

console.log('✅ practica.js cargado correctamente');
