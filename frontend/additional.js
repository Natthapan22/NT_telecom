/**
 * ============================================
 * ระบบจัดการบริการเสริม (Additional Services)
 * ============================================
 * 
 * โครงสร้างโค้ด:
 * 1. Constants & Configuration
 * 2. Global State Variables
 * 3. API Functions
 * 4. UI Rendering Functions
 * 5. Form Management Functions
 * 6. Session & Security Functions
 * 7. Event Listeners & Initialization
 */

// ============================================
// 1. CONSTANTS & CONFIGURATION
// ============================================

/**
 * ค่าคงที่สำหรับการใช้งาน
 */
// Extend CONFIG from config.js with additional settings
CONFIG.SESSION_TIMEOUT = CONFIG.SESSION_TIMEOUT || 600000;      // 10 นาที
CONFIG.SESSION_WARNING_TIME = CONFIG.SESSION_WARNING_TIME || 60000;  // 1 นาที
CONFIG.LOGIN_CHECK_INTERVAL = 30000;  // 30 วินาที
CONFIG.EDIT_MODE_OFF = -1;            // ค่าแสดงว่าไม่ใช่โหมดแก้ไข

/**
 * DOM Element IDs ที่ใช้ในโค้ด
 */
const ELEMENTS = {
  // Form fields
  ADDON_NAME: 'addonName',
  ADDON_PRICE: 'addonPrice',
  ADDON_DETAIL: 'addonDetail',
  SERVICE_TYPE: 'serviceType',
  
  // Buttons
  LOGOUT_BTN: 'logoutBtn',
  ADD_BUTTON: "button[onclick='addAddon()']",
  
  // Table
  ADDON_TABLE: '#addonTable tbody',
  
  // Search
  SEARCH_BOX: 'searchBox',
  
  // Session countdown
  SESSION_COUNTDOWN: 'sessionCountdown'
};

// ============================================
// 2. GLOBAL STATE VARIABLES
// ============================================

/**
 * ข้อมูลบริการเสริมทั้งหมด
 * @type {Array}
 */
let addonList = [];

/**
 * Index ของรายการที่กำลังแก้ไข (-1 = ไม่ใช่โหมดแก้ไข)
 * @type {number}
 */
let editIndex = CONFIG.EDIT_MODE_OFF;


/**
 * Timer สำหรับ session countdown
 * @type {number|null}
 */
let sessionCountdownTimer = null;

/**
 * เวลาเริ่มต้นของ session (timestamp)
 * @type {number|null}
 */
let sessionStartTime = null;

/**
 * Timer สำหรับ inactivity detection
 * @type {number|null}
 */
let inactivityTimer = null;

// ============================================
// 3. UTILITY FUNCTIONS
// ============================================

// ========== Loading Indicator ==========
function showLoading(text = 'กำลังโหลดข้อมูล...') {
  const overlay = document.getElementById('loadingOverlay');
  const loadingText = overlay?.querySelector('.loading-text');
  if (overlay) {
    overlay.style.display = 'flex';
    if (loadingText) loadingText.textContent = text;
  }
}

function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.style.display = 'none';
  }
}

// ========== Custom Confirm Dialog ==========
function showConfirm(message) {
  return new Promise((resolve) => {
    const dialog = document.getElementById('confirmDialog');
    const messageEl = document.getElementById('confirmMessage');
    const cancelBtn = document.getElementById('confirmCancel');
    const okBtn = document.getElementById('confirmOk');
    
    if (!dialog || !messageEl || !cancelBtn || !okBtn) {
      resolve(false);
      return;
    }
    
    messageEl.textContent = message;
    dialog.style.display = 'flex';
    
    // Focus ที่ปุ่มยืนยัน
    okBtn.focus();
    
    const cleanup = () => {
      dialog.style.display = 'none';
      cancelBtn.onclick = null;
      okBtn.onclick = null;
      document.removeEventListener('keydown', handleKeyDown);
    };
    
    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        cleanup();
        resolve(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
        resolve(false);
      }
    };
    
    // เพิ่ม event listener สำหรับ keyboard
    document.addEventListener('keydown', handleKeyDown);
    
    cancelBtn.onclick = () => {
      cleanup();
      resolve(false);
    };
    
    okBtn.onclick = () => {
      cleanup();
      resolve(true);
    };
  });
}

