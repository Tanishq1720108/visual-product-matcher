const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class CLIPService {
  constructor() {
    this.pythonPath = 'python'; // or 'python3' depending on your system
    this.clipScriptPath = path.join(__dirname, '../clip_image_search');
    this.scriptsPath = path.join(__dirname, '../scripts');
  }

  async extractCLIPFeatures(imagePath) {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(this.clipScriptPath, 'extract_features.py');
      
      const process = spawn(this.pythonPath, [pythonScript, imagePath]);
      
      let output = '';
      let errorOutput = '';
      
      process.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      process.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            resolve(result);
          } catch (error) {
            reject(new Error(`Failed to parse Python output: ${error.message}`));
          }
        } else {
          reject(new Error(`Python script failed with code ${code}: ${errorOutput}`));
        }
      });
      
      process.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });
    });
  }

  async searchSimilarImages(queryFeatures, limit = 10) {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(this.clipScriptPath, 'search_similar.py');
      
      const process = spawn(this.pythonPath, [
        pythonScript, 
        '--features', JSON.stringify(queryFeatures),
        '--limit', limit.toString()
      ]);
      
      let output = '';
      let errorOutput = '';
      
      process.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      process.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            resolve(result);
          } catch (error) {
            reject(new Error(`Failed to parse search results: ${error.message}`));
          }
        } else {
          reject(new Error(`Search script failed with code ${code}: ${errorOutput}`));
        }
      });
      
      process.on('error', (error) => {
        reject(new Error(`Failed to start search process: ${error.message}`));
      });
    });
  }

  async classifyImage(imagePath) {
    return new Promise((resolve, reject) => {
      const pythonScript = path.join(this.clipScriptPath, 'classify_image.py');
      
      const process = spawn(this.pythonPath, [pythonScript, imagePath]);
      
      let output = '';
      let errorOutput = '';
      
      process.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      process.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            resolve(result);
          } catch (error) {
            reject(new Error(`Failed to parse classification results: ${error.message}`));
          }
        } else {
          reject(new Error(`Classification script failed with code ${code}: ${errorOutput}`));
        }
      });
      
      process.on('error', (error) => {
        reject(new Error(`Failed to start classification process: ${error.message}`));
      });
    });
  }

  async processImage(imagePath) {
    try {
      console.log('Starting CLIP image processing...');
      
      // Extract CLIP features
      const features = await this.extractCLIPFeatures(imagePath);
      console.log('CLIP features extracted successfully');
      
      // Classify the image
      const classification = await this.classifyImage(imagePath);
      console.log('Image classification completed');
      
      return {
        success: true,
        features: features.features,
        classification: classification.classification,
        confidence: classification.confidence,
        processingTime: features.processingTime + classification.processingTime
      };
    } catch (error) {
      console.error('CLIP processing error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new CLIPService();
