# NT Service System

ระบบจัดการบริการอินเทอร์เน็ตสำหรับ NT Service

## 📋 ฟีเจอร์หลัก

### 🔐 ระบบ Login
- หน้า Login พร้อมการตรวจสอบสิทธิ์
- ใช้ sessionStorage สำหรับจัดการสถานะการล็อกอิน
- **Modal แจ้งเตือน** - แสดงข้อความแจ้งเตือนแทน Alert พร้อมสีเหลืองและสีเทาตามสีของบริษัท
- **Loading Indicator** - แสดง spinner และข้อความ "กำลังเข้าสู่ระบบ..." เมื่อกดปุ่มเข้าสู่ระบบ
- **Enter Key Support** - กด Enter เพื่อปิด modal แจ้งเตือนได้
- **ระบบแจ้งเตือน Session** - แจ้งเตือนก่อนหมดเวลา 1 นาทีตรงกลางหน้าจอ
- **ระบบ Auto-Logout** - ออกจากระบบอัตโนมัติเมื่อไม่มีการใช้งาน 10 นาที

### 📊 หน้าจัดการข้อมูล
1. **Monthly Packages** - จัดการแพ็กเกจรายเดือน
2. **Equipment** - จัดการอุปกรณ์
3. **Additional Services** - จัดการบริการเสริม

### ⚡ ฟังก์ชันพื้นฐาน
- ✅ **แสดงข้อมูล** - แสดงรายการทั้งหมด
- ✅ **เพิ่มข้อมูล** - เพิ่มรายการใหม่
- ✅ **แก้ไขข้อมูล** - แก้ไขรายการที่มีอยู่
- ✅ **ลบข้อมูล** - ลบรายการ
- ✅ **ค้นหาข้อมูล** - ค้นหาตามชื่อ/รหัส/ราคา

## 🛠️ เทคโนโลยีที่ใช้

### Frontend
- **HTML5** - โครงสร้างหน้าเว็บ
- **CSS3** - การจัดรูปแบบ พร้อม CSS Variables สำหรับ Dark/Light Mode
- **JavaScript (ES6+)** - ตรรกะการทำงาน
- **Fetch API** - การเรียก API
- **SessionStorage** - จัดการสถานะการล็อกอิน

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **PostgreSQL** - ฐานข้อมูล
- **pg** - PostgreSQL client
- **CORS** - Cross-Origin Resource Sharing
- **dotenv** - Environment variables

## 📁 โครงสร้างโปรเจค

```
Project_NT 1/
├── 📄 HTML Files
│   ├── login.html          # หน้า Login พร้อม Modal และ Loading
│   ├── monthly.html        # หน้าจัดการแพ็กเกจรายเดือน
│   ├── equipment.html      # หน้าจัดการอุปกรณ์
│   └── additional.html     # หน้าจัดการบริการเสริม
│
├── 🎨 CSS Files
│   ├── login.css           # สไตล์หน้า Login + Modal + Loading
│   ├── monthly.css         # สไตล์หน้า Monthly + Dark Mode
│   ├── equipment.css      # สไตล์หน้า Equipment + Dark Mode
│   └── additional.css      # สไตล์หน้า Additional + Dark Mode
│
├── ⚡ JavaScript Files
│   ├── login.js            # ระบบ Login + Modal + Loading + Session
│   ├── monthly.js          # จัดการแพ็กเกจรายเดือน + ค้นหา
│   ├── equipment.js        # จัดการอุปกรณ์ + Dropdown เลือกแพ็กเกจพร้อมค้นหา
│   └── additional.js       # จัดการบริการเสริม + Dropdown เลือกแพ็กเกจพร้อมค้นหา
│
├── 🔧 Backend Files
│   ├── server.js           # Express server + Routes + Health check
│   ├── db/
│   │   ├── connection.js    # PostgreSQL connection pool
│   │   └── schema.sql       # Schema เดียว (monthly + equipment + additional)
│   ├── models/
│   │   ├── Monthly.js       # Model สำหรับแพ็กเกจรายเดือน
│   │   ├── Equipment.js     # Model สำหรับอุปกรณ์
│   │   └── Additional.js    # Model สำหรับบริการเสริม
│   └── routes/
│       ├── monthly.js       # API routes สำหรับแพ็กเกจรายเดือน
│       ├── equipment.js     # API routes สำหรับอุปกรณ์
│       └── additional.js    # API routes สำหรับบริการเสริม
│
├── 📦 Package Files
│   ├── package.json         # Dependencies (Express, pg, cors, dotenv)
│   └── package-lock.json    # Lock file
│
├── 🖼️ Assets
│   ├── NT-logo.png         # Logo ของระบบ
│   ├── logout.png          # ไอคอน Logout
│   └── BG.jpg              # รูปพื้นหลัง
│
└── 📖 Documentation
    ├── README.md            # ไฟล์นี้
    └── SYSTEM_DOCUMENTATION.md  # เอกสารระบบครบถ้วน
```

