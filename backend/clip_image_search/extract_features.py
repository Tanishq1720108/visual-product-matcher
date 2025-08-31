#!/usr/bin/env python3
import sys
import json
import time
from pathlib import Path
from PIL import Image
import torch
from transformers import CLIPModel, CLIPProcessor

def extract_features(image_path):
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
        
        # Extract features
        with torch.no_grad():
            image_features = model.get_image_features(**inputs)
            image_features /= image_features.norm(dim=-1, keepdim=True)
            features = image_features.tolist()[0]
        
        processing_time = time.time() - start_time
        
        return {
            "success": True,
            "features": features,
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
        print(json.dumps({"success": False, "error": "Usage: python extract_features.py <image_path>"}))
        sys.exit(1)
    
    image_path = sys.argv[1]
    result = extract_features(image_path)
    print(json.dumps(result))
