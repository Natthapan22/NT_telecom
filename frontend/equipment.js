let devices = [];
let editIndex = null; // ถ้ามีค่าจะหมายถึงกำลัง "แก้ไข" ไม่ใช่ "เพิ่ม"
// --- โหลดข้อมูลจาก API ---
async function loadDevices() {
  console.log("🔍 กำลังโหลดข้อมูล equipment...");
  // ไม่ต้องเรียก showLoading() เพราะแสดงอยู่แล้วตั้งแต่โหลดหน้า
  try {
    console.log("📡 เรียก API:", `${CONFIG.API_BASE_URL}/equipment`);
    const response = await fetch(`${CONFIG.API_BASE_URL}/equipment`, {
      cache: 'no-store'
      // ไม่ส่ง Cache-Control header เพื่อหลีกเลี่ยง CORS preflight
    });
    
    console.log("📊 Response status:", response.status);
    console.log("📊 Response ok:", response.ok);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. ${errorText || 'ไม่สามารถโหลดข้อมูลได้'}`);
    }
    
    const result = await response.json();
    console.log("📦 API Response:", result);
    
    devices = (result.equipment || result.data || []);
    console.log("📊 ข้อมูลที่โหลดมา:", devices);
    console.log("📊 จำนวนข้อมูล:", devices.length);
    renderTable();
  } catch (error) {
    console.error('Error loading devices:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบ:\n1. เซิร์ฟเวอร์กำลังทำงานอยู่หรือไม่\n2. การเชื่อมต่ออินเทอร์เน็ต\n3. URL ของ API';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้งหรือรีเฟรชหน้าเว็บ`;
    }
    showErrorToast(errorMsg);
  } finally {
    // ไม่ต้อง hideLoading() เพราะจะซ่อนอัตโนมัติหลังจาก 0.5 วินาที
  }
}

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

// ========== Validation ==========
function clearValidationErrors() {
  document.getElementById("errorEquipmentName").textContent = "";
  document.getElementById("errorPortSize").textContent = "";
  document.getElementById("errorDevicePrice").textContent = "";
  const serviceTypeError = document.getElementById("errorServiceType");
  if (serviceTypeError) serviceTypeError.textContent = "";
  
  // ลบ class has-error
  document.querySelectorAll('.form-group').forEach(group => {
    group.classList.remove('has-error');
  });
}

function showValidationError(fieldId, message) {
  const errorElement = document.getElementById(`error${fieldId}`);
  if (errorElement) {
    errorElement.textContent = message;
  }
  
  // เพิ่ม class has-error ให้กับ form-group
  const fieldElement = document.getElementById(fieldId) || document.getElementById(fieldId.charAt(0).toLowerCase() + fieldId.slice(1));
  const formGroup = fieldElement ? fieldElement.closest('.form-group') : null;
  if (formGroup) {
    formGroup.classList.add('has-error');
  }
}

function validateForm() {
  clearValidationErrors();
  let isValid = true;

  const equipmentName = document.getElementById("equipmentName").value.trim();
  const portSize = document.getElementById("portSize").value.trim();
  const price = document.getElementById("devicePrice").value.trim();
  const serviceType = document.getElementById("serviceType").value;

  // ตรวจสอบประเภทบริการ (จำเป็น)
  if (!serviceType || serviceType.trim() === "") {
    showValidationError("ServiceType", "กรุณาเลือกประเภทบริการ");
    isValid = false;
  }

  // ตรวจสอบชื่ออุปกรณ์ (ไม่จำเป็น แต่จำกัดความยาว)
  if (equipmentName && equipmentName.length > 100) {
    showValidationError("EquipmentName", "ชื่อหรือรหัสอุปกรณ์ต้องไม่เกิน 100 ตัวอักษร\nกรุณากรอกใหม่");
    isValid = false;
  }

  // ตรวจสอบขนาดพอร์ต (จำเป็น)
  if (!portSize) {
    showValidationError("PortSize", "กรุณากรอกขนาดพอร์ต (Mbps)\nช่องนี้เป็นข้อมูลที่จำเป็นต้องกรอก");
    isValid = false;
  } else {
    if (portSize.length > 50) {
      showValidationError("PortSize", "ขนาดพอร์ตต้องไม่เกิน 50 ตัวอักษร");
      isValid = false;
    }
  }

  // ตรวจสอบราคา (จำเป็น - NOT NULL)
  if (!price) {
    showValidationError("DevicePrice", "กรุณากรอกค่าเช่าต่อเดือน\nช่องนี้เป็นข้อมูลที่จำเป็นต้องกรอก");
    isValid = false;
  } else {
    const priceNum = parseFloat(price);
    if (isNaN(priceNum)) {
      showValidationError("DevicePrice", "ราคาต้องเป็นตัวเลขเท่านั้น\nเช่น: 200, 500.50");
      isValid = false;
    } else if (priceNum < 0) {
      showValidationError("DevicePrice", "ราคาต้องมากกว่าหรือเท่ากับ 0\nกรุณากรอกตัวเลขที่เป็นบวก");
      isValid = false;
    } else if (priceNum > 10000000) {
      showValidationError("DevicePrice", "ราคาต้องไม่เกิน 10,000,000 บาท\nกรุณาตรวจสอบข้อมูล");
      isValid = false;
    }
  }

  return isValid;
}