## 🚀 การติดตั้งและรัน

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่าฐานข้อมูล
- ติดตั้ง PostgreSQL หรือใช้ Docker Container (`postgres`)
- สร้างฐานข้อมูล `mydata`
- นำเข้า schema ด้วยคำสั่ง เช่น `psql -d mydata -f db/schema.sql`

### 3. ตั้งค่า Environment Variables

#### วิธีที่ 1: ใช้ไฟล์ .env (แนะนำ)
```bash
# Copy ไฟล์ตัวอย่าง
cp .env.example .env

# แก้ไขค่าตามต้องการ
nano .env  # หรือใช้ editor อื่น
```

#### ตัวอย่างไฟล์ `.env`:
```env
# Server Configuration
PORT=8000
NODE_ENV=development

# Database Configuration
DB_HOST=postgres
DB_PORT=5433
DB_NAME=mydata
DB_USER=postgres
DB_PASS=postgres
DB_MAX_CONNECTIONS=20

# CORS Configuration
CORS_ORIGIN=http://postgres:8080,http://127.0.0.1:8080
FRONTEND_URL=http://postgres:8080
```

#### วิธีที่ 2: ใช้ Environment Variables โดยตรง
```bash
export DB_HOST=postgres
export DB_PORT=5433
export DB_NAME=mydata
export DB_USER=postgres
export DB_PASS=postgres
npm start
```

> **หมายเหตุ:** 
> - ไฟล์ `.env` จะถูก ignore โดย `.gitignore` (ไม่ commit ลง repository)
> - ใช้ `.env.example` เป็น template สำหรับทีม
> - หากใช้งาน PostgreSQL ใน Docker มักเปิดพอร์ต 5432 ให้ตั้งค่า `DB_PORT=5432` หรือแมปพอร์ตภายนอกให้ตรงกับค่าเริ่มต้นของระบบนี้

### 4. รันเซิร์ฟเวอร์
```bash
npm start
```

### 5. เข้าใช้งาน
เปิดเบราว์เซอร์ไปที่: `http://postgres:8000`

## 📊 โครงสร้างฐานข้อมูล

### ตาราง `monthly` (ตารางแม่)
- `id` - Primary Key (SERIAL)
- `package_name` - ชื่อแพ็กเกจ (VARCHAR(100), อนุญาตให้เป็นค่าว่างได้)
- `band_width` - ความเร็วอินเทอร์เน็ต (VARCHAR(20), จำเป็นต้องกรอกด้วยตัวเลขหรือรูปแบบ `ตัวเลข/ตัวเลข`)
- `price` - ราคาต่อเดือน (NUMERIC(12,2) NOT NULL)
- `service_type` - ประเภทบริการ (VARCHAR(50) NOT NULL): `corporate` | `corporate-lite`
- `service` - ประเภทการให้บริการ (VARCHAR(50) NOT NULL)
- `created_at` - วันที่สร้าง (TIMESTAMPTZ)

