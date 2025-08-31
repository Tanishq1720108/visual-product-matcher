#!/bin/bash

echo "Setting up Python environment for CLIP image processing..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check if pip is installed
if ! command -v pip3 &> /dev/null; then
    echo "pip3 is not installed. Please install pip3."
    exit 1
fi

echo "Installing Python dependencies..."
pip3 install -r requirements.txt

echo "Creating __init__.py files for Python modules..."
touch clip_image_search/__init__.py
touch scripts/__init__.py

echo "Setting up CLIP model cache directory..."
mkdir -p ~/.cache/huggingface/transformers

echo "Python environment setup complete!"
echo ""
echo "To test the setup, run:"
echo "python3 clip_image_search/extract_features.py <path_to_test_image>"
echo ""
echo "Note: The first run will download the CLIP model (~500MB) which may take a few minutes."