// ========== Button Loading State ==========
function setButtonLoading(buttonId, loading = true) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  
  if (loading) {
    btn.classList.add('loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ============================================
// 4. API FUNCTIONS
// ============================================

/**
 * โหลดข้อมูลบริการเสริมทั้งหมดจาก API
 * @returns {Promise<void>}
 */
async function loadAddons() {
  // ไม่ต้องเรียก showLoading() เพื่อไม่ให้ทับข้อความเริ่มต้น
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}/additional`, {
      cache: 'no-store'
      // ไม่ส่ง Cache-Control header เพื่อหลีกเลี่ยง CORS preflight
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. ${errorText || 'ไม่สามารถโหลดข้อมูลได้'}`);
    }
    
    const result = await response.json();
    
    addonList = (result.additional || result.data || []);
    renderTable();
  } catch (error) {
    console.error('❌ Error loading addons:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบ:\n1. เซิร์ฟเวอร์กำลังทำงานอยู่หรือไม่\n2. การเชื่อมต่ออินเทอร์เน็ต\n3. URL ของ API';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้งหรือรีเฟรชหน้าเว็บ`;
    }
    showError(errorMsg);
  } finally {
    // ไม่ต้อง hideLoading() เพราะจะซ่อนอัตโนมัติหลังจาก 0.5 วินาที
  }
}

// ============================================
// 4. UI RENDERING FUNCTIONS
// ============================================
/**
 * แปลประเภทบริการเป็นภาษาไทย
 * @param {string} serviceType - ค่าประเภทบริการ
 * @returns {string} - ข้อความแสดงประเภทบริการ
 */
function translateServiceType(type) {
  switch (type) {
    case "corporate":
      return "NT Corporate Internet";
    case "corporate-lite":
      return "NT Corporate Internet Lite";
    case "home":
      return "Home";
    default:
      return "-";
  }
}

function translateServiceCategory(category) {
  switch (category) {
    case 'international':
      return "International";
    case 'domestic':
      return "Domestic";
    default:
      return "-";
  }
}


/**
 * แสดงข้อมูลบริการเสริมในตาราง
 * @param {Array} filtered - ข้อมูลที่ต้องการแสดง (ถ้าไม่ระบุจะแสดงทั้งหมด)
 */
function renderTable(filtered = addonList) {
  const tbody = document.querySelector(ELEMENTS.ADDON_TABLE);
  if (!tbody) {
    console.warn('⚠️ Table tbody not found');
    return;
  }
  
  tbody.innerHTML = "";

  const searchTerm = document.getElementById("searchBox")?.value.trim() || "";
  const serviceTypeFilter = document.getElementById("addonServiceTypeFilter")?.value || "all";

  const sorted = [...filtered].sort((a, b) => (a.id || 0) - (b.id || 0));
  const filteredByService = sorted.filter(addon => serviceTypeFilter === "all" || addon.service_type === serviceTypeFilter);

  if (!filteredByService || filteredByService.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="6" class="empty-state">
        <div style="text-align: center; padding: 40px 20px; color: #999;">
          <div style="font-size: 48px; margin-bottom: 10px;">📭</div>
          <div style="font-size: 16px; font-weight: 500;">ไม่มีข้อมูล</div>
          <div style="font-size: 14px; margin-top: 5px; color: #bbb;">กรุณาเพิ่มข้อมูลบริการเสริม</div>
        </div>
      </td>
    `;
    tbody.appendChild(emptyRow);
    return;
  }

  filteredByService.forEach((addon, index) => {
    const row = document.createElement("tr");
    
    const addonName = addon.extra_name || addon.name || '-';
    const highlightedName = highlightText(addonName, searchTerm);
    const serviceTypeText = translateServiceType(addon.service_type);
    const highlightedServiceType = highlightText(serviceTypeText, searchTerm);
    const hasPrice = addon.price_unit !== null && addon.price_unit !== undefined && addon.price_unit !== '';
    const priceDisplay = hasPrice ? addon.price_unit : '-';
    const highlightedPrice = hasPrice ? highlightText(String(priceDisplay), searchTerm) : '-';
    const unitText = formatUnitType(addon.unit_type);
    const highlightedUnit = highlightText(unitText === '-' ? '-' : unitText, searchTerm);
    
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${highlightedName}</td>
      <td>${highlightedServiceType}</td>
      <td>${highlightedPrice}</td>
      <td>${highlightedUnit}</td>
      <td>
        <button onclick="editAddon(${addonList.findIndex(a => a.id === addon.id)})">แก้ไข</button>
        <button onclick="deleteAddon(${addon.id})">ลบ</button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// ========== Helper Functions ==========
// Highlight คำค้นหาในข้อความ
function highlightText(text, searchTerm) {
  if (!searchTerm || !text || text === '-') return escapeHtml(text);
  
  const escapedText = escapeHtml(text);
  const escapedTerm = escapeHtml(searchTerm);
  const regex = new RegExp(`(${escapedTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  
  return escapedText.replace(regex, '<mark style="background: #ffeb3b; padding: 2px 4px; border-radius: 3px;">$1</mark>');
}

/**
 * จัดรูปแบบ unit_type สำหรับแสดงผล
 * @param {string|null} unitType - หน่วยประเภท
 * @returns {string} ข้อความที่จัดรูปแบบแล้ว
 */
function formatUnitType(unitType) {
  if (!unitType || unitType.trim() === '' || unitType === 'ต่อเดือน') {
    return '-';
  }
  return escapeHtml(unitType);
}

/**
 * Escape HTML เพื่อป้องกัน XSS
 * @param {string} text - ข้อความที่ต้องการ escape
 * @returns {string} ข้อความที่ escape แล้ว
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// 5. FORM MANAGEMENT FUNCTIONS
// ============================================

/**
 * ดึงค่าจากฟอร์ม
 * @returns {Object|null} ข้อมูลจากฟอร์ม หรือ null ถ้าไม่ครบ
 */
function getFormData() {
  const nameField = document.getElementById(ELEMENTS.ADDON_NAME);
  const priceField = document.getElementById(ELEMENTS.ADDON_PRICE);
  const detailField = document.getElementById(ELEMENTS.ADDON_DETAIL);
  const serviceTypeField = document.getElementById(ELEMENTS.SERVICE_TYPE);
  
  if (!nameField || !priceField || !detailField || !serviceTypeField) {
    showError('ไม่พบฟิลด์ในฟอร์ม');
    return null;
  }
  
  return {
    name: nameField.value.trim(),
    price: priceField.value.trim(),
    detail: detailField.value.trim(),
    serviceType: serviceTypeField.value
  };
}

/**
 * ล้าง error messages ทั้งหมด
 */
function clearValidationErrors() {
  const errorElements = [
    'errorServiceType',
    'errorAddonName',
    'errorAddonPrice',
    'errorAddonDetail'
  ];
  
  errorElements.forEach(id => {
    const element = document.getElementById(id);
    if (element) element.textContent = "";
  });
  
  // ลบ class has-error
  document.querySelectorAll('.form-group').forEach(group => {
    group.classList.remove('has-error');
  });
}

/**
 * แสดง error message ใต้ช่องกรอก
 * @param {string} fieldId - ID ของ field (เช่น "AddonName" หรือ "ServiceType")
 * @param {string} message - ข้อความ error
 */
function showValidationError(fieldId, message) {
  const errorElement = document.getElementById(`error${fieldId}`);
  if (errorElement) {
    errorElement.textContent = message;
  }
  
  // เพิ่ม class has-error ให้กับ form-group
  let fieldElement = null;
  if (fieldId === 'AddonName') {
    fieldElement = document.getElementById('addonName');
  } else if (fieldId === 'AddonPrice') {
    fieldElement = document.getElementById('addonPrice');
  } else if (fieldId === 'ServiceType') {
    fieldElement = document.getElementById('serviceType');
  } else if (fieldId === 'AddonDetail') {
    fieldElement = document.getElementById('addonDetail');
  }
  
  if (fieldElement) {
    const formGroup = fieldElement.closest('.form-group');
    if (formGroup) {
      formGroup.classList.add('has-error');
    }
  }
}

/**
 * ตรวจสอบความถูกต้องของข้อมูลฟอร์ม
 * @param {Object} formData - ข้อมูลจากฟอร์ม
 * @returns {boolean} true ถ้าข้อมูลถูกต้อง
 */
function validateForm(formData) {
  clearValidationErrors();
  let isValid = true;
  
  // ตรวจสอบชื่อบริการเสริม (จำเป็น)
  if (!formData.name || !formData.name.trim()) {
    showValidationError('AddonName', 'กรุณากรอกชื่อบริการเสริม\nช่องนี้เป็นข้อมูลที่จำเป็นต้องกรอก');
    isValid = false;
  } else if (formData.name.trim().length > 100) {
    showValidationError('AddonName', 'ชื่อบริการเสริมต้องไม่เกิน 100 ตัวอักษร\nกรุณากรอกใหม่');
    isValid = false;
  }
  
  // ตรวจสอบราคา (ไม่จำเป็น)
  if (formData.price && formData.price.trim()) {
    const price = parseFloat(formData.price);
    if (isNaN(price)) {
      showValidationError('AddonPrice', 'ค่าบริการต้องเป็นตัวเลขเท่านั้น\nเช่น: 199, 299.50');
      isValid = false;
    } else if (price < 0) {
      showValidationError('AddonPrice', 'ค่าบริการต้องมากกว่าหรือเท่ากับ 0\nกรุณากรอกตัวเลขที่เป็นบวก');
      isValid = false;
    } else if (price > 10000000) {
      showValidationError('AddonPrice', 'ค่าบริการต้องไม่เกิน 10,000,000 บาท\nกรุณาตรวจสอบข้อมูล');
      isValid = false;
    }
  }
  
  // ตรวจสอบประเภทบริการ (จำเป็น)
  if (!formData.serviceType || !formData.serviceType.trim()) {
    showValidationError('ServiceType', 'กรุณาเลือกประเภทบริการ');
    isValid = false;
  }
  
  return isValid;
}

// ========== Auto-save Draft ==========
function saveDraft() {
  const draft = {
    addonName: document.getElementById(ELEMENTS.ADDON_NAME)?.value || "",
    addonPrice: document.getElementById(ELEMENTS.ADDON_PRICE)?.value || "",
    serviceType: document.getElementById(ELEMENTS.SERVICE_TYPE)?.value || "corporate",
    addonDetail: document.getElementById(ELEMENTS.ADDON_DETAIL)?.value || ""
  };
  localStorage.setItem('additional_draft', JSON.stringify(draft));
}

function loadDraft() {
  try {
    const draftStr = localStorage.getItem('additional_draft');
    if (!draftStr) return;
    
    const draft = JSON.parse(draftStr);
    if (draft.addonName) document.getElementById(ELEMENTS.ADDON_NAME).value = draft.addonName;
    if (draft.addonPrice) document.getElementById(ELEMENTS.ADDON_PRICE).value = draft.addonPrice;
    if (draft.serviceType) document.getElementById(ELEMENTS.SERVICE_TYPE).value = draft.serviceType;
    if (draft.addonDetail) document.getElementById(ELEMENTS.ADDON_DETAIL).value = draft.addonDetail;
  } catch (error) {
    console.error('Error loading draft:', error);
  }
}

function clearDraft() {
  localStorage.removeItem('additional_draft');
}

/**
 * สร้างข้อมูลสำหรับส่งไป API
 * @param {Object} formData - ข้อมูลจากฟอร์ม
 * @returns {Object} ข้อมูลที่พร้อมส่งไป API
 */
function createApiData(formData) {
  return {
    extra_name: formData.name,
    service_type: formData.serviceType,
    price_unit: formData.price && formData.price.trim() !== '' ? parseFloat(formData.price) : null,
    unit_type: formData.detail && formData.detail.trim() !== "" ? formData.detail : null
  };
}

/**
 * เพิ่มหรือแก้ไขบริการเสริม
 * รองรับทั้งการเพิ่มใหม่และแก้ไขข้อมูลเดิม
 */
async function addAddon() {
  const formData = getFormData();
  if (!formData || !validateForm(formData)) {
    return;
  }

  // ตั้งค่า loading state
  setButtonLoading('saveBtn', true);
  const isEditMode = editIndex !== CONFIG.EDIT_MODE_OFF;
  showLoading(isEditMode ? 'กำลังแก้ไขและบันทึก...' : 'กำลังบันทึก...');

  const apiData = createApiData(formData);
  const addonId = isEditMode ? addonList[editIndex].id : null;
  
  try {
    const url = isEditMode 
      ? `${CONFIG.API_BASE_URL}/additional/${addonId}`
      : `${CONFIG.API_BASE_URL}/additional`;
    
    const method = isEditMode ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apiData)
    });

    if (!response.ok) {
      // พยายาม parse เป็น JSON ก่อน
      let errorData;
      try {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const errorText = await response.text();
          try {
            errorData = JSON.parse(errorText);
          } catch (parseError) {
            errorData = { message: errorText || 'ไม่สามารถบันทึกข้อมูลได้' };
          }
        }
      } catch (e) {
        errorData = { message: 'ไม่สามารถบันทึกข้อมูลได้' };
      }
      
      // ใช้ข้อความจาก server ถ้ามี
      const errorMsg = errorData.message || 'ไม่สามารถบันทึกข้อมูลได้';
      showError(errorMsg);
      hideLoading();
      setButtonLoading('saveBtn', false);
      return;
    }
    
    const result = await response.json();
    
    if (result.additional || result.success) {
      showSuccess(isEditMode ? 'แก้ไขบริการเสริมสำเร็จ' : 'เพิ่มบริการเสริมสำเร็จ');
      // แสดง loading overlay ต่ออีก 0.3 วินาที
      await new Promise(resolve => setTimeout(resolve, 300));
      await loadAddons(); // โหลดข้อมูลใหม่
      exitEditMode();
      clearForm(); // clearForm() จะเรียก clearDraft() อยู่แล้ว
    } else {
      const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
      showError(errorMsg);
    }
  } catch (error) {
    console.error('❌ Error saving addon:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการบันทึก';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบ:\n1. เซิร์ฟเวอร์กำลังทำงานอยู่หรือไม่\n2. การเชื่อมต่ออินเทอร์เน็ต';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้ง`;
    }
    showError(errorMsg);
  } finally {
    // ลบ loading state
    hideLoading();
    setButtonLoading('saveBtn', false);
  }
}

/**
 * ยกเลิกโหมดแก้ไข
 */
function exitEditMode() {
  editIndex = CONFIG.EDIT_MODE_OFF;
  const addButton = document.getElementById('saveBtn');
  const btnText = addButton?.querySelector('.btn-text');
  if (btnText) {
    btnText.textContent = "เพิ่มบริการเสริม";
  }
}

/**
 * เข้าสู่โหมดแก้ไข
 */
function enterEditMode(index) {
  editIndex = index;
  const addButton = document.getElementById('saveBtn');
  const btnText = addButton?.querySelector('.btn-text');
  if (btnText) {
    btnText.textContent = "บันทึกการแก้ไข";
  }
}

/**
 * แก้ไขบริการเสริม - เติมข้อมูลลงในฟอร์ม
 * @param {number} index - Index ของรายการที่ต้องการแก้ไข
 */
function editAddon(index) {
  if (index < 0 || index >= addonList.length) {
    console.error('❌ Invalid index:', index);
    showError('ไม่พบข้อมูลที่ต้องการแก้ไข');
    return;
  }
  
  const addon = addonList[index];
  
  const nameField = document.getElementById(ELEMENTS.ADDON_NAME);
  const priceField = document.getElementById(ELEMENTS.ADDON_PRICE);
  const detailField = document.getElementById(ELEMENTS.ADDON_DETAIL);
  const serviceTypeField = document.getElementById(ELEMENTS.SERVICE_TYPE);
  
  if (!nameField || !priceField || !detailField || !serviceTypeField) {
    console.error('❌ Form fields not found');
    showError('ไม่พบฟิลด์ในฟอร์ม');
    return;
  }
  
  // เติมข้อมูลลงในฟอร์ม
  nameField.value = addon.extra_name || addon.name || "";
  priceField.value = addon.price_unit || addon.price || "";
  detailField.value = (addon.unit_type && addon.unit_type !== 'ต่อเดือน') ? addon.unit_type : "";
  if (addon.service_type && serviceTypeField) {
    serviceTypeField.value = addon.service_type;
  }

  // ตั้ง cursor ไปที่ท้ายข้อความ
  setTimeout(() => {
    if (nameField.value) {
      nameField.focus();
      nameField.setSelectionRange(nameField.value.length, nameField.value.length);
    } else if (priceField.value) {
      priceField.focus();
      priceField.setSelectionRange(priceField.value.length, priceField.value.length);
    } else if (detailField.value) {
      detailField.focus();
      detailField.setSelectionRange(detailField.value.length, detailField.value.length);
    }
  }, 50);

  // เปลี่ยนไปเป็นโหมดแก้ไข
  enterEditMode(index);
}

/**
 * ลบบริการเสริม
 * @param {number} id - ID ของบริการเสริมที่ต้องการลบ
 */
async function deleteAddon(id) {
  const confirmed = await showConfirm("ต้องการลบบริการเสริมนี้หรือไม่?");
  
  if (!confirmed) {
    return;
  }
  
  showLoading('กำลังลบ...');
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}/additional/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. ${errorText || 'ไม่สามารถลบข้อมูลได้'}`);
    }

    const result = await response.json();
    
    if (result.additional || result.success) {
      showSuccess('ลบบริการเสริมสำเร็จ');
      // แสดง loading overlay ต่ออีก 0.3 วินาที
      await new Promise(resolve => setTimeout(resolve, 300));
      await loadAddons(); // โหลดข้อมูลใหม่
      
      // ถ้ากำลังแก้ไขรายการที่ถูกลบ ให้รีเซ็ตฟอร์ม
      if (editIndex !== CONFIG.EDIT_MODE_OFF && addonList[editIndex]?.id === id) {
        exitEditMode();
        clearForm();
      }
    } else {
      const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
      showError(`เกิดข้อผิดพลาดในการลบ: ${errorMsg}\nกรุณาลองอีกครั้งหรือติดต่อผู้ดูแลระบบ`);
    }
  } catch (error) {
    console.error('❌ Error deleting addon:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการลบ';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้ง`;
    }
    showError(errorMsg);
  } finally {
    hideLoading();
  }
}

