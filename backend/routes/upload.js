const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');
const sharp = require('sharp');
const hybridMLService = require('../services/hybridMLService');
const clipService = require('../services/clipService');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'));
    }
  },
});

// Ensure uploads directory exists
const ensureUploadsDir = async () => {
  const uploadsDir = path.join(__dirname, '../uploads');
  try {
    await fs.access(uploadsDir);
  } catch {
    await fs.mkdir(uploadsDir, { recursive: true });
  }
};

// File upload endpoint
router.post('/file', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    console.log('📁 Processing file upload...');
    console.log(`📊 File size: ${(req.file.size / 1024 / 1024).toFixed(2)} MB`);
    console.log(`📋 File type: ${req.file.mimetype}`);

    // Ensure uploads directory exists
    await ensureUploadsDir();

    // Generate unique filename
    const fileExtension = path.extname(req.file.originalname);
    const filename = `${uuidv4()}${fileExtension}`;
    const filepath = path.join(__dirname, '../uploads', filename);

    // Process image with Sharp (resize and optimize)
    const processedBuffer = await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Save processed image
    await fs.writeFile(filepath, processedBuffer);
    console.log(`✅ Image saved: ${filename}`);

    // Extract features using hybrid ML service
    console.log('🔍 Extracting features with hybrid ML...');
    const featureResult = await hybridMLService.processUploadedImage(req.file.buffer);
    
    if (!featureResult.success) {
      console.error('❌ Feature extraction failed:', featureResult.error);
      return res.status(500).json({ 
        error: 'Failed to process image features',
        details: featureResult.error 
      });
    }

    // Process with CLIP for classification and enhanced features
    console.log('🤖 Processing with CLIP for classification...');
    let clipResult = null;
    try {
      clipResult = await clipService.processImage(filepath);
      console.log('✅ CLIP processing completed');
    } catch (clipError) {
      console.warn('⚠️ CLIP processing failed, continuing with hybrid ML only:', clipError.message);
    }

    // Generate full URL for the uploaded image
    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${filename}`;

    console.log(`✅ File upload completed successfully!`);
    console.log(`🔢 Features extracted: ${featureResult.features.length} dimensions`);
    console.log(`🤖 Processing method: ${featureResult.method}`);
    console.log(`📁 Image URL: ${imageUrl}`);

    // Prepare response with both hybrid ML and CLIP results
    const response = {
      success: true,
      message: 'Image uploaded and processed successfully',
      imageUrl: imageUrl,
      filename: filename,
      features: featureResult.features,
      method: featureResult.method,
      fileSize: processedBuffer.length,
      originalSize: req.file.size
    };

    // Add CLIP results if available
    if (clipResult && clipResult.success) {
      response.clipClassification = clipResult.classification;
      response.clipConfidence = clipResult.confidence;
      response.clipFeatures = clipResult.features;
      response.processingTime = clipResult.processingTime;
      response.allCategories = clipResult.allCategories || [];
    }

    res.json(response);

  } catch (error) {
    console.error('❌ File upload error:', error);
    res.status(500).json({ 
      error: 'Failed to upload image',
      details: error.message 
    });
  }
});

// URL upload endpoint
router.post('/url', async (req, res) => {
  try {
    const { imageUrl } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    console.log('🌐 Processing URL upload...');
    console.log(`🔗 URL: ${imageUrl}`);

    // Validate URL
    try {
      new URL(imageUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Download image
    console.log('⬇️ Downloading image...');
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent': 'Visual-Product-Matcher/1.0'
      }
    });

    const imageBuffer = Buffer.from(response.data);
    console.log(`📊 Downloaded size: ${(imageBuffer.length / 1024 / 1024).toFixed(2)} MB`);

    // Ensure uploads directory exists
    await ensureUploadsDir();

    // Generate unique filename
    const fileExtension = path.extname(new URL(imageUrl).pathname) || '.jpg';
    const filename = `${uuidv4()}${fileExtension}`;
    const filepath = path.join(__dirname, '../uploads', filename);

    // Process image with Sharp
    const processedBuffer = await sharp(imageBuffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Save processed image
    await fs.writeFile(filepath, processedBuffer);
    console.log(`✅ Image saved: ${filename}`);

    // Extract features using hybrid ML service
    console.log('🔍 Extracting features with hybrid ML...');
    const featureResult = await hybridMLService.processUploadedImage(imageBuffer);
    
    if (!featureResult.success) {
      console.error('❌ Feature extraction failed:', featureResult.error);
      return res.status(500).json({ 
        error: 'Failed to process image features',
        details: featureResult.error 
      });
    }

    // Generate full URL for the uploaded image
    const savedImageUrl = `${req.protocol}://${req.get('host')}/uploads/${filename}`;

    console.log(`✅ URL upload completed successfully!`);
    console.log(`🔢 Features extracted: ${featureResult.features.length} dimensions`);
    console.log(`🤖 Processing method: ${featureResult.method}`);
    console.log(`📁 Image URL: ${savedImageUrl}`);

    res.json({
      success: true,
      message: 'Image downloaded and processed successfully',
      imageUrl: savedImageUrl,
      filename: filename,
      features: featureResult.features,
      method: featureResult.method,
      originalUrl: imageUrl,
      fileSize: processedBuffer.length,
      originalSize: imageBuffer.length
    });

  } catch (error) {
    console.error('❌ URL upload error:', error);
    
    if (error.code === 'ENOTFOUND') {
      res.status(400).json({ error: 'Could not reach the image URL' });
    } else if (error.response && error.response.status === 404) {
      res.status(400).json({ error: 'Image not found at the provided URL' });
    } else {
      res.status(500).json({ 
        error: 'Failed to download and process image',
        details: error.message 
      });
    }
  }
});

// Get image endpoint (serve uploaded images)
router.get('/uploads/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(__dirname, '../uploads', filename);

    // Check if file exists
    try {
      await fs.access(filepath);
    } catch {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Get file stats
    const stats = await fs.stat(filepath);
    
    // Set appropriate headers
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'image/jpeg';
    
    switch (ext) {
      case '.png':
        contentType = 'image/png';
        break;
      case '.gif':
        contentType = 'image/gif';
        break;
      case '.webp':
        contentType = 'image/webp';
        break;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stats.size);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year

    // Stream the file
    const fileStream = require('fs').createReadStream(filepath);
    fileStream.pipe(res);

  } catch (error) {
    console.error('Error serving image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    service: 'image-upload',
    timestamp: new Date().toISOString(),
    features: {
      fileUpload: true,
      urlUpload: true,
      imageProcessing: true,
      hybridML: true
    }
  });
});

module.exports = router;
