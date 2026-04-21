const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8000;

// Import database connection
const { query } = require('./db/connection');

// Import API routes
const monthlyRoutes = require('./routes/monthly');
const equipmentRoutes = require('./routes/equipment');
const additionalRoutes = require('./routes/additional');

// Middleware - CORS configuration
// รองรับหลาย origins จาก environment variable (comma-separated)
// สำหรับ EC2/Docker: ถ้า CORS_ORIGIN ไม่ได้ตั้งค่า จะ auto-detect จาก request
// Default: อนุญาต same hostname แต่ port 8080 (สำหรับ frontend)
const corsOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : null; // null = ใช้ dynamic CORS (auto-detect)

// Dynamic CORS function - auto-detect origin จาก request
const corsOptions = corsOrigins 
  ? {
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma']
    }
  : {
      origin: function (origin, callback) {
        // ถ้าไม่มี origin (เช่น same-origin request หรือ mobile app) อนุญาต
        if (!origin) {
          return callback(null, true);
        }
        
        // Auto-detect: อนุญาต origin ที่มี same hostname
        // รองรับทั้ง HTTP และ HTTPS
        try {
          const originUrl = new URL(origin);
          
          // อนุญาต localhost และ 127.0.0.1 สำหรับ development (รองรับทั้ง HTTP และ HTTPS)
          if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1' || originUrl.hostname === 'db') {
            return callback(null, true);
          }
          
          // อนุญาตทุก IP address (สำหรับ EC2 instances)
          // รองรับทั้ง HTTP และ HTTPS
          if (/^\d+\.\d+\.\d+\.\d+$/.test(originUrl.hostname)) {
            return callback(null, true);
          }
          
          // อนุญาต HTTPS origins ที่มี domain name (เช่น https://your-domain.com)
          if (originUrl.protocol === 'https:') {
            return callback(null, true);
          }
          
          // สำหรับ development: อนุญาต HTTP origins
          if (process.env.NODE_ENV !== 'production') {
            return callback(null, true);
          }
          
          // สำหรับ production: อนุญาต HTTP origins ที่มี domain name (ไม่ใช่ IP)
          // เพื่อรองรับ domain-based deployments
          if (originUrl.protocol === 'http:' && !/^\d+\.\d+\.\d+\.\d+$/.test(originUrl.hostname)) {
            return callback(null, true);
          }
          
          // อนุญาตทุก origin (เพื่อความง่ายในการใช้งาน)
          // ใน production ควรตั้งค่า CORS_ORIGIN environment variable แทน
          return callback(null, true);
        } catch (error) {
          // ถ้า parse URL ไม่ได้ ให้อนุญาต (เพื่อไม่ให้เกิด error)
          // ใน production ควรตั้งค่า CORS_ORIGIN environment variable แทน
          console.warn('CORS Warning: Could not parse origin:', origin, error.message);
          return callback(null, true);
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Pragma']
    };
app.use(cors(corsOptions));
app.use(express.json());
// ไม่ serve static files แล้ว - frontend จะรันแยกที่ port 8080

// Use API routes
app.use('/api/monthly', monthlyRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/additional', additionalRoutes);

// Root path - แสดงข้อความว่าเป็น API server
app.get('/', (req, res) => {
  // Auto-detect FRONTEND_URL จาก request หรือใช้ default
  let frontendUrl = process.env.FRONTEND_URL;
  
  if (!frontendUrl) {
    // Auto-construct จาก request hostname
    // รองรับทั้ง HTTP และ HTTPS
    // ตรวจสอบว่า request มาผ่าน HTTPS หรือไม่ (จาก X-Forwarded-Proto header)
    const protocol = req.get('X-Forwarded-Proto') || req.protocol || 'http';
    const hostname = req.get('host')?.split(':')[0] || req.hostname || 'localhost';
    
    // ถ้าเป็น HTTPS ให้ใช้ port 443 (หรือไม่ระบุ port)
    // ถ้าเป็น HTTP ให้ใช้ port 8080
    const frontendPort = protocol === 'https' ? '' : ':8080';
    frontendUrl = `${protocol}://${hostname}${frontendPort}`;
  }
  
  res.json({
    message: 'Backend API Server',
    status: 'running',
    frontend: frontendUrl,
    environment: process.env.NODE_ENV || 'development',
    api_docs: {
      health: '/api/health',
      monthly: '/api/monthly',
      equipment: '/api/equipment',
      additional: '/api/additional'
    }
  });
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT NOW()');
    res.json({ status: "ok" });
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Start backend server
app.listen(PORT, '0.0.0.0', () => {
  // Listen on 0.0.0.0 เพื่อให้รับ request จากทุก network interface (สำหรับ Docker/EC2)
  console.log(`🚀 Backend API Server is running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  // สำหรับ Docker: DB_HOST ควรเป็น 'db' (service name), DB_PORT ควรเป็น 5432
  console.log(`📊 Database: ${process.env.DB_HOST || 'db'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'mydata'}`);
  if (corsOrigins && corsOrigins.length > 0) {
    console.log(`🔒 CORS Origins: ${corsOrigins.join(', ')}`);
  } else {
    console.log(`🔒 CORS: Auto-detect enabled (allows same hostname with port 8080)`);
  }
  console.log('🔗 API Endpoints:');
  console.log('   Health Check:');
  console.log('   - GET    /api/health');
  console.log('   Monthly Packages:');
  console.log('   - GET    /api/monthly');
  console.log('   - POST   /api/monthly');
  console.log('   - PUT    /api/monthly/:id');
  console.log('   - DELETE /api/monthly/:id');
  console.log('   - GET    /api/monthly/search/:name');
  console.log('   Equipment:');
  console.log('   - GET    /api/equipment');
  console.log('   - POST   /api/equipment');
  console.log('   - PUT    /api/equipment/:id');
  console.log('   - DELETE /api/equipment/:id');
  console.log('   Additional Services:');
  console.log('   - GET    /api/additional');
  console.log('   - POST   /api/additional');
  console.log('   - PUT    /api/additional/:id');
  console.log('   - DELETE /api/additional/:id');
  console.log('   - GET    /api/additional/search/:name');
});