/**
 * ล้างฟอร์มทั้งหมด
 */
function clearForm() {
  // ล้าง draft
  clearDraft();
  const nameField = document.getElementById(ELEMENTS.ADDON_NAME);
  const priceField = document.getElementById(ELEMENTS.ADDON_PRICE);
  const detailField = document.getElementById(ELEMENTS.ADDON_DETAIL);
  const serviceTypeField = document.getElementById(ELEMENTS.SERVICE_TYPE);
  
  if (nameField) nameField.value = "";
  if (priceField) priceField.value = "";
  if (detailField) detailField.value = "";
  if (serviceTypeField) serviceTypeField.value = "corporate";
  
  // ล้าง error messages
  clearValidationErrors();
}

/**
 * รีเซ็ตฟอร์มและยกเลิกโหมดแก้ไข
 * ใช้เมื่อคลิกพื้นที่ว่างหรือต้องการยกเลิกการแก้ไข
 */
function resetAdditionalForm() {
  clearForm();
  exitEditMode();
}

// ============================================
// 6. UTILITY FUNCTIONS
// ============================================

// ========== Toast Notifications ==========
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  
  // ถ้าเป็น success หรือ error ให้แสดงที่กลางบน
  if (type === 'success' || type === 'error') {
    container.classList.add('center');
    console.log('Toast center class added for type:', type);
  } else {
    container.classList.remove('center');
  }
  
  // สร้าง toast element
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // กำหนด icon ตาม type
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  else if (type === 'error') icon = '❌';
  else if (type === 'warning') icon = '⚠️';
  else icon = 'ℹ️';
  
  // สร้าง toast content
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-content">${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.closest('.toast').remove()">×</button>
    <div class="toast-progress"></div>
  `;
  
  // เพิ่ม toast เข้า container
  container.appendChild(toast);
  
  // ปิดอัตโนมัติหลังจาก duration
  const timeout = setTimeout(() => {
    toast.classList.add('slide-out');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.remove();
        // ตรวจสอบว่า toast ที่เหลือเป็น success หรือ error หรือไม่
        const remainingToasts = container.querySelectorAll('.toast');
        const hasSuccessOrError = Array.from(remainingToasts).some(t => 
          t.classList.contains('success') || t.classList.contains('error')
        );
        // ถ้าไม่มี toast อื่นแล้ว หรือไม่มี toast ที่เป็น success/error แล้ว ให้ลบ class center
        if (remainingToasts.length === 0 || !hasSuccessOrError) {
          container.classList.remove('center');
        }
      }
    }, 300);
  }, duration);
  
  // เมื่อคลิกปิด ให้ลบ timeout
  const closeBtn = toast.querySelector('.toast-close');
  closeBtn.addEventListener('click', () => {
    clearTimeout(timeout);
    toast.classList.add('slide-out');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.remove();
        // ตรวจสอบว่า toast ที่เหลือเป็น success หรือ error หรือไม่
        const remainingToasts = container.querySelectorAll('.toast');
        const hasSuccessOrError = Array.from(remainingToasts).some(t => 
          t.classList.contains('success') || t.classList.contains('error')
        );
        // ถ้าไม่มี toast อื่นแล้ว หรือไม่มี toast ที่เป็น success/error แล้ว ให้ลบ class center
        if (remainingToasts.length === 0 || !hasSuccessOrError) {
          container.classList.remove('center');
        }
      }
    }, 300);
  });
  
  return toast;
}

// Helper function สำหรับ escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ฟังก์ชันสำหรับแสดง toast แบบต่างๆ
function showSuccessToast(message, duration = 3000) {
  return showToast(message, 'success', duration);
}

function showErrorToast(message, duration = 4000) {
  return showToast(message, 'error', duration);
}

function showWarningToast(message, duration = 3000) {
  return showToast(message, 'warning', duration);
}

function showInfoToast(message, duration = 3000) {
  return showToast(message, 'info', duration);
}

/**
 * แสดงข้อความแจ้งเตือนข้อผิดพลาด
 * @param {string} message - ข้อความที่ต้องการแสดง
 */
function showError(message) {
  showErrorToast(message);
}

/**
 * แสดงข้อความแจ้งเตือนความสำเร็จ
 * @param {string} message - ข้อความที่ต้องการแสดง
 */
function showSuccess(message) {
  showSuccessToast(message);
}

// ============================================
// 7. SESSION & SECURITY FUNCTIONS
// ============================================

/**
 * ตรวจสอบสถานะการล็อกอิน
 * @returns {boolean} true ถ้าล็อกอินอยู่
 */
function checkLoginStatus() {
  const loggedIn = sessionStorage.getItem("loggedIn");
  if (loggedIn !== "true") {
    window.location.href = "./login.html";
    return false;
  }
  return true;
}

/**
 * รีเซ็ต inactivity timer เมื่อมีการเคลื่อนไหว
 */
function resetInactivityTimer() {
  // ลบ timer เก่า
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }
  
  // อัปเดตเวลาเริ่มต้น session
  sessionStartTime = Date.now();
  
  // ตั้ง timer ใหม่
  inactivityTimer = setTimeout(() => {
    sessionStorage.removeItem("loggedIn");
    window.location.href = "./login.html";
  }, CONFIG.SESSION_TIMEOUT);
}

/**
 * อัปเดต session countdown - แจ้งเตือนก่อนหมดเวลา 1 นาทีเท่านั้น
 */
function updateSessionCountdown() {
  if (!sessionStartTime) return;
  
  const now = Date.now();
  const elapsed = now - sessionStartTime;
  const remaining = CONFIG.SESSION_TIMEOUT - elapsed;
  
  // แสดงแจ้งเตือนเฉพาะเมื่อเหลือเวลา 1 นาทีหรือน้อยกว่า
  if (remaining <= CONFIG.SESSION_WARNING_TIME) {
    const remainingSeconds = Math.ceil(remaining / 1000);
    
    // แสดงข้อมูล session countdown ตรงกลางหน้าจอ
    let countdownElement = document.getElementById(ELEMENTS.SESSION_COUNTDOWN);
    if (!countdownElement) {
      // สร้าง element ถ้ายังไม่มี
      countdownElement = document.createElement("div");
      countdownElement.id = ELEMENTS.SESSION_COUNTDOWN;
      countdownElement.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #ffebee;
        padding: 20px 30px;
        border-radius: 8px;
        font-size: 18px;
        font-weight: bold;
        color: #c62828;
        z-index: 10000;
        border: 2px solid #e57373;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        text-align: center;
      `;
      document.body.appendChild(countdownElement);
    }
    
    if (remainingSeconds > 0) {
      countdownElement.textContent = `จะออกจากระบบภายใน ${remainingSeconds} วินาที`;
    } else {
      countdownElement.textContent = "Session หมดแล้ว";
      sessionStorage.removeItem("loggedIn");
      window.location.href = "./login.html";
      return;
    }
  } else {
    // ซ่อนแจ้งเตือนเมื่อเหลือเวลามากกว่า 1 นาที
    const countdownElement = document.getElementById(ELEMENTS.SESSION_COUNTDOWN);
    if (countdownElement) {
      countdownElement.remove();
    }
  }
}

