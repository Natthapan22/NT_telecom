let packages = [];
let editIndex = -1;

// ========== Loading Indicator ==========
function resetLoadingAnimation() {
  const fill = document.querySelector('.loading-bar-fill');
  const rocket = document.querySelector('.loading-rocket');

  [fill, rocket].forEach((el) => {
    if (!el) return;
    el.style.animation = 'none';
  });

  // Force reflow เพื่อให้ animation เริ่มใหม่
  void document.body.offsetWidth;

  [fill, rocket].forEach((el) => {
    if (!el) return;
    el.style.removeProperty('animation');
  });
}

function showLoading(text = 'กำลังโหลดข้อมูล...') {
  const overlay = document.getElementById('loadingOverlay');
  const loadingText = overlay?.querySelector('.loading-text');
  if (overlay) {
    overlay.classList.remove('reconnect-mode');
    resetLoadingAnimation();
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

let isReconnectLoopRunning = false;
const reconnectLoadingText = 'กำลังพยายามเชื่อมต่ออินเทอร์เน็ต...';

function startReconnectLoop() {
  if (isReconnectLoopRunning) {
    return;
  }

  isReconnectLoopRunning = true;
  showLoading(reconnectLoadingText);
  const overlay = document.getElementById('loadingOverlay');
  overlay?.classList.add('reconnect-mode');
  resetLoadingAnimation();
}

function stopReconnectLoop() {
  if (!isReconnectLoopRunning) return;

  isReconnectLoopRunning = false;
  const overlay = document.getElementById('loadingOverlay');
  overlay?.classList.remove('reconnect-mode');
  hideLoading();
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

// --- โหลดข้อมูลจาก API ---
async function loadPackages() {
  console.log("🔍 กำลังโหลดข้อมูล monthly...");
  // ไม่ต้องเรียก showLoading() เพราะแสดงอยู่แล้วตั้งแต่โหลดหน้า
  try {
    console.log("📡 เรียก API:", `${CONFIG.API_BASE_URL}/monthly`);
    const response = await fetch(`${CONFIG.API_BASE_URL}/monthly`, {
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
    
    packages = (result.packages || result.data || []);
    renderTable();
  } catch (error) {
    console.error('Error loading packages:', error);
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
  const errorElements = [
    'errorPackageName',
    'errorPackageSpeed',
    'errorPackagePrice',
    'errorPackageType'
  ];
  
  errorElements.forEach(id => {
    const element = document.getElementById(id);
    if (element) element.textContent = "";
  });
  
  document.querySelectorAll('.form-group').forEach(group => {
    group.classList.remove('has-error');
  });
}

function showValidationError(fieldId, message) {
  const errorElement = document.getElementById(`error${fieldId}`);
  if (errorElement) {
    errorElement.textContent = message;
  }
  
  let fieldElement = null;
  if (fieldId === 'PackageSpeed') {
    fieldElement = document.getElementById('packageSpeed');
  } else if (fieldId === 'PackagePrice') {
    fieldElement = document.getElementById('packagePrice');
  } else if (fieldId === 'PackageType') {
    fieldElement = document.getElementById('packageType');
  } else if (fieldId === 'PackageName') {
    fieldElement = document.getElementById('packageName');
  }
  
  if (fieldElement) {
    const formGroup = fieldElement.closest('.form-group');
    if (formGroup) {
      formGroup.classList.add('has-error');
    }
  }
}

function validateForm() {
  clearValidationErrors();
  let isValid = true;

  const nameInput = document.getElementById("packageName");
  const speedInput = document.getElementById("packageSpeed");
  const priceInput = document.getElementById("packagePrice");

  const nameValue = nameInput.value.trim();
  const speedValue = speedInput.value.trim();
  const price = parseFloat(priceInput.value.trim());

  if (nameValue && nameValue.length > 100) {
    showValidationError('PackageName', 'ชื่อแพ็กเกจต้องไม่เกิน 100 ตัวอักษร');
    isValid = false;
  }

  if (!speedValue) {
    showValidationError('PackageSpeed', 'กรุณากรอกความเร็วอินเทอร์เน็ต (เช่น 500 หรือ 500/500)');
    isValid = false;
  } else {
    const speedPattern = /^(\d+(\.\d+)?)(\/\d+(\.\d+)?)?$/;
    const match = speedValue.match(speedPattern);
    if (!match) {
      showValidationError('PackageSpeed', 'กรุณากรอกเฉพาะตัวเลข เช่น 500 หรือ 500/500');
      isValid = false;
    } else {
      const [downloadStr, uploadStr] = speedValue.split('/');
      const download = parseFloat(downloadStr);
      const upload = uploadStr !== undefined ? parseFloat(uploadStr) : null;
      if (Number.isNaN(download) || download < 0) {
        showValidationError('PackageSpeed', 'ค่าดาวน์โหลดต้องเป็นตัวเลขมากกว่าหรือเท่ากับ 0');
        isValid = false;
      } else if (uploadStr !== undefined && (Number.isNaN(upload) || upload < 0)) {
        showValidationError('PackageSpeed', 'ค่าอัปโหลดต้องเป็นตัวเลขมากกว่าหรือเท่ากับ 0');
        isValid = false;
      }
    }
  }

  if (!priceInput.value.trim()) {
    showValidationError('PackagePrice', 'กรุณากรอกราคาต่อเดือน');
    isValid = false;
  } else if (isNaN(price)) {
    showValidationError('PackagePrice', 'ราคาต้องเป็นตัวเลขเท่านั้น');
    isValid = false;
  } else if (price < 0) {
    showValidationError('PackagePrice', 'ราคาต้องมากกว่าหรือเท่ากับ 0');
    isValid = false;
  } else if (price > 10000000) {
    showValidationError('PackagePrice', 'ราคาต้องไม่เกิน 10,000,000 บาท');
    isValid = false;
  }

  return isValid;
}

// ========== Auto-save Draft ==========
function saveDraft() {
  const draft = {
    packageName: document.getElementById("packageName")?.value || "",
    packageSpeed: document.getElementById("packageSpeed")?.value || "",
    packagePrice: document.getElementById("packagePrice")?.value || "",
    packageType: document.getElementById("packageType")?.value || "",
    serviceCategory: document.getElementById("serviceCategory")?.value || ""
  };
  localStorage.setItem('monthly_draft', JSON.stringify(draft));
}

function loadDraft() {
  try {
    const draftStr = localStorage.getItem('monthly_draft');
    if (!draftStr) return;
    
    const draft = JSON.parse(draftStr);
    if (draft.packageName) document.getElementById("packageName").value = draft.packageName;
    if (draft.packageSpeed) document.getElementById("packageSpeed").value = draft.packageSpeed;
    if (draft.packagePrice) document.getElementById("packagePrice").value = draft.packagePrice;
    if (draft.packageType) document.getElementById("packageType").value = draft.packageType;
    if (draft.serviceCategory) document.getElementById("serviceCategory").value = draft.serviceCategory;
  } catch (error) {
    console.error('Error loading draft:', error);
  }
}

function clearDraft() {
  localStorage.removeItem('monthly_draft');
}

// --- เพิ่มหรือบันทึกแพ็กเกจ ---
async function addPackage() {
  // ตรวจสอบ validation ก่อน
  if (!validateForm()) {
    return;
  }
  
  // ตั้งค่า loading state
  setButtonLoading('saveBtn', true);
  const isEditMode = editIndex !== -1;
  showLoading(isEditMode ? 'กำลังแก้ไขและบันทึก...' : 'กำลังบันทึก...');
  
  const nameInput = document.getElementById("packageName");
  const speedInput = document.getElementById("packageSpeed");
  const priceInput = document.getElementById("packagePrice");
  const typeInput = document.getElementById("packageType");
  const serviceCategoryInput = document.getElementById("serviceCategory");
  const addBtn = document.getElementById("saveBtn");

  const package_name = nameInput.value.trim() || null;
  const band_width = speedInput.value.trim();
  const price = parseFloat(priceInput.value.trim());
  const service_type = typeInput.value || null;
  const service = serviceCategoryInput.value || null;

  try {
    if (editIndex === -1) {
      // เพิ่มใหม่
      const response = await fetch(`${CONFIG.API_BASE_URL}/monthly`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          package_name,
          service_type: service_type,
          band_width,
          price,
          service: service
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

      if (result.package || result.success) {
        showSuccessToast('เพิ่มแพ็กเกจสำเร็จ');
        // แสดง loading overlay ต่ออีก 0.3 วินาที
        await new Promise(resolve => setTimeout(resolve, 300));
        await loadPackages();
      } else {
        const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
        showErrorToast(errorMsg);
      }
    } else {
      // แก้ไข
      // ตรวจสอบว่า editIndex และ packages[editIndex] ถูกต้อง
      if (editIndex < 0 || editIndex >= packages.length || !packages[editIndex] || !packages[editIndex].id) {
        console.error('Invalid editIndex or package:', { editIndex, packagesLength: packages.length, package: packages[editIndex] });
        showErrorToast('เกิดข้อผิดพลาด: ไม่พบข้อมูลแพ็กเกจที่ต้องการแก้ไข');
        hideLoading();
        setButtonLoading('saveBtn', false);
        return;
      }
      
      const packageId = packages[editIndex].id;
      console.log('Editing package:', { editIndex, packageId, package: packages[editIndex] });
      
      const response = await fetch(`${CONFIG.API_BASE_URL}/monthly/${packageId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          package_name,
          service_type: service_type,
          service: service,
          band_width,
          price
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

      if (result.package || result.success) {
        showSuccessToast('แก้ไขแพ็กเกจสำเร็จ');
        // แสดง loading overlay ต่ออีก 0.3 วินาที
        await new Promise(resolve => setTimeout(resolve, 300));
        await loadPackages();
      } else {
        const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
        showErrorToast(errorMsg);
      }
      
      editIndex = -1;
      const btnText = addBtn?.querySelector('.btn-text');
      if (btnText) btnText.textContent = "บันทึกข้อมูล";
    }

    nameInput.value = "";
    speedInput.value = "";
    priceInput.value = "";
    typeInput.value = "";
    serviceCategoryInput.value = "";

    clearValidationErrors();
    clearDraft();

  } catch (error) {
    console.error('Error saving package:', error);
    let errorMsg = 'เกิดข้อผิดพลาดในการบันทึก';
    
    // ตรวจสอบว่า error message มี JSON response หรือไม่
    if (error.message.includes('HTTP error')) {
      try {
        // พยายาม extract JSON จาก error message
        const jsonMatch = error.message.match(/\{.*\}/);
        if (jsonMatch) {
          const errorData = JSON.parse(jsonMatch[0]);
          errorMsg = errorData.message || 'ไม่สามารถบันทึกข้อมูลได้';
        } else {
          errorMsg = 'ไม่สามารถบันทึกข้อมูลได้';
        }
      } catch (e) {
        errorMsg = 'ไม่สามารถบันทึกข้อมูลได้';
      }
    } else if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้\nกรุณาตรวจสอบ:\n1. เซิร์ฟเวอร์กำลังทำงานอยู่หรือไม่\n2. การเชื่อมต่ออินเทอร์เน็ต';
    } else {
      errorMsg = `${error.message}\nกรุณาลองอีกครั้ง`;
    }
    showErrorToast(errorMsg);
  } finally {
    hideLoading();
    setButtonLoading('saveBtn', false);
  }
}

// --- ฟังก์ชันแสดงตาราง ---
function renderTable(filteredPackages = packages) {
  const tbody = document.querySelector("#packageTable tbody");
  tbody.innerHTML = "";

  const searchTerm = document.getElementById("searchBox")?.value.trim() || "";
  const serviceTypeFilter = document.getElementById("serviceTypeFilter")?.value || "all";

  const sorted = [...filteredPackages].sort((a, b) => (a.id || 0) - (b.id || 0));
  const filteredByService = sorted.filter(pkg => serviceTypeFilter === "all" || pkg.service_type === serviceTypeFilter);

  if (!filteredByService || filteredByService.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="7" class="empty-state">
        <div style="text-align: center; padding: 40px 20px; color: #999;">
          <div style="font-size: 48px; margin-bottom: 10px;">📭</div>
          <div style="font-size: 16px; font-weight: 500;">ไม่มีข้อมูล</div>
          <div style="font-size: 14px; margin-top: 5px; color: #bbb;">กรุณาเพิ่มข้อมูลแพ็กเกจ</div>
        </div>
      </td>
    `;
    tbody.appendChild(emptyRow);
    return;
  }

  filteredByService.forEach((pkg, index) => {
    const row = document.createElement("tr");
    
    // Highlight คำค้นหา
    const packageName = pkg.package_name || '-';
    const highlightedPackage = highlightText(packageName, searchTerm);
    const highlightedSpeed = highlightText(!pkg.band_width || pkg.band_width === '0' || pkg.band_width === 0 ? '-' : pkg.band_width, searchTerm);
    const highlightedPrice = highlightText(pkg.price != null ? String(pkg.price) : '-', searchTerm);
    const highlightedServiceType = highlightText(pkg.service_type ? translatePackageType(pkg.service_type) : '-', searchTerm);
    const highlightedService = highlightText(pkg.service ? translateServiceCategory(pkg.service) : '-', searchTerm);

    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${highlightedPackage}</td>
      <td>${highlightedSpeed}</td>
      <td>${highlightedPrice}</td>
      <td>${highlightedServiceType}</td>
      <td>${highlightedService}</td>
      <td>
        <button onclick="editPackage(${packages.findIndex(p => p.id === pkg.id)})">แก้ไข</button>
        <button onclick="deletePackage(${pkg.id})">ลบ</button>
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

// --- แปลประเภทบริการ ---
function translatePackageType(service_type) {
  switch (service_type) {
    case 'corporate-lite':
      return "NT Corporate Internet Lite";
    case 'corporate':
      return "NT Corporate Internet";
    default:
      return "-";
  }
}

// --- แปลการบริการ ---
function translateServiceCategory(category) {
  switch (category) {
    case 'international':
      return "ต่างประเทศ(International)";
    case 'domestic':
      return "ภายในประเทศ(Domestic)";
    default:
      return "ต่างประเทศ(International)";
  }
}

// --- แก้ไขแพ็กเกจ ---
function editPackage(index) {
  const pkg = packages[index];
  const nameInput = document.getElementById("packageName");
  const speedInput = document.getElementById("packageSpeed");
  const priceInput = document.getElementById("packagePrice");
  const typeInput = document.getElementById("packageType");
  const serviceCategoryInput = document.getElementById("serviceCategory");
  const addBtn = document.getElementById("saveBtn");

  nameInput.value = pkg.package_name ? pkg.package_name : "";
  speedInput.value = (pkg.band_width && pkg.band_width !== '-' && pkg.band_width !== '0') ? pkg.band_width : "";
  priceInput.value = pkg.price;
  // แปลงจาก service_type กลับเป็นประเภทบริการ
  if (pkg.service_type === 'corporate-lite') {
    typeInput.value = 'corporate-lite';
  } else if (pkg.service_type === 'corporate') {
    typeInput.value = 'corporate';
  } else {
    typeInput.value = '';
  }
  
  // ตั้งค่าการบริการ
  if (pkg.service === 'domestic') {
    serviceCategoryInput.value = 'domestic';
  } else if (pkg.service === 'international') {
    serviceCategoryInput.value = 'international';
  } else {
    serviceCategoryInput.value = '';
  }

  // ตั้ง cursor ไปที่ท้ายข้อความ
  setTimeout(() => {
    if (nameInput.value) {
      nameInput.focus();
      nameInput.setSelectionRange(nameInput.value.length, nameInput.value.length);
    } else if (speedInput.value) {
      speedInput.focus();
      speedInput.setSelectionRange(speedInput.value.length, speedInput.value.length);
    } else if (priceInput.value) {
      priceInput.focus();
      priceInput.setSelectionRange(priceInput.value.length, priceInput.value.length);
    }
  }, 50);

  editIndex = index;
  const btnText = addBtn?.querySelector('.btn-text');
  if (btnText) btnText.textContent = "บันทึกการแก้ไข";
}

// --- ลบแพ็กเกจ ---
async function deletePackage(id) {
  const confirmed = await showConfirm("ต้องการลบแพ็กเกจนี้หรือไม่?");
  
  if (!confirmed) return;
  
  showLoading('กำลังลบ...');
    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}/monthly/${id}`, {
        method: 'DELETE'
      });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}. ${errorText || 'ไม่สามารถลบข้อมูลได้'}`);
    }

      const result = await response.json();
      
      if (result.package || result.success) {
      showSuccessToast('ลบแพ็กเกจสำเร็จ');
      // แสดง loading overlay ต่ออีก 0.3 วินาที
      await new Promise(resolve => setTimeout(resolve, 300));
      await loadPackages(); // โหลดข้อมูลใหม่
      } else {
      const errorMsg = result.message || 'ไม่ทราบสาเหตุ';
      showErrorToast(`เกิดข้อผิดพลาดในการลบ: ${errorMsg}\nกรุณาลองอีกครั้งหรือติดต่อผู้ดูแลระบบ`);
      }
    } catch (error) {
      console.error('Error deleting package:', error);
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

// --- ค้นหาแพ็กเกจ ---
document.getElementById("searchBox").addEventListener("input", function () {
  const searchTerm = this.value.toLowerCase();
  const filtered = packages.filter(pkg =>
    (pkg.package_name || '').toLowerCase().includes(searchTerm) ||
    (pkg.band_width == null ? '' : String(pkg.band_width)).toLowerCase().includes(searchTerm) ||
    (pkg.price == null ? '' : String(pkg.price)).toLowerCase().includes(searchTerm) ||
    translatePackageType(pkg.service_type).toLowerCase().includes(searchTerm) ||
    translateServiceCategory(pkg.service).toLowerCase().includes(searchTerm)
  );
  renderTable(filtered);
});

document.getElementById("serviceTypeFilter")?.addEventListener("change", function () {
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
  // เช็กว่ากด Enter และอยู่ในส่วนฟอร์มเท่านั้น
  if (event.key === "Enter") {
    const activeElement = document.activeElement;
    const formSection = document.querySelector(".form-section");

    if (formSection && formSection.contains(activeElement)) {
      event.preventDefault(); // ป้องกันการรีเฟรชหรือส่งฟอร์ม
      addPackage(); // เรียกฟังก์ชันบันทึก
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
        resetMonthlyForm();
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
    if (!isReconnectLoopRunning) {
      hideLoading();
    }
  }, 400);
  
  // ตรวจสอบการล็อกอิน
  if (!checkLoginStatus()) {
    return;
  }
  
  // === ฟังก์ชันตรวจสอบอินเทอร์เน็ต ===
  let internetCheckInterval;

  function showInternetError() {
    startReconnectLoop();
  }

  function hideInternetError() {
    stopReconnectLoop();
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
  
  loadPackages();
  startInactivityLogout(); // เริ่มต้นระบบ inactivity logout
  
  // ตรวจสอบ login status ทุก 30 วินาที (multi-tab sync)
  setInterval(checkLoginStatus, 30000);

  // ยกเลิกการแสดงหน่วย Mbps ข้างๆ ช่อง ตามคำสั่งผู้ใช้ (ไม่ทำอะไรเพิ่มเติม)

  // รีเซ็ตฟอร์มเมื่อคลิกพื้นที่ว่าง (เฉพาะหน้า monthly ตามที่สั่ง)
  function resetMonthlyForm() {
    const nameInput = document.getElementById("packageName");
    const speedInput = document.getElementById("packageSpeed");
    const priceInput = document.getElementById("packagePrice");
    const typeInput = document.getElementById("packageType");
    const serviceCategoryInput = document.getElementById("serviceCategory");
    const addBtn = document.getElementById("saveBtn");

  if (nameInput) nameInput.value = "";
  if (speedInput) speedInput.value = "";
  if (priceInput) priceInput.value = "";
  if (typeInput) typeInput.value = "";
  if (serviceCategoryInput) serviceCategoryInput.value = "";
    const btnText = addBtn?.querySelector('.btn-text');
    if (btnText) btnText.textContent = "บันทึกข้อมูล";
    
    // ล้าง error messages
    clearValidationErrors();
    
    // ล้าง draft
    clearDraft();

    editIndex = -1;
  }
  
  // เมื่อผู้ใช้เริ่มพิมพ์ในช่องกรอก ให้ล้าง error message
  document.getElementById("packageName")?.addEventListener("input", saveDraft);
  
  document.getElementById("packagePrice")?.addEventListener("input", function() {
    if (this.value.trim()) {
      const errorElement = document.getElementById("errorPackagePrice");
      if (errorElement) errorElement.textContent = "";
      this.closest('.form-group')?.classList.remove('has-error');
    }
    saveDraft();
  });
  
document.getElementById("packageSpeed")?.addEventListener("input", function() {
  saveDraft();
});
  
  document.getElementById("packageType")?.addEventListener("change", function() {
    saveDraft();
  });
  
  document.getElementById("serviceCategory")?.addEventListener("change", function() {
    saveDraft();
  });
  
  // รีเซ็ตฟอร์มและลบ draft เมื่อโหลดหน้าใหม่ เพื่อไม่ให้ข้อมูลค้างในฟอร์ม
  // ถ้าผู้ใช้ต้องการแก้ไข สามารถคลิกปุ่ม "แก้ไข" ได้
  const nameInput = document.getElementById("packageName");
  const speedInput = document.getElementById("packageSpeed");
  const priceInput = document.getElementById("packagePrice");
  const typeInput = document.getElementById("packageType");
  const serviceCategoryInput = document.getElementById("serviceCategory");
  const addBtn = document.getElementById("saveBtn");
  
  // ลบ draft ก่อน
  clearDraft();
  
  // รีเซ็ตค่าทุกช่อง
  if (nameInput) {
    nameInput.value = "";
    nameInput.setAttribute('value', ''); // บังคับล้างค่า
  }
  if (speedInput) {
    speedInput.value = "";
    speedInput.setAttribute('value', '');
  }
  if (priceInput) {
    priceInput.value = "";
    priceInput.setAttribute('value', '');
  }
  if (typeInput) typeInput.value = "corporate";
  if (serviceCategoryInput) serviceCategoryInput.value = "international";
  const btnText = addBtn?.querySelector('.btn-text');
  if (btnText) btnText.textContent = "บันทึกข้อมูล";
  
  editIndex = -1;
  
  // ให้ปุ่มบน HTML เรียกใช้ได้
  window.resetMonthlyForm = resetMonthlyForm;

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
      resetMonthlyForm();
    }
  });
});