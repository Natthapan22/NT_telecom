// Model สำหรับตาราง equipment
const { query } = require('../db/connection');

class Equipment {
  // ดึงข้อมูลอุปกรณ์ทั้งหมด
  static async getAll() {
    const result = await query(`
      SELECT *
      FROM equipment
      ORDER BY created_at DESC
    `);
    return result.rows;
  }

  // ดึงข้อมูลอุปกรณ์ตาม ID
  static async getById(id) {
    const result = await query(`
      SELECT *
      FROM equipment
      WHERE id = $1
    `, [id]);
    return result.rows[0];
  }

  // สร้างข้อมูลอุปกรณ์ใหม่
  static async create(equipmentData) {
    const { equipment_name, port_size, price, service_type } = equipmentData;
    
    // จัดการ null values - ถ้าเป็น null หรือ empty string ให้เป็น null
    const equipmentNameValue = (equipment_name && equipment_name.trim() !== '') ? equipment_name.trim() : null;
    const portSizeValue = (port_size && port_size.trim() !== '') ? port_size.trim() : null;
    
    // price เป็น NOT NULL ดังนั้นต้องมีค่า
    if (price === null || price === undefined || price === '') {
      throw new Error('ค่าเช่าต่อเดือน (price) จำเป็นต้องระบุ');
    }
    
    // service_type เป็น NOT NULL ดังนั้นต้องมีค่า
    if (!service_type || service_type.trim() === '') {
      throw new Error('ประเภทบริการ (service_type) จำเป็นต้องระบุ');
    }

    if (portSizeValue === null) {
      throw new Error('ขนาดพอร์ต (port_size) จำเป็นต้องระบุ');
    }
    
    const result = await query(
      'INSERT INTO equipment (equipment_name, service_type, port_size, price) VALUES ($1, $2, $3, $4) RETURNING *',
      [equipmentNameValue, service_type, portSizeValue, price]
    );
    return result.rows[0];
  }

  // อัพเดตข้อมูลอุปกรณ์
  static async update(id, equipmentData) {
    const { equipment_name, port_size, price, service_type } = equipmentData;
    
    // จัดการ null values - ถ้าเป็น null หรือ empty string ให้เป็น null
    const equipmentNameValue = (equipment_name && equipment_name.trim() !== '') ? equipment_name.trim() : null;
    const portSizeValue = (port_size && port_size.trim() !== '') ? port_size.trim() : null;
    
    // price เป็น NOT NULL ดังนั้นต้องมีค่า
    if (price === null || price === undefined || price === '') {
      throw new Error('ค่าเช่าต่อเดือน (price) จำเป็นต้องระบุ');
    }
    
    // service_type เป็น NOT NULL ดังนั้นต้องมีค่า
    if (!service_type || service_type.trim() === '') {
      throw new Error('ประเภทบริการ (service_type) จำเป็นต้องระบุ');
    }

    if (portSizeValue === null) {
      throw new Error('ขนาดพอร์ต (port_size) จำเป็นต้องระบุ');
    }
    
    const result = await query(
      'UPDATE equipment SET equipment_name = $1, service_type = $2, port_size = $3, price = $4 WHERE id = $5 RETURNING *',
      [equipmentNameValue, service_type, portSizeValue, price, id]
    );
    return result.rows[0];
  }

  // ลบข้อมูลอุปกรณ์
  static async delete(id) {
    const result = await query('DELETE FROM equipment WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
  }
}

module.exports = Equipment;