/**
 * เริ่มต้นระบบ inactivity logout
 */
function startInactivityLogout() {
  // รีเซ็ต timer เมื่อมีการเคลื่อนไหว
  document.addEventListener('mousemove', resetInactivityTimer);
  document.addEventListener('keypress', resetInactivityTimer);
  document.addEventListener('click', resetInactivityTimer);
  
  // เริ่มต้น timer
  sessionStartTime = Date.now();
  resetInactivityTimer();
  
  // เริ่มต้น session countdown
  updateSessionCountdown();
  sessionCountdownTimer = setInterval(updateSessionCountdown, 1000); // อัปเดตทุกวินาที
}

// ============================================
// 8. EVENT LISTENERS & INITIALIZATION
// ============================================

/**
 * ค้นหาบริการเสริมตามคำค้นหา
 */
function setupSearchListener() {
  const searchBox = document.getElementById(ELEMENTS.SEARCH_BOX);
  if (!searchBox) {
    console.warn('⚠️ Search box not found');
    return;
  }
  
  searchBox.addEventListener("input", function () {
    const searchTerm = this.value.toLowerCase().trim();
    
    if (!searchTerm) {
      renderTable(); // แสดงทั้งหมดถ้าไม่มีคำค้นหา
      return;
    }
    
    const filtered = addonList.filter(addon => {
      const name = (addon.extra_name || addon.name || '').toLowerCase();
      const price = String(addon.price_unit || addon.price || '').toLowerCase();
      const serviceType = translateServiceType(addon.service_type).toLowerCase();
      return (
        name.includes(searchTerm) ||
        price.includes(searchTerm) ||
        serviceType.includes(searchTerm)
      );
    });
    
    renderTable(filtered);
  });
}

