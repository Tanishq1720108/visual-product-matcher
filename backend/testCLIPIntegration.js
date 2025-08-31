const clipService = require('./services/clipService');
const path = require('path');

async function testCLIPIntegration() {
  console.log('🧪 Testing CLIP Integration...\n');

  try {
    // Test with a sample image (use the existing uploaded image)
    const testImagePath = path.join(__dirname, 'uploads', '12dec6f5-710d-4817-99d1-cb6a8e557a91.jpg');
    
    console.log('📁 Test image path:', testImagePath);
    console.log('⏳ Processing image with CLIP...\n');

    // Test the complete processing pipeline
    const result = await clipService.processImage(testImagePath);
    
    if (result.success) {
      console.log('✅ CLIP Processing Successful!');
      console.log('📊 Results:');
      console.log(`   - Classification: ${result.classification}`);
      console.log(`   - Confidence: ${(result.confidence * 100).toFixed(2)}%`);
      console.log(`   - Processing Time: ${(result.processingTime * 1000).toFixed(0)}ms`);
      console.log(`   - Features Length: ${result.features.length}`);
      
      if (result.allCategories && result.allCategories.length > 0) {
        console.log('   - All Categories:');
        result.allCategories.forEach((cat, index) => {
          console.log(`     ${index + 1}. ${cat.category}: ${(cat.confidence * 100).toFixed(2)}%`);
        });
      }
    } else {
      console.log('❌ CLIP Processing Failed:');
      console.log(`   Error: ${result.error}`);
    }

  } catch (error) {
    console.log('❌ Test failed with error:');
    console.log(`   ${error.message}`);
    console.log('\n💡 Troubleshooting tips:');
    console.log('   1. Make sure Python 3.8+ is installed');
    console.log('   2. Run setup_python.bat (Windows) or setup_python.sh (Linux/Mac)');
    console.log('   3. Check that all Python dependencies are installed');
    console.log('   4. Verify the test image exists in the uploads folder');
  }
}

// Run the test
testCLIPIntegration();
