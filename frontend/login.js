document.addEventListener("DOMContentLoaded", () => {
    // ซ่อน loading หลังจาก 0.3 วินาที
    setTimeout(() => {
      hideLoading();
    }, 300);

    const pwInput = document.getElementById('password');
    const toggleBtn = document.getElementById('togglePassword');
    const eyeOpen = document.getElementById('eyeOpen');
    const eyeClosed = document.getElementById('eyeClosed');

    // ฟังก์ชันสำหรับตรวจสอบอินเทอร์เน็ต
    const internetOverlay = document.getElementById("internetOverlay");
    let checkInterval;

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
      hideInternetError();
    }

    // ตรวจสอบทันทีเมื่อโหลดหน้า
    checkInternetConnection();

    // ตรวจสอบทุกๆ 3 วินาที
    checkInterval = setInterval(checkInternetConnection, 3000);

    // Event listeners สำหรับ online/offline
    window.addEventListener('online', () => {
      console.log('อินเทอร์เน็ตกลับมาแล้ว');
      hideInternetError();
    });

    window.addEventListener('offline', () => {
      console.log('อินเทอร์เน็ตหลุด');
      showInternetError();
    });
  
    toggleBtn.addEventListener('click', function () {
      const isPassword = pwInput.getAttribute('type') === 'password';
      pwInput.setAttribute('type', isPassword ? 'text' : 'password');
      eyeOpen.style.display = isPassword ? 'none' : 'inline';
      eyeClosed.style.display = isPassword ? 'inline' : 'none';
    });
  
    // ฟังก์ชันสำหรับแสดง modal
    function showModal(message) {
      const modal = document.getElementById("alertModal");
      const modalMessage = document.getElementById("modalMessage");
      modalMessage.textContent = message;
      modal.classList.add("show");
    }

    // ฟังก์ชันสำหรับปิด modal
    function closeModal() {
      const modal = document.getElementById("alertModal");
      modal.classList.remove("show");
    }

    // ฟังก์ชันสำหรับแสดง loading
    function showLoading() {
      const loadingOverlay = document.getElementById("loadingOverlay");
      if (loadingOverlay) {
        loadingOverlay.style.display = "flex";
      }
    }

    // ฟังก์ชันสำหรับซ่อน loading
    function hideLoading() {
      const loadingOverlay = document.getElementById("loadingOverlay");
      if (loadingOverlay) {
        loadingOverlay.style.display = "none";
      }
    }

    // Event listener สำหรับปุ่มปิด modal
    document.getElementById("modalOkBtn").addEventListener("click", closeModal);

    // ปิด modal เมื่อคลิกที่พื้นหลัง
    document.getElementById("alertModal").addEventListener("click", function(event) {
      if (event.target === this) {
        closeModal();
      }
    });

    window.handleLogin = function () {
      const username = document.getElementById("username").value.trim();
      const password = pwInput.value.trim();
  
      if (!username || !password) {
        showModal("กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบ");
        return;
      }

      // แสดง loading
      showLoading();
  
      // จำลองการตรวจสอบ login (เพื่อให้เห็น loading)
      setTimeout(() => {
        if ((username === "admin" && password === "nt") || (username === "user" && password === "123")) {
          sessionStorage.setItem("loggedIn", "true");
          window.location.href = "./monthly.html"; 
        } else {
          // ซ่อน loading และแสดง error
          hideLoading();
          showModal("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"); 
        }
      }, 300); // หน่วงเวลา 300ms เพื่อให้เห็น loading
    };
  
    // ตรวจสอบการ login
    if (sessionStorage.getItem("loggedIn") === "true") {
      window.location.href = "./monthly.html";
    }

    // Event listener สำหรับกด Enter
    document.addEventListener("keypress", function (event) {
      if (event.key === "Enter") {
        // ตรวจสอบว่า modal เปิดอยู่หรือไม่
        const modal = document.getElementById("alertModal");
        if (modal && modal.classList.contains("show")) {
          // ถ้า modal เปิดอยู่ ให้ปิด modal
          event.preventDefault();
          closeModal();
        } else {
          // ถ้า modal ไม่เปิด ให้ทำการ login
          event.preventDefault(); 
          handleLogin(); 
        }
      }
    });
  });
  