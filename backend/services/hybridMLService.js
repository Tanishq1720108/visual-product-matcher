const axios = require('axios');
const sharp = require('sharp');

class HybridMLService {
  constructor() {
    this.localFeatures = null;
    this.apiFeatures = null;
    this.useAPI = process.env.USE_EXTERNAL_API === 'true';
    this.apiKey = process.env.HUGGING_FACE_API_KEY;
    this.apiUrl = 'https://api-inference.huggingface.co/models/microsoft/resnet-50';
  }

  async extractFeatures(imageBuffer) {
    try {
      console.log('🔍 Starting hybrid feature extraction...');
      
      // Extract local features (always available)
      const localFeatures = await this.extractLocalFeatures(imageBuffer);
      
      // Try to get API features if available
      let apiFeatures = null;
      if (this.useAPI && this.apiKey) {
        try {
          apiFeatures = await this.extractAPIFeatures(imageBuffer);
          console.log('✅ API features extracted successfully');
        } catch (error) {
          console.log('⚠️ API extraction failed, using local features only:', error.message);
        }
      }

      // Combine features
      const combinedFeatures = this.combineFeatures(localFeatures, apiFeatures);
      
      console.log(`✅ Hybrid features extracted: ${combinedFeatures.length} dimensions`);
      return combinedFeatures;
      
    } catch (error) {
      console.error('❌ Error in hybrid feature extraction:', error);
      return this.generateFallbackFeatures();
    }
  }

  async extractLocalFeatures(imageBuffer) {
    try {
      const features = [];
      const fileSize = imageBuffer.length;
      
      // Basic image properties
      features.push(
        Math.min(fileSize / (1024 * 1024), 1), // File size in MB
        fileSize % 2 === 0 ? 1 : 0, // Even/odd file size
        Math.min(imageBuffer[0] / 255, 1), // First byte
        Math.min(imageBuffer[Math.floor(fileSize / 2)] / 255, 1), // Middle byte
        Math.min(imageBuffer[fileSize - 1] / 255, 1) // Last byte
      );

      // Statistical analysis
      const stats = this.analyzeBuffer(imageBuffer);
      features.push(...stats);

      // Color histogram (simplified)
      const histogram = this.generateColorHistogram(imageBuffer);
      features.push(...histogram);

      // Texture features
      const textureFeatures = this.extractTextureFeatures(imageBuffer);
      features.push(...textureFeatures);

      // Pad to 256 features for local
      while (features.length < 256) {
        features.push(Math.random() * 0.1);
      }

      return features.slice(0, 256);
    } catch (error) {
      console.error('Error extracting local features:', error);
      return new Array(256).fill(0.1);
    }
  }

  async extractAPIFeatures(imageBuffer) {
    try {
      if (!this.apiKey) {
        throw new Error('API key not available');
      }

      // Resize image for API (many APIs have size limits)
      const resizedBuffer = await sharp(imageBuffer)
        .resize(224, 224) // Standard size for many models
        .jpeg({ quality: 90 })
        .toBuffer();

      const response = await axios.post(this.apiUrl, resizedBuffer, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'image/jpeg'
        },
        timeout: 10000
      });

