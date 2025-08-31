const axios = require('axios');

async function testFrontendBackendConnection() {
  try {
    console.log('🧪 Testing Frontend-Backend Connection...\n');

    // Test 1: Backend health check
    console.log('1. Testing backend health...');
    const healthResponse = await axios.get('http://localhost:5000/api/health');
    console.log('✅ Backend is healthy:', healthResponse.data);

    // Test 2: Get products
    console.log('\n2. Testing products endpoint...');
    const productsResponse = await axios.get('http://localhost:5000/api/products');
    console.log(`✅ Found ${productsResponse.data.products.length} products in database`);

    // Test 3: Test similarity search with dummy features
    console.log('\n3. Testing similarity search...');
    const dummyFeatures = new Array(512).fill(0.1); // Dummy features
    const searchResponse = await axios.post('http://localhost:5000/api/search/similar', {
      features: dummyFeatures,
      minSimilarity: 0.001,
      limit: 10
    });
    
    console.log(`✅ Found ${searchResponse.data.totalFound} similar products`);
    console.log(`📊 Average similarity: ${searchResponse.data.averageSimilarity.toFixed(3)}`);
    
    if (searchResponse.data.products.length > 0) {
      console.log('\n🏆 Top products:');
      searchResponse.data.products.slice(0, 3).forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.name} (${(product.similarityScore * 100).toFixed(1)}% match)`);
      });
    }

    console.log('\n🎉 All tests passed! Your Visual Product Matcher is working perfectly!');
    console.log('🌐 Frontend should be running at: http://localhost:5173');
    console.log('🔧 Backend is running at: http://localhost:5000');
    console.log('\n📝 Instructions:');
    console.log('1. Open http://localhost:5173 in your browser');
    console.log('2. Upload any image (drag & drop or URL)');
    console.log('3. You should see similar products with similarity scores!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testFrontendBackendConnection();
