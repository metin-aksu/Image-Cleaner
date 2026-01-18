/**
 * Image Cleaner - AI Image Inpainting Tool
 * Demo Version with blur-based inpainting
 */

class ImageCleaner {
  constructor() {
    this.imageCanvas = document.getElementById('imageCanvas');
    this.maskCanvas = document.getElementById('maskCanvas');
    this.imageCtx = this.imageCanvas.getContext('2d');
    this.maskCtx = this.maskCanvas.getContext('2d');

    this.currentImage = null;
    this.originalImageData = null;
    this.isDrawing = false;
    this.brushSize = 30;
    this.currentTool = 'brush';
    this.zoom = 1;
    this.maskHistory = [];

    this.initElements();
    this.initEventListeners();
  }

  initElements() {
    // Sections
    this.uploadSection = document.getElementById('uploadSection');
    this.editorSection = document.getElementById('editorSection');
    this.resultSection = document.getElementById('resultSection');

    // Upload
    this.uploadArea = document.getElementById('uploadArea');
    this.fileInput = document.getElementById('fileInput');

    // Tools
    this.brushTool = document.getElementById('brushTool');
    this.eraserTool = document.getElementById('eraserTool');
    this.brushSizeSlider = document.getElementById('brushSize');
    this.brushSizeValue = document.getElementById('brushSizeValue');
    this.undoBtn = document.getElementById('undoBtn');
    this.clearMaskBtn = document.getElementById('clearMaskBtn');
    this.newImageBtn = document.getElementById('newImageBtn');
    this.cleanBtn = document.getElementById('cleanBtn');

    // Canvas
    this.canvasWrapper = document.getElementById('canvasWrapper');
    this.brushCursor = document.getElementById('brushCursor');

    // Zoom
    this.zoomIn = document.getElementById('zoomIn');
    this.zoomOut = document.getElementById('zoomOut');
    this.zoomFit = document.getElementById('zoomFit');
    this.zoomLevel = document.getElementById('zoomLevel');

    // Result
    this.beforeImage = document.getElementById('beforeImage');
    this.afterImage = document.getElementById('afterImage');
    this.comparisonSlider = document.getElementById('comparisonSlider');
    this.comparisonHandle = document.getElementById('comparisonHandle');
    this.backToEditBtn = document.getElementById('backToEditBtn');
    this.downloadBtn = document.getElementById('downloadBtn');

    // Overlays
    this.processingOverlay = document.getElementById('processingOverlay');
    this.helpModal = document.getElementById('helpModal');
    this.helpBtn = document.getElementById('helpBtn');
    this.closeHelpModal = document.getElementById('closeHelpModal');

    // Help Modal elements
    this.helpModal = document.getElementById('helpModal');
    this.helpBtn = document.getElementById('helpBtn');
    this.closeHelpModal = document.getElementById('closeHelpModal');
  }

