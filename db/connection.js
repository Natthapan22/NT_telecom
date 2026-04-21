// ไฟล์เชื่อมต่อฐานข้อมูล PostgreSQL
const { Pool } = require('pg');
require('dotenv').config();

// การตั้งค่าฐานข้อมูล
// สำหรับ Docker/EC2: DB_HOST ควรเป็น 'db' (service name ใน Docker Compose)
// สำหรับ Docker network: DB_PORT ควรเป็น 5432 (port ภายใน container)
// Default values เหมาะสำหรับ Docker/EC2 deployment
const config = {
  host: process.env.DB_HOST || 'db', // Default: 'db' สำหรับ Docker network
  port: parseInt(process.env.DB_PORT) || 5432, // Default: 5432 สำหรับ Docker network
  database: process.env.DB_NAME || 'mydata',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || process.env.DB_PASSWORD || 'postgres', // รองรับทั้ง DB_PASS และ DB_PASSWORD
  max: parseInt(process.env.DB_MAX_CONNECTIONS) || 20, // จำนวน connection สูงสุด
  idleTimeoutMillis: 30000, // 30 วินาที
  connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 10000, // เพิ่มเป็น 10 วินาที (default 2 วินาทีสั้นเกินไป)
  statement_timeout: parseInt(process.env.DB_STATEMENT_TIMEOUT) || 30000, // 30 วินาที สำหรับ query timeout
};

// สร้าง connection pool
const pool = new Pool(config);

// ทดสอบการเชื่อมต่อ
pool.on('connect', () => {
  console.log('เชื่อมต่อฐานข้อมูล PostgreSQL สำเร็จ');
});

pool.on('error', (err) => {
  console.error('เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล:', err);
  process.exit(-1);
});

// ฟังก์ชันสำหรับ query ข้อมูล
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query executed:', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('❌ Database query error:');
    console.error('   Error message:', error.message);
    console.error('   Error code:', error.code);
    console.error('   Error detail:', error.detail);
    console.error('   Error hint:', error.hint);
    console.error('   Full error:', error);
    
    // สร้าง error message ที่ชัดเจน
    let errorMessage = error.message || 'Unknown database error';
    if (error.code === 'ECONNREFUSED') {
      errorMessage = 'ไม่สามารถเชื่อมต่อกับฐานข้อมูลได้ กรุณาตรวจสอบว่า PostgreSQL กำลังทำงานอยู่';
    } else if (error.code === 'EAI_AGAIN' || error.message?.includes('EAI_AGAIN') || error.message?.includes('getaddrinfo')) {
      errorMessage = `ไม่สามารถหา hostname '${config.host}' ได้ กรุณาตรวจสอบ:\n1. Database container (${config.host}) กำลังทำงานอยู่หรือไม่\n2. Docker network (nt-network) ถูกสร้างแล้วหรือไม่\n3. Containers อยู่ใน network เดียวกันหรือไม่\nคำสั่งตรวจสอบ: docker ps และ docker network ls`;
    } else if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
      errorMessage = 'การเชื่อมต่อฐานข้อมูลหมดเวลา กรุณาตรวจสอบว่า database container ทำงานอยู่หรือไม่';
    } else if (error.code === '28P01') {
      errorMessage = 'ชื่อผู้ใช้หรือรหัสผ่านฐานข้อมูลไม่ถูกต้อง';
    } else if (error.code === '3D000') {
      errorMessage = 'ฐานข้อมูลไม่พบ กรุณาตรวจสอบชื่อฐานข้อมูล';
    } else if (error.code === '42P01') {
      errorMessage = `ตารางไม่พบ: ${error.message}`;
    } else if (error.code === '23505') {
      // Unique constraint violation
      if (error.constraint === 'idx_monthly_package_name') {
        errorMessage = 'มีชื่อนี้อยู่แล้ว กรุณาใช้ชื่ออื่น';
      } else {
        errorMessage = 'ข้อมูลนี้มีอยู่ในระบบแล้ว (ข้อมูลซ้ำ)';
      }
    }
    
    const enhancedError = new Error(errorMessage);
    enhancedError.originalError = error;
    enhancedError.code = error.code;
    enhancedError.constraint = error.constraint; // เก็บ constraint name สำหรับตรวจสอบ
    throw enhancedError;
  }
};

// ฟังก์ชันสำหรับ transaction
const getClient = async () => {
  try {
    const client = await pool.connect();
    return client;
  } catch (error) {
    console.error('❌ Failed to get database client:');
    console.error('   Error:', error.message);
    console.error('   Code:', error.code);
    throw error;
  }
};

// ฟังก์ชันปิดการเชื่อมต่อ
const closePool = async () => {
  await pool.end();
};

module.exports = {
  query,
  getClient,
  closePool,
  pool
};



