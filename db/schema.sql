-- ========================
-- ตาราง monthly (ตารางแม่)
-- ========================
CREATE TABLE IF NOT EXISTS monthly (
  id SERIAL PRIMARY KEY,
  package_name VARCHAR(100),
  band_width VARCHAR(20) NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  service_type VARCHAR(50),
  service VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_monthly_package_name
  ON monthly (LOWER(package_name));

CREATE INDEX IF NOT EXISTS idx_monthly_service_type
  ON monthly (service_type);

-- =========================
-- ตาราง equipment (ตารางลูก)
-- =========================
CREATE TABLE IF NOT EXISTS equipment (
  id SERIAL PRIMARY KEY,
  equipment_name VARCHAR(100),
  service_type VARCHAR(50) NOT NULL,
  port_size VARCHAR(50),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_equipment_name
  ON equipment (LOWER(equipment_name))
  WHERE equipment_name IS NOT NULL;

-- ลบ unique index ของ port_size ออก เพราะต้องการให้ port_size ซ้ำได้
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_equipment_port_size
--   ON equipment (LOWER(port_size))
--   WHERE port_size IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_equipment_service_type
  ON equipment (service_type);

-- ==========================
-- ตาราง additional (ตารางลูก)
-- ==========================
CREATE TABLE IF NOT EXISTS additional (
  id SERIAL PRIMARY KEY,
  extra_name VARCHAR(255) NOT NULL,
  service_type VARCHAR(50),
  price_unit NUMERIC(12, 2),
  unit_type VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_additional_extra_name
  ON additional (LOWER(extra_name));

CREATE INDEX IF NOT EXISTS idx_additional_service_type
  ON additional (service_type);

-- ========================
-- Seed Data (Initial Data)
-- ========================
-- เพิ่มข้อมูลตัวอย่างสำหรับทดสอบ

-- Monthly Packages
INSERT INTO monthly (package_name, band_width, price, service_type, service) VALUES
  ('Corporate Internet 500', '500/500', 5000.00, 'corporate', 'international'),
  ('Corporate Internet 1000', '1000/1000', 10000.00, 'corporate', 'international'),
  ('Corporate Lite 100', '100/100', 2000.00, 'corporate-lite', 'domestic'),
  ('Corporate Lite 200', '200/200', 3500.00, 'corporate-lite', 'domestic')
ON CONFLICT DO NOTHING;

-- Equipment
INSERT INTO equipment (equipment_name, service_type, port_size, price) VALUES
  ('Router CPE-1', 'corporate', '1000', 500.00),
  ('Router CPE-2', 'corporate', '500', 300.00),
  ('Switch 24-Port', 'corporate-lite', '100', 200.00),
  ('Access Point', 'corporate-lite', '200', 250.00)
ON CONFLICT DO NOTHING;

-- Additional Services
INSERT INTO additional (extra_name, service_type, price_unit, unit_type) VALUES
  ('Static IP Address', 'corporate', 500.00, 'ต่อเดือน'),
  ('Dedicated Bandwidth', 'corporate', 2000.00, 'ต่อเดือน'),
  ('SMS Gateway', 'corporate-lite', 0.50, 'ต่อ SMS'),
  ('Email Service', 'corporate-lite', 1000.00, 'ต่อเดือน')
ON CONFLICT DO NOTHING;