### ตาราง `equipment`
- `id` - Primary Key (SERIAL)
- `equipment_name` - ชื่อหรือรหัสอุปกรณ์ (VARCHAR(100), อนุญาตเว้นว่าง)
- `service_type` - ประเภทบริการ (VARCHAR(50) NOT NULL)
- `port_size` - ขนาดพอร์ต (VARCHAR(50), ต้องเป็นเลขเท่านั้นตาม validation ฝั่ง API)
- `price` - ราคาเช่าต่อเดือน (NUMERIC(12,2) NOT NULL)
- `created_at` - วันที่สร้าง (TIMESTAMPTZ)

### ตาราง `additional`
- `id` - Primary Key (SERIAL)
- `extra_name` - ชื่อบริการเสริม (VARCHAR(255) NOT NULL)
- `service_type` - ประเภทบริการ (VARCHAR(50) NOT NULL)
- `price_unit` - ราคาต่อหน่วย (NUMERIC(12,2))
- `unit_type` - หน่วย เช่น ต่อเดือน / ต่อ SMS (VARCHAR(50))
- `created_at` - วันที่สร้าง (TIMESTAMPTZ)

## 🔌 API Endpoints

### Monthly Packages
- `GET /api/monthly` - ดึงข้อมูลแพ็กเกจทั้งหมด
- `GET /api/monthly/:id` - ดึงข้อมูลแพ็กเกจตาม ID
- `POST /api/monthly` - สร้างแพ็กเกจใหม่
- `PUT /api/monthly/:id` - อัพเดตแพ็กเกจ
- `DELETE /api/monthly/:id` - ลบแพ็กเกจ

### Equipment
- `GET /api/equipment` - ดึงข้อมูลอุปกรณ์ทั้งหมด
- `GET /api/equipment/:id` - ดึงข้อมูลอุปกรณ์ตาม ID
- `POST /api/equipment` - สร้างอุปกรณ์ใหม่
- `PUT /api/equipment/:id` - อัพเดตอุปกรณ์
- `DELETE /api/equipment/:id` - ลบอุปกรณ์

### Additional Services
- `GET /api/additional` - ดึงข้อมูลบริการเสริมทั้งหมด
- `GET /api/additional/:id` - ดึงข้อมูลบริการเสริมตาม ID
- `POST /api/additional` - สร้างบริการเสริมใหม่
- `PUT /api/additional/:id` - อัพเดตบริการเสริม
- `DELETE /api/additional/:id` - ลบบริการเสริม

## 🎯 การใช้งาน

### 1. เข้าสู่ระบบ
- เปิด `http://postgres:8000`
- ใส่ username: `admin` และ password: `nt` (หรือ username: `user` / password: `123`)
- กดปุ่ม "เข้าสู่ระบบ" หรือกด Enter
- ระบบจะแสดง loading spinner พร้อมข้อความ "กำลังเข้าสู่ระบบ..."
- หากกรอกข้อมูลไม่ครบหรือข้อมูลผิด จะแสดง Modal แจ้งเตือน (กด Enter เพื่อปิดได้)

### 2. จัดการแพ็กเกจรายเดือน
- ดูรายการแพ็กเกจทั้งหมด (แสดง: ลำดับ, ชื่อแพ็กเกจ, ความเร็ว, ราคา, ประเภทบริการ, การบริการ)
- เพิ่มแพ็กเกจใหม่ (ชื่อแพ็กเกจเป็นตัวเลือกเสริม, ความเร็วอินเทอร์เน็ต, ราคา, ประเภทบริการ, การบริการ)
- แก้ไขข้อมูลแพ็กเกจ
- ลบแพ็กเกจ
- ค้นหาแพ็กเกจ (ชื่อแพ็กเกจ, ความเร็ว, ราคา, ประเภทบริการ, การบริการ)

### 3. จัดการอุปกรณ์
- ดูรายการอุปกรณ์ทั้งหมด (แสดง: ลำดับ, ชื่อ/รหัสอุปกรณ์, ขนาดพอร์ต, ราคา, ประเภทบริการ)
- เพิ่มอุปกรณ์ใหม่ (ชื่อ/รหัสอุปกรณ์เป็นตัวเลือกเสริม, **ขนาดพอร์ต (ตัวเลขเท่านั้น)**, ราคา, แพ็กเกจที่เกี่ยวข้อง)
- Dropdown แพ็กเกจมีช่องค้นหาและจัดกลุ่มตามประเภทบริการ
- แก้ไขข้อมูลอุปกรณ์
- ลบอุปกรณ์
- ค้นหาอุปกรณ์ (ชื่ออุปกรณ์, ขนาดพอร์ต, ราคา, ประเภทบริการ)