/**
 * ตั้งค่า Logout button
 */
function setupLogoutListener() {
  const logoutBtn = document.getElementById(ELEMENTS.LOGOUT_BTN);
  if (!logoutBtn) {
    console.warn('⚠️ Logout button not found');
    return;
  }
  
  logoutBtn.addEventListener("click", async function () {
    const confirmed = await showConfirm("ต้องการออกจากระบบหรือไม่?");
    if (confirmed) {
      showLoading("กำลังออกจากระบบ...");
      sessionStorage.removeItem("loggedIn");
      // เพิ่ม delay เล็กน้อยเพื่อให้เห็น loading
      setTimeout(() => {
        window.location.href = "./login.html";
      }, 300);
    }
  });
}

/**
 * ตั้งค่า Enter key เพื่อบันทึกข้อมูล
 */
function setupEnterKeyListener() {
  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      const target = event.target;
      
      // ตรวจสอบว่าอยู่ในฟอร์ม additional หรือไม่
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        const formSection = target.closest(".form-section") || target.closest("section");
        if (formSection) {
          event.preventDefault(); // ป้องกันการ submit form
          addAddon();
        }
      }
    } else if (event.key === "Escape") {
      const target = event.target;
      
      // ถ้ากด ESC ในช่องค้นหา ให้รีเซ็ตช่องค้นหา
      if (target.id === "searchBox") {
        target.value = "";
        renderTable(); // แสดงตารางทั้งหมด
        event.preventDefault();
        return;
      }
      
      // กด ESC เพื่อรีเซ็ตฟอร์ม (เฉพาะเมื่อไม่ได้อยู่ใน input/select)
      if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && target.tagName !== "SELECT") {
        const formSection = document.querySelector(".form-section");
        if (formSection && document.activeElement === document.body) {
          resetAdditionalForm();
        }
      }
    }
  });
}