      // Extract features from API response
      const apiFeatures = this.processAPIResponse(response.data);
      return apiFeatures;

    } catch (error) {
      console.error('API feature extraction failed:', error.message);
      throw error;
    }
  }

  processAPIResponse(apiData) {
    try {
      // Handle different API response formats
      let features = [];
      
      if (Array.isArray(apiData)) {
        // Classification results - convert to feature vector
        features = apiData.map(item => item.score || 0);
      } else if (apiData.features) {
        // Direct feature vector
        features = apiData.features;
      } else if (apiData.embeddings) {
        // Embedding format
        features = apiData.embeddings;
      } else {
        // Fallback: use any numeric values
        features = Object.values(apiData)
          .filter(val => typeof val === 'number')
          .slice(0, 256);
      }

      // Normalize and pad to 256 features
      const normalizedFeatures = features.map(f => Math.min(Math.max(f, 0), 1));
      while (normalizedFeatures.length < 256) {
        normalizedFeatures.push(0);
      }

      return normalizedFeatures.slice(0, 256);
    } catch (error) {
      console.error('Error processing API response:', error);
      return new Array(256).fill(0);
    }
  }

  combineFeatures(localFeatures, apiFeatures) {
    const combined = [];
    
    // Add local features
    combined.push(...localFeatures);
    
    // Add API features if available, otherwise use zeros
    if (apiFeatures && apiFeatures.length > 0) {
      combined.push(...apiFeatures);
    } else {
      combined.push(...new Array(256).fill(0));
    }

    // Add hybrid features (combinations)
    for (let i = 0; i < Math.min(localFeatures.length, apiFeatures ? apiFeatures.length : 0); i++) {
      const local = localFeatures[i] || 0;
      const api = apiFeatures ? (apiFeatures[i] || 0) : 0;
      combined.push((local + api) / 2); // Average
      combined.push(Math.abs(local - api)); // Difference
    }

    // Pad to 512 features total
    while (combined.length < 512) {
      combined.push(Math.random() * 0.1);
    }

    return combined.slice(0, 512);
  }

  analyzeBuffer(buffer) {
    const features = [];
    const sampleSize = Math.min(1000, buffer.length);
    const step = Math.max(1, Math.floor(buffer.length / sampleSize));
    
    let sum = 0;
    let variance = 0;
    let minVal = 255;
    let maxVal = 0;
    
    for (let i = 0; i < sampleSize; i++) {
      const index = (i * step) % buffer.length;
      const value = buffer[index];
      sum += value;
      minVal = Math.min(minVal, value);
      maxVal = Math.max(maxVal, value);
    }
    
    const mean = sum / sampleSize;
    
    // Calculate variance
    for (let i = 0; i < sampleSize; i++) {
      const index = (i * step) % buffer.length;
      const value = buffer[index];
      variance += Math.pow(value - mean, 2);
    }
    variance /= sampleSize;
    
    features.push(
      mean / 255,
      Math.sqrt(variance) / 255,
      minVal / 255,
      maxVal / 255,
      (maxVal - minVal) / 255,
      buffer.length % 256 / 255
    );
    
    return features;
  }

  generateColorHistogram(buffer) {
    const histogram = new Array(32).fill(0);
    const sampleSize = Math.min(500, buffer.length);
    const step = Math.max(1, Math.floor(buffer.length / sampleSize));
    
    for (let i = 0; i < sampleSize; i++) {
      const index = (i * step) % buffer.length;
      const bin = Math.floor(buffer[index] / 8);
      histogram[bin]++;
    }
    
    // Normalize histogram
    return histogram.map(count => count / sampleSize);
  }

  extractTextureFeatures(buffer) {
    const features = [];
    const sampleSize = Math.min(200, buffer.length);
    const step = Math.max(1, Math.floor(buffer.length / sampleSize));
    
    // Simple texture analysis
    let edgeCount = 0;
    let smoothCount = 0;
    
    for (let i = 1; i < sampleSize; i++) {
      const index = (i * step) % buffer.length;
      const prevIndex = ((i - 1) * step) % buffer.length;
      const diff = Math.abs(buffer[index] - buffer[prevIndex]);
      
      if (diff > 30) {
        edgeCount++;
      } else if (diff < 5) {
        smoothCount++;
      }
    }
    
    features.push(
      edgeCount / sampleSize,
      smoothCount / sampleSize,
      (edgeCount + smoothCount) / sampleSize
    );
    
    return features;
  }

  calculateSimilarity(features1, features2) {
    try {
      if (!features1 || !features2 || features1.length !== features2.length) {
        return 0;
      }

      // Cosine similarity
      let dotProduct = 0;
      let norm1 = 0;
      let norm2 = 0;

      for (let i = 0; i < features1.length; i++) {
        dotProduct += features1[i] * features2[i];
        norm1 += features1[i] * features1[i];
        norm2 += features2[i] * features2[i];
      }

      norm1 = Math.sqrt(norm1);
      norm2 = Math.sqrt(norm2);

      if (norm1 === 0 || norm2 === 0) {
        return 0;
      }

      const similarity = dotProduct / (norm1 * norm2);
      return Math.max(0, Math.min(1, similarity));
    } catch (error) {
      console.error('Error calculating similarity:', error);
      return 0;
    }
  }

  async findSimilarProducts(queryFeatures, products, minSimilarity = 0.001, limit = 20) {
    try {
      console.log(`🔍 Finding similar products among ${products.length} products...`);
      
      const productsWithSimilarity = products.map(product => {
        const similarity = this.calculateSimilarity(queryFeatures, product.imageFeatures);
        return {
          ...product.toObject(),
          similarityScore: similarity
        };
      });

      // Sort by similarity score
      const sortedProducts = productsWithSimilarity
        .sort((a, b) => b.similarityScore - a.similarityScore);

      // Filter by minimum similarity, but ensure we return results
      let filteredProducts = sortedProducts.filter(product => product.similarityScore >= minSimilarity);
      
      if (filteredProducts.length === 0) {
        filteredProducts = sortedProducts.slice(0, Math.min(limit, sortedProducts.length));
      }

      const result = filteredProducts.slice(0, limit);
      console.log(`✅ Found ${result.length} similar products (best match: ${(result[0]?.similarityScore * 100).toFixed(1)}%)`);
      
      return result;
    } catch (error) {
      console.error('Error finding similar products:', error);
      return [];
    }
  }

  generateFallbackFeatures() {
    console.log('⚠️ Using fallback features');
    return new Array(512).fill(0.1);
  }

  async processUploadedImage(imageBuffer) {
    try {
      console.log('🔄 Processing uploaded image with hybrid ML...');
      const features = await this.extractFeatures(imageBuffer);
      
      return {
        success: true,
        features: features,
        message: 'Image processed successfully with hybrid ML',
        method: this.useAPI && this.apiKey ? 'hybrid' : 'local'
      };
    } catch (error) {
      console.error('Error processing uploaded image:', error);
      return {
        success: false,
        error: error.message,
        features: this.generateFallbackFeatures(),
        method: 'fallback'
      };
    }
  }
}

module.exports = new HybridMLService();
