# PDF Form Filler - Build Instructions for Windows

## 🏗️ Complete Build Guide for All Windows Versions

This guide covers building the application for Windows distribution in three different formats: Electron desktop app, PyInstaller executable, and web application.

---

## Prerequisites

### Required Software:
- **Windows 10/11** (recommended) or Windows 8.1+
- **Node.js 18+** (for Electron builds)
- **Python 3.8+** (for PyInstaller builds)
- **Git** (for source code management)
- **Visual Studio Build Tools** (optional, for native modules)

### Optional Tools:
- **NSIS** (for custom installers)
- **Inno Setup** (alternative installer creator)
- **Docker** (for containerized builds)

---

## 🖥️ Building Electron Desktop App

### Step 1: Environment Setup

```cmd
# Clone repository
git clone https://github.com/yourrepo/pdf-form-filler
cd pdf-form-filler

# Install Node.js dependencies
npm install

# Install Electron globally (optional)
npm install -g electron
```

### Step 2: Development Build

```cmd
# Start development server
npm start

# The app will open in development mode
# Hot reloading enabled for development
```

### Step 3: Production Build

```cmd
# Build for Windows (all architectures)
npm run build

# Build for Windows x64 only
npm run build-win

# Build portable version
npm run build-win-portable

# Build MSI installer
npm run build -- --win nsis
```

### Step 4: Advanced Build Options

```cmd
# Build with custom configuration
npm run build -- --config electron-builder.json

# Build for specific architecture
npm run build -- --win --x64
npm run build -- --win --ia32

# Build unsigned (for testing)
npm run build -- --win --publish never

# Build and publish to GitHub releases
npm run build -- --win --publish always
```

### Build Output:
- `dist/`: Contains all build artifacts
- `dist/win-unpacked/`: Unpacked application folder
- `dist/PDF-Form-Filler-Setup-1.0.0.exe`: Windows installer
- `dist/PDF-Form-Filler-1.0.0-portable.exe`: Portable executable

---

## 📦 Building PyInstaller Executable

### Step 1: Python Environment Setup

```cmd
# Create virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
pip install pyinstaller
```

### Step 2: Basic Build

```cmd
# Simple build
pyinstaller run_windows.py

# One-file build (recommended)
pyinstaller --onefile run_windows.py

# Windowed application (no console)
pyinstaller --onefile --windowed run_windows.py
```

### Step 3: Advanced Build with Custom Spec

```cmd
# Generate spec file
pyi-makespec --onefile --windowed run_windows.py

# Edit the spec file (pyinstaller_spec.py)
# Then build using spec
pyinstaller pyinstaller_spec.py
```

### Step 4: Automated Build Script

```cmd
# Use the provided build script
build_windows_exe.bat

# This script will:
# 1. Create virtual environment
# 2. Install all dependencies  
# 3. Build executable with PyInstaller
# 4. Create portable application folder
# 5. Generate launcher script
```

### Custom PyInstaller Configuration:

```python
# pyinstaller_spec.py - Advanced configuration
a = Analysis(
    ['run_windows.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('frontend/templates', 'templates'),
        ('frontend/static', 'static'),
        ('README.md', '.'),
    ],
    hiddenimports=[
        'flask', 'flask_cors', 'werkzeug', 'jinja2',
        'pypdf', 'reportlab', 'PIL', 'requests'
    ],
    hookspath=[],
    runtime_hooks=[],
    excludes=['tkinter', 'matplotlib'],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=None,
    noarchive=False,
)

exe = EXE(
    pyz, a.scripts, a.binaries, a.zipfiles, a.datas, [],
    name='PDF-Form-Filler',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,  # Set to True for debugging
    icon='icon.ico'
)
```

### Build Output:
- `dist/PDF-Form-Filler.exe`: Main executable
- `PDF-Form-Filler-Portable/`: Complete portable package

---

## 🌐 Building Web Application Package

### Step 1: Prepare Web Assets

```cmd
# Install web dependencies (if using build tools)
npm install

# Build frontend assets
npm run build-web

# OR manually prepare files
mkdir web-package
copy frontend\* web-package\
copy backend\* web-package\
copy run.py web-package\
```

### Step 2: Create Standalone Package

```cmd
# Create distribution folder
mkdir PDF-Form-Filler-Web
copy *.py PDF-Form-Filler-Web\
copy -r frontend PDF-Form-Filler-Web\
copy -r backend PDF-Form-Filler-Web\
copy requirements.txt PDF-Form-Filler-Web\

# Create launcher script
echo @echo off > PDF-Form-Filler-Web\start_server.bat
echo python run.py >> PDF-Form-Filler-Web\start_server.bat

# Create README
copy WINDOWS_SETUP_GUIDE.md PDF-Form-Filler-Web\
```

### Step 3: Package for Distribution

