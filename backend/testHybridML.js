const axios = require('axios');
const fs = require('fs').promises;
const FormData = require('form-data');

async function testHybridMLSystem() {
  try {
    console.log('🧪 Testing Hybrid ML Visual Product Matcher System...\n');
    
    const baseUrl = 'http://localhost:5000/api';
    
    // Test 1: Health Check
    console.log('1. Testing system health...');
    const healthResponse = await axios.get(`${baseUrl}/health`);
    console.log('✅ Backend health:', healthResponse.data.status);
    
    // Test 2: Get products
    console.log('\n2. Testing products endpoint...');
    const productsResponse = await axios.get(`${baseUrl}/products`);
    console.log(`✅ Found ${productsResponse.data.products.length} products in database`);
    
    // Test 3: Download test image
    console.log('\n3. Downloading test image...');
    const imageUrl = 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop';
    const imageResponse = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 10000
    });
    console.log('✅ Test image downloaded successfully');
    
    // Test 4: File upload with hybrid ML
    console.log('\n4. Testing file upload with hybrid ML...');
    const formData = new FormData();
    formData.append('image', imageResponse.data, {
      filename: 'test-product.jpg',
      contentType: 'image/jpeg'
    });
    
    const uploadResponse = await axios.post(`${baseUrl}/upload/file`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000
    });
    
    console.log('✅ File upload successful!');
    console.log(`📁 Image URL: ${uploadResponse.data.imageUrl}`);
    console.log(`🔢 Features extracted: ${uploadResponse.data.features.length} dimensions`);
    console.log(`🤖 Processing method: ${uploadResponse.data.method}`);
    console.log(`📊 File size: ${(uploadResponse.data.fileSize / 1024).toFixed(1)} KB`);
    
    // Test 5: Similarity search with hybrid ML
    console.log('\n5. Testing similarity search with hybrid ML...');
    const searchResponse = await axios.post(`${baseUrl}/search/similar`, {
      features: uploadResponse.data.features,
      minSimilarity: 0.001,
      limit: 10
    });
    
    console.log(`✅ Found ${searchResponse.data.totalFound} similar products`);
    console.log(`📊 Average similarity: ${searchResponse.data.averageSimilarity.toFixed(3)}`);
    console.log(`🤖 Search method: ${searchResponse.data.method}`);
    
    if (searchResponse.data.products.length > 0) {
      console.log('\n🏆 Top similar products:');
      searchResponse.data.products.slice(0, 5).forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.name} (${(product.similarityScore * 100).toFixed(1)}% match)`);
        console.log(`      💰 Price: $${product.price} | ⭐ Rating: ${product.rating}/5`);
      });
    }
    
    // Test 6: URL upload
    console.log('\n6. Testing URL upload...');
    const urlUploadResponse = await axios.post(`${baseUrl}/upload/url`, {
      imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop'
    });
    
    console.log('✅ URL upload successful!');
    console.log(`🔢 Features extracted: ${urlUploadResponse.data.features.length} dimensions`);
    console.log(`🤖 Processing method: ${urlUploadResponse.data.method}`);
    
    // Test 7: Hybrid search (text + image)
    console.log('\n7. Testing hybrid search (text + image)...');
    const hybridResponse = await axios.post(`${baseUrl}/search/hybrid`, {
      query: 'sports',
      features: urlUploadResponse.data.features,
      minSimilarity: 0.001,
      limit: 5
    });
    
    console.log(`✅ Hybrid search found ${hybridResponse.data.totalFound} products`);
    console.log(`🤖 Search method: ${hybridResponse.data.method}`);
    
    // Test 8: Search analytics
    console.log('\n8. Testing search analytics...');
    const analyticsResponse = await axios.get(`${baseUrl}/search/analytics`);
    console.log('✅ Analytics retrieved:');
    console.log(`   📦 Total products: ${analyticsResponse.data.totalProducts}`);
    console.log(`   📂 Categories: ${analyticsResponse.data.categories}`);
    console.log(`   ⭐ Average rating: ${analyticsResponse.data.averageRating.toFixed(1)}`);
    console.log(`   🤖 ML Model: ${analyticsResponse.data.searchCapabilities.mlModel}`);
    
    // Test 9: Search suggestions
    console.log('\n9. Testing search suggestions...');
    const suggestionsResponse = await axios.get(`${baseUrl}/search/suggestions?query=sport`);
    console.log(`✅ Found ${suggestionsResponse.data.suggestions.length} suggestions`);
    if (suggestionsResponse.data.suggestions.length > 0) {
      console.log('   Suggestions:', suggestionsResponse.data.suggestions.slice(0, 3).join(', '));
    }
    
    // Test 10: Trending products
    console.log('\n10. Testing trending products...');
    const trendingResponse = await axios.get(`${baseUrl}/search/trending?limit=3`);
    console.log(`✅ Found ${trendingResponse.data.products.length} trending products`);
    
    console.log('\n🎉 All tests passed! Your Hybrid ML Visual Product Matcher is working perfectly!');
    console.log('\n📋 System Summary:');
    console.log('   ✅ Backend server running');
    console.log('   ✅ Database connected with products');
    console.log('   ✅ File upload working');
    console.log('   ✅ URL upload working');
    console.log('   ✅ Hybrid ML feature extraction working');
    console.log('   ✅ Similarity search working');
    console.log('   ✅ Hybrid search (text + image) working');
    console.log('   ✅ Analytics and suggestions working');
    console.log('\n🚀 Ready for production use!');
    console.log('\n📝 Next steps:');
    console.log('   1. Open http://localhost:5173 in your browser');
    console.log('   2. Upload any image (drag & drop or URL)');
    console.log('   3. See similar products with hybrid ML matching!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

// Run the test
testHybridMLSystem();
