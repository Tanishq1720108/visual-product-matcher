#!/usr/bin/env python3
import sys
import json
import time
from pathlib import Path
from PIL import Image
import torch
from transformers import CLIPModel, CLIPProcessor

# Predefined categories for product classification
PRODUCT_CATEGORIES = [
    "electronics", "clothing", "furniture", "books", "sports equipment",
    "kitchen appliances", "jewelry", "toys", "automotive", "beauty products",
    "home decor", "outdoor gear", "musical instruments", "art supplies",
    "pet supplies", "food and beverages", "health products", "office supplies"
]

def classify_image(image_path):
    start_time = time.time()
    
    try:
        # Load CLIP model
        model_name = "openai/clip-vit-base-patch32"
        model = CLIPModel.from_pretrained(model_name)
        processor = CLIPProcessor.from_pretrained(model_name)
        device = "cuda" if torch.cuda.is_available() else "cpu"
        model.to(device)
        
        # Load and process image
        image = Image.open(image_path).convert("RGB")
        inputs = processor(images=image, return_tensors="pt")
        inputs = inputs.to(device)
        
        # Prepare text inputs for categories
        text_inputs = processor(text=PRODUCT_CATEGORIES, return_tensors="pt", padding=True)
        text_inputs = text_inputs.to(device)
        
        # Get features
        with torch.no_grad():
            image_features = model.get_image_features(**inputs)
            text_features = model.get_text_features(**text_inputs)
            
            # Normalize features
            image_features /= image_features.norm(dim=-1, keepdim=True)
            text_features /= text_features.norm(dim=-1, keepdim=True)
            
            # Calculate similarities
            similarity = torch.matmul(image_features, text_features.T)
            similarity = similarity.squeeze()
            
            # Get top categories
            top_indices = torch.argsort(similarity, descending=True)
            top_categories = []
            
            for i in range(min(5, len(PRODUCT_CATEGORIES))):
                idx = top_indices[i].item()
                confidence = similarity[idx].item()
                top_categories.append({
                    "category": PRODUCT_CATEGORIES[idx],
                    "confidence": confidence
                })
        
        processing_time = time.time() - start_time
        
        return {
            "success": True,
            "classification": top_categories[0]["category"],
            "confidence": top_categories[0]["confidence"],
            "all_categories": top_categories,
            "processingTime": processing_time,
            "model": model_name,
            "device": device
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "processingTime": time.time() - start_time
        }

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(json.dumps({"success": False, "error": "Usage: python classify_image.py <image_path>"}))
        sys.exit(1)
    
    image_path = sys.argv[1]
    result = classify_image(image_path)
    print(json.dumps(result))
