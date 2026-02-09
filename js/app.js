/**
 * Stock Scanner - Aplicación Principal
 * Coordina la interacción del usuario y el flujo de la aplicación
 */

const App = {
  // Estado de la aplicación
  state: {
    files: [],
    products: [],
    isProcessing: false
  },

  // Referencias a elementos del DOM
  elements: {},

  /**
   * Inicializa la aplicación
   */
  init() {
    console.log('[App] Inicializando Stock Scanner...');
    this.cacheElements();
    this.bindEvents();
    this.showToast('Aplicación lista. Sube las imágenes para comenzar.', 'info');
  },

  /**
   * Cachea referencias a elementos del DOM
   */
  cacheElements() {
    this.elements = {
      // Secciones
      uploadSection: document.getElementById('uploadSection'),
      processingSection: document.getElementById('processingSection'),
      previewSection: document.getElementById('previewSection'),
      exportSection: document.getElementById('exportSection'),

      // Upload
      dropzone: document.getElementById('dropzone'),
      fileInput: document.getElementById('fileInput'),
      fileList: document.getElementById('fileList'),

      // Processing
      progressFill: document.getElementById('progressFill'),
      progressText: document.getElementById('progressText'),
      processingLog: document.getElementById('processingLog'),

      // Preview
      tableBody: document.getElementById('tableBody'),
      rowCount: document.getElementById('rowCount'),
      btnAddRow: document.getElementById('btnAddRow'),
      btnClearAll: document.getElementById('btnClearAll'),

      // Export
      csvPreview: document.getElementById('csvPreview'),
      btnDownload: document.getElementById('btnDownload'),
      btnNewSession: document.getElementById('btnNewSession'),

      // Overlays
      loadingOverlay: document.getElementById('loadingOverlay'),
      loadingText: document.getElementById('loadingText'),
      toastContainer: document.getElementById('toastContainer')
    };
  },

  /**
   * Vincula eventos a elementos
   */
  bindEvents() {
    // Dropzone events
    this.elements.dropzone.addEventListener('click', () => this.elements.fileInput.click());
    this.elements.dropzone.addEventListener('dragover', (e) => this.handleDragOver(e));
    this.elements.dropzone.addEventListener('dragleave', (e) => this.handleDragLeave(e));
    this.elements.dropzone.addEventListener('drop', (e) => this.handleDrop(e));
    this.elements.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

    // Action buttons
    this.elements.btnAddRow.addEventListener('click', () => this.addEmptyRow());
    this.elements.btnClearAll.addEventListener('click', () => this.clearAllData());
    this.elements.btnDownload.addEventListener('click', () => this.downloadCSV());
    this.elements.btnNewSession.addEventListener('click', () => this.startNewSession());
  },

  /**
   * Maneja dragover en dropzone
   */
  handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    this.elements.dropzone.classList.add('dragover');
  },

  /**
   * Maneja dragleave en dropzone
   */
  handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    this.elements.dropzone.classList.remove('dragover');
  },

  /**
   * Maneja drop de archivos
   */
  handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    this.elements.dropzone.classList.remove('dragover');

    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    this.addFiles(files);
  },

  /**
   * Maneja selección de archivos mediante input
   */
  handleFileSelect(e) {
    const files = Array.from(e.target.files);
    this.addFiles(files);
    e.target.value = ''; // Reset para permitir seleccionar los mismos archivos de nuevo
  },

  /**
   * Agrega archivos a la lista
   */
  addFiles(files) {
    if (files.length === 0) {
      this.showToast('No se seleccionaron imágenes válidas', 'warning');
      return;
    }

    this.state.files.push(...files);
    this.renderFileList();
    this.showToast(`${files.length} imagen(es) agregada(s)`, 'success');
  },

  /**
   * Renderiza la lista de archivos
   */
  renderFileList() {
    const html = this.state.files.map((file, index) => `
            <div class="file-item" data-index="${index}">
                <span class="file-item-icon">🖼️</span>
                <div class="file-item-info">
                    <div class="file-item-name">${file.name}</div>
                    <div class="file-item-size">${this.formatFileSize(file.size)}</div>
                </div>
                <button class="file-item-remove" onclick="App.removeFile(${index})">✕</button>
            </div>
        `).join('');

    this.elements.fileList.innerHTML = html;

    // Agregar botón de procesar si hay archivos
    if (this.state.files.length > 0) {
      this.elements.fileList.innerHTML += `
                <button class="btn btn-primary btn-process" onclick="App.startProcessing()">
                    🚀 Procesar ${this.state.files.length} imagen(es)
                </button>
            `;
    }
  },

  /**
   * Elimina un archivo de la lista
   */
  removeFile(index) {
    this.state.files.splice(index, 1);
    this.renderFileList();
  },

  /**
   * Formatea el tamaño del archivo
   */
  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  },

  /**
   * Inicia el procesamiento de imágenes
   */
  async startProcessing() {
    if (this.state.files.length === 0) {
      this.showToast('No hay imágenes para procesar', 'warning');
      return;
    }

    if (this.state.isProcessing) {
      return;
    }

    this.state.isProcessing = true;

    // Mostrar sección de procesamiento
    this.elements.processingSection.hidden = false;
    this.elements.processingLog.innerHTML = '';
    this.updateProgress(0, 'Inicializando motor OCR...');

    // Scroll a la sección de procesamiento
    this.elements.processingSection.scrollIntoView({ behavior: 'smooth' });

    try {
      // Inicializar OCR
      this.log('Cargando motor de reconocimiento de texto...', 'info');
      await OCRProcessor.initialize((status, progress) => {
        this.log(`OCR: ${status}`, 'info');
      });
      this.log('Motor OCR listo ✓', 'success');

      // Procesar imágenes
      const results = await OCRProcessor.processMultipleImages(
        this.state.files,
        (current, total, filename, productCount, success, error) => {
          if (success) {
            this.log(`✓ ${filename}: ${productCount} productos encontrados`, 'success');
          } else {
            this.log(`✗ ${filename}: ${error}`, 'error');
          }
          this.updateProgress((current / total) * 100, `Procesando imagen ${current} de ${total}...`);
        }
      );

      // Combinar resultados
      this.state.products = OCRProcessor.combineResults(results);

      // Mostrar estadísticas
      const stats = OCRProcessor.getStats(results);
      this.log(`--- Resumen ---`, 'info');
      this.log(`Imágenes procesadas: ${stats.successfulImages}/${stats.totalImages}`, 'info');
      this.log(`Productos encontrados: ${this.state.products.length}`, 'success');

      if (this.state.products.length > 0) {
        // Mostrar sección de preview
        this.updateProgress(100, '¡Procesamiento completado!');
        this.renderDataTable();
        this.elements.previewSection.hidden = false;
        this.elements.exportSection.hidden = false;
        this.updateCSVPreview();

        setTimeout(() => {
          this.elements.previewSection.scrollIntoView({ behavior: 'smooth' });
        }, 500);

        this.showToast(`Se encontraron ${this.state.products.length} productos`, 'success');
      } else {
        this.showToast('No se pudieron extraer productos de las imágenes', 'warning');
      }

    } catch (error) {
      console.error('[App] Error en procesamiento:', error);
      this.log(`Error: ${error.message}`, 'error');
      this.showToast('Error durante el procesamiento: ' + error.message, 'error');
    } finally {
      this.state.isProcessing = false;
    }
  },

  /**
   * Actualiza la barra de progreso
   */
  updateProgress(percent, text) {
    this.elements.progressFill.style.width = `${percent}%`;
    this.elements.progressText.textContent = text;
  },

  /**
   * Agrega un mensaje al log de procesamiento
   */
  log(message, type = 'info') {
    const p = document.createElement('p');
    p.className = type;
    p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    this.elements.processingLog.appendChild(p);
    this.elements.processingLog.scrollTop = this.elements.processingLog.scrollHeight;
  },

  /**
   * Renderiza la tabla de datos
   */
  renderDataTable() {
    const html = this.state.products.map((product, index) => `
            <tr data-index="${index}">
                <td class="col-codigo">
                    <input type="text" value="${this.escapeHtml(product.codigo)}" 
                           onchange="App.updateProduct(${index}, 'codigo', this.value)">
                </td>
                <td class="col-descripcion">
                    <input type="text" value="${this.escapeHtml(product.descripcion)}" 
                           onchange="App.updateProduct(${index}, 'descripcion', this.value)">
                </td>
                <td class="col-cantidad">
                    <input type="number" value="${product.cantidad}" min="0" step="1"
                           onchange="App.updateProduct(${index}, 'cantidad', this.value)">
                </td>
                <td class="col-precio">
                    <input type="number" value="${product.precio.toFixed(2)}" min="0" step="0.01"
                           onchange="App.updateProduct(${index}, 'precio', this.value)">
                </td>
                <td class="col-importe">
                    <input type="number" value="${product.importe.toFixed(2)}" min="0" step="0.01"
                           onchange="App.updateProduct(${index}, 'importe', this.value)">
                </td>
                <td class="col-acciones">
                    <button class="btn-delete-row" onclick="App.deleteRow(${index})">🗑️</button>
                </td>
            </tr>
        `).join('');

    this.elements.tableBody.innerHTML = html;
    this.updateRowCount();
  },

  /**
   * Actualiza el contador de filas
   */
  updateRowCount() {
    this.elements.rowCount.textContent = `${this.state.products.length} productos`;
  },

  /**
   * Actualiza un producto
   */
  updateProduct(index, field, value) {
    const product = this.state.products[index];
    if (!product) return;

    if (field === 'cantidad' || field === 'precio' || field === 'importe') {
      value = parseFloat(value) || 0;
    }

    product[field] = value;

    // Recalcular precio si cambia cantidad o importe
    if (field === 'cantidad' || field === 'importe') {
      product.precio = TableParser.recalculatePrice(product.cantidad, product.importe);
      this.renderDataTable();
    }

    this.updateCSVPreview();
  },

  /**
   * Elimina una fila
   */
  deleteRow(index) {
    this.state.products.splice(index, 1);
    this.renderDataTable();
    this.updateCSVPreview();
    this.showToast('Producto eliminado', 'info');
  },

  /**
   * Agrega una fila vacía
   */
  addEmptyRow() {
    this.state.products.push({
      codigo: '',
      descripcion: '',
      cantidad: 0,
      precio: 0,
      importe: 0
    });
    this.renderDataTable();
    this.updateCSVPreview();

    // Scroll al final de la tabla
    const lastRow = this.elements.tableBody.lastElementChild;
    if (lastRow) {
      lastRow.scrollIntoView({ behavior: 'smooth' });
      lastRow.querySelector('input').focus();
    }
  },

  /**
   * Limpia todos los datos
   */
  clearAllData() {
    if (this.state.products.length === 0) return;

    if (confirm('¿Estás seguro de eliminar todos los productos?')) {
      this.state.products = [];
      this.renderDataTable();
      this.updateCSVPreview();
      this.showToast('Todos los productos eliminados', 'info');
    }
  },

  /**
   * Actualiza la vista previa del CSV
   */
  updateCSVPreview() {
    if (this.state.products.length === 0) {
      this.elements.csvPreview.textContent = '(Sin datos)';
      return;
    }

    const csv = TableParser.generateCSV(this.state.products);
    // Mostrar solo las primeras 20 líneas
    const lines = csv.split('\n');
    let preview = lines.slice(0, 20).join('\n');
    if (lines.length > 20) {
      preview += `\n... (${lines.length - 20} líneas más)`;
    }
    this.elements.csvPreview.textContent = preview;
  },

  /**
   * Descarga el archivo CSV
   */
  downloadCSV() {
    if (this.state.products.length === 0) {
      this.showToast('No hay datos para exportar', 'warning');
      return;
    }

    const csv = TableParser.generateCSV(this.state.products);
    const filename = `stock_${this.formatDate(new Date())}.csv`;
    TableParser.downloadCSV(csv, filename);

    this.showToast(`Archivo ${filename} descargado`, 'success');
  },

  /**
   * Formatea una fecha para el nombre del archivo
   */
  formatDate(date) {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}-${m}-${y}`;
  },

  /**
   * Inicia una nueva sesión
   */
  startNewSession() {
    if (this.state.products.length > 0 || this.state.files.length > 0) {
      if (!confirm('¿Iniciar nueva sesión? Se perderán los datos actuales.')) {
        return;
      }
    }

    // Reset estado
    this.state.files = [];
    this.state.products = [];

    // Reset UI
    this.elements.fileList.innerHTML = '';
    this.elements.processingSection.hidden = true;
    this.elements.previewSection.hidden = true;
    this.elements.exportSection.hidden = true;
    this.elements.processingLog.innerHTML = '';
    this.updateProgress(0, '');

    // Scroll arriba
    window.scrollTo({ top: 0, behavior: 'smooth' });

    this.showToast('Nueva sesión iniciada', 'info');
  },

  /**
   * Escapa HTML para prevenir XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  /**
   * Muestra un toast de notificación
   */
  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    this.elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => App.init());
