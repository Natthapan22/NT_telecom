// API Routes สำหรับ monthly packages
const express = require('express');
const router = express.Router();
const Monthly = require('../models/Monthly');
const { query } = require('../db/connection');

// GET /api/monthly - ดึงข้อมูลแพ็กเกจรายเดือนทั้งหมด
router.get('/', async (req, res) => {
  try {
    const monthlyPackages = await Monthly.getAll();
    res.json({ packages: monthlyPackages || [] });
  } catch (error) {
    console.error('❌ Error fetching monthly packages:', error.message);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

// GET /api/monthly/:id - ดึงข้อมูลแพ็กเกจรายเดือนตาม ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const monthlyPackage = await Monthly.getById(id);
    
    if (!monthlyPackage) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลแพ็กเกจรายเดือนที่ต้องการ'
      });
    }

    res.json({ package: monthlyPackage });
  } catch (error) {
    console.error('Error fetching monthly package:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการดึงข้อมูลแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

// POST /api/monthly - สร้างแพ็กเกจรายเดือนใหม่
router.post('/', async (req, res) => {
  try {
    const { package_name, service_type, band_width, price, service } = req.body;

    const normalizedPackageName = package_name && package_name.trim() !== '' ? package_name.trim() : null;
    const normalizedBandWidth = (band_width !== undefined && band_width !== null) ? String(band_width).trim() : '';
    const normalizedPrice = Number(price);
    const speedPattern = /^(\d+(\.\d+)?)(\/\d+(\.\d+)?)?$/;

    // service_type และ service ไม่บังคับกรอกแล้ว (เป็น optional)

    if (!normalizedBandWidth || !speedPattern.test(normalizedBandWidth)) {
      return res.status(400).json({
        success: false,
        message: 'กรุณากรอกความเร็วอินเทอร์เน็ตเป็นตัวเลข เช่น 500 หรือ 500/500'
      });
    }

    if (Number.isNaN(normalizedPrice) || price === undefined || price === null) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุราคาที่เป็นตัวเลข'
      });
    }

    const newMonthlyPackage = await Monthly.create({
      package_name: normalizedPackageName,
      service_type: service_type || null,
      band_width: normalizedBandWidth,
      price: normalizedPrice,
      service: service || null
    });

    res.status(201).json({ package: newMonthlyPackage });
  } catch (error) {
    console.error('Error creating monthly package:', error);
    
    // ตรวจสอบ duplicate key error
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      return res.status(409).json({
        success: false,
        message: 'มีชื่อนี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
        error: 'ชื่อแพ็กเกจซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการสร้างแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

// PUT /api/monthly/:id - อัพเดตข้อมูลแพ็กเกจรายเดือน
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { package_name, service_type, band_width, price, service } = req.body;

    const normalizedPackageName = package_name && package_name.trim() !== '' ? package_name.trim() : null;
    const normalizedBandWidth = (band_width !== undefined && band_width !== null) ? String(band_width).trim() : '';
    const normalizedPrice = Number(price);
    const speedPattern = /^(\d+(\.\d+)?)(\/\d+(\.\d+)?)?$/;

    // service_type และ service ไม่บังคับกรอกแล้ว (เป็น optional)

    if (!normalizedBandWidth || !speedPattern.test(normalizedBandWidth)) {
      return res.status(400).json({
        success: false,
        message: 'กรุณากรอกความเร็วอินเทอร์เน็ตเป็นตัวเลข เช่น 500 หรือ 500/500'
      });
    }

    if (Number.isNaN(normalizedPrice) || price === undefined || price === null) {
      return res.status(400).json({
        success: false,
        message: 'กรุณาระบุราคาที่เป็นตัวเลข'
      });
    }

    // ดึงข้อมูลเดิมก่อนเพื่อตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่
    const existingPackage = await Monthly.getById(id);
    if (!existingPackage) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลแพ็กเกจรายเดือนที่ต้องการอัพเดต'
      });
    }

    // ตรวจสอบว่าข้อมูลที่แก้ไขเหมือนเดิมหรือไม่
    const isSamePackageName = existingPackage.package_name === normalizedPackageName || 
      (existingPackage.package_name && normalizedPackageName && 
       existingPackage.package_name.toLowerCase() === normalizedPackageName.toLowerCase());

    // ถ้าข้อมูลเหมือนเดิม (package_name เหมือนเดิม) ไม่ต้องตรวจสอบ duplicate
    // แต่ถ้าเปลี่ยนข้อมูล ต้องตรวจสอบว่าซ้ำกับข้อมูลอื่นหรือไม่
    if (!isSamePackageName && normalizedPackageName) {
      const nameCheck = await query(
        'SELECT id FROM monthly WHERE LOWER(package_name) = LOWER($1) AND id != $2 AND package_name IS NOT NULL',
        [normalizedPackageName, id]
      );
      if (nameCheck.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'มีชื่อนี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
          error: 'ชื่อแพ็กเกจซ้ำ'
        });
      }
    }

    const updatedMonthlyPackage = await Monthly.update(id, {
      package_name: normalizedPackageName,
      service_type: service_type || null,
      band_width: normalizedBandWidth,
      price: normalizedPrice,
      service: service || null
    });

    if (!updatedMonthlyPackage) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลแพ็กเกจรายเดือนที่ต้องการอัพเดต'
      });
    }

    res.json({ package: updatedMonthlyPackage });
  } catch (error) {
    console.error('Error updating monthly package:', error);
    
    // ตรวจสอบ duplicate key error
    if (error.code === '23505' || (error.originalError && error.originalError.code === '23505')) {
      return res.status(409).json({
        success: false,
        message: 'มีชื่อนี้อยู่แล้ว กรุณาใช้ชื่ออื่น',
        error: 'ชื่อแพ็กเกจซ้ำ'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการอัพเดตข้อมูลแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

// DELETE /api/monthly/:id - ลบข้อมูลแพ็กเกจรายเดือน
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedMonthlyPackage = await Monthly.delete(id);

    if (!deletedMonthlyPackage) {
      return res.status(404).json({
        success: false,
        message: 'ไม่พบข้อมูลแพ็กเกจรายเดือนที่ต้องการลบ'
      });
    }

    res.json({ package: deletedMonthlyPackage });
  } catch (error) {
    console.error('Error deleting monthly package:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการลบข้อมูลแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

// GET /api/monthly/search/:name - ค้นหาแพ็กเกจรายเดือนตามชื่อ
router.get('/search/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const monthlyPackages = await Monthly.searchByName(name);

    res.json({ packages: monthlyPackages || [] });
  } catch (error) {
    console.error('Error searching monthly packages:', error);
    res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการค้นหาแพ็กเกจรายเดือน',
      error: error.message
    });
  }
});

module.exports = router;