/**
 * Script para procesar imágenes de stock y generar CSV
 * Ejecutar con: node process-stock-images.js
 * 
 * Requiere instalar dependencias primero:
 * npm install tesseract.js
 */

const Tesseract = require('tesseract.js');
const fs = require('fs');
const path = require('path');

// Configuración
const STOCK_DIR = path.join(__dirname, 'Stock');
const SEPARATOR = ';';

/**
 * Formatea un número con puntos para miles y coma para decimales
 * Ejemplo: 57226.84 -> "57.226,84"
 */
function formatNumber(num) {
  const fixed = num.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  
  // Agregar puntos para separar miles
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  
  return `${withThousands},${decPart}`;
}

/**
 * Convierte un string con formato numérico a número
 */
function parseNumber(str) {
  if (!str) return NaN;
  
  let cleaned = str.toString().trim();
  
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  
  if (lastComma > lastDot) {
    // Formato europeo: 1.234,56
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    // Formato americano: 1,234.56
    cleaned = cleaned.replace(/,/g, '');
  }
  
  return parseFloat(cleaned);
}

/**
 * Limpia la descripción de caracteres no deseados
 */
function cleanDescription(desc) {
  return desc
    .replace(/\s+/g, ' ')
    .replace(/[|\\]/g, '')
    .replace(/^\W+|\W+$/g, '')
    .trim();
}

/**
 * Redondea a 2 decimales
 */
