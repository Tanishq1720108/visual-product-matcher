const fs = require('fs').promises;
const path = require('path');
const imageSimilarityService = require('./services/imageSimilarityService');
const Product = require('./models/Product');
const mongoose = require('mongoose');
require('dotenv').config();

class BatchImageProcessor {
  constructor() {
    this.processedCount = 0;
    this.failedCount = 0;
    this.results = [];
  }

  async processImageDirectory(directoryPath, batchSize = 10) {
    try {
      console.log(`Starting batch processing of images from: ${directoryPath}`);
      
      // Get all image files from directory
      const files = await this.getImageFiles(directoryPath);
      console.log(`Found ${files.length} image files`);

      // Process in batches to avoid overwhelming the API
      for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(files.length / batchSize)}`);
        
        await this.processBatch(batch);
        
        // Add delay between batches to respect rate limits
        if (i + batchSize < files.length) {
          console.log('Waiting 2 seconds before next batch...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      console.log(`\nProcessing complete!`);
      console.log(`✅ Successfully processed: ${this.processedCount}`);
      console.log(`❌ Failed: ${this.failedCount}`);
      
      return this.results;
    } catch (error) {
      console.error('Error in batch processing:', error);
      throw error;
    }
  }

  async getImageFiles(directoryPath) {
    try {
      const files = await fs.readdir(directoryPath);
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
      
      const imageFiles = files.filter(file => {
        const ext = path.extname(file).toLowerCase();
        return imageExtensions.includes(ext);
      });

      return imageFiles.map(file => path.join(directoryPath, file));
    } catch (error) {
      console.error('Error reading directory:', error);
      return [];
    }
  }

  async processBatch(imagePaths) {
    const promises = imagePaths.map(async (imagePath, index) => {
      try {
        console.log(`Processing: ${path.basename(imagePath)}`);
        
        // Read image file
        const imageBuffer = await fs.readFile(imagePath);
        
        // Extract features using Hugging Face API
        const result = await imageSimilarityService.processUploadedImage(imageBuffer);
        
        if (result.success) {
          this.processedCount++;
          this.results.push({
            file: path.basename(imagePath),
            path: imagePath,
            features: result.features,
            success: true
          });
          console.log(`✅ Success: ${path.basename(imagePath)}`);
        } else {
          this.failedCount++;
          this.results.push({
            file: path.basename(imagePath),
            path: imagePath,
            error: result.error,
            success: false
          });
          console.log(`❌ Failed: ${path.basename(imagePath)} - ${result.error}`);
        }
      } catch (error) {
        this.failedCount++;
        this.results.push({
          file: path.basename(imagePath),
          path: imagePath,
          error: error.message,
          success: false
        });
        console.log(`❌ Error: ${path.basename(imagePath)} - ${error.message}`);
      }
    });

    await Promise.all(promises);
  }

  async saveResultsToDatabase(results, category = 'Other') {
    try {
      console.log('Saving results to database...');
      
      // Connect to MongoDB
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/visual-product-matcher');
      
      const products = results
        .filter(result => result.success)
        .map((result, index) => ({
          name: `Product ${index + 1} - ${path.basename(result.file, path.extname(result.file))}`,
          category: category,
          description: `Auto-generated product from image: ${result.file}`,
          price: Math.floor(Math.random() * 1000) + 10, // Random price between $10-$1000
          imageUrl: `https://example.com/images/${result.file}`, // You'll need to upload images to a CDN
          imageFeatures: result.features,
          brand: 'Auto-Generated',
          tags: ['batch-processed', 'ai-generated'],
          rating: (Math.random() * 2) + 3, // Random rating between 3-5
          reviewCount: Math.floor(Math.random() * 100)
        }));

      if (products.length > 0) {
        await Product.insertMany(products);
        console.log(`✅ Saved ${products.length} products to database`);
      } else {
        console.log('No successful results to save');
      }
      
    } catch (error) {
      console.error('Error saving to database:', error);
    } finally {
      await mongoose.disconnect();
    }
  }

  generateReport() {
    console.log('\n📊 Processing Report:');
    console.log('====================');
    console.log(`Total files: ${this.results.length}`);
    console.log(`Successful: ${this.processedCount}`);
    console.log(`Failed: ${this.failedCount}`);
    console.log(`Success rate: ${((this.processedCount / this.results.length) * 100).toFixed(1)}%`);
    
    if (this.failedCount > 0) {
      console.log('\n❌ Failed files:');
      this.results
        .filter(r => !r.success)
        .forEach(r => console.log(`  - ${r.file}: ${r.error}`));
    }
  }
}

// Usage example
async function main() {
  const processor = new BatchImageProcessor();
  
  // Replace with your image directory path
  const imageDirectory = './sample-images'; // Create this directory and put your 50 images here
  
  try {
    // Process images
    const results = await processor.processImageDirectory(imageDirectory, 5); // Process 5 at a time
    
    // Generate report
    processor.generateReport();
    
    // Save to database (optional)
    // await processor.saveResultsToDatabase(results, 'Electronics');
    
  } catch (error) {
    console.error('Main error:', error);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = BatchImageProcessor;