// ========== Auto-save Draft ==========
function saveDraft() {
  const draft = {
    equipmentName: document.getElementById("equipmentName")?.value || "",
    portSize: document.getElementById("portSize")?.value || "",
    devicePrice: document.getElementById("devicePrice")?.value || "",
    serviceType: document.getElementById("serviceType")?.value || "corporate"
  };
  localStorage.setItem('equipment_draft', JSON.stringify(draft));
}

function loadDraft() {
  try {
    const draftStr = localStorage.getItem('equipment_draft');
    if (!draftStr) return;
    
    const draft = JSON.parse(draftStr);
    if (draft.equipmentName) document.getElementById("equipmentName").value = draft.equipmentName;
    if (draft.portSize) document.getElementById("portSize").value = draft.portSize;
    if (draft.devicePrice) document.getElementById("devicePrice").value = draft.devicePrice;
    if (draft.serviceType) document.getElementById("serviceType").value = draft.serviceType;
  } catch (error) {
    console.error('Error loading draft:', error);
  }
}

function clearDraft() {
  localStorage.removeItem('equipment_draft');
}

// --- เพิ่มหรืออัปเดตข้อมูลอุปกรณ์ ---
async function addDevice() {
  console.log("=== addDevice START ===");
  console.log("editIndex:", editIndex);
  
  // ตรวจสอบ validation ก่อน
  if (!validateForm()) {
    return;
  }
  
  // ตั้งค่า loading state
  setButtonLoading('saveBtn', true);
  const isEditMode = editIndex !== null;
  showLoading(isEditMode ? 'กำลังแก้ไขและบันทึก...' : 'กำลังบันทึก...');
  
  const equipmentNameRaw = document.getElementById("equipmentName").value.trim();
  const portSizeVal = document.getElementById("portSize").value.trim();
  const priceVal = document.getElementById("devicePrice").value.trim();
  const serviceType = document.getElementById("serviceType").value;

  const equipmentName = equipmentNameRaw || null;

  console.log("Form values:", { equipmentName, portSizeVal, priceVal, serviceType });

  // ถ้าไม่กรอกขนาดพอร์ต ให้เป็น null
  const portSize = portSizeVal || null;
  
  // price เป็น NOT NULL - ต้องมีค่า
  if (!priceVal || priceVal.trim() === '') {
    showErrorToast('กรุณากรอกค่าเช่าต่อเดือน');
    setButtonLoading('saveBtn', false);
    hideLoading();
    return;
  }
  
  const price = parseFloat(priceVal);
  if (isNaN(price)) {
    showErrorToast('ราคาต้องเป็นตัวเลขเท่านั้น');
    setButtonLoading('saveBtn', false);
    hideLoading();
    return;
  }

  try {
    if (editIndex !== null) {
      // แก้ไข
      console.log("🔧 แก้ไขอุปกรณ์");
      console.log("Edit index:", editIndex);
      console.log("Device ID:", devices[editIndex].id);
      console.log("Original device data:", devices[editIndex]);
      
        const updateData = {
          equipment_name: equipmentName,
          service_type: serviceType,
          port_size: portSize,
          price: price
        };
      
      console.log("🔍 ข้อมูลที่ใช้ในการอัพเดต:");
      console.log("- ชื่อ/รหัสอุปกรณ์ (equipment_name):", equipmentName);
      console.log("- ขนาดพอร์ต (port_size):", portSize || "-");
      console.log("- ราคา (price):", price || "-");
      
      console.log("📝 ข้อมูลที่จะอัพเดต:", updateData);
      
      console.log("📡 เรียก API PUT:", `${CONFIG.API_BASE_URL}/equipment/${devices[editIndex].id}`);
      
      const response = await fetch(`${CONFIG.API_BASE_URL}/equipment/${devices[editIndex].id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });

      console.log("📊 Response status:", response.status);
      console.log("📊 Response ok:", response.ok);
      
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
        showErrorToast(errorMsg);
        hideLoading();
        setButtonLoading('saveBtn', false);
        return;
      }
      
      const result = await response.json();
      console.log("📦 API Response:", result);
      
      if (result.equipment || result.success) {
        showSuccessToast('แก้ไขอุปกรณ์สำเร็จ');
        // แสดง loading overlay ต่ออีก 0.3 วินาที
        await new Promise(resolve => setTimeout(resolve, 300));
        await loadDevices(); // โหลดข้อมูลใหม่
      } else {
        const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
        showErrorToast(errorMsg);
      }
      
      editIndex = null;
    } else {
      // เพิ่มใหม่
      const response = await fetch(`${CONFIG.API_BASE_URL}/equipment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          equipment_name: equipmentName,
          service_type: serviceType,
          port_size: portSize,
          price: price
        })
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
        showErrorToast(errorMsg);
        hideLoading();
        setButtonLoading('saveBtn', false);
        return;
      }

      const result = await response.json();
      
      if (result.equipment || result.success) {
        showSuccessToast('เพิ่มอุปกรณ์สำเร็จ');
        // แสดง loading overlay ต่ออีก 0.3 วินาที
        await new Promise(resolve => setTimeout(resolve, 300));
        await loadDevices(); // โหลดข้อมูลใหม่
      } else {
        const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
        showErrorToast(errorMsg);
      }
    }

    document.getElementById("equipmentName").value = "";
    document.getElementById("portSize").value = "";
    document.getElementById("devicePrice").value = "";
    const serviceTypeSelect = document.getElementById("serviceType");
    if (serviceTypeSelect) serviceTypeSelect.value = "corporate";

    clearValidationErrors();
    
    clearDraft();

    editIndex = null;

    const btnText = document.querySelector("#saveBtn .btn-text");
    if (btnText) btnText.textContent = "บันทึกข้อมูล";

  } catch (error) {
    console.error('Error saving device:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการบันทึก';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบ:\n1. เซิร์ฟเวอร์กำลังทำงานอยู่หรือไม่\n2. การเชื่อมต่ออินเทอร์เน็ต';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้ง`;
    }
    showErrorToast(errorMsg);
  } finally {
    hideLoading();
    setButtonLoading('saveBtn', false);
    console.log("=== addDevice END ===");
  }
}

