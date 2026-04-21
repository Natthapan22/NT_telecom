// Model สำหรับตาราง monthly (ตารางหลัก)
const { query } = require('../db/connection');

class Monthly {
  // ดึงข้อมูลแพ็กเกจรายเดือนทั้งหมด
  static async getAll() {
    try {
      console.log('🔍 Monthly.getAll() - กำลัง query ข้อมูล...');
      const result = await query('SELECT * FROM monthly ORDER BY created_at DESC');
      console.log('✅ Query สำเร็จ จำนวน rows:', result.rows.length);
      return result.rows;
    } catch (error) {
      console.error('❌ Monthly.getAll() Error:');
      console.error('   Error message:', error.message);
      console.error('   Error code:', error.code);
      console.error('   Error detail:', error.detail);
      throw error;
    }
  }

  // ดึงข้อมูลแพ็กเกจรายเดือนตาม ID
  static async getById(id) {
    const result = await query('SELECT * FROM monthly WHERE id = $1', [id]);
    return result.rows[0];
  }

  // สร้างแพ็กเกจรายเดือนใหม่
  static async create(monthlyData) {
    const { package_name, band_width, price, service_type, service } = monthlyData;
    const result = await query(
      'INSERT INTO monthly (package_name, band_width, price, service_type, service) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [package_name, band_width, price, service_type, service]
    );
    return result.rows[0];
  }

  // อัพเดตข้อมูลแพ็กเกจรายเดือน
  static async update(id, monthlyData) {
    const { package_name, band_width, price, service_type, service } = monthlyData;
    const result = await query(
      'UPDATE monthly SET package_name = $1, band_width = $2, price = $3, service_type = $4, service = $5 WHERE id = $6 RETURNING *',
      [package_name, band_width, price, service_type, service, id]
    );
    return result.rows[0];
  }

  // ลบข้อมูลแพ็กเกจรายเดือน
  static async delete(id) {
    const result = await query('DELETE FROM monthly WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
  }

  // ค้นหาแพ็กเกจรายเดือนตามชื่อ
  static async searchByName(packageName) {
    const result = await query('SELECT * FROM monthly WHERE package_name ILIKE $1', [`%${packageName}%`]);
    return result.rows;
  }
}

module.exports = Monthly;