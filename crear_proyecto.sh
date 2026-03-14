#!/bin/bash

echo "🚀 Creando estructura del proyecto Diptongos App..."

# Crear carpetas
mkdir -p templates static/css static/js instance

# Crear requirements.txt
cat > requirements.txt << 'EOF'
Flask==2.3.3
Flask-SQLAlchemy==3.0.5
Flask-Login==0.6.2
unicodedata2==15.0.0
EOF

# Crear ejercicios.json (versión simplificada - pegar el contenido completo después)
cat > ejercicios.json << 'EOF'
{"ejercicios": [{"id": 1, "palabra": "ciudad", "opciones": ["Diptongo", "Triptongo", "Hiato", "Sin grupo"], "correcta": "Diptongo", "dificultad": "facil", "pista": "Dos vocales cerradas juntas"}]}
EOF

echo "✅ Estructura básica creada"
echo "📝 Ahora debes copiar manualmente el contenido de cada archivo"
echo ""
echo "Para editar cada archivo usa:"
echo "nano app.py"
echo "nano templates/base.html"
echo "nano static/css/style.css"
echo "..."