// --- แสดงตาราง ---
function renderTable(filtered = devices) {
  console.log("🎨 กำลังแสดงตาราง equipment...");
  console.log("📊 ข้อมูลที่จะแสดง:", filtered);
  
  const tbody = document.querySelector("#deviceTable tbody");
  if (!tbody) {
    console.error("❌ ไม่พบ tbody element");
    return;
  }
  
  tbody.innerHTML = "";

  const searchTerm = document.getElementById("searchBox")?.value.trim() || "";
  const serviceTypeFilter = document.getElementById("deviceServiceTypeFilter")?.value || "all";

  const sorted = [...filtered].sort((a, b) => (a.id || 0) - (b.id || 0));
  const filteredByService = sorted.filter(device => serviceTypeFilter === "all" || device.service_type === serviceTypeFilter);

  if (!filteredByService || filteredByService.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="6" class="empty-state">
        <div style="text-align: center; padding: 40px 20px; color: #999;">
          <div style="font-size: 48px; margin-bottom: 10px;">📭</div>
          <div style="font-size: 16px; font-weight: 500;">ไม่มีข้อมูล</div>
          <div style="font-size: 14px; margin-top: 5px; color: #bbb;">กรุณาเพิ่มข้อมูลอุปกรณ์</div>
        </div>
      </td>
    `;
    tbody.appendChild(emptyRow);
    return;
  }

  filteredByService.forEach((device, index) => {
    const row = document.createElement("tr");

    const portSizeDisplay = (device.port_size && device.port_size.trim() !== '') ? device.port_size : '-';
    const priceDisplay = (device.price !== null && device.price !== undefined && device.price !== '') ? String(device.price) : '-';

    const equipmentName = device.equipment_name || "-";
    const highlightedName = highlightText(equipmentName, searchTerm);
    const serviceTypeText = translateServiceType(device.service_type);
    const highlightedServiceType = highlightText(serviceTypeText, searchTerm);
    const highlightedPort = highlightText(portSizeDisplay, searchTerm);
    const highlightedPrice = highlightText(priceDisplay, searchTerm);

    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${highlightedName}</td>
      <td>${highlightedServiceType}</td>
      <td>${highlightedPort}</td>
      <td>${highlightedPrice}</td>
      <td>
        <button onclick="editDevice(${devices.findIndex(d => d.id === device.id)})">แก้ไข</button>
        <button onclick="deleteDevice(${device.id})">ลบ</button>
      </td>
    `;

    tbody.appendChild(row);
  });
}

