const axios = require('axios');
const fs = require('fs').promises;
const FormData = require('form-data');

async function testRealImage() {
  try {
    console.log('🧪 Testing with a real image...\n');

    const baseUrl = 'http://localhost:5000/api';
    
    // Download a real image from Unsplash
    console.log('1. Downloading a test image...');
    const imageUrl = 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop';
    
    const imageResponse = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 10000
    });
    
    console.log('✅ Image downloaded successfully');
    
    // Save image temporarily
    const tempImagePath = './test-image.jpg';
    await fs.writeFile(tempImagePath, imageResponse.data);
    console.log('✅ Image saved temporarily');
    
    // Test upload
    console.log('\n2. Testing image upload...');
    const formData = new FormData();
    formData.append('image', imageResponse.data, {
      filename: 'test-image.jpg',
      contentType: 'image/jpeg'
    });
    
    const uploadResponse = await axios.post(`${baseUrl}/upload/file`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000
    });
    
    console.log('✅ Image upload successful!');
    console.log('📁 Uploaded image URL:', uploadResponse.data.imageUrl);
    console.log('🔢 Features extracted:', uploadResponse.data.features.length);
    
    // Test similarity search
    console.log('\n3. Testing similarity search...');
    const searchResponse = await axios.post(`${baseUrl}/search/similar`, {
      features: uploadResponse.data.features,
      limit: 5
    });
    
    console.log(`✅ Found ${searchResponse.data.totalFound} similar products`);
    console.log('📊 Average similarity score:', searchResponse.data.averageSimilarity.toFixed(3));
    
    if (searchResponse.data.products.length > 0) {
      console.log('\n🏆 Top similar products:');
      searchResponse.data.products.slice(0, 3).forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.name} (${(product.similarityScore * 100).toFixed(1)}% match)`);
      });
    }
    
    // Clean up
    await fs.unlink(tempImagePath);
    console.log('\n✅ Test image cleaned up');
    
    console.log('\n🎉 Real image test completed successfully!');
    console.log('🚀 Your Visual Product Matcher is working perfectly!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testRealImage();
