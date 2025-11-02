const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.io = null;
    this.isReady = false;
  }

  setIO(io) {
    this.io = io;
  }

  initialize() {
    if (this.client) {
      return this.client;
    }

    this.client = new Client({
      authStrategy: new LocalAuth({
        dataPath: './.wwebjs_auth'
      }),
      puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      }
    });

    this.client.on('qr', (qr) => {
      console.log('QR Code received');
      qrcode.generate(qr, { small: true });
      if (this.io) {
        this.io.emit('qr', qr);
      }
    });

    this.client.on('ready', () => {
      console.log('WhatsApp client is ready!');
      this.isReady = true;
      if (this.io) {
        this.io.emit('ready', { status: 'connected' });
      }
    });

    this.client.on('authenticated', () => {
      console.log('WhatsApp client authenticated');
      if (this.io) {
        this.io.emit('authenticated');
      }
    });

    this.client.on('auth_failure', (msg) => {
      console.error('Authentication failure:', msg);
      this.isReady = false;
      if (this.io) {
        this.io.emit('auth_failure', { message: msg });
      }
    });

    this.client.on('disconnected', (reason) => {
      console.log('WhatsApp client disconnected:', reason);
      this.isReady = false;
      if (this.io) {
        this.io.emit('disconnected', { reason });
      }
    });

    this.client.on('loading_screen', (percent, message) => {
      if (this.io) {
        this.io.emit('loading', { percent, message });
      }
    });

    return this.client;
  }

  async start() {
    if (!this.client) {
      this.initialize();
    }
    await this.client.initialize();
  }

  async sendMessage(phoneNumber, message) {
    if (!this.isReady) {
      throw new Error('WhatsApp client is not ready');
    }

    // Format phone number (remove any non-digit characters except +)
    let formattedNumber = phoneNumber.replace(/\D/g, '');
    
    // Add country code if not present (assuming default country code)
    if (!formattedNumber.startsWith('1') && !formattedNumber.startsWith('91')) {
      // You can customize this based on your needs
      formattedNumber = '1' + formattedNumber;
    }

    // WhatsApp format: [country code][number]@c.us
    const chatId = `${formattedNumber}@c.us`;

    try {
      const result = await this.client.sendMessage(chatId, message);
      return {
        success: true,
        messageId: result.id._serialized,
        timestamp: result.timestamp
      };
    } catch (error) {
      throw new Error(`Failed to send message: ${error.message}`);
    }
  }

  async getStatus() {
    return {
      isReady: this.isReady,
      isConnected: this.client ? true : false
    };
  }

  async logout() {
    if (this.client) {
      await this.client.logout();
      this.client = null;
      this.isReady = false;
    }
  }
}

// Singleton instance
const whatsappService = new WhatsAppService();

module.exports = whatsappService;


