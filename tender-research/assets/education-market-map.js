(() => {
  let state = null;

  const TIER_ORDER = { S: 0, A: 1, B: 2 };
  const TIER_LABEL = { S: 'S 级全国枢纽', A: 'A 级省会/计划单列', B: 'B 级其他地级市场' };
  const LEVEL_LABEL = {
    municipality: '直辖市',
    prefecture_city: '地级市',
    autonomous_prefecture: '自治州',
    league: '盟',
    prefecture: '地区',
    other: '其他城市单元'
  };
  const EVIDENCE_LABEL = { official_site: '官方站点', project_sample: '项目样本', public_registry: '监管名单' };

  const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  const formatNumber = (value) => Math.round(value).toLocaleString('zh-CN');
  const formatWan = (value) => {
    if (value >= 10000) return `${(value / 10000).toFixed(2)} 亿元`;
    return `${formatNumber(value)} 万元`;
  };
  const provinceShort = (value) => String(value || '')
    .replace(/(?:壮族|回族|维吾尔)?自治区$/, '')
    .replace(/省$/, '')
    .replace(/市$/, '');

  const loadJson = async (url) => {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${url} HTTP ${response.status}`);
    return response.json();
  };

  const matchesScope = (level, scope) => {
    if (scope === 'core') return level === 'prefecture_city';
    if (scope === 'expanded') return ['prefecture_city', 'autonomous_prefecture', 'league', 'prefecture'].includes(level);
    return true;
  };

  const institutionRecordsFor = (city) => state.institutionByCity.get(city.fullName) || [];

  const visibleCities = () => {
    const query = state.query.trim().toLowerCase();
    const rows = state.cities.filter((city) => {
      if (!matchesScope(city.level, state.scope)) return false;
      if (state.province && city.province !== state.province) return false;
      const institutions = institutionRecordsFor(city);
      if (state.onlyCovered && institutions.length === 0) return false;
      if (query) {
        const haystack = [
          city.name, city.fullName, city.province, provinceShort(city.province),
          ...institutions.flatMap((item) => [item.name, item.brand, item.type])
        ].join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    return rows.sort((a, b) => {
      const tier = (TIER_ORDER[a.marketTier] ?? 9) - (TIER_ORDER[b.marketTier] ?? 9);
      if (tier) return tier;
      return a.province.localeCompare(b.province, 'zh-CN') || a.name.localeCompare(b.name, 'zh-CN');
    });
  };

  const updateMetrics = (rows) => {
    const targetCount = rows.length * state.targetPerCity;
    const firstYear = targetCount * state.unitEconomics.firstYearContractWan;
    const arr = targetCount * state.unitEconomics.renewalArrWan;
    const records = rows.reduce((sum, city) => sum + institutionRecordsFor(city).length, 0);
    state.root.querySelector('#map-visible-cities').textContent = formatNumber(rows.length);
    state.root.querySelector('#map-target-institutions').textContent = formatNumber(targetCount);
    state.root.querySelector('#map-first-year').textContent = formatWan(firstYear);
    state.root.querySelector('#map-arr').textContent = formatWan(arr);
    state.root.querySelector('#map-verified-records').textContent = formatNumber(records);
    state.root.querySelector('#map-table-count').textContent = `当前显示 ${formatNumber(rows.length)} 个城市。`;
  };

  const renderMarkers = (rows) => {
    if (!state.map || !state.markerLayer) return;
    state.markerLayer.clearLayers();
    const tierColor = { S: '#ea4314', A: '#c98b1e', B: '#7a706a' };
    rows.forEach((city) => {
      const institutions = institutionRecordsFor(city);
      const officialCount = institutions.filter((item) => item.evidence_level === 'official_site').length;
      const baseRadius = city.marketTier === 'S' ? 8 : city.marketTier === 'A' ? 6.8 : 5.6;
      const radius = baseRadius + (institutions.length > 0 ? 1 : 0);
      const marker = window.L.circleMarker([city.lat, city.lng], {
        radius,
        weight: officialCount > 0 ? 2 : 1,
        color: officialCount > 0 ? '#1f6f55' : 'rgba(255,255,255,.92)',
        fillColor: tierColor[city.marketTier] || '#7a706a',
        fillOpacity: 0.9,
        opacity: 1
      });
      marker.bindTooltip(
        `<strong>${escapeHtml(city.fullName)}</strong><br>${escapeHtml(TIER_LABEL[city.marketTier] || '')} · ${formatWan(state.targetPerCity * state.unitEconomics.renewalArrWan)} ARR<br>${institutions.length} 条机构记录`,
        { direction: 'top', opacity: 0.96, className: 'market-city-tooltip' }
      );
      marker.on('click', () => selectCity(city, true));
      marker.addTo(state.markerLayer);
    });
  };

  const renderTable = (rows) => {
    const body = state.root.querySelector('#map-table-body');
    if (!body) return;
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="8">当前筛选没有匹配城市。清除搜索或省份筛选后重试。</td></tr>';
      return;
    }
    body.innerHTML = rows.map((city) => {
      const institutions = institutionRecordsFor(city);
      const count = institutions.length;
      const countClass = count ? 'map-record-count' : 'map-record-count zero';
      const firstYear = state.targetPerCity * state.unitEconomics.firstYearContractWan;
      const arr = state.targetPerCity * state.unitEconomics.renewalArrWan;
      return `<tr data-city-id="${escapeHtml(city.id)}">
        <td><span class="map-city-name">${escapeHtml(city.name)}</span><br><span class="map-city-type">${escapeHtml(city.fullName)}</span></td>
        <td>${escapeHtml(provinceShort(city.province))}</td>
        <td>${escapeHtml(city.marketTier)} · ${escapeHtml(LEVEL_LABEL[city.level] || city.level)}</td>
        <td>${formatNumber(state.targetPerCity)} 家</td>
        <td>${formatWan(firstYear)}</td>
        <td>${formatWan(arr)}</td>
        <td><span class="${countClass}">${formatNumber(count)}</span></td>
        <td><button type="button" class="map-row-link" data-city-id="${escapeHtml(city.id)}">定位</button></td>
      </tr>`;
    }).join('');
  };

  const clearDetail = () => {
    const detail = state.root.querySelector('#map-detail');
    if (!detail) return;
    detail.innerHTML = '<div class="map-detail-empty"><span>SELECT A CITY</span><h3>点击地图上的城市点位</h3><p>城市面板会展开该市场的目标机构模型、收入空间和公开核验机构。未收录机构名称的城市会显示核验入口，不会用推测名称填充。</p></div>';
  };

  const renderDetail = (city) => {
    const detail = state.root.querySelector('#map-detail');
    if (!detail) return;
    const institutions = institutionRecordsFor(city);
    const firstYear = state.targetPerCity * state.unitEconomics.firstYearContractWan;
    const arr = state.targetPerCity * state.unitEconomics.renewalArrWan;
    const records = institutions.length
      ? institutions.map((item) => `<div class="detail-institution"><a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener"><span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.type)} · ${escapeHtml(item.source_title || '')}</small></span><span class="evidence-pill ${escapeHtml(item.evidence_level)}">${escapeHtml(EVIDENCE_LABEL[item.evidence_level] || item.evidence_level)}</span></a></div>`).join('')
      : `<div class="detail-empty-records"><p>该城市暂未收录公开可核验的机构名称。未收录不等于当地没有机构，下一手动作是核验地方教育局名单与企业登记信息。</p><a href="https://xwpx.eduyun.cn/" target="_blank" rel="noopener">打开全国校外教育培训监管与服务综合平台 →</a></div>`;
    detail.innerHTML = `<div class="map-detail-card">
      <div class="map-detail-top"><div><span class="detail-kicker">CITY MARKET</span><h3>${escapeHtml(city.name)}</h3><p class="detail-province">${escapeHtml(city.fullName)} · ${escapeHtml(city.province)}</p></div><span class="map-tier">${escapeHtml(city.marketTier)}</span></div>
      <div class="map-detail-metrics">
        <div><span>城市级别</span><b>${escapeHtml(LEVEL_LABEL[city.level] || city.level)}</b></div>
        <div><span>每市目标机构</span><b>${formatNumber(state.targetPerCity)} 家</b></div>
        <div><span>首年合同额</span><b>${formatWan(firstYear)}</b></div>
        <div><span>续费 ARR</span><b>${formatWan(arr)}</b></div>
      </div>
      <h4>公开机构记录 · ${formatNumber(institutions.length)} 条</h4>
      <p class="detail-anchor-note">公开记录是市场锚点，不等同于竞对关系。</p>
      <div class="detail-institutions">${records}</div>
      <div class="detail-actions"><button type="button" id="map-detail-reset">回到全国视图</button><a href="#education-market-size">查看市场测算方法</a></div>
    </div>`;
    detail.querySelector('#map-detail-reset')?.addEventListener('click', () => {
      state.map?.setView([35.5, 104.0], 4);
    });
  };

  const selectCity = (city, fly = false) => {
    if (!state) return;
    state.selectedCity = city;
    renderDetail(city);
    if (fly && state.map) {
      state.map.flyTo([city.lat, city.lng], Math.max(state.map.getZoom(), 6), { duration: 0.7 });
    }
  };

  const update = () => {
    if (!state) return;
    const rows = visibleCities();
    state.visible = rows;
    updateMetrics(rows);
    renderMarkers(rows);
    renderTable(rows);
    if (state.selectedCity && rows.some((city) => city.id === state.selectedCity.id)) {
      renderDetail(state.selectedCity);
    } else if (state.selectedCity) {
      state.selectedCity = null;
      clearDetail();
    }
  };

  const setActiveButton = (root, selector, active) => {
    root.querySelectorAll(selector).forEach((button) => button.classList.toggle('active', button === active));
  };

  const wireControls = () => {
    const root = state.root;
    root.querySelectorAll('[data-scope]').forEach((button) => {
      button.addEventListener('click', () => {
        state.scope = button.dataset.scope;
        setActiveButton(root, '[data-scope]', button);
        update();
      });
    });

    root.querySelectorAll('[data-target]').forEach((button) => {
      button.addEventListener('click', () => {
        state.targetPerCity = Number(button.dataset.target);
        setActiveButton(root, '[data-target]', button);
        update();
      });
    });

    let searchTimer = null;
    root.querySelector('#map-search')?.addEventListener('input', (event) => {
      const value = event.target.value;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.query = value;
        update();
      }, 90);
    });

    root.querySelector('#map-province')?.addEventListener('change', (event) => {
      state.province = event.target.value;
      update();
    });

    root.querySelector('#map-only-covered')?.addEventListener('change', (event) => {
      state.onlyCovered = event.target.checked;
      update();
    });

    root.querySelector('#map-table-body')?.addEventListener('click', (event) => {
      const node = event.target.closest('[data-city-id]');
      if (!node) return;
      const city = state.cities.find((item) => item.id === node.dataset.cityId);
      if (!city) return;
      selectCity(city, true);
      root.querySelector('.map-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const buildProvinceOptions = () => {
    const select = state.root.querySelector('#map-province');
    if (!select) return;
    const provinces = [...new Set(state.cities.map((city) => city.province))]
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));
    select.insertAdjacentHTML('beforeend', provinces.map((province) => `<option value="${escapeHtml(province)}">${escapeHtml(province)}</option>`).join(''));
  };

  const startMap = () => {
    const mapEl = state.root.querySelector('#market-leaflet');
    if (!mapEl) throw new Error('地图容器不存在');
    if (!window.L) throw new Error('Leaflet 未加载');
    state.map = window.L.map(mapEl, {
      zoomControl: true,
      attributionControl: true,
      minZoom: 3,
      maxZoom: 10,
      worldCopyJump: true,
      preferCanvas: true
    }).setView([35.5, 104.0], 4);
    state.map.attributionControl.setPrefix(false);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(state.map);
    state.markerLayer = window.L.layerGroup().addTo(state.map);
    window.setTimeout(() => state.map?.invalidateSize(), 80);
  };

  const init = async (container) => {
    if (!container) return;
    if (state) destroy();
    state = {
      root: container,
      cities: [],
      institutions: [],
      institutionByCity: new Map(),
      scope: 'all',
      targetPerCity: 2,
      province: '',
      query: '',
      onlyCovered: false,
      unitEconomics: { firstYearContractWan: 21.59, renewalArrWan: 15.60 },
      selectedCity: null,
      map: null,
      markerLayer: null,
      visible: []
    };
    try {
      const [cityPayload, institutionPayload] = await Promise.all([
        loadJson(container.dataset.citiesUrl),
        loadJson(container.dataset.institutionsUrl)
      ]);
      state.cities = cityPayload.cities || [];
      state.institutions = institutionPayload.institutions || [];
      state.unitEconomics = cityPayload.meta?.unitEconomics || state.unitEconomics;
      state.institutions.forEach((item) => {
        if (!state.institutionByCity.has(item.city)) state.institutionByCity.set(item.city, []);
        state.institutionByCity.get(item.city).push(item);
      });
      buildProvinceOptions();
      wireControls();
      startMap();
      update();
    } catch (error) {
      console.error('Tender market map failed:', error);
      const stage = container.querySelector('.map-stage');
      if (stage) stage.innerHTML = '<div class="map-detail"><div class="map-detail-empty"><span>MAP UNAVAILABLE</span><h3>地图数据加载失败</h3><p>请刷新页面后重试。数据文件仍可通过城市市场清单和公开核验记录查看。</p></div></div>';
    }
  };

  const destroy = () => {
    if (state?.map) {
      state.map.remove();
    }
    state = null;
  };

  window.TenderMarketMap = { init, destroy };
})();