function roundToTwo(num) {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Parsea una línea de texto OCR y extrae los datos del producto
 */
function parseLine(line) {
  // Patrón de código de producto
  const codePattern = /^([A-Z]{2,3}\d{4,8})/i;
  
  const codeMatch = line.match(codePattern);
  if (!codeMatch) {
    return null;
  }
  
  const codigo = codeMatch[1].toUpperCase();
  let restOfLine = line.substring(codeMatch[0].length).trim();
  
  // Buscar números al final (Cantidad, Precio, Descuento, Importe)
  const numbersPattern = /(\d+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s*[🗑️]*\s*$/;
  const numbersMatch = restOfLine.match(numbersPattern);
  
  if (numbersMatch) {
    const cantidad = parseInt(numbersMatch[1], 10);
    const importe = parseNumber(numbersMatch[4]);
    const descripcion = restOfLine.replace(numbersPattern, '').trim();
    
    if (!descripcion || isNaN(cantidad) || isNaN(importe)) {
      return null;
    }
    
    const precio = cantidad > 0 ? importe / cantidad : 0;
    
    return {
      codigo,
      descripcion: cleanDescription(descripcion),
      cantidad,
      precio: roundToTwo(precio),
      importe: roundToTwo(importe)
    };
  }
  
  // Patrón alternativo más flexible
  const numbers = restOfLine.match(/[\d.,]+/g);
  
  if (!numbers || numbers.length < 2) {
    return null;
  }
  
  let cantidad = null;
  let importe = null;
  
  for (let i = 0; i < numbers.length; i++) {
    const num = parseNumber(numbers[i]);
    if (cantidad === null && Number.isInteger(num) && num > 0 && num < 1000) {
      cantidad = num;
    }
  }
  
  for (let i = numbers.length - 1; i >= 0; i--) {
    const num = parseNumber(numbers[i]);
    if (num > 100) {
      importe = num;
      break;
    }
  }
  
  if (cantidad === null || importe === null) {
    return null;
  }
  
  const descMatch = restOfLine.match(/^([A-Za-záéíóúñÁÉÍÓÚÑ\s.,\-\/()]+)/);
  const descripcion = descMatch ? descMatch[1].trim() : '';
  
  if (!descripcion) {
    return null;
  }
  
  const precio = cantidad > 0 ? importe / cantidad : 0;
  
  return {
    codigo,
    descripcion: cleanDescription(descripcion),
    cantidad,
    precio: roundToTwo(precio),
    importe: roundToTwo(importe)
  };
}

/**
 * Parsea el texto OCR completo
 */
function parseOCRText(ocrText) {
  const products = [];
  const lines = ocrText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  for (const line of lines) {
    const product = parseLine(line);
    if (product) {
      products.push(product);
    }
  }
  
  return products;
}

/**
 * Genera el contenido CSV con formato español
 */
function generateCSV(products) {
  const headers = ['Codigo', 'Descripcion', 'Cantidad', 'Precio', 'Importe'];
  
  const rows = products.map(p => [
    p.codigo,
    `"${p.descripcion.replace(/"/g, '""')}"`,
    p.cantidad,
    formatNumber(p.precio),
    formatNumber(p.importe)
  ]);
  
  const csvContent = [
    headers.join(SEPARATOR),
    ...rows.map(row => row.join(SEPARATOR))
  ].join('\n');
  
  return csvContent;
}

/**
 * Procesa una imagen y devuelve los productos encontrados
 */
async function processImage(imagePath) {
  console.log(`  📷 Procesando: ${path.basename(imagePath)}`);
  
  try {
    const result = await Tesseract.recognize(imagePath, 'spa', {
      logger: m => {
        if (m.status === 'recognizing text') {
          process.stdout.write(`\r    Progreso: ${Math.round(m.progress * 100)}%`);
        }
      }
    });
    
    console.log(''); // Nueva línea después del progreso
    
    const products = parseOCRText(result.data.text);
    console.log(`    ✅ ${products.length} productos encontrados`);
    
    return products;
  } catch (error) {
    console.error(`    ❌ Error: ${error.message}`);
    return [];
  }
}

/**
 * Obtiene todas las imágenes de un directorio
 */
function getImageFiles(dir) {
  const extensions = ['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.webp'];
  
  try {
    const files = fs.readdirSync(dir);
    return files
      .filter(f => extensions.includes(path.extname(f).toLowerCase()))
      .map(f => path.join(dir, f))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Obtiene todas las subcarpetas de Stock
 */
function getSubfolders(dir) {
  try {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    return items
      .filter(item => item.isDirectory())
      .map(item => path.join(dir, item.name));
  } catch {
    return [];
  }
}

/**
 * Función principal
 */
async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   📊 PROCESADOR DE IMÁGENES DE STOCK');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Verificar que existe la carpeta Stock
  if (!fs.existsSync(STOCK_DIR)) {
    console.error('❌ No se encontró la carpeta Stock');
    process.exit(1);
  }
  
  // Obtener subcarpetas (como 15012026)
  const subfolders = getSubfolders(STOCK_DIR);
  
  if (subfolders.length === 0) {
    // Procesar imágenes directamente en Stock
    const images = getImageFiles(STOCK_DIR);
    if (images.length === 0) {
      console.error('❌ No se encontraron imágenes en la carpeta Stock');
      process.exit(1);
    }
    
    await processFolder(STOCK_DIR, 'stock');
  } else {
    // Procesar cada subcarpeta
    for (const folder of subfolders) {
      const folderName = path.basename(folder);
      await processFolder(folder, folderName);
    }
  }
  
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('   ✅ PROCESO COMPLETADO');
  console.log('═══════════════════════════════════════════════════════════\n');
}

/**
 * Procesa una carpeta y genera su CSV
 */
async function processFolder(folderPath, folderName) {
  console.log(`\n📁 Carpeta: ${folderName}`);
  console.log('───────────────────────────────────────────────────────────\n');
  
  const images = getImageFiles(folderPath);
  
  if (images.length === 0) {
    console.log('   ⚠️ No hay imágenes en esta carpeta\n');
    return;
  }
  
  console.log(`   📷 ${images.length} imagen(es) encontrada(s)\n`);
  
  let allProducts = [];
  
  for (const imagePath of images) {
    const products = await processImage(imagePath);
    allProducts = allProducts.concat(products);
  }
  
  if (allProducts.length === 0) {
    console.log('\n   ⚠️ No se encontraron productos en las imágenes\n');
    return;
  }
  
  // Generar CSV
  const csvContent = generateCSV(allProducts);
  const csvPath = path.join(folderPath, `${folderName}.csv`);
  
  // Escribir archivo con BOM para Excel
  const BOM = '\uFEFF';
  fs.writeFileSync(csvPath, BOM + csvContent, 'utf8');
  
  console.log(`\n   📄 CSV generado: ${csvPath}`);
  console.log(`   📊 Total de productos: ${allProducts.length}`);
}

// Ejecutar
main().catch(console.error);
