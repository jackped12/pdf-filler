
@echo off
echo ========================================
echo PDF Form Filler - Windows Executable Builder
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8 or higher from python.org
    pause
    exit /b 1
)

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install --upgrade pip
pip install -r requirements.txt
pip install pyinstaller

REM Create the executable
echo.
echo Building Windows executable...
echo This may take several minutes...

pyinstaller --onefile ^
    --windowed ^
    --name="PDF-Form-Filler" ^
    --icon=icon.ico ^
    --add-data "frontend/templates;templates" ^
    --add-data "frontend/static;static" ^
    --hidden-import=flask ^
    --hidden-import=pypdf ^
    --hidden-import=reportlab ^
    --hidden-import=werkzeug ^
    --hidden-import=flask_cors ^
    run.py

REM Create portable folder structure
echo.
echo Creating portable application folder...
if exist "PDF-Form-Filler-Portable" rmdir /s /q "PDF-Form-Filler-Portable"
mkdir "PDF-Form-Filler-Portable"
mkdir "PDF-Form-Filler-Portable\data"
mkdir "PDF-Form-Filler-Portable\templates"
mkdir "PDF-Form-Filler-Portable\uploads"

REM Copy executable and required files
copy "dist\PDF-Form-Filler.exe" "PDF-Form-Filler-Portable\"
copy "README.md" "PDF-Form-Filler-Portable\"
copy "LICENSE" "PDF-Form-Filler-Portable\" 2>nul

REM Create launcher script
echo Creating launcher script...
(
echo @echo off
echo title PDF Form Filler ^& Adobe Sign
echo echo Starting PDF Form Filler...
echo echo.
echo echo The application will open in your default web browser
echo echo at http://localhost:5000
echo echo.
echo echo Close this window to stop the application
echo echo.
echo start http://localhost:5000
echo PDF-Form-Filler.exe
echo pause
) > "PDF-Form-Filler-Portable\Launch PDF Form Filler.bat"

echo.
echo ========================================
echo BUILD COMPLETED SUCCESSFULLY!
echo ========================================
echo.
echo Your portable application is ready in:
echo PDF-Form-Filler-Portable\
echo.
echo To run the application:
echo 1. Go to the PDF-Form-Filler-Portable folder
echo 2. Double-click "Launch PDF Form Filler.bat"
echo 3. The app will open in your web browser
echo.
echo The executable is completely portable and requires
echo no Python installation to run!
echo.
pause
