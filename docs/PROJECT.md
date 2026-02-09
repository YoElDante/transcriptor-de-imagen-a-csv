# 📚 Documentación Técnica - Stock Scanner

## Índice

1. [Descripción General](#descripción-general)
2. [Arquitectura](#arquitectura)
3. [Flujo de Datos](#flujo-de-datos)
4. [Módulos](#módulos)
5. [Formatos de Datos](#formatos-de-datos)
6. [OCR y Parseo](#ocr-y-parseo)
7. [Guía de Mantenimiento](#guía-de-mantenimiento)

---

## Descripción General

### Problema que resuelve

El usuario necesita convertir capturas de pantalla de un software de gestión de stock en archivos CSV. Anteriormente, esto se hacía manualmente, copiando los datos uno por uno.

### Solución implementada

Una aplicación web SPA (Single Page Application) que:
- Funciona 100% en el navegador (client-side)
- Usa Tesseract.js para OCR
- No requiere servidor ni backend
- Se distribuye como un ZIP portable

---

## Arquitectura

### Stack tecnológico

```
┌─────────────────────────────────────────────┐
│                 FRONTEND                     │
│  ┌─────────────────────────────────────────┐ │
│  │              index.html                 │ │
│  │  ┌───────────┐  ┌────────────────────┐  │ │
│  │  │  CSS      │  │    JavaScript      │  │ │
│  │  │ styles.css│  │  ┌──────────────┐  │  │ │
│  │  └───────────┘  │  │   app.js     │  │  │ │
│  │                 │  ├──────────────┤  │  │ │
│  │                 │  │ocr-processor │  │  │ │
│  │                 │  ├──────────────┤  │  │ │
│  │                 │  │ table-parser │  │  │ │
│  │                 │  └──────────────┘  │  │ │
│  │                 └────────────────────┘  │ │
│  └─────────────────────────────────────────┘ │
│                       │                      │
│                       ▼                      │
│  ┌─────────────────────────────────────────┐ │
│  │         Tesseract.js (CDN)              │ │
│  │    Motor OCR + Datos de idioma SPA      │ │
│  └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

### Estructura de archivos

```
Generador de tablas/
├── index.html              # Punto de entrada
├── css/
│   └── styles.css          # Todos los estilos
├── js/
│   ├── app.js              # Controlador principal
│   ├── ocr-processor.js    # Wrapper de Tesseract
│   └── table-parser.js     # Parser de texto a datos
├── docs/
│   ├── PROJECT.md          # Esta documentación
│   └── AI_CONTEXT.md       # Contexto para IA
└── README.md               # Guía de usuario
```

---

## Flujo de Datos

```
┌──────────────┐
│   USUARIO    │
│  Sube imgs   │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌──────────────┐
│   app.js     │────▶│ OCRProcessor │
│  handleDrop  │     │ processImage │
└──────────────┘     └──────┬───────┘
                            │
                            ▼
                     ┌──────────────┐
                     │ Tesseract.js │
                     │   recognize  │
                     └──────┬───────┘
                            │ texto raw
                            ▼
                     ┌──────────────┐
                     │ TableParser  │
                     │ parseOCRText │
                     └──────┬───────┘
                            │ productos[]
                            ▼
                     ┌──────────────┐
                     │   app.js     │
                     │ renderTable  │
                     └──────┬───────┘
                            │
                            ▼
                     ┌──────────────┐
                     │ TableParser  │
                     │ generateCSV  │
                     └──────┬───────┘
                            │
                            ▼
                     ┌──────────────┐
                     │   Descarga   │
                     │  stock.csv   │
                     └──────────────┘
```

---

## Módulos

### 1. app.js - Controlador Principal

**Responsabilidades:**
- Gestionar el estado de la aplicación
- Manejar eventos de usuario (drag & drop, clicks)
- Coordinar el flujo entre módulos
- Renderizar la interfaz

**Estado principal:**
```javascript
state: {
    files: [],      // Array de File objects
    products: [],   // Array de productos parseados
    isProcessing: boolean
}
```

**Métodos clave:**
- `init()` - Inicialización de la app
- `startProcessing()` - Inicia el flujo OCR
- `renderDataTable()` - Renderiza la tabla editable
- `downloadCSV()` - Genera y descarga el CSV

### 2. ocr-processor.js - Módulo OCR

**Responsabilidades:**
- Inicializar Tesseract.js
- Procesar imágenes individuales
- Procesar lotes de imágenes
- Reportar progreso

**Métodos clave:**
```javascript
// Inicializa el worker de Tesseract
await OCRProcessor.initialize(onProgress)

// Procesa una imagen
const text = await OCRProcessor.processImage(imageFile)

// Procesa múltiples imágenes
const results = await OCRProcessor.processMultipleImages(files, onComplete, onProgress)

// Combina resultados eliminando duplicados
const products = OCRProcessor.combineResults(results)
```

### 3. table-parser.js - Módulo de Parseo

**Responsabilidades:**
- Parsear texto OCR a datos estructurados
- Identificar códigos de producto
- Extraer valores numéricos
- Calcular precio unitario
- Generar CSV

**Patrones de código reconocidos:**
```javascript
// Regex para códigos de producto
const codePattern = /^([A-Z]{2,3}\d{4,8})/i;
// Ejemplos: RU43178, BB9944456, THT106192
```

**Métodos clave:**
```javascript
// Parsea texto completo
const products = TableParser.parseOCRText(ocrText)

// Parsea una línea individual
const product = TableParser.parseLine(line)

// Calcula precio
const precio = TableParser.recalculatePrice(cantidad, importe)

// Genera CSV
const csv = TableParser.generateCSV(products)

// Descarga archivo
TableParser.downloadCSV(csvContent, filename)
```

---

## Formatos de Datos

### Objeto Producto

```javascript
{
    codigo: "RU43178",           // string - código alfanumérico
    descripcion: "JGO DE...",    // string - descripción del producto
    cantidad: 1,                 // number - entero, cantidad de unidades
    precio: 57226.84,            // number - decimal, precio unitario calculado
    importe: 57226.84            // number - decimal, importe total
}
```

### Resultado de procesamiento

```javascript
{
    filename: "captura1.png",
    success: true,
    text: "...texto OCR raw...",
    products: [...],
    productCount: 15
}
```

### Formato CSV de salida

```
Código,Descripción,Cantidad,Precio,Importe
RU43178,"JGO DE EXTRACTOR 4Pz P/BOBINA ENCENI",1,57226.84,57226.84
```

**Notas sobre el CSV:**
- Codificación: UTF-8 con BOM para compatibilidad Excel
- Separador: coma
- Descripciones con comillas escapadas
- Decimales con punto

---

## OCR y Parseo

### Configuración de Tesseract

```javascript
// Idioma: Español
this.worker = await Tesseract.createWorker('spa', 1);

// Modo de segmentación: Automático
await this.worker.setParameters({
    tessedit_pageseg_mode: Tesseract.PSM.AUTO,
    preserve_interword_spaces: '1',
});
```

### Estrategia de parseo

1. **Identificar código**: Buscar patrón alfanumérico al inicio de línea
2. **Extraer números**: Buscar valores numéricos al final
3. **Extraer descripción**: Todo el texto entre código y números
4. **Calcular precio**: `precio = importe / cantidad`

### Manejo de formatos numéricos

```javascript
// Detecta formato europeo (1.234,56) vs americano (1,234.56)
const lastComma = cleaned.lastIndexOf(',');
const lastDot = cleaned.lastIndexOf('.');

if (lastComma > lastDot) {
    // Formato europeo
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
} else {
    // Formato americano
    cleaned = cleaned.replace(/,/g, '');
}
```

---

## Guía de Mantenimiento

### Agregar nuevos patrones de código

Modificar en `table-parser.js`:

```javascript
// Actual
const codePattern = /^([A-Z]{2,3}\d{4,8})/i;

// Para agregar más patrones, expandir el regex
const codePattern = /^([A-Z]{2,4}\d{3,10})/i;
```

### Cambiar columnas del CSV

Modificar en `table-parser.js` → `generateCSV()`:

```javascript
generateCSV(products) {
    // Cambiar headers aquí
    const headers = ['Código', 'Descripción', 'Cantidad', 'Precio', 'Importe'];
    
    // Cambiar campos a exportar aquí
    const rows = products.map(p => [
        p.codigo,
        `"${p.descripcion.replace(/"/g, '""')}"`,
        p.cantidad,
        p.precio.toFixed(2),
        p.importe.toFixed(2)
    ]);
    ...
}
```

### Mejorar precisión del OCR

Opciones en `ocr-processor.js`:

```javascript
// Cambiar idioma
this.worker = await Tesseract.createWorker('spa+eng', 1);

// Probar otros modos de segmentación
// PSM.SINGLE_BLOCK - Bloque único de texto
// PSM.SINGLE_COLUMN - Columna única
// PSM.SPARSE_TEXT - Texto disperso
await this.worker.setParameters({
    tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK
});
```

### Personalizar estilos

Modificar variables CSS en `styles.css`:

```css
:root {
    --color-primary: #2563eb;     /* Color principal */
    --color-success: #22c55e;     /* Color de éxito */
    --color-danger: #ef4444;      /* Color de error */
    /* ... más variables ... */
}
```

---

## Limitaciones conocidas

1. **Columna Precio**: Se corta en las imágenes originales, por eso se calcula
2. **Duplicados**: Se eliminan por código al combinar resultados
3. **Primera carga**: Tarda más por descarga del modelo OCR (~15MB)
4. **Precisión**: Depende de la calidad de la imagen

---

## Posibles mejoras futuras

- [ ] Guardar configuración en localStorage
- [ ] Histórico de exportaciones
- [ ] Validación de códigos contra catálogo
- [ ] Soporte para más formatos de tabla
- [ ] PWA para uso offline completo
- [ ] Preprocesamiento de imágenes para mejorar OCR
