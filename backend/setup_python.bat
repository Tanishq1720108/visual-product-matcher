@echo off
echo Setting up Python environment for CLIP image processing...

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Python is not installed or not in PATH. Please install Python 3.8 or higher.
    pause
    exit /b 1
)

REM Check if pip is installed
pip --version >nul 2>&1
if errorlevel 1 (
    echo pip is not installed. Please install pip.
    pause
    exit /b 1
)

echo Installing Python dependencies...
pip install -r requirements.txt

echo Creating __init__.py files for Python modules...
if not exist clip_image_search\__init__.py type nul > clip_image_search\__init__.py
if not exist scripts\__init__.py type nul > scripts\__init__.py

echo Setting up CLIP model cache directory...
if not exist "%USERPROFILE%\.cache\huggingface\transformers" mkdir "%USERPROFILE%\.cache\huggingface\transformers"

echo Python environment setup complete!
echo.
echo To test the setup, run:
echo python clip_image_search\extract_features.py ^<path_to_test_image^>
echo.
echo Note: The first run will download the CLIP model (~500MB) which may take a few minutes.
pause