/**
 * ตั้งค่า click listener สำหรับรีเซ็ตฟอร์มเมื่อคลิกพื้นที่ว่าง
 */
function setupClickOutsideListener() {
  const mainEl = document.querySelector('main');
  
  document.addEventListener('click', function (e) {
    const formSection = document.querySelector('.form-section');
    const clickedInsideForm = formSection && formSection.contains(e.target);
    const clickedInsideInput = e.target.closest && e.target.closest('input, textarea, select');
    const clickedOnButton = e.target.closest && e.target.closest('button');
    const clickedInsideTable = e.target.closest && e.target.closest('.table-section');
    const clickedInsideHeader = e.target.closest && e.target.closest('header, nav');
    const isBackgroundClick = (e.target === mainEl) || (e.target === document.body);
    
    // ถ้าคลิกที่พื้นที่ว่าง ให้รีเซ็ตฟอร์ม
    if (!clickedInsideForm && !clickedInsideInput && !clickedOnButton && 
        !clickedInsideTable && !clickedInsideHeader && (isBackgroundClick || true)) {
      resetAdditionalForm();
    }
  });
}

/**
 * เริ่มต้นระบบเมื่อโหลดหน้าเสร็จ
 */
document.addEventListener('DOMContentLoaded', function() {
  // ซ่อน loading หลังจาก 0.4 วินาที
  setTimeout(() => {
    hideLoading();
  }, 400);
  
  // ตรวจสอบการล็อกอิน
  if (!checkLoginStatus()) {
    return;
  }
  
  // === ฟังก์ชันตรวจสอบอินเทอร์เน็ต ===
  const internetOverlay = document.getElementById("internetOverlay");
  let internetCheckInterval;

  function showInternetError() {
    if (internetOverlay) {
      internetOverlay.style.display = "flex";
    }
  }

  function hideInternetError() {
    if (internetOverlay) {
      internetOverlay.style.display = "none";
    }
  }

  function checkInternetConnection() {
    // ตรวจสอบด้วย navigator.onLine ก่อน
    if (!navigator.onLine) {
      showInternetError();
      return;
    }
    // ตรวจสอบเพิ่มเติมด้วยการ fetch ไป Google
    fetch('https://www.google.com/favicon.ico', {
      mode: 'no-cors',
      cache: 'no-store'
    })
    .then(() => {
      hideInternetError();
    })
    .catch(() => {
      showInternetError();
    });
  }
  
  // ตรวจสอบอินเทอร์เน็ตทันทีเมื่อโหลดหน้า
  checkInternetConnection();
  
  // ตรวจสอบอินเทอร์เน็ตทุกๆ 3 วินาที
  internetCheckInterval = setInterval(checkInternetConnection, 3000);
  
  // Event listeners สำหรับ online/offline
  window.addEventListener('online', () => {
    console.log('อินเทอร์เน็ตกลับมาแล้ว');
    hideInternetError();
  });

  window.addEventListener('offline', () => {
    console.log('อินเทอร์เน็ตหลุด');
    showInternetError();
  });
  
  // โหลดข้อมูล
  loadAddons();
  
  // เริ่มต้นระบบ inactivity logout
  startInactivityLogout();
  
  // ตรวจสอบ login status ทุก 30 วินาที (multi-tab sync)
  setInterval(checkLoginStatus, CONFIG.LOGIN_CHECK_INTERVAL);
  
  // รีเซ็ตฟอร์มและลบ draft เมื่อโหลดหน้าใหม่ เพื่อไม่ให้ข้อมูลค้างในฟอร์ม
  // ถ้าผู้ใช้ต้องการแก้ไข สามารถคลิกปุ่ม "แก้ไข" ได้
  const nameField = document.getElementById(ELEMENTS.ADDON_NAME);
  const priceField = document.getElementById(ELEMENTS.ADDON_PRICE);
  const detailField = document.getElementById(ELEMENTS.ADDON_DETAIL);
  const serviceTypeField = document.getElementById(ELEMENTS.SERVICE_TYPE);
  const addBtn = document.querySelector(ELEMENTS.ADD_BUTTON);
  
  if (nameField) nameField.value = "";
  if (priceField) priceField.value = "";
  if (detailField) detailField.value = "";
  if (serviceTypeField) serviceTypeField.value = "corporate";
  if (addBtn) {
    const btnText = addBtn.querySelector('.btn-text');
    if (btnText) btnText.textContent = "บันทึกข้อมูล";
  }
  
  editIndex = -1;
  clearDraft();
  
  // ตั้งค่า event listeners
  setupSearchListener();
  setupServiceTypeFilter();
  setupLogoutListener();
  setupEnterKeyListener();
  setupClickOutsideListener();
  
  // เมื่อผู้ใช้เริ่มพิมพ์ในช่องกรอก ให้ล้าง error message
  document.getElementById(ELEMENTS.ADDON_NAME)?.addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorAddonName");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group')?.classList.remove('has-error');
    }
  });
  
  document.getElementById(ELEMENTS.ADDON_PRICE)?.addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorAddonPrice");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group')?.classList.remove('has-error');
    }
  });
  
  document.getElementById(ELEMENTS.SERVICE_TYPE)?.addEventListener("change", function() {
    if (this.value) {
      const errorElement = document.getElementById("errorServiceType");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group')?.classList.remove('has-error');
    }
    saveDraft();
  });
  
  // ให้ฟังก์ชันรีเซ็ตฟอร์มสามารถเรียกใช้จากภายนอกได้
  window.resetAdditionalForm = resetAdditionalForm;

  // --- Theme Toggle Functions ---
  function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.checked = savedTheme === 'dark';
    }
  }
  
  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  }

  // Initialize theme on page load
  initTheme();
  
  // Theme toggle event listener
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('change', toggleTheme);
  }
});

function setupServiceTypeFilter() {
  const filterEl = document.getElementById("addonServiceTypeFilter");
  if (!filterEl) return;

  filterEl.addEventListener("change", () => {
    const searchBox = document.getElementById(ELEMENTS.SEARCH_BOX);
    if (searchBox && searchBox.value.trim()) {
      searchBox.dispatchEvent(new Event('input'));
    } else {
      renderTable();
    }
  });
}