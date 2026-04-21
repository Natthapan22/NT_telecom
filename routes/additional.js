// API Routes สำหรับ additional services
const express = require('express');
const router = express.Router();
const Additional = require('../models/Additional');
const { query } = require('../db/connection');

// GET /api/additional - ดึงข้อมูลบริการเสริมทั้งหมด
router.get('/', async (req, res) => {
  try {
    const additionalServices = await Additional.getAll();
    res.json({ additional: additionalServices || [] });
  } catch (error) {
    console.error('Error fetching additional services:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลบริการเสริม',
      error: error.message
    });
  }
});

// GET /api/additional/:id - ดึงข้อมูลบริการเสริมตาม ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const additionalService = await Additional.getById(id);
    
    if (!additionalService) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลบริการเสริมที่ต้องการ'
      });
    }

    res.json({ additional: additionalService });
  } catch (error) {
    console.error('Error fetching additional service:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลบริการเสริม',
      error: error.message
    });
  }
});

// POST /api/additional - สร้างบริการเสริมใหม่
router.post('/', async (req, res) => {
  try {
    let { extra_name, price_unit, unit_type, service_type } = req.body;

    if (!extra_name || !extra_name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุชื่อบริการเสริม'
      });
    }

    if (!service_type || !service_type.trim()) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุประเภทบริการ (service_type)'
      });
    }

    // แปลงค่า price_unit เป็นตัวเลขหรือ null
    if (price_unit === undefined || price_unit === null || price_unit === '') {
      price_unit = null;
    } else {
      const parsedPrice = parseFloat(price_unit);
      price_unit = Number.isNaN(parsedPrice) ? null : parsedPrice;
    }

    const newAdditionalService = await Additional.create({ extra_name, price_unit, unit_type, service_type });

    res.status(201).json({ additional: newAdditionalService });
  } catch (error) {
    console.error('Error creating additional service:', error);
    
    // ตรวจสอบ unique constraint violation
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      let errorMessage = 'มีชื่อบริการเสริมนี้อยู่แล้ว กรุณาใช้ชื่ออื่น';
      
      // ตรวจสอบว่าเป็น constraint ไหน
      if (error.constraint === 'idx_additional_extra_name' || (error.originalError && error.originalError.constraint === 'idx_additional_extra_name')) {
        errorMessage = 'มีชื่อบริการเสริมนี้อยู่แล้ว กรุณาใช้ชื่ออื่น';
      }
      
      return res.status(409).json({
        success: false,
        message: errorMessage,
        error: 'ชื่อบริการเสริมซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสร้างบริการเสริม',
      error: error.message
    });
  }
});

// PUT /api/additional/:id - อัพเดตข้อมูลบริการเสริม
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let { extra_name, price_unit, unit_type, service_type } = req.body;

    if (!extra_name || !extra_name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุชื่อบริการเสริม'
      });
    }

    if (!service_type || !service_type.trim()) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุประเภทบริการ (service_type)'
      });
    }

    if (price_unit === undefined || price_unit === null || price_unit === '') {
      price_unit = null;
    } else {
      const parsedPrice = parseFloat(price_unit);
      price_unit = Number.isNaN(parsedPrice) ? null : parsedPrice;
    }

    // ดึงข้อมูลเดิมก่อนเพื่อตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่
    const existingService = await Additional.getById(id);
    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลบริการเสริมที่ต้องการอัพเดต'
      });
    }

    // ตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่
    const isSameExtraName = existingService.extra_name === extra_name.trim() || 
      (existingService.extra_name && extra_name && 
       existingService.extra_name.toLowerCase() === extra_name.trim().toLowerCase());

    // ถ้าข้อมูลเหมือนเดิม (extra_name เหมือนเดิม) ไม่ต้องตรวจสอบ duplicate
    // แต่ถ้าเปลี่ยนข้อมูล ต้องตรวจสอบว่าซ้ำกับข้อมูลอื่นหรือไม่
    if (!isSameExtraName && extra_name) {
      const nameCheck = await query(
        'SELECT id FROM additional WHERE LOWER(extra_name) = LOWER($1) AND id != $2',
        [extra_name.trim(), id]
      );
      if (nameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'มีชื่อบริการเสริมนี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
          error: 'ชื่อบริการเสริมซ้ำ'
        });
      }
    }

    const updatedAdditionalService = await Additional.update(id, { extra_name, price_unit, unit_type, service_type });

    if (!updatedAdditionalService) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลบริการเสริมที่ต้องการอัพเดต'
      });
    }

    res.json({ additional: updatedAdditionalService });
  } catch (error) {
    console.error('Error updating additional service:', error);
    
    // ตรวจสอบ unique constraint violation
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      let errorMessage = 'มีชื่อบริการเสริมนี้อยู่แล้ว กรุณาใช้ชื่ออื่น';
      
      // ตรวจสอบว่าเป็น constraint ไหน
      if (error.constraint === 'idx_additional_extra_name' || (error.originalError && error.originalError.constraint === 'idx_additional_extra_name')) {
        errorMessage = 'มีชื่อบริการเสริมนี้อยู่แล้ว กรุณาใช้ชื่ออื่น';
      }
      
      return res.status(409).json({
        success: false,
        message: errorMessage,
        error: 'ชื่อบริการเสริมซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัพเดตข้อมูลบริการเสริม',
      error: error.message
    });
  }
});

// DELETE /api/additional/:id - ลบข้อมูลบริการเสริม
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedAdditionalService = await Additional.delete(id);

    if (!deletedAdditionalService) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลบริการเสริมที่ต้องการลบ'
      });
    }

    res.json({ additional: deletedAdditionalService });
  } catch (error) {
    console.error('Error deleting additional service:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการลบข้อมูลบริการเสริม',
      error: error.message
    });
  }
});

// GET /api/additional/search/:name - ค้นหาบริการเสริมตามชื่อ
router.get('/search/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const additionalServices = await Additional.searchByName(name);

    res.json({ additional: additionalServices || [] });
  } catch (error) {
    console.error('Error searching additional services:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการค้นหาบริการเสริม',
      error: error.message
    });
  }
});

module.exports = router;

