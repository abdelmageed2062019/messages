const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsapp');

// Initialize WhatsApp service with Socket.IO
router.use((req, res, next) => {
  const io = req.app.get('io');
  if (io && !whatsappService.io) {
    whatsappService.setIO(io);
  }
  next();
});

// Initialize WhatsApp client
router.post('/initialize', async (req, res) => {
  try {
    await whatsappService.start();
    res.json({ success: true, message: 'WhatsApp client initializing' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get connection status
router.get('/status', async (req, res) => {
  try {
    const status = await whatsappService.getStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    await whatsappService.logout();
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;


