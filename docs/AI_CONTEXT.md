# 🤖 Contexto para Asistentes IA - Stock Scanner

> **Este archivo está diseñado para que cualquier IA (ChatGPT, Claude, Copilot, etc.) pueda entender rápidamente todo el proyecto y ayudar con modificaciones o mejoras.**

---

## Resumen ejecutivo

**Stock Scanner** es una SPA (Single Page Application) que convierte capturas de pantalla de tablas de stock en archivos CSV usando OCR en el navegador.

| Aspecto | Detalle |
|---------|---------|
| **Tipo** | Aplicación web cliente (sin backend) |
| **Lenguajes** | HTML, CSS, JavaScript vanilla |
| **OCR Engine** | Tesseract.js v5 (cargado desde CDN) |
| **Distribución** | ZIP portable, abre con doble clic en index.html |
| **Usuarios** | 2 personas (uso interno) |

---

## Problema de negocio

El usuario tiene un software de gestión de stock que **NO permite exportar datos**. Solo puede tomar capturas de pantalla de las tablas. Actualmente, transcribe manualmente esas capturas a Excel, lo cual es:
- Lento (15-20 minutos por sesión)
- Propenso a errores
- Frustrante

**Esta herramienta automatiza ese proceso.**

---

## Estructura del proyecto

```
📦 Generador de tablas/
├── 📄 index.html           ← ÚNICO punto de entrada (doble clic aquí)
├── 📁 css/
│   └── styles.css          ← TODOS los estilos (CSS variables, responsive)
├── 📁 js/
│   ├── app.js              ← Controlador principal, manejo de estado y UI
│   ├── ocr-processor.js    ← Wrapper de Tesseract.js, procesa imágenes
│   └── table-parser.js     ← Parsea texto OCR a objetos, genera CSV
├── 📁 docs/
│   ├── PROJECT.md          ← Documentación técnica completa
│   └── AI_CONTEXT.md       ← ESTE ARCHIVO
└── 📄 README.md            ← Guía de usuario
```

---

## Flujo de la aplicación

```
[Usuario sube imágenes] 
        ↓
[app.js → handleDrop/handleFileSelect]
        ↓
[OCRProcessor.processMultipleImages]
        ↓
[Tesseract.js → reconoce texto de cada imagen]
        ↓
[TableParser.parseOCRText → extrae datos estructurados]
        ↓
[app.js → renderDataTable → tabla editable]
        ↓
[Usuario revisa/corrige datos]
        ↓
[TableParser.generateCSV → crea contenido CSV]
        ↓
[TableParser.downloadCSV → descarga archivo]
```

---

## Datos de entrada (imágenes)

Las imágenes son capturas de pantalla con tablas que tienen esta estructura:

| Código | Descripción | Cantidad | Precio | Descuento | Importe | Acciones |
|--------|-------------|----------|--------|-----------|---------|----------|
| RU43178 | JGO DE EXTRACTOR... | 1 | 57,226 | 0.00 | 57,226.84 | 🗑️ |

**Columnas relevantes:** Código, Descripción, Cantidad, Importe
**Columnas ignoradas:** Precio (cortado), Descuento, Acciones
**Precio se calcula:** `Precio = Importe / Cantidad`

---

## Formato de salida (CSV)

```csv
Código,Descripción,Cantidad,Precio,Importe
RU43178,"JGO DE EXTRACTOR 4Pz P/BOBINA ENCENI",1,57226.84,57226.84
BB9944456,"TUBO HEX.LAR.(E.1/4) 8mm CROS",1,1459.07,1459.07
```

- Codificación: UTF-8 con BOM
- Separador: coma
- Decimales: punto
- Texto con espacios: entre comillas

---

## Objeto de producto (estructura interna)

```javascript
{
    codigo: string,       // Ej: "RU43178" - Patrón: /^[A-Z]{2,3}\d{4,8}$/i
    descripcion: string,  // Ej: "JGO DE EXTRACTOR 4Pz P/BOBINA"
    cantidad: number,     // Entero >= 0
    precio: number,       // Decimal con 2 decimales (CALCULADO)
    importe: number       // Decimal con 2 decimales
}
```

---

## Dependencias externas

| Dependencia | Fuente | Propósito |
|-------------|--------|-----------|
| Tesseract.js v5 | CDN jsdelivr | Motor OCR |
| Datos idioma SPA | Cargados por Tesseract | Reconocimiento español |

```html
<script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
```

---

## Puntos clave para modificaciones

### Si necesitas cambiar el patrón de código de producto:

Archivo: `js/table-parser.js` → método `parseLine()`
```javascript
const codePattern = /^([A-Z]{2,3}\d{4,8})/i;
```

### Si necesitas cambiar las columnas del CSV:

Archivo: `js/table-parser.js` → método `generateCSV()`

### Si necesitas cambiar estilos:

Archivo: `css/styles.css` → variables CSS en `:root`

### Si necesitas mejorar el OCR:

Archivo: `js/ocr-processor.js` → método `initialize()`

---

## Estado de la aplicación

El estado se gestiona en `app.js`:

```javascript
App.state = {
    files: [],       // Array<File> - imágenes subidas
    products: [],    // Array<Product> - datos parseados
    isProcessing: false
}
```

---

## Eventos importantes

| Evento | Handler | Descripción |
|--------|---------|-------------|
| Drop files | `App.handleDrop()` | Archivos soltados en dropzone |
| Click procesar | `App.startProcessing()` | Inicia flujo OCR |
| Edit celda | `App.updateProduct()` | Actualiza dato y recalcula |
| Click descargar | `App.downloadCSV()` | Genera y descarga CSV |

---

## Patrones de código usados

1. **Módulo revelador**: Cada archivo JS expone un objeto con métodos públicos
2. **Estado centralizado**: Todo en `App.state`
3. **Eventos delegados**: Handlers en elementos padre
4. **Async/await**: Para operaciones OCR

---

## Limitaciones actuales

1. **Sin persistencia**: Los datos se pierden al cerrar
2. **Sin validación de códigos**: Acepta cualquier patrón que matchee
3. **OCR dependiente de calidad**: Imágenes borrosas dan malos resultados
4. **Primera carga lenta**: ~15MB de modelo OCR

---

## Posibles preguntas frecuentes

**P: ¿Por qué no usar un backend?**
R: Requisito del cliente - debe funcionar con doble clic en el HTML, sin instalaciones.

**P: ¿Por qué Tesseract.js y no un servicio cloud?**
R: Debe funcionar offline después de la primera carga.

**P: ¿Por qué no usar un framework como React/Vue?**
R: Para mantener simplicidad y evitar paso de build. Vanilla JS es suficiente para este caso.

**P: ¿Cómo se calcula el precio?**
R: `precio = importe / cantidad` porque la columna Precio aparece cortada en las capturas.

---

## Comandos útiles para desarrollo

```bash
# Abrir en navegador (Windows)
start index.html

# Servidor local simple (si tienes Python)
python -m http.server 8080

# Servidor local simple (si tienes Node)
npx serve .
```

---

## Contacto técnico

Proyecto de uso interno. Documentación creada en Enero 2026.
