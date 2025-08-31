const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');

class SampleImageDownloader {
  constructor() {
    this.unsplashAccessKey = process.env.UNSPLASH_ACCESS_KEY || 'your-unsplash-access-key';
    this.downloadDir = './sample-images';
  }

  async downloadSampleImages(count = 50) {
    try {
      // Create download directory
      await fs.mkdir(this.downloadDir, { recursive: true });
      
      console.log(`Downloading ${count} sample product images...`);
      
      const categories = [
        'electronics', 'clothing', 'shoes', 'laptops', 'phones', 
        'headphones', 'watches', 'cameras', 'books', 'furniture'
      ];
      
      const downloadedImages = [];
      
      for (let i = 0; i < count; i++) {
        const category = categories[i % categories.length];
        const imageUrl = await this.getRandomUnsplashImage(category);
        
        if (imageUrl) {
          const filename = `product_${i + 1}_${category}.jpg`;
          const success = await this.downloadImage(imageUrl, filename);
          
          if (success) {
            downloadedImages.push(filename);
            console.log(`✅ Downloaded: ${filename}`);
          } else {
            console.log(`❌ Failed to download image ${i + 1}`);
          }
        }
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      console.log(`\nDownload complete! Downloaded ${downloadedImages.length} images.`);
      return downloadedImages;
      
    } catch (error) {
      console.error('Error downloading images:', error);
      return [];
    }
  }

  async getRandomUnsplashImage(query) {
    try {
      // Use Unsplash API to get random image
      const response = await axios.get(`https://api.unsplash.com/photos/random`, {
        params: {
          query: query,
          orientation: 'squarish',
          w: 400,
          h: 400
        },
        headers: {
          'Authorization': `Client-ID ${this.unsplashAccessKey}`
        }
      });
      
      return response.data.urls.regular;
    } catch (error) {
      console.error(`Error getting Unsplash image for query "${query}":`, error.message);
      
      // Fallback to placeholder images if Unsplash API fails
      return `https://picsum.photos/400/400?random=${Math.random()}`;
    }
  }

  async downloadImage(imageUrl, filename) {
    try {
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 10000
      });
      
      const filePath = path.join(this.downloadDir, filename);
      await fs.writeFile(filePath, response.data);
      
      return true;
    } catch (error) {
      console.error(`Error downloading ${filename}:`, error.message);
      return false;
    }
  }

  // Alternative: Generate placeholder images using Picsum
  async generatePlaceholderImages(count = 50) {
    try {
      await fs.mkdir(this.downloadDir, { recursive: true });
      
      console.log(`Generating ${count} placeholder images...`);
      
      const downloadedImages = [];
      
      for (let i = 0; i < count; i++) {
        const imageUrl = `https://picsum.photos/400/400?random=${i}`;
        const filename = `product_${i + 1}.jpg`;
        
        const success = await this.downloadImage(imageUrl, filename);
        
        if (success) {
          downloadedImages.push(filename);
          console.log(`✅ Generated: ${filename}`);
        } else {
          console.log(`❌ Failed to generate image ${i + 1}`);
        }
        
        // Small delay
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      console.log(`\nGeneration complete! Created ${downloadedImages.length} placeholder images.`);
      return downloadedImages;
      
    } catch (error) {
      console.error('Error generating placeholder images:', error);
      return [];
    }
  }
}

// Usage
async function main() {
  const downloader = new SampleImageDownloader();
  
  // Option 1: Download from Unsplash (requires API key)
  // await downloader.downloadSampleImages(50);
  
  // Option 2: Generate placeholder images (no API key needed)
  await downloader.generatePlaceholderImages(50);
}

if (require.main === module) {
  main();
}

module.exports = SampleImageDownloader;