  initEventListeners() {
    // Upload events
    this.uploadArea.addEventListener('click', () => this.fileInput.click());
    this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

    this.uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.uploadArea.classList.add('dragover');
    });

    this.uploadArea.addEventListener('dragleave', () => {
      this.uploadArea.classList.remove('dragover');
    });

    this.uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      this.uploadArea.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        this.loadImage(file);
      }
    });

    // Tool events
    this.brushTool.addEventListener('click', () => this.setTool('brush'));
    this.eraserTool.addEventListener('click', () => this.setTool('eraser'));

    this.brushSizeSlider.addEventListener('input', (e) => {
      this.brushSize = parseInt(e.target.value);
      this.brushSizeValue.textContent = `${this.brushSize}px`;
      this.updateBrushCursor();
    });

    this.undoBtn.addEventListener('click', () => this.undo());
    this.clearMaskBtn.addEventListener('click', () => this.clearMask());
    this.newImageBtn.addEventListener('click', () => this.reset());
    this.cleanBtn.addEventListener('click', () => this.processImage());

    // Canvas container for brush visibility
    this.canvasContainer = document.getElementById('canvasContainer');

    // Canvas drawing events
    this.maskCanvas.addEventListener('mousedown', (e) => this.startDrawing(e));
    this.maskCanvas.addEventListener('mousemove', (e) => {
      this.draw(e);
      this.updateBrushPosition(e);
    });
    this.maskCanvas.addEventListener('mouseup', () => this.stopDrawing());
    this.maskCanvas.addEventListener('mouseleave', () => {
      this.stopDrawing();
    });

    // Touch events for mobile
    this.maskCanvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.startDrawing(e.touches[0]);
    });
    this.maskCanvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.draw(e.touches[0]);
    });
    this.maskCanvas.addEventListener('touchend', () => this.stopDrawing());

    // Brush cursor visibility - show when over canvas container
    this.canvasContainer.addEventListener('mouseenter', () => {
      this.brushCursor.classList.add('visible');
    });
    this.canvasContainer.addEventListener('mouseleave', () => {
      this.brushCursor.classList.remove('visible');
    });

    // Track mouse position globally for brush cursor
    document.addEventListener('mousemove', (e) => {
      this.brushCursor.style.left = `${e.clientX}px`;
      this.brushCursor.style.top = `${e.clientY}px`;
    });

    // Zoom events
    this.zoomIn.addEventListener('click', () => this.setZoom(this.zoom + 0.25));
    this.zoomOut.addEventListener('click', () => this.setZoom(this.zoom - 0.25));
    this.zoomFit.addEventListener('click', () => this.fitToContainer());

    // Result events
    this.backToEditBtn.addEventListener('click', () => this.showEditor());
    this.downloadBtn.addEventListener('click', () => this.downloadResult());

    // Comparison slider
    this.initComparisonSlider();

    // Modal events
    // Help Modal events
    this.helpBtn.addEventListener('click', () => this.helpModal.classList.add('active'));
    this.closeHelpModal.addEventListener('click', () => this.helpModal.classList.remove('active'));
    this.helpModal.addEventListener('click', (e) => {
      if (e.target === this.helpModal) this.helpModal.classList.remove('active');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          this.undo();
        }
      }
      if (e.key === 'b') this.setTool('brush');
      if (e.key === 'e') this.setTool('eraser');
      if (e.key === 'Escape') this.helpModal.classList.remove('active');
    });
  }

  handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) this.loadImage(file);
  }

  loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.currentImage = img;
        this.setupCanvas();
        this.showEditor();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  setupCanvas() {
    const maxWidth = window.innerWidth - 100;
    const maxHeight = window.innerHeight - 200;

    let width = this.currentImage.width;
    let height = this.currentImage.height;

    // Scale down if too large
    if (width > 1920) {
      const ratio = 1920 / width;
      width = 1920;
      height = height * ratio;
    }

    this.imageCanvas.width = width;
    this.imageCanvas.height = height;
    this.maskCanvas.width = width;
    this.maskCanvas.height = height;

    // Draw image
    this.imageCtx.drawImage(this.currentImage, 0, 0, width, height);
    this.originalImageData = this.imageCtx.getImageData(0, 0, width, height);

    // Clear mask
    this.maskCtx.clearRect(0, 0, width, height);
    this.maskHistory = [];

    // Fit image to container so it's fully visible
    // User can zoom to 100% using toolbar controls
    this.fitToContainer();
    this.updateBrushCursor();
  }

  fitToContainer() {
    // Use setTimeout to ensure layout is complete
    setTimeout(() => {
      const container = document.getElementById('canvasContainer');
      const toolbar = document.querySelector('.toolbar');
      const header = document.querySelector('.header');

      // Calculate available height: viewport - header - toolbar - padding
      const headerHeight = header ? header.offsetHeight : 0;
      const toolbarHeight = toolbar ? toolbar.offsetHeight : 0;
      const padding = 48; // 24px on each side

      const availableWidth = window.innerWidth - padding;
      const availableHeight = window.innerHeight - headerHeight - toolbarHeight - padding;

      if (availableWidth <= 0 || availableHeight <= 0 || !this.imageCanvas.width) {
        return;
      }

      const scaleX = availableWidth / this.imageCanvas.width;
      const scaleY = availableHeight / this.imageCanvas.height;
      // Use the smaller scale to ensure image fits both horizontally and vertically
      // Max 1 (100%) to not upscale small images
      const scale = Math.min(scaleX, scaleY, 1);

      this.setZoom(scale);
    }, 50);
  }

  setZoom(value) {
    this.zoom = Math.max(0.1, Math.min(3, value));

    // Calculate displayed dimensions
    const displayWidth = this.imageCanvas.width * this.zoom;
    const displayHeight = this.imageCanvas.height * this.zoom;

    // Apply size via CSS (no transform needed)
    this.imageCanvas.style.width = `${displayWidth}px`;
    this.imageCanvas.style.height = `${displayHeight}px`;
    this.maskCanvas.style.width = `${displayWidth}px`;
    this.maskCanvas.style.height = `${displayHeight}px`;

    // Reset wrapper to auto size
    this.canvasWrapper.style.width = 'auto';
    this.canvasWrapper.style.height = 'auto';
    this.canvasWrapper.style.transform = 'none';

    this.zoomLevel.textContent = `${Math.round(this.zoom * 100)}%`;
    this.updateBrushCursor();
  }

  updateBrushCursor() {
    // Brush size should match the actual drawing size on screen
    const size = this.brushSize * this.zoom;
    this.brushCursor.style.width = `${size}px`;
    this.brushCursor.style.height = `${size}px`;
  }

  updateBrushPosition(e) {
    this.brushCursor.style.left = `${e.clientX}px`;
    this.brushCursor.style.top = `${e.clientY}px`;
  }

  setTool(tool) {
    this.currentTool = tool;
    this.brushTool.classList.toggle('active', tool === 'brush');
    this.eraserTool.classList.toggle('active', tool === 'eraser');
  }

  getCanvasCoordinates(e) {
    // getBoundingClientRect returns the scaled dimensions after CSS transforms
    const rect = this.maskCanvas.getBoundingClientRect();

    // Calculate scale factors from displayed size to actual canvas size
    const scaleX = this.maskCanvas.width / rect.width;
    const scaleY = this.maskCanvas.height / rect.height;

    // Convert screen coordinates to canvas coordinates
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    return { x, y };
  }

  startDrawing(e) {
    this.isDrawing = true;
    this.saveMaskState();
    this.draw(e);
  }

  draw(e) {
    if (!this.isDrawing) return;

    const coords = this.getCanvasCoordinates(e);

    this.maskCtx.globalCompositeOperation = this.currentTool === 'brush' ? 'source-over' : 'destination-out';
    this.maskCtx.fillStyle = 'rgba(255, 100, 100, 0.6)';
    this.maskCtx.beginPath();
    this.maskCtx.arc(coords.x, coords.y, this.brushSize / 2, 0, Math.PI * 2);
    this.maskCtx.fill();
  }

  stopDrawing() {
    this.isDrawing = false;
  }

  saveMaskState() {
    const imageData = this.maskCtx.getImageData(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    this.maskHistory.push(imageData);
    if (this.maskHistory.length > 20) this.maskHistory.shift();
  }

  undo() {
    if (this.maskHistory.length > 0) {
      const imageData = this.maskHistory.pop();
      this.maskCtx.putImageData(imageData, 0, 0);
    }
  }

  clearMask() {
    this.saveMaskState();
    this.maskCtx.clearRect(0, 0, this.maskCanvas.width, this.maskCanvas.height);
  }

  showUpload() {
    this.uploadSection.style.display = 'flex';
    this.editorSection.style.display = 'none';
    this.resultSection.style.display = 'none';
  }

  showEditor() {
    this.uploadSection.style.display = 'none';
    this.editorSection.style.display = 'flex';
    this.resultSection.style.display = 'none';
  }

  showResult() {
    this.uploadSection.style.display = 'none';
    this.editorSection.style.display = 'none';
    this.resultSection.style.display = 'flex';
  }

  reset() {
    this.currentImage = null;
    this.originalImageData = null;
    this.maskHistory = [];
    this.fileInput.value = '';
    this.showUpload();
  }

  async processImage() {
    this.processingOverlay.classList.add('active');

    // Get mask data
    const maskData = this.maskCtx.getImageData(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    const hasMask = this.checkIfMaskExists(maskData);

    if (!hasMask) {
      this.processingOverlay.classList.remove('active');
      alert('Lütfen önce silmek istediğiniz alanları işaretleyin!');
      return;
    }

    try {
      // Prepare data for backend
      const imageCanvas = document.createElement('canvas');
      imageCanvas.width = this.imageCanvas.width;
      imageCanvas.height = this.imageCanvas.height;
      const imageCtx = imageCanvas.getContext('2d');
      imageCtx.putImageData(this.originalImageData, 0, 0);
      const imageBase64 = imageCanvas.toDataURL('image/png').split(',')[1];

      // Prepare mask
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = this.maskCanvas.width;
      maskCanvas.height = this.maskCanvas.height;
      const maskCtx = maskCanvas.getContext('2d');

      // Create binary mask: white for masked areas, black for keep
      const binaryMask = maskCtx.createImageData(maskData.width, maskData.height);
      for (let i = 0; i < maskData.data.length; i += 4) {
        const isMasked = maskData.data[i + 3] > 50;
        binaryMask.data[i] = isMasked ? 255 : 0;
        binaryMask.data[i + 1] = isMasked ? 255 : 0;
        binaryMask.data[i + 2] = isMasked ? 255 : 0;
        binaryMask.data[i + 3] = 255;
      }
      maskCtx.putImageData(binaryMask, 0, 0);
      const maskBase64 = maskCanvas.toDataURL('image/png').split(',')[1];

      // Call our PHP backend
      const response = await fetch('image.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageBase64, mask: maskBase64 })
      });

      if (!response.ok) {
        // Try to parse error message if possible
        let errorMessage = 'Sunucu hatası';
        try {
          const err = await response.json();
          errorMessage = err.error || errorMessage;
        } catch (e) { }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (!data.resultImage) {
        throw new Error('API görüntü verisi döndürmedi.');
      }

      const resultUrl = `data:image/png;base64,${data.resultImage}`;

      this.displayResult(resultUrl);
      this.showResult();

    } catch (error) {
      console.error('Error:', error);
      alert('Hata oluştu: ' + error.message);
    } finally {
      this.processingOverlay.classList.remove('active');
    }
  }

  async processWithGemini(maskData) {
    // Get the original image as base64
    const imageCanvas = document.createElement('canvas');
    imageCanvas.width = this.imageCanvas.width;
    imageCanvas.height = this.imageCanvas.height;
    const imageCtx = imageCanvas.getContext('2d');
    imageCtx.putImageData(this.originalImageData, 0, 0);
    const imageBase64 = imageCanvas.toDataURL('image/png').split(',')[1];

    // Get the mask as base64 (white areas = inpaint)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = this.maskCanvas.width;
    maskCanvas.height = this.maskCanvas.height;
    const maskCtx = maskCanvas.getContext('2d');

    // Create binary mask: white for masked areas, black for keep
    const binaryMask = maskCtx.createImageData(maskData.width, maskData.height);
    for (let i = 0; i < maskData.data.length; i += 4) {
      const isMasked = maskData.data[i + 3] > 50;
      binaryMask.data[i] = isMasked ? 255 : 0;     // R
      binaryMask.data[i + 1] = isMasked ? 255 : 0; // G
      binaryMask.data[i + 2] = isMasked ? 255 : 0; // B
      binaryMask.data[i + 3] = 255;                // A
    }
    maskCtx.putImageData(binaryMask, 0, 0);
    const maskBase64 = maskCanvas.toDataURL('image/png').split(',')[1];

    // Call Gemini API with image editing capabilities
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${this.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              text: "Remove the objects in the white masked areas of this image. Fill in those areas naturally with the surrounding background. The second image shows the mask where white areas should be removed and filled. Return only the edited image."
            },
            {
              inlineData: {
                mimeType: "image/png",
                data: imageBase64
              }
            },
            {
              inlineData: {
                mimeType: "image/png",
                data: maskBase64
              }
            }
          ]
        }],
        generationConfig: {
          responseModalities: ["image", "text"],
          responseMimeType: "image/png"
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'API isteği başarısız oldu');
    }

    const data = await response.json();

    // Check if we got an image response
    if (data.candidates && data.candidates[0]?.content?.parts) {
      for (const part of data.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
          // Load the result image
          return await this.loadImageFromBase64(part.inlineData.data);
        }
      }
    }

    throw new Error('API yanıtında görsel bulunamadı');
  }

  loadImageFromBase64(base64Data) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = this.imageCanvas.width;
        canvas.height = this.imageCanvas.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
      };
      img.onerror = () => reject(new Error('Görsel yüklenemedi'));
      img.src = `data:image/png;base64,${base64Data}`;
    });
  }

  checkIfMaskExists(maskData) {
    for (let i = 3; i < maskData.data.length; i += 4) {
      if (maskData.data[i] > 0) return true;
    }
    return false;
  }

  applyDemoInpainting(maskData) {
    const width = this.imageCanvas.width;
    const height = this.imageCanvas.height;

    // Create working canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d');

    // Draw original image
    tempCtx.putImageData(this.originalImageData, 0, 0);
    const imageData = tempCtx.getImageData(0, 0, width, height);

    // Apply blur to masked areas
    const blurRadius = 15;
    const resultData = new ImageData(new Uint8ClampedArray(imageData.data), width, height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const maskAlpha = maskData.data[idx + 3];

        if (maskAlpha > 50) {
          // Sample from surrounding non-masked pixels
          const sample = this.sampleSurroundingPixels(imageData, maskData, x, y, width, height, blurRadius);
          resultData.data[idx] = sample.r;
          resultData.data[idx + 1] = sample.g;
          resultData.data[idx + 2] = sample.b;
          resultData.data[idx + 3] = 255;
        }
      }
    }

    // Apply additional blur pass for smoother result
    const finalData = this.applyGaussianBlur(resultData, maskData, 5);

    // Create result canvas
    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = width;
    resultCanvas.height = height;
    const resultCtx = resultCanvas.getContext('2d');
    resultCtx.putImageData(finalData, 0, 0);

    return resultCanvas.toDataURL('image/png');
  }

  sampleSurroundingPixels(imageData, maskData, cx, cy, width, height, radius) {
    let totalR = 0, totalG = 0, totalB = 0, count = 0;

    // Expanding ring search
    for (let r = 1; r <= radius * 3; r++) {
      for (let angle = 0; angle < 360; angle += 15) {
        const x = Math.round(cx + r * Math.cos(angle * Math.PI / 180));
        const y = Math.round(cy + r * Math.sin(angle * Math.PI / 180));

        if (x >= 0 && x < width && y >= 0 && y < height) {
          const idx = (y * width + x) * 4;
          const maskAlpha = maskData.data[idx + 3];

          if (maskAlpha < 50) {
            const weight = 1 / r;
            totalR += imageData.data[idx] * weight;
            totalG += imageData.data[idx + 1] * weight;
            totalB += imageData.data[idx + 2] * weight;
            count += weight;
          }
        }
      }
      if (count > 5) break;
    }

    if (count === 0) {
      const idx = (cy * width + cx) * 4;
      return { r: imageData.data[idx], g: imageData.data[idx + 1], b: imageData.data[idx + 2] };
    }

    return {
      r: Math.round(totalR / count),
      g: Math.round(totalG / count),
      b: Math.round(totalB / count)
    };
  }

  applyGaussianBlur(imageData, maskData, radius) {
    const width = imageData.width;
    const height = imageData.height;
    const result = new ImageData(new Uint8ClampedArray(imageData.data), width, height);

    const kernel = this.createGaussianKernel(radius);
    const kernelSize = kernel.length;
    const half = Math.floor(kernelSize / 2);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const maskAlpha = maskData.data[idx + 3];

        if (maskAlpha > 50) {
          let r = 0, g = 0, b = 0, weightSum = 0;

          for (let ky = 0; ky < kernelSize; ky++) {
            for (let kx = 0; kx < kernelSize; kx++) {
              const px = Math.min(width - 1, Math.max(0, x + kx - half));
              const py = Math.min(height - 1, Math.max(0, y + ky - half));
              const pIdx = (py * width + px) * 4;
              const weight = kernel[ky][kx];

              r += imageData.data[pIdx] * weight;
              g += imageData.data[pIdx + 1] * weight;
              b += imageData.data[pIdx + 2] * weight;
              weightSum += weight;
            }
          }

          result.data[idx] = r / weightSum;
          result.data[idx + 1] = g / weightSum;
          result.data[idx + 2] = b / weightSum;
        }
      }
    }

    return result;
  }

  createGaussianKernel(radius) {
    const size = radius * 2 + 1;
    const kernel = [];
    const sigma = radius / 3;

    for (let y = 0; y < size; y++) {
      kernel[y] = [];
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        const dy = y - radius;
        kernel[y][x] = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
      }
    }

    return kernel;
  }

  displayResult(resultDataUrl) {
    // Create before image
    const beforeCanvas = document.createElement('canvas');
    beforeCanvas.width = this.imageCanvas.width;
    beforeCanvas.height = this.imageCanvas.height;
    const beforeCtx = beforeCanvas.getContext('2d');
    beforeCtx.putImageData(this.originalImageData, 0, 0);

    // Set before image
    this.beforeImage.innerHTML = `<img src="${beforeCanvas.toDataURL()}"><span class="comparison-label">Önce</span>`;

    // Set after image
    this.afterImage.innerHTML = `<img src="${resultDataUrl}"><span class="comparison-label">Sonra</span>`;

    // Store result for download
    this.resultDataUrl = resultDataUrl;

    // Reset slider
    this.setComparisonPosition(50);
  }

  initComparisonSlider() {
    let isDragging = false;

    const startDrag = (e) => {
      isDragging = true;
      this.updateComparison(e);
    };

    const doDrag = (e) => {
      if (!isDragging) return;
      this.updateComparison(e);
    };

    const endDrag = () => {
      isDragging = false;
    };

    this.comparisonSlider.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', doDrag);
    document.addEventListener('mouseup', endDrag);

    this.comparisonSlider.addEventListener('touchstart', (e) => startDrag(e.touches[0]));
    document.addEventListener('touchmove', (e) => doDrag(e.touches[0]));
    document.addEventListener('touchend', endDrag);
  }

  updateComparison(e) {
    const rect = this.comparisonSlider.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    this.setComparisonPosition(percent);
  }

  setComparisonPosition(percent) {
    this.afterImage.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    this.comparisonHandle.style.left = `${percent}%`;
  }

  downloadResult() {
    if (!this.resultDataUrl) return;

    const link = document.createElement('a');
    link.download = 'cleaned-image.png';
    link.href = this.resultDataUrl;
    link.click();
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  new ImageCleaner();
});
