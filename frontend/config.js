// Configuration for frontend
const CONFIG = {
  // API Base URL - ใช้ dynamic URL จาก window.location หรือ environment variable
  // สำหรับ production ใช้ same-origin (relative path)
  // สำหรับ development ใช้ full URL
  get API_BASE_URL() {
    // ตรวจสอบว่ามี window.CONFIG_API_URL (ตั้งค่าผ่าน nginx) หรือไม่
    if (typeof window !== 'undefined' && window.CONFIG_API_URL) {
      return window.CONFIG_API_URL;
    }
    
    // สำหรับ EC2/Production: ใช้ dynamic URL จาก window.location
    // Backend ต้องอยู่ที่ port 8000 ของ same domain หรือ IP
    const protocol = window.location.protocol;
    const host = window.location.hostname;
    const port = window.location.port;
    
    // ถ้า frontend อยู่ที่ port 8080, backend อยู่ที่ port 8000
    // ใช้ hostname เดียวกัน (จะได้ EC2 IP หรือ Domain อัตโนมัติ)
    return `${protocol}//${host}:8000/api`;
  },
  
  // Session Configuration
  SESSION_TIMEOUT: 600000,      // 10 นาที (มิลลิวินาที)
  SESSION_WARNING_TIME: 60000,  // 1 นาที (มิลลิวินาที)
  
  // Environment - ตรวจสอบว่าเป็น production หรือ development
  // สำหรับ EC2: จะไม่ใช่ postgres แล้ว จะเป็น IP หรือ Domain
  IS_DEVELOPMENT: false  // ตั้งเป็น false สำหรับ production (EC2)
};

// Helper function สำหรับเรียก API พร้อม error handling
CONFIG.apiCall = async function(url, options = {}) {
  try {
    const fullUrl = url.startsWith('http') ? url : `${CONFIG.API_BASE_URL}${url.startsWith('/') ? url : '/' + url}`;
    
    const defaultOptions = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      ...options
    };

    // ถ้ามี body ให้แปลงเป็น JSON
    if (defaultOptions.body && typeof defaultOptions.body === 'object') {
      defaultOptions.body = JSON.stringify(defaultOptions.body);
    }

    console.log(`📡 API Call: ${defaultOptions.method} ${fullUrl}`);
    
    const response = await fetch(fullUrl, defaultOptions);
    
    // ตรวจสอบ CORS error
    if (response.type === 'opaque' || response.status === 0) {
      throw new Error('CORS Error: ไม่สามารถเชื่อมต่อกับ backend server ได้\nกรุณาตรวจสอบว่า backend server กำลังทำงานที่ port 8000');
    }
    
    const contentType = response.headers.get('content-type');
    let data;
    
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${data.message || data || 'เกิดข้อผิดพลาด'}`);
    }
    
    return { success: true, data, response };
  } catch (error) {
    console.error('❌ API Error:', error);
    
    // จัดการ CORS errors
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      const backendUrl = CONFIG.API_BASE_URL.replace('/api', '');
      throw new Error(`ไม่สามารถเชื่อมต่อกับ backend server ได้\nกรุณาตรวจสอบ:\n1. Backend server กำลังทำงานที่ ${backendUrl}\n2. CORS ตั้งค่าถูกต้อง\n3. การเชื่อมต่ออินเทอร์เน็ต`);
    }
    
    throw error;
  }
};

// สำหรับ debug
if (CONFIG.IS_DEVELOPMENT) {
  console.log('🔧 Running in DEVELOPMENT mode');
  console.log('📡 API Base URL:', CONFIG.API_BASE_URL);
  console.log('🌐 Frontend URL:', window.location.origin);
}
