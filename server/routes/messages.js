const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsapp');
const db = require('../config/database');

// Send single message
router.post('/send', async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      return res.status(400).json({ error: 'Phone number and message are required' });
    }

    const result = await whatsappService.sendMessage(phoneNumber, message);
    
    // Save to database
    await db.query(
      'INSERT INTO messages (phone_number, message, status, sent_at) VALUES ($1, $2, $3, $4)',
      [phoneNumber, message, 'sent', new Date()]
    );

    res.json({ success: true, result });
  } catch (error) {
    console.error('Error sending message:', error);
    
    // Save error to database
    try {
      await db.query(
        'INSERT INTO messages (phone_number, message, status, error_message) VALUES ($1, $2, $3, $4)',
        [req.body.phoneNumber, req.body.message, 'failed', error.message]
      );
    } catch (dbError) {
      console.error('Error saving to database:', dbError);
    }

    res.status(500).json({ error: error.message });
  }
});

// Send bulk messages
router.post('/send-bulk', async (req, res) => {
  try {
    const { phoneNumbers, message } = req.body;

    if (!phoneNumbers || !Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return res.status(400).json({ error: 'Phone numbers array is required' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const results = [];
    const io = req.app.get('io');

    // Send messages with delay to avoid rate limiting
    for (let i = 0; i < phoneNumbers.length; i++) {
      const phoneNumber = phoneNumbers[i];
      
      try {
        // Add delay between messages (1 second)
        if (i > 0) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        const result = await whatsappService.sendMessage(phoneNumber, message);
        
        // Save to database
        await db.query(
          'INSERT INTO messages (phone_number, message, status, sent_at) VALUES ($1, $2, $3, $4)',
          [phoneNumber, message, 'sent', new Date()]
        );

        results.push({
          phoneNumber,
          success: true,
          result
        });

        // Emit progress to client
        if (io) {
          io.emit('message-progress', {
            current: i + 1,
            total: phoneNumbers.length,
            phoneNumber,
            status: 'sent'
          });
        }
      } catch (error) {
        console.error(`Error sending message to ${phoneNumber}:`, error);
        
        // Save error to database
        await db.query(
          'INSERT INTO messages (phone_number, message, status, error_message) VALUES ($1, $2, $3, $4)',
          [phoneNumber, message, 'failed', error.message]
        );

        results.push({
          phoneNumber,
          success: false,
          error: error.message
        });

        // Emit error to client
        if (io) {
          io.emit('message-progress', {
            current: i + 1,
            total: phoneNumbers.length,
            phoneNumber,
            status: 'failed',
            error: error.message
          });
        }
      }
    }

    res.json({
      success: true,
      total: phoneNumbers.length,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    });
  } catch (error) {
    console.error('Error in bulk send:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get message history
router.get('/history', async (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;
    const result = await db.query(
      'SELECT * FROM messages ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    res.json({ success: true, messages: result.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get statistics
router.get('/stats', async (req, res) => {
  try {
    const total = await db.query('SELECT COUNT(*) FROM messages');
    const sent = await db.query('SELECT COUNT(*) FROM messages WHERE status = $1', ['sent']);
    const failed = await db.query('SELECT COUNT(*) FROM messages WHERE status = $1', ['failed']);
    const pending = await db.query('SELECT COUNT(*) FROM messages WHERE status = $1', ['pending']);

    res.json({
      success: true,
      stats: {
        total: parseInt(total.rows[0].count),
        sent: parseInt(sent.rows[0].count),
        failed: parseInt(failed.rows[0].count),
        pending: parseInt(pending.rows[0].count)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


