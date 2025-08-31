const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const imageSimilarityService = require('../services/imageSimilarityService');

// Get all products with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, search, minPrice, maxPrice } = req.query;
    
    const query = {};
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalProducts: total,
        hasNext: skip + products.length < total,
        hasPrev: parseInt(page) > 1
      }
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

// Get categories
router.get('/categories/list', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Seed database with sample products
router.post('/seed', async (req, res) => {
  try {
    // Check if products already exist
    const existingCount = await Product.countDocuments();
    if (existingCount > 0) {
      return res.status(400).json({ 
        error: 'Database already seeded',
        existingCount 
      });
    }

    const sampleProducts = [
      {
        name: "iPhone 15 Pro",
        category: "Electronics",
        description: "Latest iPhone with advanced camera system and A17 Pro chip",
        price: 999.99,
        imageUrl: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400",
        brand: "Apple",
        tags: ["smartphone", "camera", "premium"],
        rating: 4.8,
        reviewCount: 1250
      },
      {
        name: "Nike Air Max 270",
        category: "Clothing",
        description: "Comfortable running shoes with Air Max technology",
        price: 129.99,
        imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        brand: "Nike",
        tags: ["shoes", "running", "sports"],
        rating: 4.5,
        reviewCount: 890
      },
      {
        name: "Samsung 4K Smart TV",
        category: "Electronics",
        description: "55-inch 4K Ultra HD Smart TV with HDR",
        price: 699.99,
        imageUrl: "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=400",
        brand: "Samsung",
        tags: ["tv", "4k", "smart"],
        rating: 4.6,
        reviewCount: 567
      },
      {
        name: "Adidas T-Shirt",
        category: "Clothing",
        description: "Comfortable cotton t-shirt with classic design",
        price: 29.99,
        imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
        brand: "Adidas",
        tags: ["tshirt", "cotton", "casual"],
        rating: 4.2,
        reviewCount: 234
      },
      {
        name: "MacBook Pro 16",
        category: "Electronics",
        description: "16-inch MacBook Pro with M3 Pro chip",
        price: 2499.99,
        imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400",
        brand: "Apple",
        tags: ["laptop", "macbook", "pro"],
        rating: 4.9,
        reviewCount: 756
      },
      {
        name: "Levi's Jeans",
        category: "Clothing",
        description: "Classic blue jeans with perfect fit",
        price: 79.99,
        imageUrl: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400",
        brand: "Levi's",
        tags: ["jeans", "denim", "classic"],
        rating: 4.4,
        reviewCount: 445
      },
      {
        name: "Sony WH-1000XM4",
        category: "Electronics",
        description: "Wireless noise-canceling headphones",
        price: 349.99,
        imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
        brand: "Sony",
        tags: ["headphones", "wireless", "noise-canceling"],
        rating: 4.7,
        reviewCount: 1234
      },
      {
        name: "Yoga Mat",
        category: "Sports",
        description: "Premium non-slip yoga mat for home workouts",
        price: 39.99,
        imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400",
        brand: "Manduka",
        tags: ["yoga", "fitness", "mat"],
        rating: 4.3,
        reviewCount: 189
      },
      {
        name: "Coffee Maker",
        category: "Home & Garden",
        description: "Programmable coffee maker with thermal carafe",
        price: 89.99,
        imageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400",
        brand: "Cuisinart",
        tags: ["coffee", "kitchen", "appliance"],
        rating: 4.5,
        reviewCount: 312
      },
      {
        name: "Gaming Mouse",
        category: "Electronics",
        description: "High-precision gaming mouse with RGB lighting",
        price: 59.99,
        imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400",
        brand: "Logitech",
        tags: ["gaming", "mouse", "rgb"],
        rating: 4.6,
        reviewCount: 678
      }
    ];

    // Generate features for each product
    const productsWithFeatures = await Promise.all(
      sampleProducts.map(async (product) => {
        const features = await imageSimilarityService.generateFallbackFeatures(
          Buffer.from('dummy') // Placeholder for feature generation
        );
        return {
          ...product,
          imageFeatures: features
        };
      })
    );

    const insertedProducts = await Product.insertMany(productsWithFeatures);
    
    res.json({
      message: 'Database seeded successfully',
      count: insertedProducts.length,
      products: insertedProducts
    });
  } catch (error) {
    console.error('Error seeding database:', error);
    res.status(500).json({ error: 'Failed to seed database' });
  }
});

// Create new product
router.post('/', async (req, res) => {
  try {
    const productData = req.body;
    
    // Generate features for the product image
    if (productData.imageUrl) {
      const features = await imageSimilarityService.generateFallbackFeatures(
        Buffer.from('dummy')
      );
      productData.imageFeatures = features;
    }
    
    const product = new Product(productData);
    const savedProduct = await product.save();
    
    res.status(201).json(savedProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Update product
router.put('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Delete product
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
