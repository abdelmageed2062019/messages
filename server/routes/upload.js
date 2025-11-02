const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.originalname.endsWith('.xlsx') ||
        file.originalname.endsWith('.xls')) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed!'));
    }
  }
});

// Extract phone numbers from Excel file
router.post('/excel', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    // Extract phone numbers from all columns
    const phoneNumbers = [];
    const columns = [];
    
    // First row might be headers, check all rows
    data.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        if (cell !== null && cell !== undefined) {
          // Convert to string and clean
          let cellValue = String(cell).trim();
          
          // Check if it looks like a phone number
          // Phone numbers typically have digits and may have +, -, spaces, ()
          const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
          
          if (phoneRegex.test(cellValue) && cellValue.length >= 7) {
            // Clean the phone number
            let cleanNumber = cellValue.replace(/\D/g, '');
            if (cleanNumber.length >= 7 && cleanNumber.length <= 15) {
              if (!phoneNumbers.includes(cleanNumber)) {
                phoneNumbers.push(cleanNumber);
                columns.push({
                  number: cleanNumber,
                  original: cellValue,
                  row: rowIndex + 1,
                  col: colIndex + 1
                });
              }
            }
          }
        }
      });
    });

    if (phoneNumbers.length === 0) {
      return res.status(400).json({ 
        error: 'No phone numbers found in the Excel file',
        data: data.slice(0, 5) // Return first 5 rows for debugging
      });
    }

    res.json({
      success: true,
      count: phoneNumbers.length,
      phoneNumbers: phoneNumbers,
      details: columns,
      preview: data.slice(0, 10) // Return first 10 rows as preview
    });
  } catch (error) {
    console.error('Error processing Excel file:', error);
    res.status(500).json({ error: 'Error processing Excel file: ' + error.message });
  }
});

module.exports = router;


