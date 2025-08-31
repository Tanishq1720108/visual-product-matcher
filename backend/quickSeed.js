const mongoose = require('mongoose');
const Product = require('./models/Product');
const imageSimilarityService = require('./services/imageSimilarityService');
require('dotenv').config();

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
  },
  {
    name: "Wireless Earbuds",
    category: "Electronics",
    description: "True wireless earbuds with noise cancellation",
    price: 199.99,
    imageUrl: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400",
    brand: "Samsung",
    tags: ["earbuds", "wireless", "audio"],
    rating: 4.4,
    reviewCount: 456
  },
  {
    name: "Running Shorts",
    category: "Clothing",
    description: "Lightweight running shorts with built-in liner",
    price: 34.99,
    imageUrl: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400",
    brand: "Under Armour",
    tags: ["shorts", "running", "athletic"],
    rating: 4.3,
    reviewCount: 234
  },
  {
    name: "Bluetooth Speaker",
    category: "Electronics",
    description: "Portable Bluetooth speaker with 360-degree sound",
    price: 79.99,
    imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
    brand: "JBL",
    tags: ["speaker", "bluetooth", "portable"],
    rating: 4.5,
    reviewCount: 567
  },
  {
    name: "Hoodie",
    category: "Clothing",
    description: "Comfortable cotton hoodie with kangaroo pocket",
    price: 49.99,
    imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400",
    brand: "Champion",
    tags: ["hoodie", "sweatshirt", "casual"],
    rating: 4.2,
    reviewCount: 345
  },
  {
    name: "Smart Watch",
    category: "Electronics",
    description: "Fitness tracking smartwatch with heart rate monitor",
    price: 299.99,
    imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
    brand: "Garmin",
    tags: ["watch", "fitness", "smart"],
    rating: 4.6,
    reviewCount: 789
  }
];

async function quickSeed() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/visual-product-matcher');
    console.log('Connected to MongoDB');

    // Check if products already exist
    const existingCount = await Product.countDocuments();
    if (existingCount > 0) {
      console.log(`Database already has ${existingCount} products. Skipping seed.`);
      return;
    }

    console.log('Generating features for sample products...');

    // Generate features for each product
    const productsWithFeatures = await Promise.all(
      sampleProducts.map(async (product) => {
        // Generate features based on product properties (no image processing needed)
        const features = [];
        
        // Use product properties to generate consistent features
        const nameHash = product.name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
        const priceNormalized = product.price / 3000; // Normalize price
        const ratingNormalized = product.rating / 5;
        
        // Generate deterministic features based on product properties
        for (let i = 0; i < 512; i++) {
          const seed = (nameHash + i * 1000) % 1000;
          features.push((Math.sin(seed) + 1) / 2); // Generate values between 0-1
        }
        
        // Add some variation based on price and rating
        features[0] = priceNormalized;
        features[1] = ratingNormalized;
        features[2] = product.category === 'Electronics' ? 1 : 0;
        features[3] = product.category === 'Clothing' ? 1 : 0;
        features[4] = product.category === 'Sports' ? 1 : 0;
        
        return {
          ...product,
          imageFeatures: features
        };
      })
    );

    const insertedProducts = await Product.insertMany(productsWithFeatures);
    
    console.log(`✅ Successfully seeded database with ${insertedProducts.length} products`);
    console.log('🎉 Your Visual Product Matcher is now ready to use!');
    
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

quickSeed();
