/**
 * OCR Processor Module
 * Maneja la inicialización y ejecución de Tesseract.js
 */

const OCRProcessor = {
  worker: null,
  isInitialized: false,

  /**
   * Inicializa el worker de Tesseract
   * @param {Function} onProgress - Callback para reportar progreso de inicialización
   */
  async initialize(onProgress = null) {
    if (this.isInitialized && this.worker) {
      console.log('[OCR] Worker ya inicializado');
      return;
    }

    console.log('[OCR] Inicializando Tesseract.js...');

    try {
      // Crear worker con configuración para español
      this.worker = await Tesseract.createWorker('spa', 1, {
        logger: (m) => {
          if (onProgress && m.status) {
            onProgress(m.status, m.progress || 0);
          }
        }
      });

      // Configurar parámetros para mejor reconocimiento de tablas
      await this.worker.setParameters({
        tessedit_pageseg_mode: Tesseract.PSM.AUTO, // Modo automático
        preserve_interword_spaces: '1',
      });

      this.isInitialized = true;
      console.log('[OCR] Tesseract.js inicializado correctamente');

    } catch (error) {
      console.error('[OCR] Error al inicializar:', error);
      throw new Error('No se pudo inicializar el motor OCR: ' + error.message);
    }
  },

  /**
   * Procesa una imagen y extrae el texto
   * @param {File|Blob|string} image - Imagen a procesar
   * @param {Function} onProgress - Callback para progreso
   * @returns {Promise<string>} Texto extraído
   */
  async processImage(image, onProgress = null) {
    if (!this.isInitialized || !this.worker) {
      await this.initialize(onProgress);
    }

    console.log('[OCR] Procesando imagen...');

    try {
      const result = await this.worker.recognize(image);
      console.log('[OCR] Imagen procesada, confianza:', result.data.confidence);
      return result.data.text;
    } catch (error) {
      console.error('[OCR] Error al procesar imagen:', error);
      throw new Error('Error al procesar la imagen: ' + error.message);
    }
  },

  /**
   * Procesa múltiples imágenes en secuencia
   * @param {Array<File>} images - Array de imágenes
   * @param {Function} onImageComplete - Callback cuando una imagen termina
   * @param {Function} onProgress - Callback para progreso general
   * @returns {Promise<Array>} Array con resultados
   */
  async processMultipleImages(images, onImageComplete = null, onProgress = null) {
    const results = [];
    const totalImages = images.length;

    for (let i = 0; i < totalImages; i++) {
      const image = images[i];

      if (onProgress) {
        onProgress(`Procesando imagen ${i + 1} de ${totalImages}...`, (i / totalImages) * 100);
      }

      try {
        const text = await this.processImage(image);
        const products = TableParser.parseOCRText(text);

        results.push({
          filename: image.name,
          success: true,
          text: text,
          products: products,
          productCount: products.length
        });

        if (onImageComplete) {
          onImageComplete(i + 1, totalImages, image.name, products.length, true);
        }

      } catch (error) {
        results.push({
          filename: image.name,
          success: false,
          error: error.message,
          products: []
        });

        if (onImageComplete) {
          onImageComplete(i + 1, totalImages, image.name, 0, false, error.message);
        }
      }
    }

    if (onProgress) {
      onProgress('Procesamiento completado', 100);
    }

    return results;
  },

  /**
   * Combina los productos de múltiples resultados
   * @param {Array} results - Resultados del procesamiento
   * @returns {Array} Array de productos únicos combinados
   */
  combineResults(results) {
    const allProducts = [];
    const seenCodes = new Set();

    for (const result of results) {
      if (result.success && result.products) {
        for (const product of result.products) {
          // Evitar duplicados por código
          if (!seenCodes.has(product.codigo)) {
            seenCodes.add(product.codigo);
            allProducts.push(product);
          } else {
            // Si ya existe, podemos actualizar o mantener el primero
            console.log(`[OCR] Producto duplicado ignorado: ${product.codigo}`);
          }
        }
      }
    }

    return allProducts;
  },

  /**
   * Obtiene estadísticas del procesamiento
   */
  getStats(results) {
    const stats = {
      totalImages: results.length,
      successfulImages: 0,
      failedImages: 0,
      totalProducts: 0,
      errors: []
    };

    for (const result of results) {
      if (result.success) {
        stats.successfulImages++;
        stats.totalProducts += result.productCount;
      } else {
        stats.failedImages++;
        stats.errors.push({
          filename: result.filename,
          error: result.error
        });
      }
    }

    return stats;
  },

  /**
   * Termina el worker para liberar recursos
   */
  async terminate() {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      console.log('[OCR] Worker terminado');
    }
  }
};

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = OCRProcessor;
}