### 4. จัดการบริการเสริม
- ดูรายการบริการเสริมทั้งหมด (แสดง: ลำดับ, ชื่อบริการเสริม, ราคา, รายละเอียด, ประเภทบริการ)
- เพิ่มบริการเสริมใหม่ (ชื่อบริการ, ราคา, รายละเอียด, แพ็กเกจที่เกี่ยวข้อง)
- Dropdown แพ็กเกจมีช่องค้นหาและจัดกลุ่มตามประเภทบริการ
- แก้ไขข้อมูลบริการเสริม
- ลบบริการเสริม
- ค้นหาบริการเสริม (ชื่อ, ราคา, ประเภทบริการ)

## 🔧 การแก้ไขปัญหา

### ปัญหาการเชื่อมต่อฐานข้อมูล
- ตรวจสอบการตั้งค่าใน `.env`
- ตรวจสอบว่า PostgreSQL ทำงานอยู่
- ตรวจสอบ port และ credentials
- ตรวจสอบว่าฐานข้อมูล `mydata` มีอยู่จริง

### ปัญหา API ไม่ทำงาน
- ตรวจสอบว่าเซิร์ฟเวอร์ทำงานอยู่ (`npm start`)
- ตรวจสอบ console log ในเบราว์เซอร์
- ตรวจสอบ network tab ใน Developer Tools
- ตรวจสอบว่า port 8000 ไม่ถูกใช้งาน

### ปัญหาการแสดงผล
- ตรวจสอบ console log
- ตรวจสอบว่า API ส่งข้อมูลถูกต้อง
- ตรวจสอบ JavaScript errors
- ตรวจสอบการเชื่อมต่อ CORS

### ปัญหาระบบ Session
- ตรวจสอบว่า sessionStorage ทำงานปกติ
- ตรวจสอบการตั้งค่า timer
- ตรวจสอบการทำงานของ event listeners

## 🔒 ระบบความปลอดภัย

### ระบบ Session Management
ระบบใช้ **sessionStorage** สำหรับการจัดการ session เพื่อความปลอดภัยสูงขึ้น:

#### พฤติกรรมของระบบ:
- ✅ **ปิดแท็บหรือปิดเบราว์เซอร์** → Logout อัตโนมัติทันที
- ✅ **รีเฟรชหน้า** → ยังคงอยู่ในระบบ (ไม่ logout)
- ✅ **เข้าเพจโดยตรงโดยไม่ล็อกอิน** → ถูกส่งกลับไปหน้า login.html ทันที
- ✅ **ระบบแจ้งเตือน Session** → แจ้งเตือนก่อนหมดเวลา 1 นาทีตรงกลางหน้าจอ

#### การทำงาน:
- เมื่อล็อกอินสำเร็จ: `sessionStorage.setItem("loggedIn", "true")`
- เมื่อกดปุ่ม logout: `sessionStorage.removeItem("loggedIn")`
- ทุกหน้าจะตรวจสอบ: `sessionStorage.getItem("loggedIn") !== "true"` → redirect ไป login.html
- **แจ้งเตือน Session**: แสดงข้อความ "Session จะหมดใน X วินาที" ตรงกลางหน้าจอเมื่อเหลือเวลา 1 นาทีหรือน้อยกว่า

#### ข้อดี:
- **ความปลอดภัยสูง** - ไม่เก็บข้อมูลล็อกอินถาวรในเครื่อง
- **ป้องกันการเข้าถึงโดยไม่ได้รับอนุญาต** - ถ้าเปิดแท็บใหม่จะต้องล็อกอินใหม่
- **แจ้งเตือนที่ชัดเจน** - ผู้ใช้จะได้รับการแจ้งเตือนก่อนหมดเวลา
- **ใช้งานง่าย** - ไม่ต้องกังวลเรื่องการ logout เอง

