document.addEventListener('DOMContentLoaded', () => {
  // Search bar
  const navSearchInput = document.getElementById('navSearchInput');
  const navSearchClear = document.getElementById('navSearchClear');
  const destinationsGrid = document.querySelector('.destinations-grid');

  if (navSearchInput && destinationsGrid) {
    const searchableCards = Array.from(destinationsGrid.querySelectorAll('.destination-card'));
    let emptyStateEl = document.getElementById('navSearchEmptyState');

    if (!emptyStateEl) {
      emptyStateEl = document.createElement('div');
      emptyStateEl.id = 'navSearchEmptyState';
      emptyStateEl.className = 'nav-search-empty';
      emptyStateEl.style.display = 'none';
      emptyStateEl.textContent = 'Destinasi yang kamu cari belum ditemukan.';
      destinationsGrid.appendChild(emptyStateEl);
    }

    const filterDestinations = () => {
      const keyword = navSearchInput.value.trim().toLowerCase();
      if (navSearchClear) {
        navSearchClear.style.display = keyword ? 'inline-flex' : 'none';
      }

      let visibleCount = 0;
      searchableCards.forEach((card) => {
        const titleText = (card.querySelector('.card-title')?.textContent || '').toLowerCase();
        const priceText = (card.querySelector('.card-price')?.textContent || '').toLowerCase();
        const isMatch = !keyword || titleText.includes(keyword) || priceText.includes(keyword);

        card.style.display = isMatch ? '' : 'none';
        if (isMatch) visibleCount += 1;
      });

      emptyStateEl.style.display = visibleCount === 0 ? 'block' : 'none';
    };

    navSearchInput.addEventListener('input', filterDestinations);
    navSearchInput.addEventListener('search', filterDestinations);

    navSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const destinasiSection = document.getElementById('destinasi');
        if (destinasiSection) {
          destinasiSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    if (navSearchClear) {
      navSearchClear.addEventListener('click', () => {
        navSearchInput.value = '';
        filterDestinations();
        navSearchInput.focus();
      });
    }
  }

  const btnLanjutPembayaran = document.getElementById('btnLanjutPembayaran');
  if (btnLanjutPembayaran) {
    const rawPending = JSON.parse(localStorage.getItem('destinasi_pending_order') || 'null');
    const fallbackTickets = Number(rawPending?.tickets) > 0 ? Number(rawPending.tickets) : 1;
    const fallbackSubtotal = Number.isFinite(Number(rawPending?.subtotal))
      ? Number(rawPending.subtotal)
      : 20000 * fallbackTickets;
    const fallbackFee = Number.isFinite(Number(rawPending?.fee))
      ? Number(rawPending.fee)
      : (fallbackSubtotal === 0 ? 0 : 2000);
    const computedTotalAmount = fallbackSubtotal === 0 ? 0 : (fallbackSubtotal + fallbackFee);

    const todayStr = new Date().toISOString().split('T')[0];

    const pending = {
      id: rawPending?.id || 'DST-202601',
      destination: rawPending?.destination || 'Hutan pinus',
      category: rawPending?.category || 'Wisata Alam & Hutan',
      date: rawPending?.date || todayStr,
      name: rawPending?.name || '',
      phone: rawPending?.phone || '',
      tickets: fallbackTickets,
      subtotal: fallbackSubtotal,
      fee: fallbackFee,
      totalAmount: computedTotalAmount,
      total: computedTotalAmount === 0 ? 'Gratis (Rp 0)' : `Rp ${computedTotalAmount.toLocaleString('id-ID')}`
    };

    const nameInput = document.getElementById('pfBuyerName');
    const dateInput = document.getElementById('pfVisitDate');
    const phoneInput = document.getElementById('pfBuyerPhone');
    const destLabel = document.getElementById('pfDestLabel');
    const subtotalVal = document.getElementById('pfSubtotalVal');
    const feeVal = document.getElementById('pfFeeVal');
    const totalVal = document.getElementById('pfTotalVal');

    if (nameInput) nameInput.value = pending.name || '';
    if (dateInput) {
      dateInput.min = todayStr;
      dateInput.value = pending.date || todayStr;
    }
    if (phoneInput) phoneInput.value = pending.phone || '';
    if (destLabel) destLabel.textContent = `${pending.destination} (${pending.tickets} tiket)`;
    if (subtotalVal) {
      subtotalVal.textContent = pending.subtotal === 0
        ? 'Gratis (Rp 0)'
        : `Rp ${pending.subtotal.toLocaleString('id-ID')}`;
    }
    if (feeVal) {
      feeVal.textContent = `Rp ${pending.fee.toLocaleString('id-ID')}`;
    }
    if (totalVal) totalVal.textContent = pending.total;

    const syncFormToPending = () => {
      pending.name = nameInput ? nameInput.value.trim() : pending.name;
      pending.date = (dateInput && dateInput.value) ? dateInput.value : pending.date;
      pending.phone = phoneInput ? phoneInput.value.trim() : pending.phone;
      localStorage.setItem('destinasi_pending_order', JSON.stringify(pending));
    };

    if (nameInput) nameInput.addEventListener('input', syncFormToPending);
    if (dateInput) dateInput.addEventListener('change', syncFormToPending);
    if (phoneInput) phoneInput.addEventListener('input', syncFormToPending);

    const step1 = document.getElementById('payStep1');
    const step2 = document.getElementById('payStep2');
    const btnBackStep1 = document.getElementById('btnBackToStep1');
    const btnCekStatus = document.getElementById('btnCekStatusBayar');
    const successModal = document.getElementById('paySuccessModal');

    let chosenKey = 'va';

    const getMethodConfig = (currentPhone) => ({
      qris: {
        title: 'QRIS Instan',
        key1: 'Jenis Pembayaran:',
        val1: 'QRIS Nasional',
        key2: 'Kode Transaksi:',
        val2: pending.id,
        note: 'Scan kode pembayaran menggunakan GoPay, OVO, DANA, atau m-Banking lalu klik Cek Status Pembayaran.'
      },
      va: {
        title: 'Transfer Bank / Virtual Account',
        key1: 'Bank Tujuan:',
        val1: 'BCA Virtual Account',
        key2: 'Nomor VA:',
        val2: '8801234567890123',
        note: 'Lakukan transfer sesuai total tagihan di atas melalui ATM, Internet Banking, atau Mobile Banking.'
      },
      ewallet: {
        title: 'E-Wallet Lainnya',
        key1: 'Kanal Dompet Digital:',
        val1: 'ShopeePay / OVO / DANA / GoPay',
        key2: 'Nomor Tujuan:',
        val2: currentPhone || '-',
        note: 'Selesaikan pembayaran di aplikasi e-wallet kamu, lalu klik Cek Status Pembayaran.'
      }
    });

    btnLanjutPembayaran.addEventListener('click', () => {
      syncFormToPending();
      const methodConfig = getMethodConfig(pending.phone);
      const checkedRadio = document.querySelector('input[name="pfMethod"]:checked');
      chosenKey = checkedRadio ? checkedRadio.value : 'va';
      const cfg = methodConfig[chosenKey] || methodConfig.va;

      document.getElementById('pfConfirmMethodTitle').textContent = cfg.title;
      document.getElementById('pfConfirmAmount').textContent = pending.total;
      document.getElementById('pfDetailKey1').textContent = cfg.key1;
      document.getElementById('pfDetailVal1').textContent = cfg.val1;
      document.getElementById('pfDetailKey2').textContent = cfg.key2;
      document.getElementById('pfDetailVal2').textContent = cfg.val2;
      document.getElementById('pfInstructionText').textContent = cfg.note;

      step1.style.display = 'none';
      step2.style.display = 'block';
    });

    if (btnBackStep1) {
      btnBackStep1.addEventListener('click', (e) => {
        e.preventDefault();
        step2.style.display = 'none';
        step1.style.display = 'block';
      });
    }

    if (btnCekStatus && successModal) {
      btnCekStatus.addEventListener('click', () => {
        syncFormToPending();
        const methodConfig = getMethodConfig(pending.phone);
        const cfg = methodConfig[chosenKey] || methodConfig.va;

        const completedOrder = {
          ...pending,
          paymentMethod: cfg.title,
          status: 'Lunas • Tiket Aktif',
          time: new Date().toLocaleDateString('id-ID')
        };

        const existingBookings = JSON.parse(localStorage.getItem('destinasi_bookings') || '[]');
        existingBookings.unshift(completedOrder);
        localStorage.setItem('destinasi_bookings', JSON.stringify(existingBookings));
        localStorage.setItem('destinasi_current_order', JSON.stringify(completedOrder));
        localStorage.removeItem('destinasi_pending_order');

        successModal.classList.add('active');
      });
    }
  }

  function drawTicketQr(canvas, text) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cells = 21;
    const cellSize = Math.floor(size / cells);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    const drawFinder = (gx, gy) => {
      ctx.fillStyle = '#183d38';
      ctx.fillRect(gx * cellSize, gy * cellSize, 7 * cellSize, 7 * cellSize);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((gx + 1) * cellSize, (gy + 1) * cellSize, 5 * cellSize, 5 * cellSize);
      ctx.fillStyle = '#183d38';
      ctx.fillRect((gx + 2) * cellSize, (gy + 2) * cellSize, 3 * cellSize, 3 * cellSize);
    };

    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    let seed = 0;
    for (let i = 0; i < text.length; i++) {
      seed = (seed * 31 + text.charCodeAt(i)) % 1000000007;
    }

    ctx.fillStyle = '#183d38';
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= cells - 8;
        const inBottomLeft = r >= cells - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        seed = (seed * 1664525 + 1013904223) % 4294967296;
        if ((seed >>> 24) % 2 === 0) {
          ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  // Tombol log out di halaman profil
  const btnLogoutProfile = document.getElementById('btnLogoutProfile');
  if (btnLogoutProfile) {
    btnLogoutProfile.addEventListener('click', () => {
      const yakinKeluar = confirm('Apakah Anda ingin keluar dari akun?');
      if (yakinKeluar) {
        localStorage.removeItem('destinasi_user');
        if (typeof showToast === 'function') {
          showToast('Anda telah keluar dari akun.');
        }
        window.location.href = 'login.html';
      }
    });
  }

  // Navigasi 
  const navPills = document.querySelectorAll('.nav-pill');
  navPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      const href = pill.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        navPills.forEach(p => {
          if (p.classList.contains('nav-pill-outline')) p.classList.remove('active');
        });
        if (pill.classList.contains('nav-pill-outline')) pill.classList.add('active');

        if (href === '#pesanan') {
          openOrdersModal();
        } else if (href === '#destinasi') {
          const target = document.getElementById('destinasi');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        } else if (href === '#beranda') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    });
  });

  // Tombol "Cari tiket wisata"
  const heroBtn = document.querySelector('.hero-button');
  if (heroBtn) {
    heroBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById('destinasi');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Form daftar
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    const regPwdInput = document.getElementById('regPasswordInput');
    const toggleRegPwd = document.getElementById('toggleRegPassword');
    if (toggleRegPwd && regPwdInput) {
      toggleRegPwd.addEventListener('click', () => {
        const isPwd = regPwdInput.type === 'password';
        regPwdInput.type = isPwd ? 'text' : 'password';
      });
    }

    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fullName = document.getElementById('regNameInput').value.trim();
      const identifier = document.getElementById('regIdentifierInput').value.trim();
      const password = regPwdInput ? regPwdInput.value.trim() : '';

      if (!fullName) {
        showToast('Silakan masukkan nama lengkap', 'error');
        return;
      }
      if (!identifier) {
        showToast('Silakan masukkan email atau nomor telepon', 'error');
        return;
      }
      if (!password || password.length < 4) {
        showToast('Kata sandi minimal 4 karakter', 'error');
        return;
      }

      localStorage.setItem('destinasi_user', JSON.stringify({ name: fullName }));
      showToast('Pendaftaran berhasil! Mengalihkan ke Beranda...');
      setTimeout(() => {
        window.location.href = 'indexx.html';
      }, 1200);
    });
  }

  // Alur lupa kata sandi & OTP
  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('forgotEmail').value.trim();
      if (!email) {
        showToast('Silakan masukkan email terdaftar Anda', 'error');
        return;
      }
      localStorage.setItem('destinasi_reset_email', email);
      showToast('Kode OTP 6-digit berhasil dikirimkan ke email Anda!');
      setTimeout(() => {
        window.location.href = 'otp.html';
      }, 1000);
    });
  }

  const otpForm = document.getElementById('otpForm');
  if (otpForm) {
    const savedEmail = localStorage.getItem('destinasi_reset_email');
    const targetEmailDisplay = document.getElementById('otpEmailTarget');
    if (savedEmail && targetEmailDisplay) {
      const parts = savedEmail.split('@');
      if (parts.length === 2) {
        const username = parts[0];
        const masked = username.length > 2
          ? username.charAt(0) + '****' + username.charAt(username.length - 1)
          : (username.charAt(0) || 'd') + '****';
        targetEmailDisplay.textContent = masked + '@' + parts[1];
      }
    }

    const otpInputs = Array.from(otpForm.querySelectorAll('.otp-input-box'));
    otpInputs.forEach((input, index) => {
      input.addEventListener('input', (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '');
        e.target.value = val ? val.slice(-1) : '';
        if (e.target.value && index < otpInputs.length - 1) {
          otpInputs[index + 1].focus();
        }
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && index > 0) {
          otpInputs[index - 1].focus();
        } else if (e.key === 'ArrowLeft' && index > 0) {
          otpInputs[index - 1].focus();
        } else if (e.key === 'ArrowRight' && index < otpInputs.length - 1) {
          otpInputs[index + 1].focus();
        }
      });

      input.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/[^0-9]/g, '');
        if (pasted) {
          for (let i = 0; i < otpInputs.length; i++) {
            otpInputs[i].value = pasted[i] || '';
          }
          const focusIndex = Math.min(pasted.length, otpInputs.length) - 1;
          if (focusIndex >= 0 && focusIndex < otpInputs.length) {
            otpInputs[focusIndex].focus();
          }
        }
      });
    });

    let timeLeft = 30;
    const timerDisplay = document.getElementById('otpTimerDisplay');
    let timerInterval = null;

    const startOtpTimer = () => {
      timeLeft = 30;
      if (timerDisplay) {
        timerDisplay.textContent = '00:30';
        timerDisplay.style.cursor = 'default';
        timerDisplay.style.textDecoration = 'none';
        timerDisplay.style.color = '#183d38';
      }
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          if (timerDisplay) {
            timerDisplay.textContent = 'Kirim ulang sekarang';
            timerDisplay.style.cursor = 'pointer';
            timerDisplay.style.textDecoration = 'underline';
            timerDisplay.style.color = '#0c7569';
          }
        } else if (timerDisplay) {
          const formatted = timeLeft < 10 ? '0' + timeLeft : timeLeft;
          timerDisplay.textContent = '00:' + formatted;
        }
      }, 1000);
    };

    startOtpTimer();

    if (timerDisplay) {
      timerDisplay.addEventListener('click', () => {
        if (timeLeft <= 0) {
          showToast('Kode OTP baru telah dikirimkan ke email kamu!');
          startOtpTimer();
        }
      });
    }

    otpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = otpInputs.map(input => input.value).join('');
      if (code.length < 6) {
        showToast('Silakan masukkan 6 digit kode OTP secara lengkap', 'error');
        return;
      }
      showToast('Verifikasi berhasil! Kata sandi diperbarui.');
      setTimeout(() => {
        window.location.href = 'berhasil.html';
      }, 1000);
    });
  }

  const forgotEmailForm = document.getElementById('forgotEmailForm');
  const verifyOtpForm = document.getElementById('verifyOtpForm');
  if (forgotEmailForm && verifyOtpForm) {
    const stepEmail = document.getElementById('stepEmail');
    const stepOtp = document.getElementById('stepOtp');
    const stepSuccess = document.getElementById('stepSuccess');
    const targetEmailLabel = document.getElementById('targetEmailLabel');
    const otpBoxes = Array.from(document.querySelectorAll('.otp-box'));
    const backToEmailLink = document.getElementById('backToEmailLink');

    otpBoxes.forEach((box, idx) => {
      box.addEventListener('input', () => {
        box.value = box.value.replace(/[^0-9]/g, '');
        if (box.value && idx < otpBoxes.length - 1) {
          otpBoxes[idx + 1].focus();
        }
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          otpBoxes[idx - 1].focus();
        }
      });
    });

    forgotEmailForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailVal = document.getElementById('forgotEmailInput').value.trim();
      if (!emailVal) {
        showToast('Silakan masukkan email terlebih dahulu', 'error');
        return;
      }
      if (targetEmailLabel) targetEmailLabel.textContent = emailVal;
      stepEmail.style.display = 'none';
      stepOtp.style.display = 'block';
      showToast(`Kode OTP telah dikirim ke ${emailVal}`);
      if (otpBoxes[0]) otpBoxes[0].focus();
    });

    if (backToEmailLink) {
      backToEmailLink.addEventListener('click', (e) => {
        e.preventDefault();
        stepOtp.style.display = 'none';
        stepEmail.style.display = 'block';
      });
    }

    verifyOtpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const otpCode = otpBoxes.map(b => b.value.trim()).join('');
      const newPwd = document.getElementById('newPasswordInput').value.trim();
      const confirmPwd = document.getElementById('confirmPasswordInput').value.trim();

      if (otpCode.length < 4) {
        showToast('Masukkan 4 digit kode OTP', 'error');
        return;
      }
      if (newPwd.length < 4) {
        showToast('Kata sandi baru minimal 4 karakter', 'error');
        return;
      }
      if (newPwd !== confirmPwd) {
        showToast('Konfirmasi kata sandi tidak cocok', 'error');
        return;
      }

      stepOtp.style.display = 'none';
      stepSuccess.style.display = 'block';
      showToast('Kata sandi berhasil diperbarui!');
    });
  }

  const destinationData = [
    {
      id: 'bromo',
      title: 'Gunung Bromo',
      category: 'Wisata Gunung & Sunrise',
      hours: '02.00 - 17.00 WIB',
      price: 35000,
      priceFormatted: 'Rp 35.000',
      image: 'viewbromo.png',
      location: 'Taman Nasional Bromo Tengger Semeru, Malang',
      facilities: 'Area Parkir, Jeep Wisata, Toilet, Warung Makan, Spot Sunrise',
      rating: '★★★★★ (4.9)',
      tips: 'Gunakan jaket tebal dan masker karena suhu pagi hari berkisar 5-10°C.',
      desc: 'Nikmati keindahan kawah vulkanik Gunung Bromo, lautan pasir berbisik, dan pemandangan matahari terbit yang spektakuler dari Puncak Penanjakan.'
    },
    {
      id: 'air-terjun',
      title: 'Air Terjun',
      category: 'Wisata Alam & Air Terjun',
      hours: '07.00 - 16.00 WIB',
      price: 20000,
      priceFormatted: 'Rp 20.000',
      image: 'terjuun.jpeg',
      location: 'Pronojiwo & Ampelgading, Kab. Malang',
      facilities: 'Area Parkir, Gazebo, Toilet, Pemandu Lokal, Spot Foto',
      rating: '★★★★★ (4.8)',
      tips: 'Pakai sandal gunung atau sepatu anti-slip karena jalur menuju air terjun cukup licin.',
      desc: 'Panorama tirai air terjun megah yang dikelilingi tebing hijau alami dan udara sejuk pegunungan di kawasan Malang Selatan.'
    },
    {
      id: 'wisata-budaya',
      title: 'Wisata budaya',
      category: 'Seni & Tradisi Lokal',
      hours: '08.00 - 16.00 WIB',
      price: 15000,
      priceFormatted: 'Rp 15.000',
      image: 'budaya.jpeg',
      location: 'Pakisaji & Kota Malang, Jawa Timur',
      facilities: 'Galeri Topeng Malangan, Pendopo Seni, Toilet, Pusat Oleh-Oleh',
      rating: '★★★★☆ (4.7)',
      tips: 'Cocok dikunjungi bersama rombongan sekolah atau keluarga untuk belajar seni topeng Malangan.',
      desc: 'Eksplorasi kekayaan seni tradisional topeng Malangan, kerajinan lokal, serta warisan budaya khas Malang Raya.'
    },
    {
      id: 'pantai-selatan',
      title: 'Pantai Malang Selatan',
      category: 'Wisata Bahari & Pantai',
      hours: '06.00 - 18.00 WIB',
      price: 15000,
      priceFormatted: 'Rp 15.000',
      image: 'pantai.jpeg',
      location: 'Bantur & Sumbermanjing Wetan, Kab. Malang',
      facilities: 'Area Parkir, Musholla, Toilet, Area Camping, Warung Kuliner Laut',
      rating: '★★★★★ (4.8)',
      tips: 'Patuhi batas aman berenang dan selalu perhatikan kondisi ombak pantai selatan.',
      desc: 'Hamparan pasir putih bersih dengan ombak biru jernih dan gugusan pulau karang eksotis di pesisir selatan Malang.'
    },
    {
      id: 'petik-apel',
      title: 'Wisata petik apel',
      category: 'Agrowisata Edukasi',
      hours: '08.00 - 16.00 WIB',
      price: 25000,
      priceFormatted: 'Rp 25.000',
      image: 'apell.jpeg',
      location: 'Bumiaji, Kota Batu, Malang Raya',
      facilities: 'Kebun Apel, Edukasi Panen, Keranjang Petik, Area Parkir, Kafe',
      rating: '★★★★☆ (4.6)',
      tips: 'Datang pada pagi hari agar buah apel lebih segar dan suasana kebun masih sejuk.',
      desc: 'Rasakan pengalaman memetik dan mencicipi buah apel segar langsung dari pohonnya di udara sejuk Kota Batu.'
    },
    {
      id: 'taman-rekreasi',
      title: 'Taman rekreasi',
      category: 'Wahana & Hiburan Keluarga',
      hours: '08.30 - 16.30 WIB',
      price: 50000,
      priceFormatted: 'Rp 50.000',
      image: 'organ.jpeg',
      location: 'Kota Batu, Malang Raya',
      facilities: 'Wahana Permainan, Food Court, Musholla, Toilet, Area Parkir Luas',
      rating: '★★★★★ (4.8)',
      tips: 'Siapkan waktu seharian penuh agar bisa mencoba berbagai wahana dan spot foto tematik.',
      desc: 'Destinasi liburan keluarga lengkap dengan puluhan wahana seru, taman tematik warna-warni, dan spot foto ikonik.'
    },
    {
      id: 'candi-sejarah',
      title: 'Candi & sejarah',
      category: 'Situs Sejarah & Cagar Budaya',
      hours: '08.00 - 16.00 WIB',
      price: 10000,
      priceFormatted: 'Rp 10.000',
      image: 'candi singasari.png',
      location: 'Singosari & Karangbesuki, Malang',
      facilities: 'Area Candi, Pusat Informasi Sejarah, Taman, Area Parkir',
      rating: '★★★★☆ (4.6)',
      tips: 'Gunakan topi atau payung karena area terbuka di sekitar candi cukup terik saat siang.',
      desc: 'Telusuri jejak kejayaan Kerajaan Singhasari dan Kanjuruhan melalui arsitektur candi serta situs bersejarah yang terawat.'
    },
    {
      id: 'kampung-tematik',
      title: 'Kampung tematik',
      category: 'Wisata Kota & Heritage',
      hours: '07.00 - 17.00 WIB',
      price: 15000,
      priceFormatted: 'Rp 15.000',
      image: 'kampung.jpeg',
      location: 'Jodipan & Kayutangan Heritage, Kota Malang',
      facilities: 'Jembatan Kaca, Spot Mural, Kafe Heritage, Pemandu Wisata',
      rating: '★★★★☆ (4.7)',
      tips: 'Kamera atau ponsel dengan baterai penuh wajib dibawa karena banyak sudut foto estetik.',
      desc: 'Susuri lorong penuh warna dan kawasan heritage klasik dengan suasana estetik di jantung Kota Malang.'
    },
    {
      id: 'hutan-pinus',
      title: 'Hutan pinus',
      category: 'Wisata Alam & Hutan',
      hours: '07.00 - 17.00 WIB',
      price: 20000,
      priceFormatted: 'Rp 20.000',
      image: 'pinus.jpeg',
      location: 'Dau & Pujon, Kab. Malang',
      facilities: 'Area Camping, Hammock, Jalur Trekking, Toilet, Kafe Hutan',
      rating: '★★★★★ (4.8)',
      tips: 'Bawa obat anti-nyamuk dan alas duduk jika ingin bersantai lebih lama di bawah pohon pinus.',
      desc: 'Tempat bersantai di bawah rimbunnya pepohonan pinus yang asri, cocok untuk piknik keluarga maupun berkemah.'
    },
    {
      id: 'air-panas',
      title: 'Pemandian air panas',
      category: 'Relaksasi & Pemandian',
      hours: '07.30 - 16.30 WIB',
      price: 25000,
      priceFormatted: 'Rp 25.000',
      image: 'airr.jpeg',
      location: 'Cangar, Bumiaji, Malang Raya',
      facilities: 'Kolam Air Panas Alami, Kamar Bilas, Loker, Taman, Area Parkir',
      rating: '★★★★☆ (4.7)',
      tips: 'Siapkan baju ganti dan handuk pribadi sebelum berendam di kolam air panas.',
      desc: 'Relaksasi tubuh di kolam sumber air panas alami pegunungan yang dikelilingi hutan konservasi yang sejuk.'
    },
    {
      id: 'agrowisata-kebun',
      title: 'Agrowisata & kebun',
      category: 'Perkebunan & Panorama Alam',
      hours: '07.00 - 16.30 WIB',
      price: 20000,
      priceFormatted: 'Rp 20.000',
      image: 'kebunteh.jpg',
      location: 'Kebun Teh Wonosari, Lawang, Kab. Malang',
      facilities: 'Hamparan Kebun Teh, Kereta Wisata, Kafe, Penginapan, Parkir',
      rating: '★★★★★ (4.8)',
      tips: 'Paling pas dikunjungi pagi hari sebelum kabut turun agar pemandangan kebun teh terlihat jelas.',
      desc: 'Pemandangan hamparan hijau perkebunan teh di lereng Gunung Arjuno dengan udara pegunungan yang menyegarkan.'
    },
    {
      id: 'wisata-gratis',
      title: 'Wisata gratis',
      category: 'Ruang Terbuka Publik (Gratis)',
      hours: 'Buka 24 Jam',
      price: 0,
      priceFormatted: 'Gratis / Rp 0',
      image: 'piataa.jpeg',
      location: 'Alun-Alun Malang, Tugu & Hutan Kota Malabar',
      facilities: 'Taman Kota, Area Duduk, Jalur Pejalan Kaki, Kuliner Sekitar',
      rating: '★★★★☆ (4.6)',
      tips: 'Sore hingga malam hari adalah waktu paling asyik untuk menikmati suasana taman kota.',
      desc: 'Nikmati suasana ikonik Malang tanpa tiket masuk di ruang terbuka hijau, taman kota, dan area santai.'
    }
  ];

  const cards = document.querySelectorAll('.destination-card');
  cards.forEach((card, index) => {
    card.addEventListener('click', () => {
      const activeUser = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
      if (!activeUser) {
        showToast('Silakan masuk atau daftar akun terlebih dahulu sebelum memesan tiket.', 'error');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 900);
        return;
      }

      const cardTitle = card.querySelector('.card-title')?.textContent.trim().toLowerCase();
      const cardImg = card.querySelector('.card-image');
      const matchedData =
        destinationData.find(item => item.title.toLowerCase() === cardTitle) ||
        destinationData[index] ||
        destinationData[0];

      openBookingModal({
        ...matchedData,
        image: matchedData.image || (cardImg ? cardImg.getAttribute('src') : '')
      });
    });
  });

  function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <span>${message}</span>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('toast-show'), 10);
    setTimeout(() => {
      toast.classList.remove('toast-show');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function openBookingModal(data) {
    let modal = document.getElementById('bookingModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'bookingModal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }
    let qty = 1;
    const calculateTotal = (count) => {
      const total = count * data.price;
      return total === 0 ? 'Gratis (Rp 0)' : `Rp ${total.toLocaleString('id-ID')}`;
    };

    modal.innerHTML = `
      <div class="modal-card" style="max-width:780px;width:92%;max-height:82vh;display:grid;grid-template-columns:1fr 1.25fr;overflow:hidden;border-radius:22px;">
        <button class="modal-close" aria-label="Tutup">&times;</button>
        <div class="modal-image-wrap" style="height:100%;min-height:300px;">
          <img src="${encodeURI(data.image)}" alt="${data.title}" onerror="this.src='assets/hero-clean.jpg'">
        </div>
        <div class="modal-body" style="max-height:82vh;overflow-y:auto;padding:24px 26px;">
          <span style="display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#0c7569;background:#eaf5f2;padding:4px 10px;border-radius:999px;margin-bottom:8px;">${data.category}</span>
          <h3 class="modal-title">${data.title}</h3>
          <p class="modal-desc">${data.desc}</p>

          <div style="display:flex;flex-direction:column;gap:8px;background:#f7faf8;border:1px solid #e2eae7;border-radius:14px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#355853;">
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Jam Operasional</strong><span>${data.hours}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Lokasi</strong><span>${data.location}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Fasilitas</strong><span>${data.facilities}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Review</strong><span style="color:#f59e0b;font-size:14px;">${data.rating}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Tips Kunjungan</strong><span>${data.tips}</span></div>
          </div>

          <div class="modal-price-row">
            <span class="price-label">Harga Tiket:</span>
            <span class="price-val">${data.priceFormatted} <small>/ orang</small></span>
          </div>

          <form id="bookingForm" class="booking-form">
            <div class="form-group">
              <label>Tanggal Kunjungan</label>
              <input type="date" required id="bookDate" min="${new Date().toISOString().split('T')[0]}" value="${new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group">
              <label>Nama Pemesan</label>
              <input type="text" required id="bookName" placeholder="Masukkan nama lengkap">
            </div>
            <div class="form-group">
              <label>Nomor WhatsApp</label>
              <input type="tel" required id="bookPhone" placeholder="08123456789">
            </div>
            <div class="form-group">
              <label>Jumlah Tiket</label>
              <div class="qty-selector">
                <button type="button" class="qty-btn" id="qtyMinus">-</button>
                <span id="qtyVal">${qty}</span>
                <button type="button" class="qty-btn" id="qtyPlus">+</button>
              </div>
            </div>
            <div class="modal-total-box">
              <span>Total Pembayaran:</span>
              <strong id="totalVal">${calculateTotal(qty)}</strong>
            </div>
            <div style="display:flex;gap:10px;margin-top:8px;">
              <button type="button" id="btnGoOrders" style="flex:1;height:44px;background:#f0f6f3;color:#0c514a;border:1.5px solid #0c514a;border-radius:12px;font-size:13.5px;font-weight:700;cursor:pointer;">Ke Pesanan</button>
              <button type="submit" class="btn-confirm-booking" style="flex:1.4;margin-top:0;">Pesan Sekarang</button>
            </div>
          </form>
        </div>
      </div>
    `;

    modal.classList.add('active');

    modal.querySelector('.modal-close').addEventListener('click', () => modal.classList.remove('active'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });

    modal.querySelector('#btnGoOrders').addEventListener('click', () => {
      modal.classList.remove('active');
      openOrdersModal();
    });

    const qtyVal = modal.querySelector('#qtyVal');
    const totalVal = modal.querySelector('#totalVal');

    modal.querySelector('#qtyMinus').addEventListener('click', () => {
      if (qty > 1) {
        qty--;
        qtyVal.textContent = qty;
        totalVal.textContent = calculateTotal(qty);
      }
    });

    modal.querySelector('#qtyPlus').addEventListener('click', () => {
      qty++;
      qtyVal.textContent = qty;
      totalVal.textContent = calculateTotal(qty);
    });

    modal.querySelector('#bookingForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const baseTotal = qty * data.price;
      const serviceFee = baseTotal === 0 ? 0 : 2000;
      const totalAmount = baseTotal + serviceFee;
      const pendingOrder = {
        id: 'DST-' + Math.floor(100000 + Math.random() * 900000),
        destination: data.title,
        category: data.category,
        date: modal.querySelector('#bookDate').value,
        name: modal.querySelector('#bookName').value.trim(),
        phone: modal.querySelector('#bookPhone').value.trim(),
        tickets: qty,
        subtotal: baseTotal,
        fee: serviceFee,
        totalAmount,
        total: totalAmount === 0 ? 'Gratis (Rp 0)' : `Rp ${totalAmount.toLocaleString('id-ID')}`
      };

      localStorage.setItem('destinasi_pending_order', JSON.stringify(pendingOrder));
      modal.classList.remove('active');
      showToast('Mengarahkan ke halaman pembayaran...');
      setTimeout(() => {
        window.location.href = 'pembayaran.html';
      }, 400);
    });
  }

  function openOrdersModal() {
    let modal = document.getElementById('ordersModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ordersModal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }
    const bookings = JSON.parse(localStorage.getItem('destinasi_bookings') || '[]');
    let contentHtml = '';
    if (bookings.length === 0) {
      contentHtml = `
        <div class="empty-orders">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#0c514a" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M16 16s-1.5-2-4-2-4 2-4 2"></path>
            <line x1="9" y1="9" x2="9.01" y2="9"></line>
            <line x1="15" y1="9" x2="15.01" y2="9"></line>
          </svg>
          <h4>Belum Ada Pesanan</h4>
          <p>Anda belum memesan tiket wisata. Silakan pilih destinasi wisata favorit Anda di halaman utama!</p>
        </div>
      `;
    } else {
      contentHtml = `
        <div class="orders-list">
          ${bookings.map(item => `
            <div class="order-card-item">
              <div class="order-card-header">
                <span class="order-code">${item.id}</span>
                <span class="order-status-badge">${item.status || 'Aktif'}</span>
              </div>
              <h4 class="order-dest-title">${item.destination}</h4>
              <div class="order-meta">
                <span>Tanggal: <strong>${item.date}</strong></span>
                <span>Jumlah: <strong>${item.tickets} Tiket</strong></span>
                <span>Total: <strong>${item.total === 'Gratis' || item.total.toString().startsWith('Rp') ? item.total : 'Rp ' + item.total}</strong></span>
              </div>
              <p class="order-buyer">Pemesan: ${item.name} (${item.phone})</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="modal-card modal-orders" style="max-width:580px;display:flex;flex-direction:column;">
        <button class="modal-close" aria-label="Tutup">&times;</button>
        <div class="modal-body" style="padding:24px 26px;overflow-y:auto;">
          <h3 class="modal-title">Riwayat Pesanan Tiket</h3>
          <p class="modal-desc">Daftar tiket wisata yang telah Anda pesan secara online.</p>
          ${contentHtml}
        </div>
      </div>
    `;

    modal.classList.add('active');

    modal.querySelector('.modal-close').addEventListener('click', () => modal.classList.remove('active'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });
  }

  // Form Login
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    const pwdInput = document.getElementById('passwordInput');
    const togglePwd = document.getElementById('togglePassword');
    if (togglePwd && pwdInput) {
      togglePwd.addEventListener('click', () => {
        const isPwd = pwdInput.type === 'password';
        pwdInput.type = isPwd ? 'text' : 'password';
        togglePwd.innerHTML = isPwd
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
      });
    }

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const identifier = document.getElementById('identifierInput').value.trim();
      const password = pwdInput ? pwdInput.value.trim() : '';

      if (!identifier) {
        showToast('Silakan masukkan email atau nomor telepon', 'error');
        return;
      }
      if (!password || password.length < 4) {
        showToast('Kata sandi minimal 4 karakter', 'error');
        return;
      }

      localStorage.setItem('destinasi_user', JSON.stringify({ name: identifier.split('@')[0] }));
      showToast('Login berhasil! Mengalihkan ke Beranda...');
      setTimeout(() => {
        window.location.href = 'indexx.html';
      }, 1200);
    });
  }

  // Form Refund
  const refundForm = document.getElementById('refundForm');
  if (refundForm) {
    const savedUser = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
    const emailInput = document.getElementById('refundEmail');
    if (savedUser && savedUser.name && emailInput && !emailInput.value) {
      emailInput.value = savedUser.email || (savedUser.name.toLowerCase() + '@email.com');
    }

    refundForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderCode = document.getElementById('refundOrderCode').value.trim();
      const email = document.getElementById('refundEmail').value.trim();
      const reason = document.getElementById('refundReason').value.trim();

      if (!orderCode || !email || !reason) {
        showToast('Silakan lengkapi semua kolom formulir refund', 'error');
        return;
      }

      const existingRefunds = JSON.parse(localStorage.getItem('destinasi_refunds') || '[]');
      const newRefund = {
        id: 'REF-' + Date.now(),
        orderCode: orderCode,
        email: email,
        reason: reason,
        status: 'Sedang ditinjau admin',
        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      };
      existingRefunds.unshift(newRefund);
      localStorage.setItem('destinasi_refunds', JSON.stringify(existingRefunds));

      showToast('Pengajuan refund berhasil dikirim! Silakan cek di profil kamu.');

      const modal = document.getElementById('refundSuccessModal');
      if (modal) {
        modal.classList.add('active');
      }

      refundForm.reset();
    });
  }

  // Halaman Profil
  const profileSideName = document.getElementById('profileSideName');
  if (profileSideName) {
    const savedUser = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
    const profileSideEmail = document.getElementById('profileSideEmail');
    const fullNameInput = document.getElementById('profileFullName');
    const emailInput = document.getElementById('profileEmail');
    const phoneInput = document.getElementById('profilePhone');
    const btnEdit = document.getElementById('btnEditProfile');
    const btnSave = document.getElementById('btnSaveProfile');
    const profileForm = document.getElementById('profileForm');

    const btnResetOrders = document.getElementById('btnResetOrders');
if (btnResetOrders) {
  btnResetOrders.addEventListener('click', () => {
    const yakinReset = confirm('Hapus semua riwayat pesanan dan refund?');
    if (!yakinReset) return;

    localStorage.removeItem('destinasi_bookings');
    localStorage.removeItem('destinasi_pending_order');
    localStorage.removeItem('destinasi_current_order');
    localStorage.removeItem('destinasi_refunds');
    location.reload();
  });
}

    if (savedUser && savedUser.name) {
      profileSideName.textContent = savedUser.name;
      if (fullNameInput) fullNameInput.value = savedUser.name;
      if (profileSideEmail) profileSideEmail.textContent = savedUser.email || (savedUser.name.toLowerCase() + '@email.com');
      if (emailInput) emailInput.value = savedUser.email || (savedUser.name.toLowerCase() + '@email.com');
      if (savedUser.phone && phoneInput) phoneInput.value = savedUser.phone;
    }

    let isEditing = false;
    if (btnEdit && fullNameInput && emailInput && phoneInput) {
      btnEdit.addEventListener('click', () => {
        isEditing = !isEditing;
        fullNameInput.readOnly = !isEditing;
        emailInput.readOnly = !isEditing;
        phoneInput.readOnly = !isEditing;

        if (isEditing) {
          btnEdit.textContent = 'Batal';
          btnEdit.style.backgroundColor = '#75908b';
          if (btnSave) btnSave.style.display = 'block';
          fullNameInput.focus();
        } else {
          btnEdit.textContent = 'Edit profil';
          btnEdit.style.backgroundColor = '#0c514a';
          if (btnSave) btnSave.style.display = 'none';
        }
      });
    }

    if (profileForm) {
      profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const updatedName = fullNameInput.value.trim() || 'Nama Pengguna';
        const updatedEmail = emailInput.value.trim() || 'pengguna@email.com';
        const updatedPhone = phoneInput.value.trim() || '+62 812-xxxx-xxxx';
        const currentStored = JSON.parse(localStorage.getItem('destinasi_user') || '{}');

        const updatedUser = {
          ...currentStored,
          name: updatedName,
          email: updatedEmail,
          phone: updatedPhone
        };
        localStorage.setItem('destinasi_user', JSON.stringify(updatedUser));

        profileSideName.textContent = updatedName;
        if (profileSideEmail) profileSideEmail.textContent = updatedEmail;

        isEditing = false;
        fullNameInput.readOnly = true;
        emailInput.readOnly = true;
        phoneInput.readOnly = true;
        if (btnEdit) {
          btnEdit.textContent = 'Edit profil';
          btnEdit.style.backgroundColor = '#0c514a';
        }
        if (btnSave) btnSave.style.display = 'none';

        showToast('Profil berhasil disimpan!');
      });
    }

    const profileOrdersList = document.getElementById('profileOrdersList');
    if (profileOrdersList) {
      const savedBookings = JSON.parse(localStorage.getItem('destinasi_bookings') || '[]');
      if (savedBookings.length > 0) {
        profileOrdersList.innerHTML = savedBookings.map((item, idx) => `
          <article class="profile-order-card">
            <div class="profile-order-top">
              <h4 class="profile-order-title">${item.destination} • ${item.tickets} tiket</h4>
              <span class="order-code">${item.id}</span>
            </div>
            <p class="profile-order-status">Status: ${item.status || 'Lunas • Aktif'}</p>
            <span class="profile-order-date">Tanggal kunjungan: ${item.date} • Total: ${item.total}</span>
            <div class="profile-order-qr-mini" style="display:flex;align-items:center;gap:12px;margin-top:10px;">
              <div
                style="width:76px;height:76px;background:#ffffff;border:1px solid #cfe0da;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;box-sizing:border-box;"
                title="Klik untuk membuka E-Ticket"
                onclick="(function(){ localStorage.setItem('destinasi_current_order', JSON.stringify(${JSON.stringify(item).replace(/"/g, '&quot;')})); window.location.href = 'e-ticket.html'; })()"
              >
                <canvas id="profileMiniQr_${idx}" width="63" height="63" style="display:block;width:63px;height:63px;"></canvas>
              </div>
              <span style="font-size:12.5px;color:#183d38;font-weight:600;">
                Klik kode QR untuk membuka E-Ticket
              </span>
            </div>
          </article>
        `).join('');

        savedBookings.forEach((item, idx) => {
          const qrCanvas = document.getElementById(`profileMiniQr_${idx}`);
          drawTicketQr(
            qrCanvas,
            `${item.id}|${item.destination}|${item.date}|${item.tickets}`
          );

          if (qrCanvas && qrCanvas.parentElement) {
            qrCanvas.parentElement.addEventListener('click', (e) => {
              e.preventDefault();
              localStorage.setItem('destinasi_current_order', JSON.stringify(item));
              window.location.href = 'e-ticket.html';
            });
          }
        });
      } else {
        profileOrdersList.innerHTML = `
          <article class="profile-order-card">
            <p class="profile-order-status" style="margin:0;color:#557570;">Belum ada pesanan tiket.</p>
          </article>
        `;
      }
    }
    function drawTicketQr(canvas, text) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cells = 21;
    const cellSize = size / cells;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    const drawFinder = (gx, gy) => {
      ctx.fillStyle = '#183d38';
      ctx.fillRect(gx * cellSize, gy * cellSize, 7 * cellSize, 7 * cellSize);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((gx + 1) * cellSize, (gy + 1) * cellSize, 5 * cellSize, 5 * cellSize);
      ctx.fillStyle = '#183d38';
      ctx.fillRect((gx + 2) * cellSize, (gy + 2) * cellSize, 3 * cellSize, 3 * cellSize);
    };

    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    let seed = 0;
    for (let i = 0; i < text.length; i++) {
      seed = (seed * 31 + text.charCodeAt(i)) % 1000000007;
    }

    ctx.fillStyle = '#183d38';
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= cells - 8;
        const inBottomLeft = r >= cells - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        seed = (seed * 1664525 + 1013904223) % 4294967296;
        if ((seed >>> 24) % 2 === 0) {
          ctx.fillRect(c * cellSize, r * cellSize, cellSize + 0.4, cellSize + 0.4);
        }
      }
    }
  }
    const refundSection = document.getElementById('profileRefundSection');
    const refundsList = document.getElementById('profileRefundsList');
    if (refundSection && refundsList) {
      const refunds = JSON.parse(localStorage.getItem('destinasi_refunds') || '[]');
      if (refunds.length > 0) {
        refundSection.style.display = 'block';
        refundsList.innerHTML = refunds.map(r => `
          <article class="profile-refund-card">
            <div class="profile-refund-header">
              <h4 class="profile-refund-title">${r.orderCode} • Pengajuan Refund</h4>
              <span class="profile-refund-badge">${r.status}</span>
            </div>
            <p class="profile-refund-reason">"${r.reason}"</p>
            <span class="profile-refund-date">Diajukan pada: ${r.date}</span>
          </article>
        `).join('');
      } else {
        refundSection.style.display = 'none';
      }
    }
  }

  const currentUser = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
  const navAccountBtn = document.querySelector('.nav-pill-solid');

  if (navAccountBtn) {
    if (currentUser && (currentUser.name || currentUser.phone || currentUser.email)) {
      navAccountBtn.textContent = currentUser.name || currentUser.phone || currentUser.email;
      navAccountBtn.setAttribute('href', 'profil.html');
    } else {
      navAccountBtn.textContent = 'Masuk';
      navAccountBtn.setAttribute('href', 'login.html');
    }

    navAccountBtn.addEventListener('click', (e) => {
      const loggedIn = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
      if (loggedIn && (loggedIn.name || loggedIn.phone || loggedIn.email)) {
        e.preventDefault();
        window.location.href = 'profil.html';
      }
    });
  }

  // Halaman pembayaran.html (alur mobile: pilih metode + rincian + Bayar Sekarang)
  const btnPayNow = document.getElementById('btnPayNow');
  if (btnPayNow) {
    const pending = JSON.parse(localStorage.getItem('destinasi_pending_order') || 'null');
    if (!pending) {
      showToast('Belum ada pesanan yang dipilih. Mengalihkan ke Beranda...', 'error');
      setTimeout(() => {
        window.location.href = 'indexx.html';
      }, 1000);
    } else {
      const destEl = document.getElementById('payDestName');
      const metaEl = document.getElementById('payOrderMeta');
      const buyerNameEl = document.getElementById('payBuyerName');
      const buyerPhoneEl = document.getElementById('payBuyerPhone');
      const totalEl = document.getElementById('payTotalAmount');

      if (destEl) destEl.textContent = pending.destination;
      if (metaEl) metaEl.textContent = `Tanggal: ${pending.date} • ${pending.tickets} Tiket`;
      if (buyerNameEl) buyerNameEl.textContent = pending.name;
      if (buyerPhoneEl) buyerPhoneEl.textContent = pending.phone;
      if (totalEl) totalEl.textContent = pending.total;

      let selectedMethod = 'Bank Transfer';
      const detailLabel = document.getElementById('payMethodDetailLabel');
      const methodLabelSummary = document.getElementById('paySelectedMethodLabel');
      const detailInput = document.getElementById('payMethodDetail');

      document.querySelectorAll('.pay-method-item').forEach(item => {
        item.addEventListener('click', () => {
          document.querySelectorAll('.pay-method-item').forEach(el => el.classList.remove('selected'));
          item.classList.add('selected');
          const radio = item.querySelector('input[type="radio"]');
          if (radio) radio.checked = true;
          selectedMethod = item.getAttribute('data-method') || 'Bank Transfer';
          if (detailLabel) detailLabel.textContent = `Rincian metode (${selectedMethod})`;
          if (methodLabelSummary) methodLabelSummary.textContent = selectedMethod;
        });
      });

      btnPayNow.addEventListener('click', () => {
        const detailVal = detailInput ? detailInput.value.trim() : '';
        if (!detailVal) {
          showToast('Silakan isi rincian metode pembayaran terlebih dahulu', 'error');
          if (detailInput) detailInput.focus();
          return;
        }

        const paidOrder = {
          ...pending,
          paymentMethod: selectedMethod,
          paymentDetail: detailVal,
          status: 'Lunas • Aktif (Siap Scan QR)',
          paidAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
        };

        const bookings = JSON.parse(localStorage.getItem('destinasi_bookings') || '[]');
        bookings.unshift(paidOrder);
        localStorage.setItem('destinasi_bookings', JSON.stringify(bookings));
        localStorage.setItem('destinasi_current_order', JSON.stringify(paidOrder));
        localStorage.removeItem('destinasi_pending_order');

        showToast('Pembayaran berhasil! Menyiapkan E-Ticket & Kode QR...');
        setTimeout(() => {
          window.location.href = 'e-ticket.html';
        }, 700);
      });
    }
  }

  // Halaman e-ticket
  const etQrCanvas = document.getElementById('etQrCanvas');
  if (etQrCanvas) {
    const order = JSON.parse(localStorage.getItem('destinasi_current_order') || 'null');
    if (order) {
      const codeEl = document.getElementById('etCode');
      const nameEl = document.getElementById('etName');
      const destEl = document.getElementById('etDest');
      const dateEl = document.getElementById('etDate');
      const qtyEl = document.getElementById('etQty');
      const methodEl = document.getElementById('etMethod');
      const totalEl = document.getElementById('etTotal');

      if (codeEl) codeEl.textContent = order.id;
      if (nameEl) nameEl.textContent = order.name;
      if (destEl) destEl.textContent = order.destination;
      if (dateEl) dateEl.textContent = order.date;
      if (qtyEl) qtyEl.textContent = `${order.tickets} Tiket`;
      if (methodEl) methodEl.textContent = order.paymentMethod || 'E-Ticket';
      if (totalEl) totalEl.textContent = order.total;

      drawTicketQr(etQrCanvas, `${order.id}|${order.destination}|${order.date}|${order.tickets}`);
    }

    const btnPrint = document.getElementById('btnPrintEticket');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => window.print());
    }
  }

  // Pembayaran lama
  const paymentOptions = document.querySelectorAll('.payment-option-box');
  if (paymentOptions.length > 0) {
    let selectedMethod = 'dana';
    const orderData = JSON.parse(localStorage.getItem('destinasi_current_order') || 'null') || {
      id: 'DST-2026-78901',
      destination: 'Wisata Gunung Bromo',
      tickets: 2,
      total: '70.000',
      date: '25 November 2026',
      name: 'Nama Pengguna'
    };

    const destNameEl = document.getElementById('summaryDestName');
    const ticketQtyEl = document.getElementById('summaryTicketQty');
    const visitDateEl = document.getElementById('summaryVisitDate');
    const subtotalEl = document.getElementById('summarySubtotal');
    const totalEl = document.getElementById('summaryTotal');

    if (destNameEl) destNameEl.textContent = orderData.destination;
    if (ticketQtyEl) ticketQtyEl.textContent = `${orderData.tickets} tiket`;
    if (visitDateEl) visitDateEl.textContent = orderData.date ? `Tanggal: ${orderData.date}` : 'Tanggal kunjungan';
    const totalFormatted = orderData.total.toString().includes('Rp') ? orderData.total : `Rp ${orderData.total}`;
    if (subtotalEl) subtotalEl.textContent = totalFormatted;
    if (totalEl) totalEl.textContent = totalFormatted;

    paymentOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        paymentOptions.forEach(b => b.classList.remove('selected'));
        opt.classList.add('selected');
        selectedMethod = opt.getAttribute('data-method');
        if (selectedMethod === 'qris') {
          showToast('Metode QRIS dipilih! Menuju halaman scan QR...');
          setTimeout(() => {
            window.location.href = 'scan-qr.html';
          }, 600);
        }
      });
    });

    const btnContinue = document.getElementById('btnContinuePayment');
    if (btnContinue) {
      btnContinue.addEventListener('click', () => {
        if (selectedMethod === 'qris') {
          window.location.href = 'scan-qr.html';
        } else {
          showToast(`Memproses pembayaran via ${selectedMethod.toUpperCase()}...`);
          setTimeout(() => {
            window.location.href = 'cetak-tiket.html';
          }, 1000);
        }
      });
    }
  }

  const btnConfirmQrisPaid = document.getElementById('btnConfirmQrisPaid');
  if (btnConfirmQrisPaid) {
    const orderData = JSON.parse(localStorage.getItem('destinasi_current_order') || 'null') || {
      id: 'DST-2026-78901',
      destination: 'Wisata Gunung Bromo',
      tickets: 2,
      total: '70.000',
      date: '25 November 2026',
      name: 'Nama Pengguna'
    };

    const totalValEl = document.getElementById('qrisTotalVal');
    if (totalValEl) {
      totalValEl.textContent = orderData.total.toString().includes('Rp') ? orderData.total : `Rp ${orderData.total}`;
    }

    let qrSeconds = 899;
    const timerEl = document.getElementById('qrisTimer');
    const timerInterval = setInterval(() => {
      qrSeconds--;
      if (qrSeconds <= 0) {
        clearInterval(timerInterval);
        if (timerEl) timerEl.textContent = '00:00 (Kadaluarsa)';
      } else if (timerEl) {
        const m = Math.floor(qrSeconds / 60);
        const s = qrSeconds % 60;
        timerEl.textContent = `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
      }
    }, 1000);

    btnConfirmQrisPaid.addEventListener('click', () => {
      clearInterval(timerInterval);
      showToast('Pembayaran QRIS berhasil diverifikasi!');
      setTimeout(() => {
        window.location.href = 'cetak-tiket.html';
      }, 1000);
    });
  }

  const btnPrintTicket = document.getElementById('btnPrintTicket');
  if (btnPrintTicket) {
    const orderData = JSON.parse(localStorage.getItem('destinasi_current_order') || 'null') || {
      id: 'DST-2026-78901',
      destination: 'Wisata Gunung Bromo',
      tickets: 2,
      total: '70.000',
      date: '25 November 2026',
      name: 'Nama Pengguna'
    };
    const savedUser = JSON.parse(localStorage.getItem('destinasi_user') || 'null');

    const destTitleEl = document.getElementById('ticketDestTitle');
    const buyerNameEl = document.getElementById('ticketBuyerName');
    const visitDateEl = document.getElementById('ticketVisitDate');
    const countEl = document.getElementById('ticketCount');
    const bookingCodeEl = document.getElementById('ticketBookingCode');
    const totalPriceEl = document.getElementById('ticketTotalPrice');

    if (destTitleEl) destTitleEl.textContent = orderData.destination || 'Wisata Gunung Bromo';
    if (buyerNameEl) buyerNameEl.textContent = (savedUser && savedUser.name) || orderData.name || 'Nama Pengguna';
    if (visitDateEl) visitDateEl.textContent = orderData.date || '25 November 2026';
    if (countEl) countEl.textContent = `${orderData.tickets || 2} Tiket`;
    if (bookingCodeEl) bookingCodeEl.textContent = orderData.id || 'DST-2026-78901';
    if (totalPriceEl) totalPriceEl.textContent = orderData.total.toString().includes('Rp') ? orderData.total : `Rp ${orderData.total}`;

    btnPrintTicket.addEventListener('click', () => {
      window.print();
    });

    const btnDownloadPdf = document.getElementById('btnDownloadPdf');
    if (btnDownloadPdf) {
      btnDownloadPdf.addEventListener('click', () => {
        showToast('Menyiapkan file cetak / unduh PDF...');
        setTimeout(() => {
          window.print();
        }, 500);
      });
    }
  }

  // Upload & Simpan Foto Profil (Base64 ke localStorage)
  const avatarImg = document.getElementById('profileAvatarImg');
  const avatarInput = document.getElementById('avatarFileInput');
  const changePhotoLabel = document.getElementById('changePhotoLabel');
  const editProfileBtn = document.getElementById('btnEditProfile') || document.getElementById('editProfileBtn');

  const savedUserAvatar = JSON.parse(localStorage.getItem('destinasi_user') || 'null');
  if (savedUserAvatar && savedUserAvatar.avatar && avatarImg) {
    avatarImg.src = savedUserAvatar.avatar;
  }

  if (editProfileBtn && changePhotoLabel) {
    editProfileBtn.addEventListener('click', () => {
      const isEditing = changePhotoLabel.style.display === 'inline-block';
      changePhotoLabel.style.display = isEditing ? 'none' : 'inline-block';
    });
  }

  if (avatarInput && avatarImg) {
    avatarInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        showToast('Silakan pilih file gambar (JPG, PNG, WEBP).', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64Image = reader.result;
        avatarImg.src = base64Image;

        const current = JSON.parse(localStorage.getItem('destinasi_user') || '{}');
        current.avatar = base64Image;
        localStorage.setItem('destinasi_user', JSON.stringify(current));
        showToast('Foto profil berhasil diperbarui!');
      };
      reader.readAsDataURL(file);
    });
  }
});
