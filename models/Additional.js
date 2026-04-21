// Model สำหรับตาราง additional
const { query } = require('../db/connection');

class Additional {
  // ดึงข้อมูลบริการเสริมทั้งหมด
  static async getAll() {
    const result = await query(`
      SELECT *
      FROM additional
      ORDER BY created_at DESC
    `);
    return result.rows;
  }

  // ดึงข้อมูลบริการเสริมตาม ID
  static async getById(id) {
    const result = await query(`
      SELECT *
      FROM additional
      WHERE id = $1
    `, [id]);
    return result.rows[0];
  }

  // สร้างบริการเสริมใหม่
  static async create(additionalData) {
    const { extra_name, price_unit, unit_type, service_type } = additionalData;

    const result = await query(
      'INSERT INTO additional (extra_name, service_type, price_unit, unit_type) VALUES ($1, $2, $3, $4) RETURNING *',
      [extra_name, service_type, price_unit, unit_type]
    );
    return result.rows[0];
  }

  // อัพเดตข้อมูลบริการเสริม
  static async update(id, additionalData) {
    const { extra_name, price_unit, unit_type, service_type } = additionalData;

    const result = await query(
      'UPDATE additional SET extra_name = $1, service_type = $2, price_unit = $3, unit_type = $4 WHERE id = $5 RETURNING *',
      [extra_name, service_type, price_unit, unit_type, id]
    );
    return result.rows[0];
  }

  // ลบข้อมูลบริการเสริม
  static async delete(id) {
    const result = await query('DELETE FROM additional WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
  }

  // ค้นหาบริการเสริมตามชื่อ
  static async searchByName(extraName) {
    const result = await query(`
      SELECT *
      FROM additional
      WHERE extra_name ILIKE $1
    `, [`%${extraName}%`]);
    return result.rows;
  }
}

module.exports = Additional;



