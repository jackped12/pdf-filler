const { app, BrowserWindow, Menu, dialog, shell, ipcMain } = require('electron');
const path = require('path');
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs-extra');
const { PDFDocument, PDFForm } = require('pdf-lib');

// Keep a global reference of the window object
let mainWindow;
let server;
const PORT = 3000;

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 16 * 1024 * 1024 } // 16MB limit
});

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true
    },
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    show: false, // Don't show until ready
    titleBarStyle: 'default'
  });

  // Create menu
  createMenu();

  // Load the app
  mainWindow.loadURL(`http://localhost:${PORT}`);

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Upload PDF',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            dialog.showOpenDialog(mainWindow, {
              properties: ['openFile'],
              filters: [
                { name: 'PDF Files', extensions: ['pdf'] }
              ]
            }).then(result => {
              if (!result.canceled && result.filePaths.length > 0) {
                mainWindow.webContents.send('file-selected', result.filePaths[0]);
              }
            });
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'actualSize' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About PDF Form Filler',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About PDF Form Filler',
              message: 'PDF Form Filler & Adobe Sign Integration',
              detail: 'Version 1.0.0\nA professional PDF form processing application with Adobe Sign integration.'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function startServer() {
  const app = express();

  // Enable CORS
  app.use(cors());

  // Parse JSON bodies
  app.use(express.json());

  // Serve static files
  app.use(express.static(path.join(__dirname, 'renderer')));

  // Ensure upload directory exists
  fs.ensureDirSync('uploads');
  fs.ensureDirSync('data');
  fs.ensureDirSync('templates');

  // Routes
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'renderer', 'index.html'));
  });

  // File upload endpoint
  app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const filePath = req.file.path;
      const originalName = req.file.originalname;

      // Read and analyze PDF
      const pdfBytes = await fs.readFile(filePath);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const form = pdfDoc.getForm();
      const fields = form.getFields();

      // Extract form fields
      const formFields = {};
      fields.forEach(field => {
        const fieldName = field.getName();
        const fieldType = field.constructor.name;

        let value = '';
        try {
          if (fieldType === 'PDFTextField') {
            value = field.getText() || '';
          } else if (fieldType === 'PDFCheckBox') {
            value = field.isChecked();
          }
        } catch (e) {
          console.warn(`Could not read field ${fieldName}:`, e);
        }

        formFields[fieldName] = {
          value: value,
          type: fieldType
        };
      });

      res.json({
        success: true,
        filename: originalName,
        filepath: filePath,
        form_fields: formFields
      });

    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Upload failed: ' + error.message });
    }
  });

  // Form filling endpoint
  app.post('/api/fill-form', async (req, res) => {
    try {
      const { pdf_path, form_data } = req.body;

      if (!pdf_path || !form_data) {
        return res.status(400).json({ error: 'Missing PDF path or form data' });
      }

      // Load PDF
      const pdfBytes = await fs.readFile(pdf_path);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const form = pdfDoc.getForm();

      // Fill form fields
      Object.entries(form_data).forEach(([fieldName, fieldValue]) => {
        try {
          const field = form.getField(fieldName);
          const fieldType = field.constructor.name;

          if (fieldType === 'PDFTextField') {
            field.setText(String(fieldValue));
          } else if (fieldType === 'PDFCheckBox') {
            if (fieldValue) {
              field.check();
            } else {
              field.uncheck();
            }
          }
        } catch (e) {
          console.warn(`Could not fill field ${fieldName}:`, e);
        }
      });

      // Save filled PDF
      const filledPdfBytes = await pdfDoc.save();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const outputFilename = `filled_${timestamp}.pdf`;
      const outputPath = path.join('uploads', outputFilename);

      await fs.writeFile(outputPath, filledPdfBytes);

      res.json({
        success: true,
        filled_pdf_path: outputPath,
        download_url: `/api/download/${outputFilename}`
      });

    } catch (error) {
      console.error('Form filling error:', error);
      res.status(500).json({ error: 'Form filling failed: ' + error.message });
    }
  });

  // Download endpoint
  app.get('/api/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join('uploads', filename);

    if (fs.existsSync(filePath)) {
      res.download(filePath, filename);
    } else {
      res.status(404).json({ error: 'File not found' });
    }
  });

  // Adobe Sign mock endpoint
  app.post('/api/prepare-adobe-signing', (req, res) => {
    const { pdf_path, recipient_email } = req.body;

    if (!pdf_path) {
      return res.status(400).json({ error: 'Missing PDF path' });
    }

    // Mock Adobe Sign response
    const sessionData = {
      session_id: `session_${Date.now()}`,
      pdf_path: pdf_path,
      recipient_email: recipient_email || '',
      status: 'created',
      created_at: new Date().toISOString(),
      sign_url: 'https://secure.echosign.com/demo/mock-session',
      message: 'Demo Mode - Adobe Sign integration requires API credentials'
    };

    res.json({
      success: true,
      session_data: sessionData,
      message: 'Adobe Sign session created (Demo Mode)'
    });
  });

  // Templates endpoint
  app.get('/api/templates', (req, res) => {
    const templates = [
      {
        template_id: 'template_001',
        title: 'Customer Information Form',
        created_at: new Date().toISOString(),
        field_count: 6
      },
      {
        template_id: 'template_002',
        title: 'Service Agreement Form',
        created_at: new Date().toISOString(),
        field_count: 8
      }
    ];

    res.json({
      success: true,
      templates: templates
    });
  });

  // Start server
  server = app.listen(PORT, 'localhost', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  startServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (server) {
    server.close();
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle app closing
app.on('before-quit', () => {
  if (server) {
    server.close();
  }
});
