/**
 * Table Parser Module
 * Responsable de parsear el texto OCR y extraer los datos de la tabla
 */

const TableParser = {
  /**
   * Parsea el texto extraído por OCR y devuelve un array de productos
   * @param {string} ocrText - Texto raw del OCR
   * @returns {Array} Array de objetos con los datos de cada producto
   */
  parseOCRText(ocrText) {
    const products = [];
    const lines = ocrText.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    console.log('[TableParser] Líneas a procesar:', lines.length);

    for (const line of lines) {
      const product = this.parseLine(line);
      if (product) {
        products.push(product);
      }
    }

    console.log('[TableParser] Productos encontrados:', products.length);
    return products;
  },

  /**
   * Intenta parsear una línea individual como un producto
   * @param {string} line - Línea de texto
   * @returns {Object|null} Objeto producto o null si no es válido
   */
  parseLine(line) {
    // Patrones de código de producto típicos (ajustar según necesidad)
    // Ejemplos: RU43178, BB9944456, THT106192, RU6343
    const codePattern = /^([A-Z]{2,3}\d{4,8})/i;

    const codeMatch = line.match(codePattern);
    if (!codeMatch) {
      return null;
    }

    const codigo = codeMatch[1].toUpperCase();
    let restOfLine = line.substring(codeMatch[0].length).trim();

    // Buscar números al final de la línea (Cantidad, Precio, Descuento, Importe)
    // Patrón para encontrar números con formato de dinero
    const numbersPattern = /(\d+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s*[🗑️]*\s*$/;
    const numbersMatch = restOfLine.match(numbersPattern);

    if (!numbersMatch) {
      // Intentar patrón alternativo más flexible
      return this.parseLineAlternative(codigo, restOfLine);
    }

    const cantidad = parseInt(numbersMatch[1], 10);
    // El precio puede estar cortado, lo ignoramos y calculamos después
    const importe = this.parseNumber(numbersMatch[4]);

    // La descripción es todo lo que queda antes de los números
    const descripcion = restOfLine.replace(numbersPattern, '').trim();

    if (!descripcion || isNaN(cantidad) || isNaN(importe)) {
      return null;
    }

    // Calcular precio unitario
    const precio = cantidad > 0 ? importe / cantidad : 0;

    return {
      codigo,
      descripcion: this.cleanDescription(descripcion),
      cantidad,
      precio: this.roundToTwo(precio),
      importe: this.roundToTwo(importe)
    };
  },

  /**
   * Método alternativo de parseo para líneas con formato diferente
   */
  parseLineAlternative(codigo, restOfLine) {
    // Buscar todos los números en la línea
    const numbers = restOfLine.match(/[\d.,]+/g);

    if (!numbers || numbers.length < 2) {
      return null;
    }

    // Intentar extraer cantidad (primer número entero) e importe (último número)
    let cantidad = null;
    let importe = null;

    for (let i = 0; i < numbers.length; i++) {
      const num = this.parseNumber(numbers[i]);
      if (cantidad === null && Number.isInteger(num) && num > 0 && num < 1000) {
        cantidad = num;
      }
    }

    // El importe suele ser el último número grande
    for (let i = numbers.length - 1; i >= 0; i--) {
      const num = this.parseNumber(numbers[i]);
      if (num > 100) { // Asumimos que el importe es mayor a 100
        importe = num;
        break;
      }
    }

    if (cantidad === null || importe === null) {
      return null;
    }

    // Extraer descripción (texto antes del primer número)
    const descMatch = restOfLine.match(/^([A-Za-záéíóúñÁÉÍÓÚÑ\s.,\-\/()]+)/);
    const descripcion = descMatch ? descMatch[1].trim() : '';

    if (!descripcion) {
      return null;
    }

    const precio = cantidad > 0 ? importe / cantidad : 0;

    return {
      codigo,
      descripcion: this.cleanDescription(descripcion),
      cantidad,
      precio: this.roundToTwo(precio),
      importe: this.roundToTwo(importe)
    };
  },

  /**
   * Convierte un string con formato numérico a número
   * Maneja formatos como: 57,226.84 o 57.226,84
   */
  parseNumber(str) {
    if (!str) return NaN;

    // Limpiar el string
    let cleaned = str.toString().trim();

    // Detectar formato (punto o coma como separador decimal)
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
  },

  /**
   * Limpia la descripción de caracteres no deseados
   */
  cleanDescription(desc) {
    return desc
      .replace(/\s+/g, ' ')           // Múltiples espacios a uno
      .replace(/[|\\]/g, '')          // Eliminar pipes y backslashes
      .replace(/^\W+|\W+$/g, '')      // Eliminar caracteres especiales al inicio/fin
      .trim();
  },

  /**
   * Redondea a 2 decimales
   */
  roundToTwo(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  },

  /**
   * Valida si un producto tiene todos los campos requeridos
   */
  isValidProduct(product) {
    return (
      product &&
      product.codigo &&
      product.descripcion &&
      typeof product.cantidad === 'number' &&
      typeof product.precio === 'number' &&
      typeof product.importe === 'number' &&
      !isNaN(product.cantidad) &&
      !isNaN(product.precio) &&
      !isNaN(product.importe)
    );
  },

  /**
   * Recalcula el precio basado en importe y cantidad
   */
  recalculatePrice(cantidad, importe) {
    if (cantidad > 0 && importe >= 0) {
      return this.roundToTwo(importe / cantidad);
    }
    return 0;
  },

  /**
   * Recalcula el importe basado en precio y cantidad
   */
  recalculateImporte(cantidad, precio) {
    if (cantidad >= 0 && precio >= 0) {
      return this.roundToTwo(cantidad * precio);
    }
    return 0;
  },

  /**
   * Genera el contenido CSV a partir de los productos
   * Usa punto y coma (;) como separador para compatibilidad con Excel en español
   */
  generateCSV(products) {
    const separator = ';'; // Punto y coma para Excel en español
    const headers = ['Código', 'Descripción', 'Cantidad', 'Precio', 'Importe'];
    const rows = products.map(p => [
      p.codigo,
      `"${p.descripcion.replace(/"/g, '""')}"`, // Escapar comillas en descripción
      p.cantidad,
      p.precio.toFixed(2).replace('.', ','), // Coma decimal para español
      p.importe.toFixed(2).replace('.', ',') // Coma decimal para español
    ]);

    const csvContent = [
      headers.join(separator),
      ...rows.map(row => row.join(separator))
    ].join('\n');

    return csvContent;
  },

  /**
   * Descarga el CSV como archivo
   */
  downloadCSV(csvContent, filename = 'stock.csv') {
    const BOM = '\uFEFF'; // Para soporte de caracteres especiales en Excel
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }
};

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TableParser;
}
