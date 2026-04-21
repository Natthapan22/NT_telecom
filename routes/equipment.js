// API Routes สำหรับ equipment
const express = require('express');
const router = express.Router();
const Equipment = require('../models/Equipment');
const { query } = require('../db/connection');

// GET /api/equipment - ดึงข้อมูลอุปกรณ์ทั้งหมด
router.get('/', async (req, res) => {
  try {
    const equipment = await Equipment.getAll();
    res.json({ equipment: equipment || [] });
  } catch (error) {
    console.error('Error fetching equipment:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลอุปกรณ์',
      error: error.message
    });
  }
});

// GET /api/equipment/:id - ดึงข้อมูลอุปกรณ์ตาม ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const equipment = await Equipment.getById(id);
    
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลอุปกรณ์ที่ต้องการ'
      });
    }

    res.json({ equipment: equipment });
  } catch (error) {
    console.error('Error fetching equipment:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลอุปกรณ์',
      error: error.message
    });
  }
});

// POST /api/equipment - สร้างข้อมูลอุปกรณ์ใหม่
router.post('/', async (req, res) => {
  try {
    console.log('📥 POST /api/equipment - Request body:', req.body);
    const { equipment_name, port_size, price, service_type } = req.body;
    console.log('📊 Extracted values:', { equipment_name, port_size, price, service_type });

    // ตรวจสอบข้อมูลที่จำเป็น (price และ service_type)
    if (!price || price === '' || isNaN(price)) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุค่าเช่าต่อเดือน (price)'
      });
    }
    
    if (!port_size || String(port_size).trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุขนาดพอร์ต (port_size)'
      });
    }
    
    const portSizeStr = String(port_size).trim();
    if (portSizeStr.length > 50) {
      return res.status(400).json({
        success: false,
        message: 'ขนาดพอร์ตต้องไม่เกิน 50 ตัวอักษร'
      });
    }
    
    if (!service_type) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุประเภทบริการ (service_type)'
      });
    }

    const newEquipment = await Equipment.create({ equipment_name, port_size, price, service_type });

    res.status(201).json({ equipment: newEquipment });
  } catch (error) {
    console.error('Error creating equipment:', error);
    console.error('Error stack:', error.stack);
    
    // ตรวจสอบ unique constraint violation (เฉพาะชื่อ)
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      // ตรวจสอบว่าเป็น constraint ของชื่อหรือไม่
      if (error.constraint === 'idx_equipment_name' || (error.originalError && error.originalError.constraint === 'idx_equipment_name')) {
        return res.status(409).json({
          success: false,
          message: 'มีชื่อหรือรหัสอุปกรณ์นี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
          error: 'ชื่ออุปกรณ์ซ้ำ'
        });
      }
      // ถ้าเป็น constraint อื่น (ไม่ควรเกิดขึ้นเพราะลบ unique index ของ port_size แล้ว)
      return res.status(409).json({
        success: false,
        message: 'มีข้อมูลนี้อยู่แล้ว กรุณาใช้ข้อมูลอื่น',
        error: 'ข้อมูลซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสร้างข้อมูลอุปกรณ์',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// PUT /api/equipment/:id - อัพเดตข้อมูลอุปกรณ์
router.put('/:id', async (req, res) => {
  try {
    console.log('📥 PUT /api/equipment/:id - Request body:', req.body);
    const { id } = req.params;
    const { equipment_name, port_size, price, service_type } = req.body;
    console.log('📊 Extracted values:', { equipment_name, port_size, price, service_type });

    // ตรวจสอบข้อมูลที่จำเป็น
    if (!price || price === '' || isNaN(price)) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุค่าเช่าต่อเดือน (price)'
      });
    }
    
    if (!port_size || String(port_size).trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุขนาดพอร์ต (port_size)'
      });
    }
    
    const portSizeStr = String(port_size).trim();
    if (portSizeStr.length > 50) {
      return res.status(400).json({
        success: false,
        message: 'ขนาดพอร์ตต้องไม่เกิน 50 ตัวอักษร'
      });
    }
    
    if (!service_type) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุประเภทบริการ (service_type)'
      });
    }

    // ดึงข้อมูลเดิมก่อนเพื่อตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่
    const existingEquipment = await Equipment.getById(id);
    if (!existingEquipment) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลอุปกรณ์ที่ต้องการอัพเดต'
      });
    }

    // ตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่ (เฉพาะชื่อ)
    const isSameEquipmentName = existingEquipment.equipment_name === equipment_name || 
      (existingEquipment.equipment_name && equipment_name && 
       existingEquipment.equipment_name.toLowerCase() === equipment_name.toLowerCase().trim());

    // ถ้าข้อมูลเหมือนเดิม (equipment_name เหมือนเดิม) ไม่ต้องตรวจสอบ duplicate
    // แต่ถ้าเปลี่ยนชื่อ ต้องตรวจสอบว่าซ้ำกับข้อมูลอื่นหรือไม่
    // หมายเหตุ: port_size และฟิลด์อื่นๆ ซ้ำได้ แค่ชื่อเท่านั้นที่ห้ามซ้ำ
    if (!isSameEquipmentName && equipment_name) {
      const nameCheck = await query(
        'SELECT id FROM equipment WHERE LOWER(equipment_name) = LOWER($1) AND id != $2 AND equipment_name IS NOT NULL',
        [equipment_name.trim(), id]
      );
      if (nameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'มีชื่อหรือรหัสอุปกรณ์นี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
          error: 'ชื่ออุปกรณ์ซ้ำ'
        });
      }
    }

    const updatedEquipment = await Equipment.update(id, { equipment_name, port_size, price, service_type });

    if (!updatedEquipment) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลอุปกรณ์ที่ต้องการอัพเดต'
      });
    }

    res.json({ equipment: updatedEquipment });
  } catch (error) {
    console.error('Error updating equipment:', error);
    console.error('Error stack:', error.stack);
    
    // ตรวจสอบ unique constraint violation (เฉพาะชื่อ)
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      // ตรวจสอบว่าเป็น constraint ของชื่อหรือไม่
      if (error.constraint === 'idx_equipment_name' || (error.originalError && error.originalError.constraint === 'idx_equipment_name')) {
        return res.status(409).json({
          success: false,
          message: 'มีชื่อหรือรหัสอุปกรณ์นี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
          error: 'ชื่ออุปกรณ์ซ้ำ'
        });
      }
      // ถ้าเป็น constraint อื่น (ไม่ควรเกิดขึ้นเพราะลบ unique index ของ port_size แล้ว)
      return res.status(409).json({
        success: false,
        message: 'มีข้อมูลนี้อยู่แล้ว กรุณาใช้ข้อมูลอื่น',
        error: 'ข้อมูลซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัพเดตข้อมูลอุปกรณ์',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// DELETE /api/equipment/:id - ลบข้อมูลอุปกรณ์
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedEquipment = await Equipment.delete(id);

    if (!deletedEquipment) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลอุปกรณ์ที่ต้องการลบ'
      });
    }

    res.json({ equipment: deletedEquipment });
  } catch (error) {
    console.error('Error deleting equipment:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการลบข้อมูลอุปกรณ์',
      error: error.message
    });
  }
});

// ลบ endpoint search/:portSize เพราะไม่มี method ใน model และไม่ได้ใช้งาน

module.exports = router;


