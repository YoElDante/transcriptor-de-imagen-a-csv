# 📦 Stock Scanner

**Convierte capturas de pantalla de tablas de stock en archivos CSV automáticamente.**

![Versión](https://img.shields.io/badge/versión-1.0.0-blue)
![Licencia](https://img.shields.io/badge/licencia-Uso%20Interno-green)

---

## 🎯 ¿Qué hace esta aplicación?

Stock Scanner es una herramienta web que:

1. **Recibe imágenes** de capturas de pantalla con tablas de stock
2. **Extrae los datos** automáticamente usando reconocimiento óptico de caracteres (OCR)
3. **Genera un archivo CSV** listo para usar en Excel u otras aplicaciones

Pensada para eliminar el trabajo manual de transcribir datos de capturas de pantalla.

---

## 🚀 Cómo usar

### Instalación

No requiere instalación. Solo:

1. Descomprime el archivo ZIP
2. Abre `index.html` con doble clic
3. ¡Listo! Se abrirá en tu navegador

### Uso paso a paso

#### 1️⃣ Subir imágenes
- Arrastra y suelta las capturas de pantalla en la zona indicada
- O haz clic para seleccionar archivos desde tu computadora
- Puedes subir entre 10 y 20 imágenes por sesión

#### 2️⃣ Procesar
- Haz clic en "Procesar imágenes"
- Espera mientras el sistema analiza cada imagen (3-8 segundos por imagen)
- Verás el progreso en tiempo real

#### 3️⃣ Revisar datos
- Los datos extraídos aparecen en una tabla editable
- Puedes corregir cualquier error de reconocimiento
- Agrega o elimina filas según necesites

#### 4️⃣ Exportar CSV
- Revisa la vista previa del archivo
- Haz clic en "Descargar CSV"
- El archivo se guarda con la fecha actual: `stock_DD-MM-AAAA.csv`

---

## 📊 Formato de datos

### Columnas que se extraen de las imágenes:

| Columna | Tipo | Descripción |
|---------|------|-------------|
| Código | Texto | Código del producto (ej: RU43178, BB9944456) |
| Descripción | Texto | Nombre/descripción del producto |
| Cantidad | Número entero | Cantidad de unidades |
| Importe | Número decimal | Importe total de la línea |

### Columna calculada:

| Columna | Cálculo |
|---------|---------|
| Precio | `Importe ÷ Cantidad` |

> ⚠️ El precio se calcula automáticamente porque en las imágenes originales esta columna aparece cortada.

### Formato del CSV generado:

```csv
Código,Descripción,Cantidad,Precio,Importe
RU43178,JGO DE EXTRACTOR 4Pz P/BOBINA ENCENI,1,57226.84,57226.84
RU6343,PUESTA PUNTO VW AUDI 1.8-2.0 BORA VEN,1,89807.72,89807.72
```

---

## ⚙️ Requisitos

- **Navegador moderno**: Chrome, Firefox, Edge o Safari (versiones recientes)
- **Conexión a internet**: Solo para la primera carga (descarga el motor OCR)
- **Sin instalaciones**: No requiere Node.js, Python ni ningún otro software

---

## 🔧 Solución de problemas

### El OCR no reconoce bien los datos

- Asegúrate de que las imágenes sean claras y legibles
- Evita imágenes borrosas o con baja resolución
- Las tablas deben tener buen contraste (texto oscuro, fondo claro)

### El procesamiento es muy lento

- Es normal que cada imagen tome 3-8 segundos
- Cierra otras pestañas del navegador para liberar memoria
- Procesa menos imágenes a la vez si es necesario

### Los números aparecen mal

- Usa la tabla editable para corregir errores
- El precio se recalcula automáticamente al modificar cantidad o importe

### El archivo CSV no abre bien en Excel

- Al abrir en Excel, selecciona "delimitado por comas"
- Elige codificación UTF-8 para ver caracteres especiales correctamente

---

## 📁 Estructura del proyecto

```
📦 Generador de tablas/
├── 📄 index.html          ← Archivo principal (abrir este)
├── 📁 css/
│   └── styles.css         ← Estilos de la interfaz
├── 📁 js/
│   ├── app.js             ← Lógica principal de la aplicación
│   ├── ocr-processor.js   ← Módulo de procesamiento OCR
│   └── table-parser.js    ← Módulo de análisis de tablas
├── 📁 docs/
│   ├── PROJECT.md         ← Documentación técnica
│   └── AI_CONTEXT.md      ← Contexto para asistentes IA
├── 📁 Stock/              ← Carpeta para guardar imágenes de referencia
└── 📄 README.md           ← Este archivo
```

---

## 🛠️ Tecnologías utilizadas

- **HTML5 / CSS3 / JavaScript** - Interfaz y lógica
- **[Tesseract.js](https://tesseract.projectnaptha.com/)** - Motor OCR en el navegador
- **Sin frameworks** - Vanilla JS para máxima compatibilidad

---

## 📝 Notas de versión

### v1.0.0 (Enero 2026)
- Versión inicial
- Subida de múltiples imágenes (drag & drop)
- Procesamiento OCR con Tesseract.js
- Tabla editable para correcciones
- Exportación a CSV
- Cálculo automático del precio unitario

---

## 👥 Uso

Esta herramienta es de **uso interno** para la gestión de stock.

---

*Desarrollado con ❤️ para simplificar el trabajo diario*
