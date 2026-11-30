<<<<<<< HEAD
document.addEventListener('DOMContentLoaded', () => {
  const ACTIVE_MERCHANT_KEY = 'destinasi_active_merchant';
  const MERCHANTS_LIST_KEY = 'destinasi_merchants_list';
  const DEST_KEY = 'destinasi_merchant_destinations';
  const NOTIF_KEY = 'destinasi_merchant_notifications';
  const BOOKINGS_KEY = 'destinasi_bookings';

  const loadJson = (key, fallback) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  };

  const normalizeText = (val) => String(val || '').trim().toLowerCase();
  const formatRupiah = (amount) => {
    const num = Number(amount) || 0;
    return num === 0 ? 'Gratis / Rp 0' : `Rp ${num.toLocaleString('id-ID')}`;
  };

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

  // =========================================================
  // 1. SINKRONISASI LOKASI & HARGA MERCHANT KE HALAMAN UTAMA
  // =========================================================
  const syncMerchantDestinationsToHome = () => {
    const grid = document.querySelector('.destinations-grid');
    if (!grid) return;

    const merchantItems = loadJson(DEST_KEY, []);
    if (!Array.isArray(merchantItems) || merchantItems.length === 0) return;

    const existingCards = Array.from(grid.querySelectorAll('.destination-card'));
    const formatStartPrice = (price) => {
      const num = Number(price) || 0;
      return num === 0 ? 'Gratis / Rp 0' : `Mulai Rp ${num.toLocaleString('id-ID')}`;
    };

    merchantItems.forEach((mItem) => {
      const mName = String(mItem.name || '').trim();
      if (!mName) return;

      const priceNum = Number(mItem.price) || 0;
      const priceLabel = formatStartPrice(priceNum);
      const matchedCard = existingCards.find(
        (card) => normalizeText(card.querySelector('.card-title')?.textContent) === normalizeText(mName)
      );

      if (matchedCard) {
        const priceEl = matchedCard.querySelector('.card-price');
        if (priceEl) priceEl.textContent = priceLabel;
        matchedCard.dataset.merchantPrice = String(priceNum);
        matchedCard.dataset.merchantCategory = mItem.category || 'Destinasi Wisata';
        matchedCard.dataset.merchantLocation = mItem.location || 'Malang Raya';
        matchedCard.dataset.merchantService = mItem.serviceNote || '';
      } else {
        const newCard = document.createElement('article');
        newCard.className = 'destination-card';
        newCard.dataset.merchantPrice = String(priceNum);
        newCard.dataset.merchantCategory = mItem.category || 'Destinasi Wisata';
        newCard.dataset.merchantLocation = mItem.location || 'Malang Raya';
        newCard.dataset.merchantService = mItem.serviceNote || '';
        newCard.innerHTML = `
          <div class="card-image-wrapper">
            <img src="viewbromo.png" alt="${mName}" class="card-image">
          </div>
          <div class="card-info">
            <h4 class="card-title">${mName}</h4>
            <p class="card-price">${priceLabel}</p>
          </div>
        `;
        grid.prepend(newCard);
      }
    });
  };

  syncMerchantDestinationsToHome();

  // =========================================================
  // 2. SEARCH BAR DESTINASI
  // =========================================================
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
      const keyword = normalizeText(navSearchInput.value);
      if (navSearchClear) {
        navSearchClear.style.display = keyword ? 'inline-flex' : 'none';
      }

      let visibleCount = 0;
      searchableCards.forEach((card) => {
        const titleText = normalizeText(card.querySelector('.card-title')?.textContent);
        const priceText = normalizeText(card.querySelector('.card-price')?.textContent);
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
        document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  // =========================================================
  // 3. LOCAL MERCHANT (TERKUNCI KE 1 LOKASI MILIK SENDIRI)
  // =========================================================
  const merchantDashboardMain = document.getElementById('merchantDashboardMain');
  if (merchantDashboardMain) {
    let activeMerchant = loadJson(ACTIVE_MERCHANT_KEY, null);
    let merchantsList = loadJson(MERCHANTS_LIST_KEY, []);
    let allDestinations = loadJson(DEST_KEY, []);
    let allNotifications = loadJson(NOTIF_KEY, []);
    let allBookings = loadJson(BOOKINGS_KEY, []);

    const displayNameEl = document.getElementById('merchantDisplayName');
    const displayMetaEl = document.getElementById('merchantDisplayMeta');
    const statDestEl = document.getElementById('statDestCount');
    const statOrderEl = document.getElementById('statOrderCount');
    const statVerifiedEl = document.getElementById('statVerifiedCount');
    const notifBadgeEl = document.getElementById('notifCountBadge');
    const notifBannerEl = document.getElementById('paymentNotifBanner');
    const latestNotifTextEl = document.getElementById('latestNotifText');
    const btnDismissNotif = document.getElementById('btnDismissNotif');
    const lockedNoticeEl = document.getElementById('merchantLockedNotice');
    const btnSwitchMerchant = document.getElementById('btnSwitchMerchant');

    const regModal = document.getElementById('registerMerchantModal');
    const btnOpenReg = document.getElementById('btnOpenRegisterMerchant');
    const btnCenterReg = document.getElementById('btnCenterRegisterMerchant');
    const btnCloseReg = document.getElementById('btnCloseRegisterModal');
    const merchantRegForm = document.getElementById('merchantRegisterForm');

    const destForm = document.getElementById('destinationForm');
    const destNameInput = document.getElementById('destNameInput');
    const destCategoryInput = document.getElementById('destCategoryInput');
    const destPriceInput = document.getElementById('destPriceInput');
    const destLocationInput = document.getElementById('destLocationInput');
    const destServiceNoteInput = document.getElementById('destServiceNoteInput');
    const btnSimulatePay = document.getElementById('btnSimulatePayment');
    const destTableBody = document.getElementById('merchantDestTableBody');

    const qrVerifyForm = document.getElementById('qrVerifyForm');
    const qrCodeInput = document.getElementById('qrCodeInput');
    const qrFeedbackEl = document.getElementById('qrVerifyFeedback');
    const ordersListEl = document.getElementById('merchantOrdersList');
    const notifListEl = document.getElementById('merchantNotifList');

    // Satu merchant hanya punya 1 lokasi utama yang terikat dengan ownerEmail
    const getOwnedLocation = () => {
      if (!activeMerchant) return null;
      const myEmail = normalizeText(activeMerchant.email);
      return allDestinations.find((d) => normalizeText(d.ownerEmail) === myEmail) || null;
    };

    const isOwnedByMe = (destName) => {
      const owned = getOwnedLocation();
      if (!owned) return false;
      return normalizeText(destName) === normalizeText(owned.name);
    };

    const getMyBookings = () => {
      if (!activeMerchant) return [];
      return allBookings.filter((b) => isOwnedByMe(b.destination));
    };

    const getMyNotifications = () => {
      if (!activeMerchant) return [];
      const myEmail = normalizeText(activeMerchant.email);
      return allNotifications.filter(
        (n) => normalizeText(n.ownerEmail) === myEmail && isOwnedByMe(n.destination)
      );
    };

    // Jika ada pembayaran masuk di destinasi milik merchant ini, buatkan notifikasi khusus ke lokasi dia
    const syncMyPaymentNotifications = () => {
      const owned = getOwnedLocation();
      if (!activeMerchant || !owned) return;
      const myEmail = normalizeText(activeMerchant.email);
      const existingOrderIds = new Set(allNotifications.map((n) => n.orderId).filter(Boolean));
      let changed = false;

      getMyBookings().forEach((b) => {
        if (b.id && !existingOrderIds.has(b.id)) {
          allNotifications.unshift({
            id: 'NTF-' + b.id,
            orderId: b.id,
            ownerEmail: myEmail,
            destination: owned.name,
            message: `Pembayaran sukses masuk ke lokasi "${owned.name}" (${b.tickets || 1} tiket • Kode ${b.id} • ${b.total || ''})`,
            time: b.paidAt || b.time || 'Baru saja',
            read: false
          });
          changed = true;
        }
      });

      if (changed) {
        localStorage.setItem(NOTIF_KEY, JSON.stringify(allNotifications));
      }
    };

    const fillFormWithOwnedLocation = () => {
      const owned = getOwnedLocation();
      if (!owned) return;
      destNameInput.value = owned.name || '';
      destCategoryInput.value = owned.category || 'Destinasi Wisata';
      destPriceInput.value = Number(owned.price) || 0;
      destLocationInput.value = owned.location || '';
      destServiceNoteInput.value = owned.serviceNote || '';
    };

    const renderMerchantAll = () => {
      if (!activeMerchant) {
        displayNameEl.textContent = 'Belum Ada Akun Merchant';
        displayMetaEl.textContent =
          'Daftar atau masuk sebagai Local Merchant untuk mengelola 1 lokasi wisata milik Anda, mengatur harga tiketnya, dan menerima notifikasi pembayaran khusus lokasi tersebut.';
        lockedNoticeEl.style.display = 'block';
        merchantDashboardMain.style.display = 'none';
        btnSwitchMerchant.style.display = 'none';
        notifBannerEl.style.display = 'none';
        statDestEl.textContent = '0';
        statOrderEl.textContent = '0';
        statVerifiedEl.textContent = '0';
        notifBadgeEl.textContent = '0';
        return;
      }

      const owned = getOwnedLocation();
      syncMyPaymentNotifications();

      const myBookings = getMyBookings();
      const myNotifications = getMyNotifications();
      const unreadNotifs = myNotifications.filter((n) => !n.read);

      displayNameEl.textContent = owned ? owned.name : activeMerchant.businessName;
      displayMetaEl.textContent = `Merchant: ${activeMerchant.ownerName} (${activeMerchant.email}) • Hanya mengelola 1 lokasi milik sendiri`;
      lockedNoticeEl.style.display = 'none';
      merchantDashboardMain.style.display = 'grid';
      btnSwitchMerchant.style.display = 'inline-flex';

      statDestEl.textContent = owned ? '1' : '0';
      statOrderEl.textContent = String(myBookings.length);
      statVerifiedEl.textContent = String(myBookings.filter((b) => Boolean(b.qrVerified)).length);
      notifBadgeEl.textContent = String(unreadNotifs.length);

      if (unreadNotifs.length > 0) {
        latestNotifTextEl.textContent = `${unreadNotifs[0].message} (${unreadNotifs[0].time})`;
        notifBannerEl.style.display = 'flex';
      } else {
        notifBannerEl.style.display = 'none';
      }

      destTableBody.innerHTML = !owned
        ? `<tr><td colspan="4" style="text-align:center;color:#557570;padding:20px;">Isi formulir di atas untuk mengikat 1 lokasi wisata milik Anda.</td></tr>`
        : `
          <tr>
            <td>
              <strong>${owned.name}</strong><br>
              <small style="color:#557570;">${owned.location || 'Malang Raya'}</small>
            </td>
            <td>
              <div>${owned.category}</div>
              <small style="color:#557570;">${owned.serviceNote || 'Tiket masuk & layanan lokasi'}</small>
            </td>
            <td><strong>${formatRupiah(owned.price)}</strong></td>
            <td>
              <button type="button" class="m-btn-sm-outline" id="btnFocusEditOwned">Atur Harga / Detail</button>
            </td>
          </tr>
        `;

      document.getElementById('btnFocusEditOwned')?.addEventListener('click', () => {
        fillFormWithOwnedLocation();
        destPriceInput.focus();
      });

      ordersListEl.innerHTML = !myBookings.length
        ? `<div class="m-order-item"><p style="font-size:13px;color:#557570;">Belum ada pesanan yang masuk ke lokasi milik Anda.</p></div>`
        : myBookings
            .map((order) => {
              const isVerified = Boolean(order.qrVerified);
              return `
                <div class="m-order-item">
                  <div class="m-order-top">
                    <span class="m-code">${order.id}</span>
                    <span class="${isVerified ? 'm-badge-ok' : 'm-badge-wait'}">
                      ${isVerified ? 'QR Terverifikasi' : 'Menunggu Verifikasi QR'}
                    </span>
                  </div>
                  <div style="font-weight:700;font-size:14.5px;margin-bottom:4px;">${order.destination} (${order.tickets || 1} tiket)</div>
                  <div style="font-size:12.5px;color:#557570;margin-bottom:8px;">
                    Pemesan: ${order.name || '-'} • Tanggal: ${order.date || '-'} • Total: <strong>${order.total || '-'}</strong>
                  </div>
                  ${
                    !isVerified
                      ? `<button type="button" class="m-btn-sm" data-verify-code="${order.id}">Verifikasi QR Tiket</button>`
                      : `<span style="font-size:12px;color:#0c514a;font-weight:600;">Sudah dicek pukul ${order.verifiedAt || 'baru saja'}</span>`
                  }
                </div>
              `;
            })
            .join('');

      notifListEl.innerHTML = !myNotifications.length
        ? `<div class="m-notif-item"><p style="font-size:13px;color:#557570;">Belum ada notifikasi pembayaran untuk lokasi Anda.</p></div>`
        : myNotifications
            .slice(0, 6)
            .map(
              (n) => `
                <div class="m-notif-item">
                  <div class="m-order-top">
                    <span class="m-code">PEMBAYARAN KE LOKASI ANDA</span>
                    <span style="font-size:11.5px;color:#557570;">${n.time}</span>
                  </div>
                  <p style="font-size:13px;color:#183d38;">${n.message}</p>
                </div>
              `
            )
            .join('');
    };

    const openRegModal = () => {
      if (activeMerchant) {
        document.getElementById('mOwnerName').value = activeMerchant.ownerName || '';
        document.getElementById('mBusinessName').value = activeMerchant.businessName || '';
        document.getElementById('mEmail').value = activeMerchant.email || '';
        document.getElementById('mPhone').value = activeMerchant.phone || '';
      } else {
        merchantRegForm.reset();
      }
      regModal.classList.add('active');
      regModal.setAttribute('aria-hidden', 'false');
    };

    const closeRegModal = () => {
      regModal.classList.remove('active');
      regModal.setAttribute('aria-hidden', 'true');
    };

    btnOpenReg?.addEventListener('click', openRegModal);
    btnCenterReg?.addEventListener('click', openRegModal);
    btnCloseReg?.addEventListener('click', closeRegModal);
    regModal?.addEventListener('click', (e) => {
      if (e.target === regModal) closeRegModal();
    });

    btnSwitchMerchant?.addEventListener('click', () => {
      localStorage.removeItem(ACTIVE_MERCHANT_KEY);
      activeMerchant = null;
      renderMerchantAll();
    });

    merchantRegForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ownerName = document.getElementById('mOwnerName').value.trim();
      const businessName = document.getElementById('mBusinessName').value.trim();
      const email = document.getElementById('mEmail').value.trim().toLowerCase();
      const phone = document.getElementById('mPhone').value.trim();

      const accountData = { ownerName, businessName, email, phone };
      const idx = merchantsList.findIndex((m) => normalizeText(m.email) === email);
      if (idx >= 0) merchantsList[idx] = accountData;
      else merchantsList.push(accountData);

      activeMerchant = accountData;
      localStorage.setItem(MERCHANTS_LIST_KEY, JSON.stringify(merchantsList));
      localStorage.setItem(ACTIVE_MERCHANT_KEY, JSON.stringify(activeMerchant));

      // Jika belum punya lokasi terikat, ikatkan 1 lokasi utama sesuai nama usaha/lokasi merchant
      const existingOwned = allDestinations.find((d) => normalizeText(d.ownerEmail) === email);
      if (!existingOwned) {
        allDestinations.unshift({
          id: 'm-loc-' + email,
          ownerEmail: email,
          merchantName: businessName,
          name: businessName,
          category: 'Destinasi Wisata',
          price: 20000,
          location: 'Malang Raya',
          serviceNote: 'Tiket masuk & layanan wisata'
        });
        localStorage.setItem(DEST_KEY, JSON.stringify(allDestinations));
      }

      closeRegModal();
      fillFormWithOwnedLocation();
      renderMerchantAll();
    });

    // Simpan perubahan hanya untuk 1 lokasi milik merchant ini saja
    destForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeMerchant) return;
      const myEmail = normalizeText(activeMerchant.email);
      const name = destNameInput.value.trim();
      const category = destCategoryInput.value;
      const price = Math.max(0, Number(destPriceInput.value) || 0);
      const location = destLocationInput.value.trim();
      const serviceNote = destServiceNoteInput.value.trim();
      if (!name || !location) return;

      const ownedIdx = allDestinations.findIndex((d) => normalizeText(d.ownerEmail) === myEmail);
      const updatedRecord = {
        id: ownedIdx >= 0 ? allDestinations[ownedIdx].id : 'm-loc-' + myEmail,
        ownerEmail: myEmail,
        merchantName: activeMerchant.businessName,
        name,
        category,
        price,
        location,
        serviceNote,
        updatedAt: Date.now()
      };

      if (ownedIdx >= 0) {
        allDestinations[ownedIdx] = updatedRecord;
      } else {
        allDestinations.unshift(updatedRecord);
      }

      localStorage.setItem(DEST_KEY, JSON.stringify(allDestinations));
      renderMerchantAll();
      showToast('Lokasi & harga tiket milik Anda berhasil diperbarui.');
    });

    // Simulasi pembayaran masuk: SELALU menuju ke 1 lokasi milik merchant ini saja
    btnSimulatePay?.addEventListener('click', () => {
      const owned = getOwnedLocation();
      if (!activeMerchant || !owned) {
        showToast('Simpan lokasi milik Anda terlebih dahulu.', 'error');
        return;
      }

      const priceNum = Number(owned.price) || 0;
      const newCode = 'DST-' + Math.floor(100000 + Math.random() * 900000);
      const totalText = priceNum === 0 ? 'Gratis (Rp 0)' : `Rp ${priceNum.toLocaleString('id-ID')}`;

      allBookings.unshift({
        id: newCode,
        destination: owned.name,
        date: new Date().toISOString().split('T')[0],
        name: 'Pengunjung Wisata',
        tickets: 1,
        total: totalText,
        status: 'Lunas • Siap Scan QR',
        qrVerified: false
      });
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(allBookings));
      renderMerchantAll();
    });

    btnDismissNotif?.addEventListener('click', () => {
      if (!activeMerchant) return;
      const myEmail = normalizeText(activeMerchant.email);
      allNotifications = allNotifications.map((n) =>
        normalizeText(n.ownerEmail) === myEmail && isOwnedByMe(n.destination)
          ? { ...n, read: true }
          : n
      );
      localStorage.setItem(NOTIF_KEY, JSON.stringify(allNotifications));
      renderMerchantAll();
    });

    const verifyMyOrderByCode = (rawCode) => {
      const cleanCode = rawCode.trim().toUpperCase();
      if (!cleanCode) return null;

      const idx = allBookings.findIndex((b) => String(b.id || '').toUpperCase() === cleanCode);
      if (idx === -1) return { error: `Kode QR "${cleanCode}" tidak ditemukan.` };
      if (!isOwnedByMe(allBookings[idx].destination)) {
        return { error: `Kode QR "${cleanCode}" bukan untuk lokasi milik Anda.` };
      }

      allBookings[idx] = {
        ...allBookings[idx],
        qrVerified: true,
        verifiedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        status: 'Terverifikasi (QR Check-in)'
      };
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(allBookings));
      return { order: allBookings[idx] };
    };

    qrVerifyForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = verifyMyOrderByCode(qrCodeInput.value);
      if (!res) return;
      if (res.error) {
        qrFeedbackEl.style.color = '#be123c';
        qrFeedbackEl.textContent = res.error;
      } else {
        qrFeedbackEl.style.color = '#0c514a';
        qrFeedbackEl.textContent = `QR ${res.order.id} (${res.order.destination}) berhasil diverifikasi!`;
        qrCodeInput.value = '';
        renderMerchantAll();
      }
    });

    ordersListEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-verify-code]');
      if (!btn) return;
      const res = verifyMyOrderByCode(btn.dataset.verifyCode);
      if (res && res.order) {
        qrFeedbackEl.style.color = '#0c514a';
        qrFeedbackEl.textContent = `QR ${res.order.id} (${res.order.destination}) berhasil diverifikasi!`;
        renderMerchantAll();
      }
    });

    fillFormWithOwnedLocation();
    renderMerchantAll();
  }

  // =========================================================
  // 4. MODAL BOOKING DESTINASI DI HALAMAN UTAMA
  // =========================================================
  const destinationData = [
    { id: 'bromo', title: 'Gunung Bromo', category: 'Wisata Gunung & Sunrise', hours: '02.00 - 17.00 WIB', price: 35000, priceFormatted: 'Rp 35.000', image: 'viewbromo.png', location: 'Taman Nasional Bromo Tengger Semeru, Malang', facilities: 'Area Parkir, Jeep Wisata, Toilet, Warung Makan, Spot Sunrise', rating: '★★★★★ (4.9)', tips: 'Gunakan jaket tebal dan masker karena suhu pagi hari berkisar 5-10°C.', desc: 'Nikmati keindahan kawah vulkanik Gunung Bromo, lautan pasir berbisik, dan pemandangan matahari terbit yang spektakuler.' },
    { id: 'air-terjun', title: 'Air Terjun', category: 'Wisata Alam & Air Terjun', hours: '07.00 - 16.00 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'terjuun.jpeg', location: 'Pronojiwo & Ampelgading, Kab. Malang', facilities: 'Area Parkir, Gazebo, Toilet, Pemandu Lokal, Spot Foto', rating: '★★★★★ (4.8)', tips: 'Pakai sandal gunung atau sepatu anti-slip karena jalur menuju air terjun cukup licin.', desc: 'Panorama tirai air terjun megah yang dikelilingi tebing hijau alami dan udara sejuk pegunungan.' },
    { id: 'wisata-budaya', title: 'Wisata budaya', category: 'Seni & Tradisi Lokal', hours: '08.00 - 16.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'budaya.jpeg', location: 'Pakisaji & Kota Malang, Jawa Timur', facilities: 'Galeri Topeng Malangan, Pendopo Seni, Toilet, Pusat Oleh-Oleh', rating: '★★★★☆ (4.7)', tips: 'Cocok dikunjungi bersama rombongan sekolah atau keluarga.', desc: 'Eksplorasi kekayaan seni tradisional topeng Malangan, kerajinan lokal, serta warisan budaya khas Malang Raya.' },
    { id: 'pantai-selatan', title: 'Pantai Malang Selatan', category: 'Wisata Bahari & Pantai', hours: '06.00 - 18.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'pantai.jpeg', location: 'Bantur & Sumbermanjing Wetan, Kab. Malang', facilities: 'Area Parkir, Musholla, Toilet, Area Camping, Warung Kuliner Laut', rating: '★★★★★ (4.8)', tips: 'Patuhi batas aman berenang dan perhatikan kondisi ombak pantai selatan.', desc: 'Hamparan pasir putih bersih dengan ombak biru jernih dan gugusan pulau karang eksotis di pesisir selatan Malang.' },
    { id: 'petik-apel', title: 'Wisata petik apel', category: 'Agrowisata Edukasi', hours: '08.00 - 16.00 WIB', price: 25000, priceFormatted: 'Rp 25.000', image: 'apell.jpeg', location: 'Bumiaji, Kota Batu, Malang Raya', facilities: 'Kebun Apel, Edukasi Panen, Keranjang Petik, Area Parkir, Kafe', rating: '★★★★☆ (4.6)', tips: 'Datang pada pagi hari agar buah apel lebih segar dan udara sejuk.', desc: 'Rasakan pengalaman memetik dan mencicipi buah apel segar langsung dari pohonnya di Kota Batu.' },
    { id: 'taman-rekreasi', title: 'Taman rekreasi', category: 'Wahana & Hiburan Keluarga', hours: '08.30 - 16.30 WIB', price: 50000, priceFormatted: 'Rp 50.000', image: 'organ.jpeg', location: 'Kota Batu, Malang Raya', facilities: 'Wahana Permainan, Food Court, Musholla, Toilet, Area Parkir Luas', rating: '★★★★★ (4.8)', tips: 'Siapkan waktu seharian penuh agar bisa mencoba berbagai wahana.', desc: 'Destinasi liburan keluarga lengkap dengan wahana seru dan spot foto tematik.' },
    { id: 'candi-sejarah', title: 'Candi & sejarah', category: 'Situs Sejarah & Cagar Budaya', hours: '08.00 - 16.00 WIB', price: 10000, priceFormatted: 'Rp 10.000', image: 'candi singasari.png', location: 'Singosari & Karangbesuki, Malang', facilities: 'Area Candi, Pusat Informasi Sejarah, Taman, Area Parkir', rating: '★★★★☆ (4.6)', tips: 'Gunakan topi atau payung karena area terbuka cukup terik saat siang.', desc: 'Telusuri jejak kejayaan Kerajaan Singhasari dan Kanjuruhan melalui situs bersejarah.' },
    { id: 'kampung-tematik', title: 'Kampung tematik', category: 'Wisata Kota & Heritage', hours: '07.00 - 17.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'kampung.jpeg', location: 'Jodipan & Kayutangan Heritage, Kota Malang', facilities: 'Jembatan Kaca, Spot Mural, Kafe Heritage, Pemandu Wisata', rating: '★★★★☆ (4.7)', tips: 'Siapkan kamera atau ponsel dengan baterai penuh.', desc: 'Susuri lorong penuh warna dan kawasan heritage klasik di jantung Kota Malang.' },
    { id: 'hutan-pinus', title: 'Hutan pinus', category: 'Wisata Alam & Hutan', hours: '07.00 - 17.00 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'pinus.jpeg', location: 'Dau & Pujon, Kab. Malang', facilities: 'Area Camping, Hammock, Jalur Trekking, Toilet, Kafe Hutan', rating: '★★★★★ (4.8)', tips: 'Bawa obat anti-nyamuk dan alas duduk jika ingin bersantai lebih lama.', desc: 'Tempat bersantai di bawah rimbunnya pepohonan pinus yang asri dan sejuk.' },
    { id: 'air-panas', title: 'Pemandian air panas', category: 'Relaksasi & Pemandian', hours: '07.30 - 16.30 WIB', price: 25000, priceFormatted: 'Rp 25.000', image: 'airr.jpeg', location: 'Cangar, Bumiaji, Malang Raya', facilities: 'Kolam Air Panas Alami, Kamar Bilas, Loker, Taman, Area Parkir', rating: '★★★★☆ (4.7)', tips: 'Siapkan baju ganti dan handuk pribadi.', desc: 'Relaksasi tubuh di kolam sumber air panas alami pegunungan.' },
    { id: 'agrowisata-kebun', title: 'Agrowisata & kebun', category: 'Perkebunan & Panorama Alam', hours: '07.00 - 16.30 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'kebunteh.jpg', location: 'Kebun Teh Wonosari, Lawang, Kab. Malang', facilities: 'Hamparan Kebun Teh, Kereta Wisata, Kafe, Penginapan, Parkir', rating: '★★★★★ (4.8)', tips: 'Paling pas dikunjungi pagi hari sebelum kabut turun.', desc: 'Pemandangan hamparan hijau perkebunan teh di lereng Gunung Arjuno.' },
    { id: 'wisata-gratis', title: 'Wisata gratis', category: 'Ruang Terbuka Publik (Gratis)', hours: 'Buka 24 Jam', price: 0, priceFormatted: 'Gratis / Rp 0', image: 'piataa.jpeg', location: 'Alun-Alun Malang, Tugu & Hutan Kota Malabar', facilities: 'Taman Kota, Area Duduk, Jalur Pejalan Kaki, Kuliner Sekitar', rating: '★★★★☆ (4.6)', tips: 'Sore hingga malam hari adalah waktu paling asyik.', desc: 'Nikmati suasana ikonik Malang tanpa tiket masuk di ruang terbuka hijau.' }
  ];

  const openBookingModal = (data) => {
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

    const extraServiceHtml = data.serviceNote
      ? `<div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Jasa / Layanan Merchant</strong><span>${data.serviceNote}</span></div>`
      : '';

    modal.innerHTML = `
      <div class="modal-card" style="max-width:780px;width:92%;max-height:82vh;display:grid;grid-template-columns:1fr 1.25fr;overflow:hidden;border-radius:22px;">
        <button class="modal-close" aria-label="Tutup">&times;</button>
        <div class="modal-image-wrap" style="height:100%;min-height:300px;">
          <img src="${encodeURI(data.image)}" alt="${data.title}" onerror="this.src='viewbromo.png'">
        </div>
        <div class="modal-body" style="max-height:82vh;overflow-y:auto;padding:24px 26px;">
          <span style="display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#0c7569;background:#eaf5f2;padding:4px 10px;border-radius:999px;margin-bottom:8px;">${data.category}</span>
          <h3 class="modal-title">${data.title}</h3>
          <p class="modal-desc">${data.desc}</p>
          <div style="display:flex;flex-direction:column;gap:8px;background:#f7faf8;border:1px solid #e2eae7;border-radius:14px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#355853;">
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Jam Operasional</strong><span>${data.hours}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Lokasi</strong><span>${data.location}</span></div>
            ${extraServiceHtml}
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
  };

  function openOrdersModal() {
    let modal = document.getElementById('ordersModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ordersModal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }
    const bookings = loadJson(BOOKINGS_KEY, []);
    const contentHtml = !bookings.length
      ? `<div class="empty-orders"><h4>Belum Ada Pesanan</h4><p>Anda belum memesan tiket wisata.</p></div>`
      : `<div class="orders-list">${bookings.map((item) => `
          <div class="order-card-item">
            <div class="order-card-header">
              <span class="order-code">${item.id}</span>
              <span class="order-status-badge">${item.status || 'Aktif'}</span>
            </div>
            <h4 class="order-dest-title">${item.destination}</h4>
            <div class="order-meta">
              <span>Tanggal: <strong>${item.date}</strong></span>
              <span>Jumlah: <strong>${item.tickets} Tiket</strong></span>
              <span>Total: <strong>${item.total}</strong></span>
            </div>
            <p class="order-buyer">Pemesan: ${item.name} (${item.phone})</p>
          </div>
        `).join('')}</div>`;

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

  document.querySelectorAll('.destination-card').forEach((card, index) => {
    card.addEventListener('click', () => {
      const activeUser = loadJson('destinasi_user', null);
      if (!activeUser) {
        showToast('Silakan masuk atau daftar akun terlebih dahulu sebelum memesan tiket.', 'error');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 900);
        return;
      }

      const cardTitle = normalizeText(card.querySelector('.card-title')?.textContent);
      const baseMatch =
        destinationData.find((item) => normalizeText(item.title) === cardTitle) ||
        destinationData[index] ||
        destinationData[0];

      const overridePrice =
        card.dataset.merchantPrice !== undefined ? Number(card.dataset.merchantPrice) : baseMatch.price;

      openBookingModal({
        ...baseMatch,
        title: card.querySelector('.card-title')?.textContent.trim() || baseMatch.title,
        category: card.dataset.merchantCategory || baseMatch.category,
        location: card.dataset.merchantLocation || baseMatch.location,
        serviceNote: card.dataset.merchantService || '',
        price: overridePrice,
        priceFormatted: overridePrice === 0 ? 'Gratis / Rp 0' : `Rp ${overridePrice.toLocaleString('id-ID')}`
      });
    });
  });

  // =========================================================
  // 5. NAVIGASI & LOGIN
  // =========================================================
  document.querySelectorAll('.nav-pill').forEach((pill) => {
    pill.addEventListener('click', (e) => {
      const href = pill.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        if (href === '#pesanan') openOrdersModal();
        else if (href === '#destinasi') document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth' });
        else if (href === '#beranda') window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  document.querySelector('.hero-button')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth' });
  });

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const identifier = document.getElementById('identifierInput')?.value.trim();
      const password = document.getElementById('passwordInput')?.value.trim() || '';
      if (!identifier || password.length < 4) {
        showToast('Masukkan data login dan kata sandi minimal 4 karakter', 'error');
        return;
      }
      localStorage.setItem('destinasi_user', JSON.stringify({ name: identifier.split('@')[0] }));
      showToast('Login berhasil!');
      setTimeout(() => {
        window.location.href = 'indexx.html';
      }, 900);
    });
  }

  const currentUser = loadJson('destinasi_user', null);
  const navAccountBtn = document.querySelector('.nav-pill-solid');
  if (navAccountBtn && currentUser && (currentUser.name || currentUser.email)) {
    navAccountBtn.textContent = currentUser.name || currentUser.email;
    navAccountBtn.setAttribute('href', 'profil.html');
  }
=======
document.addEventListener('DOMContentLoaded', () => {
  const ACTIVE_MERCHANT_KEY = 'destinasi_active_merchant';
  const MERCHANTS_LIST_KEY = 'destinasi_merchants_list';
  const DEST_KEY = 'destinasi_merchant_destinations';
  const NOTIF_KEY = 'destinasi_merchant_notifications';
  const BOOKINGS_KEY = 'destinasi_bookings';

  const loadJson = (key, fallback) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  };

  const normalizeText = (val) => String(val || '').trim().toLowerCase();
  const formatRupiah = (amount) => {
    const num = Number(amount) || 0;
    return num === 0 ? 'Gratis / Rp 0' : `Rp ${num.toLocaleString('id-ID')}`;
  };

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

  // =========================================================
  // 1. SINKRONISASI LOKASI & HARGA MERCHANT KE HALAMAN UTAMA
  // =========================================================
  const syncMerchantDestinationsToHome = () => {
    const grid = document.querySelector('.destinations-grid');
    if (!grid) return;

    const merchantItems = loadJson(DEST_KEY, []);
    if (!Array.isArray(merchantItems) || merchantItems.length === 0) return;

    const existingCards = Array.from(grid.querySelectorAll('.destination-card'));
    const formatStartPrice = (price) => {
      const num = Number(price) || 0;
      return num === 0 ? 'Gratis / Rp 0' : `Mulai Rp ${num.toLocaleString('id-ID')}`;
    };

    merchantItems.forEach((mItem) => {
      const mName = String(mItem.name || '').trim();
      if (!mName) return;

      const priceNum = Number(mItem.price) || 0;
      const priceLabel = formatStartPrice(priceNum);
      const matchedCard = existingCards.find(
        (card) => normalizeText(card.querySelector('.card-title')?.textContent) === normalizeText(mName)
      );

      if (matchedCard) {
        const priceEl = matchedCard.querySelector('.card-price');
        if (priceEl) priceEl.textContent = priceLabel;
        matchedCard.dataset.merchantPrice = String(priceNum);
        matchedCard.dataset.merchantCategory = mItem.category || 'Destinasi Wisata';
        matchedCard.dataset.merchantLocation = mItem.location || 'Malang Raya';
        matchedCard.dataset.merchantService = mItem.serviceNote || '';
      } else {
        const newCard = document.createElement('article');
        newCard.className = 'destination-card';
        newCard.dataset.merchantPrice = String(priceNum);
        newCard.dataset.merchantCategory = mItem.category || 'Destinasi Wisata';
        newCard.dataset.merchantLocation = mItem.location || 'Malang Raya';
        newCard.dataset.merchantService = mItem.serviceNote || '';
        newCard.innerHTML = `
          <div class="card-image-wrapper">
            <img src="viewbromo.png" alt="${mName}" class="card-image">
          </div>
          <div class="card-info">
            <h4 class="card-title">${mName}</h4>
            <p class="card-price">${priceLabel}</p>
          </div>
        `;
        grid.prepend(newCard);
      }
    });
  };

  syncMerchantDestinationsToHome();

  // =========================================================
  // 2. SEARCH BAR DESTINASI
  // =========================================================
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
      const keyword = normalizeText(navSearchInput.value);
      if (navSearchClear) {
        navSearchClear.style.display = keyword ? 'inline-flex' : 'none';
      }

      let visibleCount = 0;
      searchableCards.forEach((card) => {
        const titleText = normalizeText(card.querySelector('.card-title')?.textContent);
        const priceText = normalizeText(card.querySelector('.card-price')?.textContent);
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
        document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  // =========================================================
  // 3. LOCAL MERCHANT (TERKUNCI KE 1 LOKASI MILIK SENDIRI)
  // =========================================================
  const merchantDashboardMain = document.getElementById('merchantDashboardMain');
  if (merchantDashboardMain) {
    let activeMerchant = loadJson(ACTIVE_MERCHANT_KEY, null);
    let merchantsList = loadJson(MERCHANTS_LIST_KEY, []);
    let allDestinations = loadJson(DEST_KEY, []);
    let allNotifications = loadJson(NOTIF_KEY, []);
    let allBookings = loadJson(BOOKINGS_KEY, []);

    const displayNameEl = document.getElementById('merchantDisplayName');
    const displayMetaEl = document.getElementById('merchantDisplayMeta');
    const statDestEl = document.getElementById('statDestCount');
    const statOrderEl = document.getElementById('statOrderCount');
    const statVerifiedEl = document.getElementById('statVerifiedCount');
    const notifBadgeEl = document.getElementById('notifCountBadge');
    const notifBannerEl = document.getElementById('paymentNotifBanner');
    const latestNotifTextEl = document.getElementById('latestNotifText');
    const btnDismissNotif = document.getElementById('btnDismissNotif');
    const lockedNoticeEl = document.getElementById('merchantLockedNotice');
    const btnSwitchMerchant = document.getElementById('btnSwitchMerchant');

    const regModal = document.getElementById('registerMerchantModal');
    const btnOpenReg = document.getElementById('btnOpenRegisterMerchant');
    const btnCenterReg = document.getElementById('btnCenterRegisterMerchant');
    const btnCloseReg = document.getElementById('btnCloseRegisterModal');
    const merchantRegForm = document.getElementById('merchantRegisterForm');

    const destForm = document.getElementById('destinationForm');
    const destNameInput = document.getElementById('destNameInput');
    const destCategoryInput = document.getElementById('destCategoryInput');
    const destPriceInput = document.getElementById('destPriceInput');
    const destLocationInput = document.getElementById('destLocationInput');
    const destServiceNoteInput = document.getElementById('destServiceNoteInput');
    const btnSimulatePay = document.getElementById('btnSimulatePayment');
    const destTableBody = document.getElementById('merchantDestTableBody');

    const qrVerifyForm = document.getElementById('qrVerifyForm');
    const qrCodeInput = document.getElementById('qrCodeInput');
    const qrFeedbackEl = document.getElementById('qrVerifyFeedback');
    const ordersListEl = document.getElementById('merchantOrdersList');
    const notifListEl = document.getElementById('merchantNotifList');

    // Satu merchant hanya punya 1 lokasi utama yang terikat dengan ownerEmail
    const getOwnedLocation = () => {
      if (!activeMerchant) return null;
      const myEmail = normalizeText(activeMerchant.email);
      return allDestinations.find((d) => normalizeText(d.ownerEmail) === myEmail) || null;
    };

    const isOwnedByMe = (destName) => {
      const owned = getOwnedLocation();
      if (!owned) return false;
      return normalizeText(destName) === normalizeText(owned.name);
    };

    const getMyBookings = () => {
      if (!activeMerchant) return [];
      return allBookings.filter((b) => isOwnedByMe(b.destination));
    };

    const getMyNotifications = () => {
      if (!activeMerchant) return [];
      const myEmail = normalizeText(activeMerchant.email);
      return allNotifications.filter(
        (n) => normalizeText(n.ownerEmail) === myEmail && isOwnedByMe(n.destination)
      );
    };

    // Jika ada pembayaran masuk di destinasi milik merchant ini, buatkan notifikasi khusus ke lokasi dia
    const syncMyPaymentNotifications = () => {
      const owned = getOwnedLocation();
      if (!activeMerchant || !owned) return;
      const myEmail = normalizeText(activeMerchant.email);
      const existingOrderIds = new Set(allNotifications.map((n) => n.orderId).filter(Boolean));
      let changed = false;

      getMyBookings().forEach((b) => {
        if (b.id && !existingOrderIds.has(b.id)) {
          allNotifications.unshift({
            id: 'NTF-' + b.id,
            orderId: b.id,
            ownerEmail: myEmail,
            destination: owned.name,
            message: `Pembayaran sukses masuk ke lokasi "${owned.name}" (${b.tickets || 1} tiket • Kode ${b.id} • ${b.total || ''})`,
            time: b.paidAt || b.time || 'Baru saja',
            read: false
          });
          changed = true;
        }
      });

      if (changed) {
        localStorage.setItem(NOTIF_KEY, JSON.stringify(allNotifications));
      }
    };

    const fillFormWithOwnedLocation = () => {
      const owned = getOwnedLocation();
      if (!owned) return;
      destNameInput.value = owned.name || '';
      destCategoryInput.value = owned.category || 'Destinasi Wisata';
      destPriceInput.value = Number(owned.price) || 0;
      destLocationInput.value = owned.location || '';
      destServiceNoteInput.value = owned.serviceNote || '';
    };

    const renderMerchantAll = () => {
      if (!activeMerchant) {
        displayNameEl.textContent = 'Belum Ada Akun Merchant';
        displayMetaEl.textContent =
          'Daftar atau masuk sebagai Local Merchant untuk mengelola 1 lokasi wisata milik Anda, mengatur harga tiketnya, dan menerima notifikasi pembayaran khusus lokasi tersebut.';
        lockedNoticeEl.style.display = 'block';
        merchantDashboardMain.style.display = 'none';
        btnSwitchMerchant.style.display = 'none';
        notifBannerEl.style.display = 'none';
        statDestEl.textContent = '0';
        statOrderEl.textContent = '0';
        statVerifiedEl.textContent = '0';
        notifBadgeEl.textContent = '0';
        return;
      }

      const owned = getOwnedLocation();
      syncMyPaymentNotifications();

      const myBookings = getMyBookings();
      const myNotifications = getMyNotifications();
      const unreadNotifs = myNotifications.filter((n) => !n.read);

      displayNameEl.textContent = owned ? owned.name : activeMerchant.businessName;
      displayMetaEl.textContent = `Merchant: ${activeMerchant.ownerName} (${activeMerchant.email}) • Hanya mengelola 1 lokasi milik sendiri`;
      lockedNoticeEl.style.display = 'none';
      merchantDashboardMain.style.display = 'grid';
      btnSwitchMerchant.style.display = 'inline-flex';

      statDestEl.textContent = owned ? '1' : '0';
      statOrderEl.textContent = String(myBookings.length);
      statVerifiedEl.textContent = String(myBookings.filter((b) => Boolean(b.qrVerified)).length);
      notifBadgeEl.textContent = String(unreadNotifs.length);

      if (unreadNotifs.length > 0) {
        latestNotifTextEl.textContent = `${unreadNotifs[0].message} (${unreadNotifs[0].time})`;
        notifBannerEl.style.display = 'flex';
      } else {
        notifBannerEl.style.display = 'none';
      }

      destTableBody.innerHTML = !owned
        ? `<tr><td colspan="4" style="text-align:center;color:#557570;padding:20px;">Isi formulir di atas untuk mengikat 1 lokasi wisata milik Anda.</td></tr>`
        : `
          <tr>
            <td>
              <strong>${owned.name}</strong><br>
              <small style="color:#557570;">${owned.location || 'Malang Raya'}</small>
            </td>
            <td>
              <div>${owned.category}</div>
              <small style="color:#557570;">${owned.serviceNote || 'Tiket masuk & layanan lokasi'}</small>
            </td>
            <td><strong>${formatRupiah(owned.price)}</strong></td>
            <td>
              <button type="button" class="m-btn-sm-outline" id="btnFocusEditOwned">Atur Harga / Detail</button>
            </td>
          </tr>
        `;

      document.getElementById('btnFocusEditOwned')?.addEventListener('click', () => {
        fillFormWithOwnedLocation();
        destPriceInput.focus();
      });

      ordersListEl.innerHTML = !myBookings.length
        ? `<div class="m-order-item"><p style="font-size:13px;color:#557570;">Belum ada pesanan yang masuk ke lokasi milik Anda.</p></div>`
        : myBookings
            .map((order) => {
              const isVerified = Boolean(order.qrVerified);
              return `
                <div class="m-order-item">
                  <div class="m-order-top">
                    <span class="m-code">${order.id}</span>
                    <span class="${isVerified ? 'm-badge-ok' : 'm-badge-wait'}">
                      ${isVerified ? 'QR Terverifikasi' : 'Menunggu Verifikasi QR'}
                    </span>
                  </div>
                  <div style="font-weight:700;font-size:14.5px;margin-bottom:4px;">${order.destination} (${order.tickets || 1} tiket)</div>
                  <div style="font-size:12.5px;color:#557570;margin-bottom:8px;">
                    Pemesan: ${order.name || '-'} • Tanggal: ${order.date || '-'} • Total: <strong>${order.total || '-'}</strong>
                  </div>
                  ${
                    !isVerified
                      ? `<button type="button" class="m-btn-sm" data-verify-code="${order.id}">Verifikasi QR Tiket</button>`
                      : `<span style="font-size:12px;color:#0c514a;font-weight:600;">Sudah dicek pukul ${order.verifiedAt || 'baru saja'}</span>`
                  }
                </div>
              `;
            })
            .join('');

      notifListEl.innerHTML = !myNotifications.length
        ? `<div class="m-notif-item"><p style="font-size:13px;color:#557570;">Belum ada notifikasi pembayaran untuk lokasi Anda.</p></div>`
        : myNotifications
            .slice(0, 6)
            .map(
              (n) => `
                <div class="m-notif-item">
                  <div class="m-order-top">
                    <span class="m-code">PEMBAYARAN KE LOKASI ANDA</span>
                    <span style="font-size:11.5px;color:#557570;">${n.time}</span>
                  </div>
                  <p style="font-size:13px;color:#183d38;">${n.message}</p>
                </div>
              `
            )
            .join('');
    };

    const openRegModal = () => {
      if (activeMerchant) {
        document.getElementById('mOwnerName').value = activeMerchant.ownerName || '';
        document.getElementById('mBusinessName').value = activeMerchant.businessName || '';
        document.getElementById('mEmail').value = activeMerchant.email || '';
        document.getElementById('mPhone').value = activeMerchant.phone || '';
      } else {
        merchantRegForm.reset();
      }
      regModal.classList.add('active');
      regModal.setAttribute('aria-hidden', 'false');
    };

    const closeRegModal = () => {
      regModal.classList.remove('active');
      regModal.setAttribute('aria-hidden', 'true');
    };

    btnOpenReg?.addEventListener('click', openRegModal);
    btnCenterReg?.addEventListener('click', openRegModal);
    btnCloseReg?.addEventListener('click', closeRegModal);
    regModal?.addEventListener('click', (e) => {
      if (e.target === regModal) closeRegModal();
    });

    btnSwitchMerchant?.addEventListener('click', () => {
      localStorage.removeItem(ACTIVE_MERCHANT_KEY);
      activeMerchant = null;
      renderMerchantAll();
    });

    merchantRegForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ownerName = document.getElementById('mOwnerName').value.trim();
      const businessName = document.getElementById('mBusinessName').value.trim();
      const email = document.getElementById('mEmail').value.trim().toLowerCase();
      const phone = document.getElementById('mPhone').value.trim();

      const accountData = { ownerName, businessName, email, phone };
      const idx = merchantsList.findIndex((m) => normalizeText(m.email) === email);
      if (idx >= 0) merchantsList[idx] = accountData;
      else merchantsList.push(accountData);

      activeMerchant = accountData;
      localStorage.setItem(MERCHANTS_LIST_KEY, JSON.stringify(merchantsList));
      localStorage.setItem(ACTIVE_MERCHANT_KEY, JSON.stringify(activeMerchant));

      // Jika belum punya lokasi terikat, ikatkan 1 lokasi utama sesuai nama usaha/lokasi merchant
      const existingOwned = allDestinations.find((d) => normalizeText(d.ownerEmail) === email);
      if (!existingOwned) {
        allDestinations.unshift({
          id: 'm-loc-' + email,
          ownerEmail: email,
          merchantName: businessName,
          name: businessName,
          category: 'Destinasi Wisata',
          price: 20000,
          location: 'Malang Raya',
          serviceNote: 'Tiket masuk & layanan wisata'
        });
        localStorage.setItem(DEST_KEY, JSON.stringify(allDestinations));
      }

      closeRegModal();
      fillFormWithOwnedLocation();
      renderMerchantAll();
    });

    // Simpan perubahan hanya untuk 1 lokasi milik merchant ini saja
    destForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeMerchant) return;
      const myEmail = normalizeText(activeMerchant.email);
      const name = destNameInput.value.trim();
      const category = destCategoryInput.value;
      const price = Math.max(0, Number(destPriceInput.value) || 0);
      const location = destLocationInput.value.trim();
      const serviceNote = destServiceNoteInput.value.trim();
      if (!name || !location) return;

      const ownedIdx = allDestinations.findIndex((d) => normalizeText(d.ownerEmail) === myEmail);
      const updatedRecord = {
        id: ownedIdx >= 0 ? allDestinations[ownedIdx].id : 'm-loc-' + myEmail,
        ownerEmail: myEmail,
        merchantName: activeMerchant.businessName,
        name,
        category,
        price,
        location,
        serviceNote,
        updatedAt: Date.now()
      };

      if (ownedIdx >= 0) {
        allDestinations[ownedIdx] = updatedRecord;
      } else {
        allDestinations.unshift(updatedRecord);
      }

      localStorage.setItem(DEST_KEY, JSON.stringify(allDestinations));
      renderMerchantAll();
      showToast('Lokasi & harga tiket milik Anda berhasil diperbarui.');
    });

    // Simulasi pembayaran masuk: SELALU menuju ke 1 lokasi milik merchant ini saja
    btnSimulatePay?.addEventListener('click', () => {
      const owned = getOwnedLocation();
      if (!activeMerchant || !owned) {
        showToast('Simpan lokasi milik Anda terlebih dahulu.', 'error');
        return;
      }

      const priceNum = Number(owned.price) || 0;
      const newCode = 'DST-' + Math.floor(100000 + Math.random() * 900000);
      const totalText = priceNum === 0 ? 'Gratis (Rp 0)' : `Rp ${priceNum.toLocaleString('id-ID')}`;

      allBookings.unshift({
        id: newCode,
        destination: owned.name,
        date: new Date().toISOString().split('T')[0],
        name: 'Pengunjung Wisata',
        tickets: 1,
        total: totalText,
        status: 'Lunas • Siap Scan QR',
        qrVerified: false
      });
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(allBookings));
      renderMerchantAll();
    });

    btnDismissNotif?.addEventListener('click', () => {
      if (!activeMerchant) return;
      const myEmail = normalizeText(activeMerchant.email);
      allNotifications = allNotifications.map((n) =>
        normalizeText(n.ownerEmail) === myEmail && isOwnedByMe(n.destination)
          ? { ...n, read: true }
          : n
      );
      localStorage.setItem(NOTIF_KEY, JSON.stringify(allNotifications));
      renderMerchantAll();
    });

    const verifyMyOrderByCode = (rawCode) => {
      const cleanCode = rawCode.trim().toUpperCase();
      if (!cleanCode) return null;

      const idx = allBookings.findIndex((b) => String(b.id || '').toUpperCase() === cleanCode);
      if (idx === -1) return { error: `Kode QR "${cleanCode}" tidak ditemukan.` };
      if (!isOwnedByMe(allBookings[idx].destination)) {
        return { error: `Kode QR "${cleanCode}" bukan untuk lokasi milik Anda.` };
      }

      allBookings[idx] = {
        ...allBookings[idx],
        qrVerified: true,
        verifiedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        status: 'Terverifikasi (QR Check-in)'
      };
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(allBookings));
      return { order: allBookings[idx] };
    };

    qrVerifyForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = verifyMyOrderByCode(qrCodeInput.value);
      if (!res) return;
      if (res.error) {
        qrFeedbackEl.style.color = '#be123c';
        qrFeedbackEl.textContent = res.error;
      } else {
        qrFeedbackEl.style.color = '#0c514a';
        qrFeedbackEl.textContent = `QR ${res.order.id} (${res.order.destination}) berhasil diverifikasi!`;
        qrCodeInput.value = '';
        renderMerchantAll();
      }
    });

    ordersListEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-verify-code]');
      if (!btn) return;
      const res = verifyMyOrderByCode(btn.dataset.verifyCode);
      if (res && res.order) {
        qrFeedbackEl.style.color = '#0c514a';
        qrFeedbackEl.textContent = `QR ${res.order.id} (${res.order.destination}) berhasil diverifikasi!`;
        renderMerchantAll();
      }
    });

    fillFormWithOwnedLocation();
    renderMerchantAll();
  }

  // =========================================================
  // 4. MODAL BOOKING DESTINASI DI HALAMAN UTAMA
  // =========================================================
  const destinationData = [
    { id: 'bromo', title: 'Gunung Bromo', category: 'Wisata Gunung & Sunrise', hours: '02.00 - 17.00 WIB', price: 35000, priceFormatted: 'Rp 35.000', image: 'viewbromo.png', location: 'Taman Nasional Bromo Tengger Semeru, Malang', facilities: 'Area Parkir, Jeep Wisata, Toilet, Warung Makan, Spot Sunrise', rating: '★★★★★ (4.9)', tips: 'Gunakan jaket tebal dan masker karena suhu pagi hari berkisar 5-10°C.', desc: 'Nikmati keindahan kawah vulkanik Gunung Bromo, lautan pasir berbisik, dan pemandangan matahari terbit yang spektakuler.' },
    { id: 'air-terjun', title: 'Air Terjun', category: 'Wisata Alam & Air Terjun', hours: '07.00 - 16.00 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'terjuun.jpeg', location: 'Pronojiwo & Ampelgading, Kab. Malang', facilities: 'Area Parkir, Gazebo, Toilet, Pemandu Lokal, Spot Foto', rating: '★★★★★ (4.8)', tips: 'Pakai sandal gunung atau sepatu anti-slip karena jalur menuju air terjun cukup licin.', desc: 'Panorama tirai air terjun megah yang dikelilingi tebing hijau alami dan udara sejuk pegunungan.' },
    { id: 'wisata-budaya', title: 'Wisata budaya', category: 'Seni & Tradisi Lokal', hours: '08.00 - 16.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'budaya.jpeg', location: 'Pakisaji & Kota Malang, Jawa Timur', facilities: 'Galeri Topeng Malangan, Pendopo Seni, Toilet, Pusat Oleh-Oleh', rating: '★★★★☆ (4.7)', tips: 'Cocok dikunjungi bersama rombongan sekolah atau keluarga.', desc: 'Eksplorasi kekayaan seni tradisional topeng Malangan, kerajinan lokal, serta warisan budaya khas Malang Raya.' },
    { id: 'pantai-selatan', title: 'Pantai Malang Selatan', category: 'Wisata Bahari & Pantai', hours: '06.00 - 18.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'pantai.jpeg', location: 'Bantur & Sumbermanjing Wetan, Kab. Malang', facilities: 'Area Parkir, Musholla, Toilet, Area Camping, Warung Kuliner Laut', rating: '★★★★★ (4.8)', tips: 'Patuhi batas aman berenang dan perhatikan kondisi ombak pantai selatan.', desc: 'Hamparan pasir putih bersih dengan ombak biru jernih dan gugusan pulau karang eksotis di pesisir selatan Malang.' },
    { id: 'petik-apel', title: 'Wisata petik apel', category: 'Agrowisata Edukasi', hours: '08.00 - 16.00 WIB', price: 25000, priceFormatted: 'Rp 25.000', image: 'apell.jpeg', location: 'Bumiaji, Kota Batu, Malang Raya', facilities: 'Kebun Apel, Edukasi Panen, Keranjang Petik, Area Parkir, Kafe', rating: '★★★★☆ (4.6)', tips: 'Datang pada pagi hari agar buah apel lebih segar dan udara sejuk.', desc: 'Rasakan pengalaman memetik dan mencicipi buah apel segar langsung dari pohonnya di Kota Batu.' },
    { id: 'taman-rekreasi', title: 'Taman rekreasi', category: 'Wahana & Hiburan Keluarga', hours: '08.30 - 16.30 WIB', price: 50000, priceFormatted: 'Rp 50.000', image: 'organ.jpeg', location: 'Kota Batu, Malang Raya', facilities: 'Wahana Permainan, Food Court, Musholla, Toilet, Area Parkir Luas', rating: '★★★★★ (4.8)', tips: 'Siapkan waktu seharian penuh agar bisa mencoba berbagai wahana.', desc: 'Destinasi liburan keluarga lengkap dengan wahana seru dan spot foto tematik.' },
    { id: 'candi-sejarah', title: 'Candi & sejarah', category: 'Situs Sejarah & Cagar Budaya', hours: '08.00 - 16.00 WIB', price: 10000, priceFormatted: 'Rp 10.000', image: 'candi singasari.png', location: 'Singosari & Karangbesuki, Malang', facilities: 'Area Candi, Pusat Informasi Sejarah, Taman, Area Parkir', rating: '★★★★☆ (4.6)', tips: 'Gunakan topi atau payung karena area terbuka cukup terik saat siang.', desc: 'Telusuri jejak kejayaan Kerajaan Singhasari dan Kanjuruhan melalui situs bersejarah.' },
    { id: 'kampung-tematik', title: 'Kampung tematik', category: 'Wisata Kota & Heritage', hours: '07.00 - 17.00 WIB', price: 15000, priceFormatted: 'Rp 15.000', image: 'kampung.jpeg', location: 'Jodipan & Kayutangan Heritage, Kota Malang', facilities: 'Jembatan Kaca, Spot Mural, Kafe Heritage, Pemandu Wisata', rating: '★★★★☆ (4.7)', tips: 'Siapkan kamera atau ponsel dengan baterai penuh.', desc: 'Susuri lorong penuh warna dan kawasan heritage klasik di jantung Kota Malang.' },
    { id: 'hutan-pinus', title: 'Hutan pinus', category: 'Wisata Alam & Hutan', hours: '07.00 - 17.00 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'pinus.jpeg', location: 'Dau & Pujon, Kab. Malang', facilities: 'Area Camping, Hammock, Jalur Trekking, Toilet, Kafe Hutan', rating: '★★★★★ (4.8)', tips: 'Bawa obat anti-nyamuk dan alas duduk jika ingin bersantai lebih lama.', desc: 'Tempat bersantai di bawah rimbunnya pepohonan pinus yang asri dan sejuk.' },
    { id: 'air-panas', title: 'Pemandian air panas', category: 'Relaksasi & Pemandian', hours: '07.30 - 16.30 WIB', price: 25000, priceFormatted: 'Rp 25.000', image: 'airr.jpeg', location: 'Cangar, Bumiaji, Malang Raya', facilities: 'Kolam Air Panas Alami, Kamar Bilas, Loker, Taman, Area Parkir', rating: '★★★★☆ (4.7)', tips: 'Siapkan baju ganti dan handuk pribadi.', desc: 'Relaksasi tubuh di kolam sumber air panas alami pegunungan.' },
    { id: 'agrowisata-kebun', title: 'Agrowisata & kebun', category: 'Perkebunan & Panorama Alam', hours: '07.00 - 16.30 WIB', price: 20000, priceFormatted: 'Rp 20.000', image: 'kebunteh.jpg', location: 'Kebun Teh Wonosari, Lawang, Kab. Malang', facilities: 'Hamparan Kebun Teh, Kereta Wisata, Kafe, Penginapan, Parkir', rating: '★★★★★ (4.8)', tips: 'Paling pas dikunjungi pagi hari sebelum kabut turun.', desc: 'Pemandangan hamparan hijau perkebunan teh di lereng Gunung Arjuno.' },
    { id: 'wisata-gratis', title: 'Wisata gratis', category: 'Ruang Terbuka Publik (Gratis)', hours: 'Buka 24 Jam', price: 0, priceFormatted: 'Gratis / Rp 0', image: 'piataa.jpeg', location: 'Alun-Alun Malang, Tugu & Hutan Kota Malabar', facilities: 'Taman Kota, Area Duduk, Jalur Pejalan Kaki, Kuliner Sekitar', rating: '★★★★☆ (4.6)', tips: 'Sore hingga malam hari adalah waktu paling asyik.', desc: 'Nikmati suasana ikonik Malang tanpa tiket masuk di ruang terbuka hijau.' }
  ];

  const openBookingModal = (data) => {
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

    const extraServiceHtml = data.serviceNote
      ? `<div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Jasa / Layanan Merchant</strong><span>${data.serviceNote}</span></div>`
      : '';

    modal.innerHTML = `
      <div class="modal-card" style="max-width:780px;width:92%;max-height:82vh;display:grid;grid-template-columns:1fr 1.25fr;overflow:hidden;border-radius:22px;">
        <button class="modal-close" aria-label="Tutup">&times;</button>
        <div class="modal-image-wrap" style="height:100%;min-height:300px;">
          <img src="${encodeURI(data.image)}" alt="${data.title}" onerror="this.src='viewbromo.png'">
        </div>
        <div class="modal-body" style="max-height:82vh;overflow-y:auto;padding:24px 26px;">
          <span style="display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#0c7569;background:#eaf5f2;padding:4px 10px;border-radius:999px;margin-bottom:8px;">${data.category}</span>
          <h3 class="modal-title">${data.title}</h3>
          <p class="modal-desc">${data.desc}</p>
          <div style="display:flex;flex-direction:column;gap:8px;background:#f7faf8;border:1px solid #e2eae7;border-radius:14px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#355853;">
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Jam Operasional</strong><span>${data.hours}</span></div>
            <div><strong style="font-size:11px;text-transform:uppercase;color:#0c7569;display:block;">Lokasi</strong><span>${data.location}</span></div>
            ${extraServiceHtml}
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
  };

  function openOrdersModal() {
    let modal = document.getElementById('ordersModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ordersModal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }
    const bookings = loadJson(BOOKINGS_KEY, []);
    const contentHtml = !bookings.length
      ? `<div class="empty-orders"><h4>Belum Ada Pesanan</h4><p>Anda belum memesan tiket wisata.</p></div>`
      : `<div class="orders-list">${bookings.map((item) => `
          <div class="order-card-item">
            <div class="order-card-header">
              <span class="order-code">${item.id}</span>
              <span class="order-status-badge">${item.status || 'Aktif'}</span>
            </div>
            <h4 class="order-dest-title">${item.destination}</h4>
            <div class="order-meta">
              <span>Tanggal: <strong>${item.date}</strong></span>
              <span>Jumlah: <strong>${item.tickets} Tiket</strong></span>
              <span>Total: <strong>${item.total}</strong></span>
            </div>
            <p class="order-buyer">Pemesan: ${item.name} (${item.phone})</p>
          </div>
        `).join('')}</div>`;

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

  document.querySelectorAll('.destination-card').forEach((card, index) => {
    card.addEventListener('click', () => {
      const activeUser = loadJson('destinasi_user', null);
      if (!activeUser) {
        showToast('Silakan masuk atau daftar akun terlebih dahulu sebelum memesan tiket.', 'error');
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 900);
        return;
      }

      const cardTitle = normalizeText(card.querySelector('.card-title')?.textContent);
      const baseMatch =
        destinationData.find((item) => normalizeText(item.title) === cardTitle) ||
        destinationData[index] ||
        destinationData[0];

      const overridePrice =
        card.dataset.merchantPrice !== undefined ? Number(card.dataset.merchantPrice) : baseMatch.price;

      openBookingModal({
        ...baseMatch,
        title: card.querySelector('.card-title')?.textContent.trim() || baseMatch.title,
        category: card.dataset.merchantCategory || baseMatch.category,
        location: card.dataset.merchantLocation || baseMatch.location,
        serviceNote: card.dataset.merchantService || '',
        price: overridePrice,
        priceFormatted: overridePrice === 0 ? 'Gratis / Rp 0' : `Rp ${overridePrice.toLocaleString('id-ID')}`
      });
    });
  });

  // =========================================================
  // 5. NAVIGASI & LOGIN
  // =========================================================
  document.querySelectorAll('.nav-pill').forEach((pill) => {
    pill.addEventListener('click', (e) => {
      const href = pill.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        if (href === '#pesanan') openOrdersModal();
        else if (href === '#destinasi') document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth' });
        else if (href === '#beranda') window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });

  document.querySelector('.hero-button')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('destinasi')?.scrollIntoView({ behavior: 'smooth' });
  });

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const identifier = document.getElementById('identifierInput')?.value.trim();
      const password = document.getElementById('passwordInput')?.value.trim() || '';
      if (!identifier || password.length < 4) {
        showToast('Masukkan data login dan kata sandi minimal 4 karakter', 'error');
        return;
      }
      localStorage.setItem('destinasi_user', JSON.stringify({ name: identifier.split('@')[0] }));
      showToast('Login berhasil!');
      setTimeout(() => {
        window.location.href = 'indexx.html';
      }, 900);
    });
  }

  const currentUser = loadJson('destinasi_user', null);
  const navAccountBtn = document.querySelector('.nav-pill-solid');
  if (navAccountBtn && currentUser && (currentUser.name || currentUser.email)) {
    navAccountBtn.textContent = currentUser.name || currentUser.email;
    navAccountBtn.setAttribute('href', 'profil.html');
  }
>>>>>>> 6fddd859a51a24c4b56a3287b96bf78b56b83800
});