## 📝 หมายเหตุ

### ⚙️ การอัปเดตล่าสุด
- ✅ **Modal แจ้งเตือน**: เปลี่ยนจาก Alert เป็น Modal ในหน้า Login พร้อมสีหลักของบริษัท
- ✅ **Loading Indicator**: เพิ่ม loading spinner และข้อความ "กำลังเข้าสู่ระบบ..." เมื่อกดปุ่มเข้าสู่ระบบ
- ✅ **Enter Key Support**: กด Enter เพื่อปิด modal แจ้งเตือนได้
- ✅ **Dark Mode Header**: ส่วนหัวพร้อมโลโก้ NT รองรับทั้ง Light/Dark Mode
- ⭐ **ฟิลเตอร์ประเภทบริการ**: เพิ่มตัวกรอง `NT Corporate Internet` / `NT Corporate Internet Lite` ในหน้า monthly, equipment และ additional
- ⭐ **ปรับ validation**: Monthly รับความเร็วแบบ `500` หรือ `500/500` และชื่อแพ็กเกจเป็นตัวเลือกเสริม; Equipment ให้ชื่ออุปกรณ์เป็นตัวเลือกเสริมแต่บังคับขนาดพอร์ตเป็นตัวเลข
- ⭐ **Loading Overlay**: ปรับแอนิเมชันแถบโหลดและจรวดให้ลื่นไหลและรีเซ็ตได้ถูกต้อง
- 🔧 **ปรับปรุง Schema**: อัปเดต `db/schema.sql` ให้ไม่มีคอลัมน์ที่ไม่ใช้ และเพิ่ม index สำหรับการค้นหา
- 🔧 **ลบ API Endpoints ที่ไม่ได้ใช้**: ลบปลายทางเลือกข้อมูลฟรี/มีค่าใช้จ่ายที่ไม่รองรับแล้ว

### 🔐 ระบบความปลอดภัย
- ระบบใช้ sessionStorage สำหรับการจัดการ session เพื่อความปลอดภัยสูง
- ข้อมูลจะถูกบันทึกในฐานข้อมูล PostgreSQL
- ระบบรองรับการค้นหาข้อมูลแบบ real-time
- ใช้ absolute URLs สำหรับ API calls
- **Modal แจ้งเตือน**: แสดงข้อความแจ้งเตือนแบบ Modal แทน Alert พร้อมสีเหลืองและสีเทา
- **Loading Indicator**: แสดง loading spinner เมื่อกำลังเข้าสู่ระบบ
- **Enter Key Support**: กด Enter เพื่อปิด modal ได้
- **ระบบแจ้งเตือน Session**: แสดงแจ้งเตือนก่อนหมดเวลา 1 นาทีเท่านั้น ตรงกลางหน้าจอ
- **ระบบ Auto-Logout**: ออกจากระบบอัตโนมัติเมื่อไม่มีการใช้งาน 10 นาที
- **Dark Mode**: รองรับ Dark/Light Mode พร้อม header สีเทาในทั้งสองโหมด
- รองรับการใช้งานแบบ Multi-tab sync
- ใช้ CORS สำหรับการเรียก API cross-origin

### 🗄️ ฐานข้อมูล
- ใช้ Docker Container (`postgres`) สำหรับ PostgreSQL
- Connection Pool สำหรับประสิทธิภาพที่ดีขึ้น
- Foreign Key Constraints กับ ON DELETE CASCADE
- มี Indexes สำหรับการค้นหาที่เร็วขึ้น

## 👨‍💻 ผู้พัฒนา

ระบบ NT Service System - พัฒนาด้วย Node.js, Express.js, PostgreSQL และ Vanilla JavaScript

---

**หมายเหตุ:** ระบบนี้ถูกออกแบบมาเพื่อการจัดการบริการอินเทอร์เน็ตของ NT Service โดยเฉพาะ# NT_telecom
