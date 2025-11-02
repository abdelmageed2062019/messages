# Quick Setup Guide

## Step 1: Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

## Step 2: Setup PostgreSQL Database

1. Make sure PostgreSQL is installed and running
2. Create a database:
   ```sql
   CREATE DATABASE whatsapp_messenger;
   ```

3. Create a `.env` file in the root directory:
   ```
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=whatsapp_messenger
   DB_PASSWORD=your_password_here
   DB_PORT=5432
   PORT=5000
   ```

## Step 3: Run the Application

### Option 1: Run both server and client (Recommended)
```bash
npm run dev
```

### Option 2: Run separately
```bash
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

## Step 4: Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Usage Flow

1. Click "Initialize WhatsApp" - A QR code will appear
2. Open WhatsApp on your phone → Settings → Linked Devices → Link a Device
3. Scan the QR code
4. Wait for "Connected" status
5. Upload an Excel file with phone numbers
6. Enter your message
7. Click "Send" to send messages to all numbers

## Notes

- The app automatically detects phone numbers in Excel files
- Phone numbers should be in any format - the app will clean them
- Messages are sent with a 1-second delay to avoid rate limiting
- All sent messages are stored in the database


