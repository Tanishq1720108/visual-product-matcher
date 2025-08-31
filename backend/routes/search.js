const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const hybridMLService = require('../services/hybridMLService');

// Get all products
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, sortBy = 'name' } = req.query;
    
    const query = {};
    if (category) {
      query.category = category;
    }
    
    const sortOptions = {};
    switch (sortBy) {
      case 'price-low':
        sortOptions.price = 1;
        break;
      case 'price-high':
        sortOptions.price = -1;
        break;
      case 'rating':
        sortOptions.rating = -1;
        break;
      case 'newest':
        sortOptions.createdAt = -1;
        break;
      default:
        sortOptions.name = 1;
    }
    
    const products = await Product.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Get product by ID
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// Find similar products based on image features using hybrid ML
router.post('/similar', async (req, res) => {
  try {
    const { features, minSimilarity = 0.001, limit = 20, category } = req.body;
    
    if (!features || !Array.isArray(features)) {
      return res.status(400).json({ error: 'Features array is required' });
    }

    console.log('🔍 Starting hybrid ML similarity search...');
    console.log(`📊 Query features: ${features.length} dimensions`);
    console.log(`🎯 Min similarity: ${minSimilarity}`);
    console.log(`📋 Category filter: ${category || 'all'}`);
    
    // Build query
    const query = {};
    if (category) {
      query.category = category;
    }
    
    // Get all products
    const products = await Product.find(query);
    console.log(`📦 Found ${products.length} products in database`);
    
    if (products.length === 0) {
      console.log('⚠️ No products found in database');
      return res.json({
        products: [],
        totalFound: 0,
        averageSimilarity: 0,
        method: 'hybrid-ml'
      });
    }
    
    // Find similar products using hybrid ML service
    const similarProducts = await hybridMLService.findSimilarProducts(
      features,
      products,
      parseFloat(minSimilarity),
      parseInt(limit)
    );
    
    // Calculate average similarity
    const averageSimilarity = similarProducts.length > 0
      ? similarProducts.reduce((sum, product) => sum + product.similarityScore, 0) / similarProducts.length
      : 0;
    
    console.log(`✅ Search completed: ${similarProducts.length} similar products found`);
    console.log(`📊 Average similarity: ${averageSimilarity.toFixed(3)}`);
    
    res.json({
      products: similarProducts,
      totalFound: similarProducts.length,
      averageSimilarity,
      method: 'hybrid-ml',
      searchParams: {
        minSimilarity,
        limit,
        category,
        featureDimensions: features.length
      }
    });
  } catch (error) {
    console.error('❌ Error in similarity search:', error);
    res.status(500).json({ error: 'Failed to find similar products' });
  }
});

// Hybrid search (text + image) with enhanced ML
router.post('/hybrid', async (req, res) => {
  try {
    const { query, features, minSimilarity = 0.001, limit = 20 } = req.body;
    
    if (!query && !features) {
      return res.status(400).json({ error: 'Query text or image features required' });
    }

    console.log('🔍 Starting hybrid search (text + image)...');
    
    let products = [];
    let searchMethod = 'text-only';
    
    // Text search
    if (query) {
      console.log(`📝 Text query: "${query}"`);
      const textResults = await Product.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { category: { $regex: query, $options: 'i' } },
          { tags: { $in: [new RegExp(query, 'i')] } }
        ]
      });
      products = textResults;
      console.log(`📝 Text search found: ${products.length} products`);
    }
    
    // Image similarity search
    if (features && Array.isArray(features)) {
      console.log(`🖼️ Image features: ${features.length} dimensions`);
      const allProducts = await Product.find();
      const similarProducts = await hybridMLService.findSimilarProducts(
        features,
        allProducts,
        parseFloat(minSimilarity),
        parseInt(limit)
      );
      
      // Merge results if both text and image search
      if (query && features) {
        searchMethod = 'text-image-hybrid';
        const productMap = new Map();
        
        // Add text results with weight 1
        products.forEach(product => {
          productMap.set(product._id.toString(), { 
            ...product.toObject(), 
            weight: 1,
            textScore: 1,
            imageScore: 0
          });
        });
        
        // Add image results with weight based on similarity
        similarProducts.forEach(product => {
          const existing = productMap.get(product._id.toString());
          if (existing) {
            existing.weight += product.similarityScore;
            existing.similarityScore = product.similarityScore;
            existing.imageScore = product.similarityScore;
          } else {
            productMap.set(product._id.toString(), { 
              ...product, 
              weight: product.similarityScore,
              textScore: 0,
              imageScore: product.similarityScore
            });
          }
        });
        
        products = Array.from(productMap.values())
          .sort((a, b) => b.weight - a.weight)
          .slice(0, parseInt(limit));
      } else {
        searchMethod = 'image-only';
        products = similarProducts;
      }
    }
    
    console.log(`✅ Hybrid search completed: ${products.length} products found`);
    
    res.json({
      products,
      totalFound: products.length,
      method: searchMethod,
      searchParams: {
        textQuery: query,
        hasImageFeatures: !!features,
        minSimilarity,
        limit
      }
    });
  } catch (error) {
    console.error('❌ Error in hybrid search:', error);
    res.status(500).json({ error: 'Failed to perform hybrid search' });
  }
});

// Get search suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.length < 2) {
      return res.json({ suggestions: [] });
    }
    
    const suggestions = await Product.aggregate([
      {
        $match: {
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { category: { $regex: query, $options: 'i' } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          categories: { $addToSet: '$category' },
          names: { $addToSet: '$name' }
        }
      }
    ]);
    
    const result = suggestions[0] || { categories: [], names: [] };
    const allSuggestions = [...result.categories, ...result.names]
      .filter(item => item.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 10);
    
    res.json({ suggestions: allSuggestions });
  } catch (error) {
    console.error('Error getting suggestions:', error);
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
});

// Get trending products
router.get('/trending', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const trendingProducts = await Product.find()
      .sort({ rating: -1, reviewCount: -1 })
      .limit(parseInt(limit));
    
    res.json({ products: trendingProducts });
  } catch (error) {
    console.error('Error getting trending products:', error);
    res.status(500).json({ error: 'Failed to get trending products' });
  }
});

// Get search analytics
router.get('/analytics', async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const categories = await Product.distinct('category');
    
    // Calculate average rating safely
    let averageRating = 0;
    try {
      const avgRatingResult = await Product.aggregate([
        { $group: { _id: null, avgRating: { $avg: '$rating' } } }
      ]);
      averageRating = avgRatingResult[0]?.avgRating || 0;
    } catch (error) {
      console.log('Warning: Could not calculate average rating:', error.message);
    }
    
    res.json({
      totalProducts,
      categories: categories.length,
      averageRating: averageRating,
      searchCapabilities: {
        imageSimilarity: true,
        textSearch: true,
        hybridSearch: true,
        mlModel: 'hybrid-ml'
      }
    });
  } catch (error) {
    console.error('Error getting analytics:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

module.exports = router;
