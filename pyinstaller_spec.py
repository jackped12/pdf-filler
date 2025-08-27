
# -*- mode: python ; coding: utf-8 -*-
# PyInstaller spec file for PDF Form Filler

import os
from pathlib import Path

# Get the directory containing this spec file
spec_root = os.path.dirname(os.path.abspath(SPEC))

block_cipher = None

# Data files to include
datas = []

# Try to include frontend files if they exist
frontend_static = os.path.join(spec_root, 'frontend', 'static')
frontend_templates = os.path.join(spec_root, 'frontend', 'templates')

if os.path.exists(frontend_static):
    datas.append((frontend_static, 'static'))
if os.path.exists(frontend_templates):
    datas.append((frontend_templates, 'templates'))

# Include any additional data files
additional_files = [
    'README.md',
    'LICENSE',
    '.env.example'
]

for file in additional_files:
    file_path = os.path.join(spec_root, file)
    if os.path.exists(file_path):
        datas.append((file_path, '.'))

a = Analysis(
    ['run_windows.py'],
    pathex=[spec_root],
    binaries=[],
    datas=datas,
    hiddenimports=[
        'flask',
        'flask_cors',
        'werkzeug',
        'jinja2',
        'markupsafe',
        'itsdangerous',
        'click',
        'pypdf',
        'reportlab',
        'PIL',
        'requests',
        'json',
        'datetime',
        'pathlib',
        'threading',
        'webbrowser'
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        'tkinter',
        'matplotlib',
        'numpy',
        'scipy',
        'pandas'
    ],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name='PDF-Form-Filler',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,  # Set to False for windowed app
    disable_windowed_traceback=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon='icon.ico'  # Add your icon file
)
