document.addEventListener('DOMContentLoaded', async () => {
  const root = document.documentElement;
  const body = document.body;
  const themeToggle = document.getElementById('theme-toggle');

  const recordsTableBody = document.getElementById('records-table-body');
  const addRecordButton = document.getElementById('add-record-btn');
  const saveRecordButton = document.getElementById('save-record-btn');
  const recordType = document.getElementById('record-type');
  const recordHost = document.getElementById('record-host');
  const recordValue = document.getElementById('record-value');
  const recordTtl = document.getElementById('record-ttl');

  const domainForm = document.getElementById('domain-form');
  const domainsList = document.getElementById('domains-list');
  const domainName = document.getElementById('domain-name');
  const domainIp = document.getElementById('domain-ip');
  const domainPort = document.getElementById('domain-port');
  const domainNs = document.getElementById('domain-ns');
  const cancelDomainFormButton = document.getElementById('cancel-domain-form');
  const addDomainButton = document.getElementById('add-domain-btn');
  const openDomainFormButton = document.getElementById('open-domain-form');
  const exportJsonButton = document.getElementById('export-json-btn');

  const statDomains = document.getElementById('stats-domains');
  const statRecords = document.getElementById('stats-records');

  const initialRecords = [
    { type: 'A', host: '@', value: '103.25.45.100', ttl: '3600' },
    { type: 'CNAME', host: 'www', value: 'example.com', ttl: 'Auto' }
  ];

  const initialDomains = [
    { name: 'example.com', ip: '103.25.45.100', port: '25565', ns: 'ns1.example.com', status: 'Active' },
    { name: 'shop.example.com', ip: '103.25.45.101', port: '443', ns: 'ns2.example.com', status: 'Pending' }
  ];

  const initialMarketplace = [
    {
      slug: 'cloudhost-cc',
      name: 'cloudhost.cc',
      description: 'โดเมนที่เหมาะกับเว็บให้บริการและ SaaS ที่ต้องการเริ่มต้นเร็ว',
      status: 'พร้อมให้บริการ',
      pricing: { 1: 120, 2: 200, 10: 1200 }
    },
    {
      slug: 'fastpanel-cc',
      name: 'fastpanel.cc',
      description: 'ตัวเลือกที่คุ้มค่า สำหรับแผนโฮสต์และระบบจัดการเซิร์ฟเวอร์',
      status: 'พร้อมให้บริการ',
      pricing: { 1: 120, 2: 200, 10: 1200 }
    },
    {
      slug: 'smartdns-cc',
      name: 'smartdns.cc',
      description: 'เหมาะกับบริการ DNS, CDN และโซลูชันสำหรับธุรกิจ SME',
      status: 'พร้อมให้บริการ',
      pricing: { 1: 120, 2: 200, 10: 1200 }
    }
  ];

  let records = initialRecords;
  let domains = initialDomains;
  let purchaseOrders = [];
  let marketplaceDomains = initialMarketplace;

  function applyTheme() {
    const isLight = body.classList.contains('light');
    root.classList.toggle('dark', !isLight);
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
  }

  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    body.classList.add('light');
  } else {
    body.classList.remove('light');
  }
  applyTheme();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      body.classList.toggle('light');
      applyTheme();
    });
  }

  document.querySelectorAll('.nav-link').forEach((link) => {
    const href = link.getAttribute('href') || '';
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const linkPath = new URL(href, window.location.href).pathname.split('/').pop() || 'index.html';
    const currentHash = window.location.hash;
    const isActive = linkPath === currentPath && (!link.hash || link.hash === currentHash);

    if (isActive) {
      link.classList.add('bg-cyan-600/90', 'text-white');
    } else {
      link.classList.remove('bg-cyan-600/90', 'text-white');
    }
  });

  function saveDashboardData() {
    const payload = { domains, records, purchaseOrders };
    localStorage.setItem('dashboardData', JSON.stringify(payload));
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  exportJsonButton?.addEventListener('click', () => {
    downloadJson('dashboard-data.json', { domains, records, purchaseOrders });
  });

  try {
    const response = await fetch('./data/dashboard-data.json');
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.domains) && data.domains.length) {
        domains = data.domains;
      }
      if (Array.isArray(data.records) && data.records.length) {
        records = data.records;
      }
      if (Array.isArray(data.purchaseOrders)) {
        purchaseOrders = data.purchaseOrders;
      }
      saveDashboardData();
    }
  } catch (error) {
    console.info('Using local fallback data', error);
  }

  try {
    const marketResponse = await fetch('./data/domain-market.json');
    if (marketResponse.ok) {
      const marketData = await marketResponse.json();
      if (Array.isArray(marketData) && marketData.length) {
        marketplaceDomains = marketData;
      }
    }
  } catch (error) {
    console.info('Using fallback marketplace data', error);
  }

  if (recordsTableBody && saveRecordButton) {
    let editingIndex = null;

    function renderRecords() {
      if (statRecords) {
        statRecords.textContent = records.length;
      }

      if (!records.length) {
        recordsTableBody.innerHTML = `
          <tr>
            <td colspan="5" class="p-6 text-center text-slate-400">ยังไม่มี DNS Record</td>
          </tr>
        `;
        return;
      }

      recordsTableBody.innerHTML = records
        .map((record, index) => `
          <tr class="border-t border-slate-800 hover:bg-slate-800/70">
            <td class="p-4 font-semibold text-cyan-400">${record.type}</td>
            <td class="p-4">${record.host}</td>
            <td class="p-4">${record.value}</td>
            <td class="p-4">${record.ttl}</td>
            <td class="p-4">
              <button class="mr-3 text-amber-400 transition hover:text-amber-300" data-edit="${index}">
                <i class="fa-solid fa-pen mr-1"></i>แก้ไข
              </button>
              <button class="text-rose-400 transition hover:text-rose-300" data-delete="${index}">
                <i class="fa-solid fa-trash mr-1"></i>ลบ
              </button>
            </td>
          </tr>
        `)
        .join('');
    }

    function resetRecordForm() {
      editingIndex = null;
      if (recordType) recordType.value = 'A';
      if (recordHost) recordHost.value = '@';
      if (recordValue) recordValue.value = '103.25.45.100';
      if (recordTtl) recordTtl.value = '3600';
      saveRecordButton.textContent = 'บันทึกเรกคอร์ด';
    }

    addRecordButton?.addEventListener('click', () => {
      document.getElementById('records')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      recordHost?.focus();
    });

    saveRecordButton.addEventListener('click', () => {
      const payload = {
        type: recordType?.value || 'A',
        host: recordHost?.value.trim() || '@',
        value: recordValue?.value.trim() || '',
        ttl: recordTtl?.value.trim() || '3600'
      };

      if (!payload.value) {
        alert('กรุณากรอกค่า Value');
        return;
      }

      if (editingIndex !== null) {
        records[editingIndex] = payload;
      } else {
        records.unshift(payload);
      }

      saveDashboardData();
      downloadJson('dashboard-data.json', { domains, records, purchaseOrders });
      renderRecords();
      resetRecordForm();
    });

    recordsTableBody.addEventListener('click', (event) => {
      const editButton = event.target.closest('[data-edit]');
      const deleteButton = event.target.closest('[data-delete]');

      if (editButton) {
        const index = Number(editButton.getAttribute('data-edit'));
        const record = records[index];
        editingIndex = index;
        if (recordType) recordType.value = record.type;
        if (recordHost) recordHost.value = record.host;
        if (recordValue) recordValue.value = record.value;
        if (recordTtl) recordTtl.value = record.ttl;
        saveRecordButton.textContent = 'อัปเดตเรกคอร์ด';
        document.getElementById('records')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        recordHost?.focus();
      }

      if (deleteButton) {
        const index = Number(deleteButton.getAttribute('data-delete'));
        records.splice(index, 1);
        saveDashboardData();
        downloadJson('dashboard-data.json', { domains, records, purchaseOrders });
        renderRecords();
      }
    });

    renderRecords();
    resetRecordForm();
  }

  if (domainForm && domainsList) {
    function renderDomains() {
      if (statDomains) {
        statDomains.textContent = domains.length;
      }

      if (!domains.length) {
        domainsList.innerHTML = '<div class="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">ยังไม่มีโดเมนในระบบ</div>';
        return;
      }

      domainsList.innerHTML = domains
        .map((domain, index) => `
          <div class="rounded-xl border border-slate-800 bg-slate-800/70 p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-semibold text-white">${domain.name}</p>
                <p class="mt-1 text-sm text-slate-400">IP: ${domain.ip} · Port: ${domain.port}</p>
                <p class="mt-1 text-sm text-slate-400">Nameserver: ${domain.ns}</p>
              </div>
              <span class="rounded-full px-3 py-1 text-xs font-semibold ${domain.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">${domain.status}</span>
            </div>
            <div class="mt-3 flex gap-2">
              <button class="rounded-lg bg-cyan-600/80 px-3 py-1.5 text-sm text-white transition hover:bg-cyan-500" data-domain-action="view" data-index="${index}">ดูรายละเอียด</button>
              <button class="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white" data-domain-action="remove" data-index="${index}">ลบ</button>
            </div>
          </div>
        `)
        .join('');
    }

    function resetDomainForm() {
      domainForm.reset();
      if (domainIp) domainIp.value = '103.25.45.100';
      if (domainPort) domainPort.value = '25565';
      if (domainNs) domainNs.value = 'ns1.example.com';
    }

    domainForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const payload = {
        name: domainName?.value.trim() || '',
        ip: domainIp?.value.trim() || '',
        port: domainPort?.value.trim() || '25565',
        ns: domainNs?.value.trim() || 'ns1.example.com',
        status: 'Active'
      };

      if (!payload.name) {
        alert('กรุณากรอกชื่อโดเมน');
        return;
      }

      domains.unshift(payload);
      saveDashboardData();
      downloadJson('dashboard-data.json', { domains, records, purchaseOrders });
      renderDomains();
      resetDomainForm();
    });

    domainsList.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-domain-action="remove"]');
      const viewButton = event.target.closest('[data-domain-action="view"]');

      if (removeButton) {
        const index = Number(removeButton.getAttribute('data-index'));
        domains.splice(index, 1);
        saveDashboardData();
        downloadJson('dashboard-data.json', { domains, records, purchaseOrders });
        renderDomains();
      }

      if (viewButton) {
        const index = Number(viewButton.getAttribute('data-index'));
        const domain = domains[index];
        if (domainName) domainName.value = domain.name;
        if (domainIp) domainIp.value = domain.ip;
        if (domainPort) domainPort.value = domain.port;
        if (domainNs) domainNs.value = domain.ns;
        document.getElementById('domains')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        domainName?.focus();
      }
    });

    cancelDomainFormButton?.addEventListener('click', resetDomainForm);
    addDomainButton?.addEventListener('click', () => {
      document.getElementById('domains')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      domainName?.focus();
    });
    openDomainFormButton?.addEventListener('click', () => {
      document.getElementById('domains')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      domainName?.focus();
    });

    renderDomains();
    resetDomainForm();
  }

  const marketplaceContainer = document.getElementById('marketplace-domains');
  if (marketplaceContainer) {
    const purchaseDomainSelect = document.getElementById('purchase-domain');
    const purchaseDurationSelect = document.getElementById('purchase-duration');
    const customDomainInput = document.getElementById('custom-domain-name');
    const customerNameInput = document.getElementById('customer-name');
    const customerEmailInput = document.getElementById('customer-email');
    const purchaseForm = document.getElementById('buy-domain-form');
    const checkoutSummary = document.getElementById('checkout-summary');
    const paymentSection = document.getElementById('payment-section');
    const qrCode = document.getElementById('qr-code');
    const purchaseHistory = document.getElementById('purchase-history');
    const downloadOrderButton = document.getElementById('download-order-json');

    const savedPurchaseOrders = JSON.parse(localStorage.getItem('purchaseOrders') || 'null');
    if (Array.isArray(savedPurchaseOrders)) {
      purchaseOrders = savedPurchaseOrders;
    }

    function renderMarketplace() {
      marketplaceContainer.innerHTML = marketplaceDomains
        .map((item) => `
          <div class="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h4 class="text-lg font-semibold text-white">${item.name}</h4>
                <p class="mt-2 text-sm text-slate-400">${item.description}</p>
              </div>
              <span class="price-pill">${item.status}</span>
            </div>
            <div class="mt-4 flex flex-wrap gap-2 text-sm text-slate-300">
              <span class="rounded-full border border-slate-700 px-3 py-1">ปีแรก ${item.pricing[1]} บาท</span>
              <span class="rounded-full border border-slate-700 px-3 py-1">ต่อไป ${item.pricing[2]} บาท</span>
              <span class="rounded-full border border-slate-700 px-3 py-1">10 ปี ${item.pricing[10]} บาท</span>
            </div>
            <button type="button" class="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500" data-select-domain="${item.slug}">เลือกซื้อ</button>
          </div>
        `)
        .join('');
    }

    function renderPurchaseOrders() {
      if (!purchaseHistory) {
        return;
      }

      if (!purchaseOrders.length) {
        purchaseHistory.innerHTML = '<div class="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">ยังไม่มีคำสั่งซื้อ</div>';
        return;
      }

      purchaseHistory.innerHTML = purchaseOrders
        .slice(0, 5)
        .map((order) => `
          <div class="rounded-xl border border-slate-800 bg-slate-800/70 p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="font-semibold text-white">${order.domain}</p>
                <p class="mt-1 text-sm text-slate-400">${order.customer} · ${order.email}</p>
              </div>
              <span class="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-400">${order.status}</span>
            </div>
            <p class="mt-3 text-sm text-slate-400">ระยะเวลา ${order.years} ปี · ยอดชำระ ${order.total} บาท</p>
          </div>
        `)
        .join('');
    }

    function updateSummary() {
      const selectedDomain = marketplaceDomains.find((item) => item.slug === purchaseDomainSelect?.value) || marketplaceDomains[0];
      const requestedDomain = customDomainInput?.value.trim() || 'your-domain';
      const years = Number(purchaseDurationSelect?.value || 1);
      const total = selectedDomain.pricing[years];

      if (checkoutSummary) {
        checkoutSummary.innerHTML = `
          <div class="rounded-xl border border-slate-800 bg-slate-800/70 p-4">
            <p class="text-sm text-slate-400">โดเมนที่ต้องการ</p>
            <p class="mt-1 font-semibold text-white">${requestedDomain}</p>
            <p class="mt-1 text-sm text-slate-400">แพ็กเกจ ${selectedDomain.name} · ระยะเวลา ${years} ปี</p>
            <p class="mt-4 text-2xl font-bold text-cyan-400">${total} บาท</p>
          </div>
        `;
      }
    }

    function createQrSvg() {
      return `
        <img
          src="https://img2.pic.in.th/63760d59-c0a3-402d-ae0d-ba26bfd48e03.md.jpg"
          alt="QR payment code"
          class="max-w-full rounded-2xl"
        />
      `;
    }

    marketplaceDomains.forEach((item) => {
      if (purchaseDomainSelect) {
        const option = document.createElement('option');
        option.value = item.slug;
        option.textContent = item.name;
        purchaseDomainSelect.appendChild(option);
      }
    });

    purchaseDomainSelect?.addEventListener('change', updateSummary);
    purchaseDurationSelect?.addEventListener('change', updateSummary);
    customDomainInput?.addEventListener('input', updateSummary);

    marketplaceContainer.addEventListener('click', (event) => {
      const button = event.target.closest('[data-select-domain]');
      if (!button) {
        return;
      }

      const selectedSlug = button.getAttribute('data-select-domain');
      if (purchaseDomainSelect) {
        purchaseDomainSelect.value = selectedSlug;
      }
      updateSummary();
      purchaseDomainSelect?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    purchaseForm?.addEventListener('submit', (event) => {
      event.preventDefault();

      const selectedDomain = marketplaceDomains.find((item) => item.slug === purchaseDomainSelect?.value) || marketplaceDomains[0];
      const years = Number(purchaseDurationSelect?.value || 1);
      const total = selectedDomain.pricing[years];
      const customerName = customerNameInput?.value.trim() || 'ลูกค้า';
      const customerEmail = customerEmailInput?.value.trim() || 'karatvmusic3152@gmail.com';
      const requestedDomain = customDomainInput?.value.trim() || selectedDomain.name;

      const order = {
        id: `ORD-${Date.now().toString().slice(-6)}`,
        domain: requestedDomain,
        customer: customerName,
        email: customerEmail,
        years,
        total,
        status: 'รอชำระเงิน',
        createdAt: new Date().toLocaleString('th-TH')
      };

      purchaseOrders.unshift(order);
      saveDashboardData();
      localStorage.setItem('purchaseOrders', JSON.stringify(purchaseOrders));

      if (paymentSection) {
        paymentSection.classList.remove('hidden');
      }

      if (qrCode) {
        qrCode.innerHTML = createQrSvg(`${order.id}-${order.domain}-${order.total}`);
      }

      if (checkoutSummary) {
        checkoutSummary.innerHTML = `
          <div class="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            <p class="font-semibold">คำสั่งซื้อสำเร็จ</p>
            <p class="mt-2">${order.domain} · ${order.years} ปี · ${order.total} บาท</p>
          </div>
        `;
      }

      if (downloadOrderButton) {
        downloadOrderButton.classList.remove('hidden');
        downloadOrderButton.onclick = () => downloadJson(`order-${order.id}.json`, order);
      }

      renderPurchaseOrders();
      purchaseHistory?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    renderMarketplace();
    renderPurchaseOrders();
    updateSummary();
  }
});