// ========== Helper Functions ==========
// Highlight คำค้นหาในข้อความ
function highlightText(text, searchTerm) {
  if (!searchTerm || !text) return escapeHtml(text);
  
  const escapedText = escapeHtml(text);
  const escapedTerm = escapeHtml(searchTerm);
  const regex = new RegExp(`(${escapedTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  
  return escapedText.replace(regex, '<mark style="background: #ffeb3b; padding: 2px 4px; border-radius: 3px;">$1</mark>');
}

// แปลประเภทบริการ
function translateServiceType(serviceType) {
  switch (serviceType) {
    case 'corporate':
      return "NT Corporate Internet";
    case 'corporate-lite':
      return "NT Corporate Internet Lite";
    case 'home':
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

// --- แก้ไขอุปกรณ์ ---
function editDevice(index) {
  console.log("=== editDevice START ===");
  console.log("Editing index:", index);
  console.log("Device data:", devices[index]);
  
  if (index < 0 || index >= devices.length) {
    console.error("Invalid index:", index);
    return;
  }
  
  const device = devices[index];
  
  const equipNameField = document.getElementById("equipmentName");
  const nameField = document.getElementById("portSize");
  const priceField = document.getElementById("devicePrice");
  const serviceTypeField = document.getElementById("serviceType");
  
  if (!equipNameField || !nameField || !priceField || !serviceTypeField) {
    console.error("Form fields not found");
    return;
  }
  
  // ตั้งค่าฟิลด์ต่างๆ
  equipNameField.value = device.equipment_name || ""; // ชื่อ/รหัสอุปกรณ์
  nameField.value = (device.port_size && device.port_size !== '-') ? device.port_size : ""; // ขนาดพอร์ต
  priceField.value = (device.price && device.price !== '-') ? device.price : ""; // ราคา
  if (device.service_type && serviceTypeField) {
    serviceTypeField.value = device.service_type;
  }
  
  // ตั้ง cursor ไปที่ท้ายข้อความ
  setTimeout(() => {
    if (equipNameField.value) {
      equipNameField.focus();
      equipNameField.setSelectionRange(equipNameField.value.length, equipNameField.value.length);
    } else if (nameField.value) {
      nameField.focus();
      nameField.setSelectionRange(nameField.value.length, nameField.value.length);
    } else if (priceField.value) {
      priceField.focus();
      priceField.setSelectionRange(priceField.value.length, priceField.value.length);
    }
  }, 50);
  
  console.log("🔍 ข้อมูลที่ตั้งในฟอร์ม:");
  console.log("- ชื่อ/รหัสอุปกรณ์ (equipNameField):", equipNameField.value);
  console.log("- ขนาดพอร์ต (nameField):", nameField.value);
  console.log("- ราคา (priceField):", priceField.value);
  console.log("- Service Type:", serviceTypeField.value);
  
  console.log("Form values set:", {
    equipmentName: equipNameField.value,
    portSize: nameField.value,
    price: priceField.value,
    serviceType: serviceTypeField.value
  });

  editIndex = index;
  document.querySelector(".form-section button").textContent = "บันทึกการแก้ไข";
  
  console.log("=== editDevice END ===");
}

// --- ลบอุปกรณ์ ---
async function deleteDevice(id) {
  const confirmed = await showConfirm("ต้องการลบอุปกรณ์นี้หรือไม่?");
  
  if (!confirmed) return;
  
  showLoading('กำลังลบ...');
    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}/equipment/${id}`, {
        method: 'DELETE'
      });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. ${errorText || 'ไม่สามารถลบข้อมูลได้'}`);
    }

      const result = await response.json();
      
      if (result.equipment || result.success) {
      showSuccessToast('ลบอุปกรณ์สำเร็จ');
      // แสดง loading overlay ต่ออีก 0.3 วินาที
      await new Promise(resolve => setTimeout(resolve, 300));
      await loadDevices(); // โหลดข้อมูลใหม่
      } else {
      const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
      showErrorToast(`เกิดข้อผิดพลาดในการลบ: ${errorMsg}\nกรุณาลองอีกครั้งหรือติดต่อผู้ดูแลระบบ`);
      }
    } catch (error) {
      console.error('Error deleting device:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการลบ';
    if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
    } else if (error.message.includes('HTTP error')) {
      errorMsg = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ${error.message}\nกรุณาติดต่อผู้ดูแลระบบ`;
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้ง`;
    }
    showErrorToast(errorMsg);
  } finally {
    hideLoading();
  }
}

// --- ค้นหาอุปกรณ์ ---
document.getElementById("searchBox").addEventListener("input", function () {
  const searchTerm = this.value.toLowerCase();
  const filtered = devices.filter(device =>
    (device.equipment_name || "").toLowerCase().includes(searchTerm) ||
    (device.port_size || "").toLowerCase().includes(searchTerm) ||
    (device.price == null ? '' : String(device.price)).toLowerCase().includes(searchTerm) ||
    translateServiceType(device.service_type).toLowerCase().includes(searchTerm)
  );
  renderTable(filtered);
});

document.getElementById("deviceServiceTypeFilter")?.addEventListener("change", function () {
  const searchBox = document.getElementById("searchBox");
  if (searchBox && searchBox.value.trim()) {
    searchBox.dispatchEvent(new Event('input'));
  } else {
    renderTable();
  }
});



// ปุ่ม Logout
document.getElementById("logoutBtn").addEventListener("click", async function () {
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

  // ฟังก์ชัน Enter เพื่อบันทึก และ ESC เพื่อรีเซ็ต
document.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    const target = event.target;
    // ตรวจสอบว่าอยู่ในฟอร์ม equipment หรือไม่
    if (target.tagName === "INPUT" || target.tagName === "SELECT") {
      // ตรวจสอบว่าอยู่ในฟอร์ม section หรือไม่
      const formSection = target.closest(".form-section") || target.closest("section");
      if (formSection) {
        event.preventDefault(); // ป้องกันการ submit form
        addDevice();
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
        resetEquipmentForm();
      }
    }
  }
});

// === ระบบแจ้งเตือนก่อนหมดเวลา 1 นาที ===
let sessionCountdownTimer;
let sessionStartTime;
let inactivityTimer;

// === ฟังก์ชัน Multi-tab Sync ===
function checkLoginStatus() {
  const loggedIn = sessionStorage.getItem("loggedIn");
  if (loggedIn !== "true") {
    // ถ้าไม่ล็อกอินแล้ว ให้ logout ทันที
    window.location.href = "./login.html";
    return false;
  }
  return true;
}

// === ฟังก์ชันรีเซ็ต Inactivity Timer ===
function resetInactivityTimer() {
  // ลบ timer เก่า
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }
  
  // อัปเดตเวลาเริ่มต้น session
  sessionStartTime = Date.now();
  
  // ตั้ง timer ใหม่ 10 นาที (600,000 มิลลิวินาที)
  inactivityTimer = setTimeout(() => {
    // ลบสถานะล็อกอิน
    sessionStorage.removeItem("loggedIn");
    // redirect ไปหน้า login
    window.location.href = "./login.html";
  }, 600000); // 10 นาที = 600,000 มิลลิวินาที
}

// === ฟังก์ชัน Session Countdown - แจ้งเตือนก่อนหมดเวลา 1 นาทีเท่านั้น ===
function updateSessionCountdown() {
  if (!sessionStartTime) return;
  
  const now = Date.now();
  const elapsed = now - sessionStartTime;
  const remaining = 600000 - elapsed; // 10 นาที = 600,000 มิลลิวินาที
  
  // แสดงแจ้งเตือนเฉพาะเมื่อเหลือเวลา 1 นาทีหรือน้อยกว่า
  if (remaining <= 60000) { // 1 นาที = 60,000 มิลลิวินาที
    const remainingSeconds = Math.ceil(remaining / 1000);
    
    // แสดงข้อมูล session countdown ตรงกลางหน้าจอ
    let countdownElement = document.getElementById("sessionCountdown");
    if (!countdownElement) {
      // สร้าง element ถ้ายังไม่มี
      countdownElement = document.createElement("div");
      countdownElement.id = "sessionCountdown";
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
      // Session หมดแล้ว
      sessionStorage.removeItem("loggedIn");
      window.location.href = "./login.html";
      return;
    }
  } else {
    // ซ่อนแจ้งเตือนเมื่อเหลือเวลามากกว่า 1 นาที
    const countdownElement = document.getElementById("sessionCountdown");
    if (countdownElement) {
      countdownElement.remove();
    }
  }
}

// ฟังก์ชันเริ่มต้นระบบ inactivity logout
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

// เริ่มต้นระบบ inactivity logout เมื่อโหลดหน้าเสร็จ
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
  
  loadDevices();
  startInactivityLogout(); // เริ่มต้นระบบ inactivity logout
  
  // ตรวจสอบ login status ทุก 30 วินาที (multi-tab sync)
  setInterval(checkLoginStatus, 30000);
  

  // รีเซ็ตฟอร์มเมื่อคลิกพื้นที่ว่าง (เฉพาะหน้า equipment ตามที่สั่ง)
  function resetEquipmentForm() {
    const equipName = document.getElementById("equipmentName");
    const portSize = document.getElementById("portSize");
    const price = document.getElementById("devicePrice");
    const serviceTypeSel = document.getElementById("serviceType");
    const addBtn = document.getElementById("saveBtn");
    const btnText = addBtn?.querySelector('.btn-text');

    if (equipName) equipName.value = "";
    if (portSize) portSize.value = "";
    if (price) price.value = "";
    if (serviceTypeSel) serviceTypeSel.value = "corporate";
    if (btnText) btnText.textContent = "บันทึกข้อมูล";

    // ล้าง error messages
    clearValidationErrors();
    
    // ล้าง draft
    clearDraft();

    editIndex = null;
  }
  
  // เมื่อผู้ใช้เริ่มพิมพ์ในช่องกรอก ให้ล้าง error message และบันทึก draft
  document.getElementById("equipmentName").addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorEquipmentName");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group').classList.remove('has-error');
    }
    saveDraft();
  });
  
  document.getElementById("portSize").addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorPortSize");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group').classList.remove('has-error');
    }
    saveDraft();
  });
  
  document.getElementById("devicePrice").addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorDevicePrice");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group').classList.remove('has-error');
    }
    saveDraft();
  });
  
  document.getElementById("serviceType").addEventListener("change", function() {
    if (this.value) {
      const errorElement = document.getElementById("errorServiceType");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group').classList.remove('has-error');
    }
    saveDraft();
  });
  
  // รีเซ็ตฟอร์มและลบ draft เมื่อโหลดหน้าใหม่ เพื่อไม่ให้ข้อมูลค้างในฟอร์ม
  // ถ้าผู้ใช้ต้องการแก้ไข สามารถคลิกปุ่ม "แก้ไข" ได้
  const equipName = document.getElementById("equipmentName");
  const portSize = document.getElementById("portSize");
  const price = document.getElementById("devicePrice");
  const serviceTypeSel = document.getElementById("serviceType");
  const addBtn = document.getElementById("saveBtn");
  const btnText = addBtn?.querySelector('.btn-text');
  
  if (equipName) equipName.value = "";
  if (portSize) portSize.value = "";
  if (price) price.value = "";
  if (serviceTypeSel) serviceTypeSel.value = "corporate";
  if (btnText) btnText.textContent = "บันทึกข้อมูล";
  
  editIndex = null;
  clearDraft();
  
  // ให้ปุ่มบน HTML เรียกใช้ได้
  window.resetEquipmentForm = resetEquipmentForm;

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

  const mainEl = document.querySelector('main');
  document.addEventListener('click', function (e) {
    const formSection = document.querySelector('.form-section');
    const clickedInsideForm = formSection && formSection.contains(e.target);
    const clickedInsideInput = e.target.closest && e.target.closest('input, textarea, select');
    const clickedOnButton = e.target.closest && e.target.closest('button');
    const clickedInsideTable = e.target.closest && e.target.closest('.table-section');
    const clickedInsideHeader = e.target.closest && e.target.closest('header, nav');
    const isBackgroundClick = (e.target === mainEl) || (e.target === document.body);
    // รีเซ็ตเมื่อคลิกนอก input/textarea/select และนอกองค์ประกอบสำคัญ หรือคลิกบนพื้นหลัง
    if (!clickedInsideForm && !clickedInsideInput && !clickedOnButton && !clickedInsideTable && !clickedInsideHeader && (isBackgroundClick || true)) {
      resetEquipmentForm();
    }
  });
});