```cmd
# Create ZIP archive
powershell Compress-Archive -Path PDF-Form-Filler-Web -DestinationPath PDF-Form-Filler-Web.zip

# OR use 7-Zip (if installed)
7z a -tzip PDF-Form-Filler-Web.zip PDF-Form-Filler-Web\*
```

---

## 🔧 Build Automation Scripts

### Complete Build Script (`build_all.bat`):

```batch
@echo off
echo ========================================
echo PDF Form Filler - Complete Build Script
echo ========================================

set TIMESTAMP=%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set BUILD_DIR=builds\%TIMESTAMP%

echo Creating build directory: %BUILD_DIR%
mkdir %BUILD_DIR%

echo.
echo [1/4] Building Electron Desktop App...
call npm run build-win
copy dist\*.exe %BUILD_DIR%\
copy dist\*.msi %BUILD_DIR%\ 2>nul

echo.
echo [2/4] Building PyInstaller Executable...
call build_windows_exe.bat
copy PDF-Form-Filler-Portable\*.exe %BUILD_DIR%\

echo.
echo [3/4] Creating Web Package...
mkdir %BUILD_DIR%\web-package
xcopy frontend %BUILD_DIR%\web-package\frontend\ /E /I /H
xcopy backend %BUILD_DIR%\web-package\backend\ /E /I /H
copy *.py %BUILD_DIR%\web-package\
copy requirements.txt %BUILD_DIR%\web-package\
copy *.md %BUILD_DIR%\web-package\

echo.
echo [4/4] Creating Distribution Archives...
cd %BUILD_DIR%
powershell Compress-Archive -Path web-package -DestinationPath PDF-Form-Filler-Web.zip

echo.
echo ========================================
echo BUILD COMPLETED SUCCESSFULLY!
echo ========================================
echo.
echo Build artifacts saved to: %BUILD_DIR%
echo.
echo Available distributions:
echo - PDF-Form-Filler-Setup.exe (Electron installer)
echo - PDF-Form-Filler.exe (PyInstaller portable)
echo - PDF-Form-Filler-Web.zip (Web application)
echo.
pause
```

### Continuous Integration (GitHub Actions):

```yaml
# .github/workflows/build-windows.yml
name: Build Windows Releases

on:
  push:
    tags: ['v*']
  workflow_dispatch:

jobs:
  build-electron:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build-win
      - uses: actions/upload-artifact@v3
        with:
          name: electron-builds
          path: dist/

  build-pyinstaller:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.10'
      - run: pip install -r requirements.txt pyinstaller
      - run: pyinstaller --onefile --windowed run_windows.py
      - uses: actions/upload-artifact@v3
        with:
          name: pyinstaller-builds
          path: dist/
```

---

## 📋 Build Verification Checklist

### Before Release:

- [ ] **Functionality Testing**
  - [ ] Upload PDF files
  - [ ] Form field detection
  - [ ] Form filling works correctly
  - [ ] Download generated PDFs
  - [ ] Adobe Sign integration (mock)

- [ ] **Performance Testing**
  - [ ] App starts within 5 seconds
  - [ ] File upload under 16MB works
  - [ ] Memory usage under 500MB
  - [ ] CPU usage reasonable

- [ ] **Compatibility Testing**
  - [ ] Windows 10 (64-bit)
  - [ ] Windows 11 (64-bit)
  - [ ] Windows 10 (32-bit) - if supported
  - [ ] Different screen resolutions
  - [ ] Various PDF file types

- [ ] **Security Testing**
  - [ ] No sensitive data in logs
  - [ ] Temp files cleaned up
  - [ ] File permissions correct
  - [ ] Network connections secure

### Post-Build Verification:

```cmd
# Test executable
PDF-Form-Filler.exe --version

# Test installation
PDF-Form-Filler-Setup.exe /S

# Test portable mode
PDF-Form-Filler-portable.exe

# Verify file associations (if applicable)
assoc .pdf

# Check Windows Registry entries (for installed version)
reg query HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall
```

---

## 🚀 Distribution & Release

### Creating Release Packages:

1. **Professional Installer (Electron)**:
   - Signed with code certificate
   - Includes uninstaller
   - Start menu shortcuts
   - File associations

2. **Portable Executable (PyInstaller)**:
   - Single file, no installation
   - Runs from any location
   - USB drive compatible
   - Corporate firewall friendly

3. **Web Package**:
   - Complete Python application
   - Self-contained with instructions
   - Developer-friendly
   - Easy customization

### Release Checklist:
- [ ] Version numbers updated
- [ ] Changelog prepared
- [ ] Documentation current
- [ ] All builds tested
- [ ] Digital signatures applied
- [ ] Release notes written
- [ ] Distribution channels ready

---

*Your Windows application builds are now ready for professional distribution!*
