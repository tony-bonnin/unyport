// _ROUTES | constante module-level (hors state Alpine CSP)
const _ROUTES = {
  '/': { key: 'dashboard', role: 'viewer' },
  '/dashboard': { key: 'dashboard', role: 'viewer' },
  '/hypervisor': { key: 'hypervisor', role: 'viewer' },
  '/resources': { key: 'resources', role: 'viewer' },
  '/network': { key: 'network', role: 'viewer' },
  '/storage': { key: 'storage', role: 'viewer' },
  '/security': { key: 'security', role: 'viewer' },
  '/settings': { key: 'settings', role: 'viewer' },
};

// Mapping pour la mise à jour optimisée de l'état système (backend -> frontend)
const SYS_STATE_MAP = {
  os_release: 'sysOsRelease',
  kernel: 'sysKernel',
  date: 'sysDate',
  cpu_model: 'sysCpuModel',
  cpu_vendor: 'sysCpuVendor',
  cpu_cores: 'sysCpuCores',
  cpu_usage: 'sysCpuUsage',
  cpu_freq_avg_mhz: 'sysCpuFreqAvg',
  cpu_freq_max_mhz: 'sysCpuFreqMax',
  mem_total_mb: 'sysMemTotalMb',
  mem_used_mb: 'sysMemUsedMb',
  mem_free_mb: 'sysMemFreeMb',
  mem_cached_mb: 'sysMemCachedMb',
  net_iface: 'sysNetIface',
  net_ip: 'sysNetIp',
  net_rx_bytes: 'sysNetRxBytes',
  net_tx_bytes: 'sysNetTxBytes',
  net_rx_bps: 'sysNetRxBps',
  net_tx_bps: 'sysNetTxBps',
  fan_rpm: 'sysFanRPM',
};

function _themeTimeSetting(key, fallback) {
  const value = String(localStorage.getItem(key) || '');
  return _themeTimeSettingValue(value, fallback);
}

function _themeTimeSettingValue(value, fallback) {
  const normalized = String(value || '');
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(normalized) ? normalized : fallback;
}

function _unyportExpertOnly() {
  return true;
}

function _loginIdentifierPlaceholder() {
  const language = String(navigator.language || document.documentElement.lang || 'en').toLowerCase();
  return language.startsWith('fr') ? 'Identifiants' : 'Credentials';
}

// app.js | TRINITY · point d'entrée Alpine.js (CSP build)
document.addEventListener('alpine:init', () => {
  Alpine.data('unyport', () => ({

    // ── État primitif ────────────────────────────────────────
    page: 'loading',
    currentPage: 'dashboard',
    expertOnly: _unyportExpertOnly(),
    experienceMode: _unyportExpertOnly() || localStorage.getItem('unyport_experience_mode') === 'expert' ? 'expert' : 'simple',
    theme: ['light', 'dark', 'auto'].includes(localStorage.getItem('theme')) ? localStorage.getItem('theme') : 'auto',
    themeLightStart: _themeTimeSetting('theme_light_start', '08:00'),
    themeDarkStart: _themeTimeSetting('theme_dark_start', '20:00'),
    _themeTimer: null,
    searchOpen: false,
    searchQuery: '',
    searchIndex: 0,
    _searchKeyHandler: null,

    email: '',
    loginIdentifierPlaceholder: _loginIdentifierPlaceholder(),
    password: '',
    loginPasswordVisible: false,
    loginLoading: false,
    loginError: '',
    oauthProviders: { github: false, gitlab: false },

    uptime: '|',
    uptimeSecs: 0,
    _uptimeTimer: null,
    cpuPct: 0,
    memPct: 0,

    sseConnected: false,
    vms: [],
    lbuPresent: false,
    lbuState: 'absent',
    lbuArchive: '',
    _sse: null,
    _postLoginTimer: null,

    // Remarque: netRxVal/netTxVal non assignés ici, gérés par _updateNetGauge si nécessaire
    netRxVal: '0 B/s',
    netTxVal: '0 B/s',

    userEmail: '',
    userName: '',
    userInitial: '?',
    userRole: '',
    userDisplayName: '',
    userAvatar: '',
    userPhotoUrl: '',
    userSSHKey: '',
    userDefaultCredentials: false,
    mustChangePassword: false,

    mustChangeOld: '',
    mustChangeNew: '',
    mustChangeConfirm: '',
    mustChangeError: '',
    mustChangeLoading: false,

    xenDomains: [],
    xenInfo: {},
    xenActionBusy: '',
    xenActionError: '',

    brandingLogoSrc: '',
    brandingHasLogo: false,
    brandingColors: { dom0: '#3e3aab', domu: '#c80039', container: '#ff7800', alpine: '#28587c' },

    brandingLogoBase64: '',
    brandingLogoUrl: '',
    brandingLogoUrlInput: '',
    brandingLogoPreview: '',
    brandingLogoMode: 'current',
    brandingLogoError: '',
    brandingColorDom0: '#3e3aab',
    brandingColorDomU: '#c80039',
    brandingColorContainer: '#ff7800',
    brandingColorAlpine: '#28587c',
    brandingSaving: false,
    brandingError: '',
    brandingSuccess: '',

    profilePage: 'info',
    profileOpen: false,
    dropdownOpen: false,
    mobileMenuOpen: false,
    profileSaving: false,
    profileError: '',
    profileSuccess: '',
    profileDisplayName: '',
    profileEmail: '',
    profileAvatar: '',
    profilePhotoUrl: '',
    profilePhotoMode: 'current',
    profilePhotoUrlInput: '',
    profilePhotoPreview: '',
    profilePhotoError: '',
    profileSSHKey: '',
    pwdOld: '',
    pwdNew: '',
    pwdConfirm: '',
    pwdError: '',
    pwdSuccess: '',

    adminUsersOpen: false,
    adminUsers: [],
    adminUsersLoading: false,
    adminNewEmail: '',
    adminNewPassword: '',
    adminNewRole: 'viewer',
    adminCreateError: '',

    sysHostname: '|',
    sysOsRelease: 'Alpine Linux',
    sysOsVersion: '',
    sysUnyportVersion: '',
    sysUnyportLatestVersion: '',
    sysUnyportUpdateLevel: 'ok',
    versionModalOpen: false,
    systemUpdateEnabled: false,
    systemUpdateBusy: false,
    systemUpdateMessage: '',
    systemUpdateError: '',
    sysKernel: '|',
    sysDate: '|',
    sysCpuModel: '|',
    sysCpuVendor: '|',
    sysCpuCores: 0,
    sysCpuUsage: 0,
    sysCpuFreqAvg: 0,
    sysCpuFreqMax: 0,
    sysMemTotalMb: 0,
    sysMemUsedMb: 0,
    sysMemFreeMb: 0,
    sysNetIface: '|',
    sysNetIp: '|',
    sysNetRxBytes: 0,
    sysNetTxBytes: 0,
    sysNetRxBps: 0,
    sysNetTxBps: 0,

    sysDisks: [],
    sysLoadAvg: { load1: 0, load5: 0, load15: 0 },
    sysCPUTemps: [],
    sysFanRPM: 0,
    sysTopProcs: [],
    sysMemCachedMb: 0,

    alpineLatestVer: '',
    alpineUpdateLevel: '',
    kernelLatestVer: '',
    kernelUpdateLevel: '',

    sysBoardName: '', sysBoardVendor: '', boardVersion: '',
    biosInfo: { bios_vendor: '', bios_version: '', bios_date: '', bios_year: '' },
    biosAvailable: false,
    gpuList: [], gpuCount: 0,
    apkCount: 0, apkDbExists: false, apkList: [], apkLoading: false, apkSearch: '', apkShowAll: false,
    modList: [], modCount: 0, modLoading: false, modSearch: '',
	    svcList: [], svcLoading: false, svcFilter: 'all',
	    svcStats: { started: 0, stopped: 0, crashed: 0, inactive: 0 },
	    logFiles: [], logSelectedFile: '', logLines: [], logLoading: false, logLinesCount: 100,
    securityLoading: false,
    securityError: '',
    securitySummary: { ok: 0, warn: 0, critical: 0, unknown: 0 },
    securityChecks: [],
    securityServices: [],
    securityProcesses: [],
    securityListeners: [],
    rebootHeatmapYear: new Date().getUTCFullYear(),
    rebootHeatmapLeadBlank: 0,
    rebootHeatmapDays: [],
    rebootHeatmapLoading: false,
    rebootHeatmapError: '',
    rebootHeatmapTotal: 0,
    rebootHeatmapMaxPerDay: 0,
    rebootHeatmapDetailOpen: false,
    rebootHeatmapDetail: null,
    rebootHeatmapHoverOpen: false,
    rebootHeatmapHoverDetail: null,
    _rebootHoverRule: null,

	    hostRoleRole: '',
	    hostRoleRuntime: '',
	    hostRoleLabelStr: '|',
	    hostRoleVerified: false,
	    hostRoleEnvironment: '',
	    hostRoleVirtualization: '',
	    hostRoleVirtualizationRole: '',
	    hostRoleContainerRuntime: '',
	    hostRoleParentRuntime: '',
	    hostRoleCapabilities: { xen_control: false, docker_control: false, podman_control: false, qemu_control: false },
	    hostRoleLayers: [],

    // ── Fonctions utilitaires ─────────────────────────────────
    // Optimisation: Liaison directe des fonctions externes au lieu de wrappers fléchés
    _fmtFreq: fmtFreq,
    _fmtMB: fmtMB,
    _diskIconType(disk) {
      const requested = disk?.icon || disk?.disk_type || 'storage';
      return window.UnyPortDeviceIcons ? window.UnyPortDeviceIcons.resolveStorage(requested) : 'storage';
    },
    _diskIconAsset(disk) {
      const key = this._diskIconType(disk);
      const entry = window.UnyPortDeviceIcons?.catalog?.[key];
      return '/media/icons/' + (entry?.asset || 'devices/storage.svg');
    },
    _diskIconName(disk) {
      return this._diskIconAsset(disk).split('/').pop();
    },
    _fmtBytes: fmtBytes,
    _fmtRate(value) {
      const bytes = Number(value) || 0;
      if (bytes >= 1e9) return (bytes / 1e9).toFixed(2) + ' GB/s';
      if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + ' MB/s';
      if (bytes >= 1e3) return Math.round(bytes / 1e3) + ' KB/s';
      return Math.round(bytes) + ' B/s';
    },
    _cleanCPU: cleanCPU,
    _formatUptime: formatUptime,
    _xenRoleLabel: xenRoleLabel,

    _hostRoleIcon: (role) => {
      const icons = {
        'Dom0': 'fa-solid fa-cubes',
        'DomU': 'fa-solid fa-cube',
        'Container': 'fa-solid fa-box',
        'Alpine': 'icon-alpine',
        'Unknown': 'fa-solid fa-circle-question',
      };
      return icons[role] || 'fa-solid fa-server';
    },

    // ── Getters ─────────────────────────────────────────────
    get cpuModelClean() { return this._cleanCPU(this.sysCpuModel); },
    get cpuFreqFmt() { return this._fmtFreq(this.sysCpuFreqAvg); },
    get cpuCoresDisplay() { return this.sysCpuCores || '|'; },
    get memUsedFmt() { return this._fmtMB(this.sysMemUsedMb); },
    get memTotalFmt() { return this._fmtMB(this.sysMemTotalMb); },
    get memFreeFmt() { return this._fmtMB(this.sysMemFreeMb); },
    get memCachedFmt() { return this._fmtMB(this.sysMemCachedMb); },
    get netIfaceDisplay() { return this.sysNetIface || '|'; },
    get netIpDisplay() { return this.sysNetIp || '|'; },

	    get roleWithRuntime() {
	      const role = this.hostRoleRole || '|';
	      const rt = this.hostRoleRuntime;
      if (!rt || rt === 'native' || rt === '') return role;
      return `${role} · ${rt}`;
    },

    get kernelShort() {
      const k = this.sysKernel;
      return k.split('-')[0] || k || '|';
    },

    get kernelLts() {
      const k = this.sysKernel;
      if (!k || k === '|') return '|';
      return k.replace(/-\d+(-lts)$/, '$1') || k;
    },

    get alpineVerDisplay() {
      if (this.sysOsVersion) return `Alpine ${this.sysOsVersion}`;
      const m = (this.sysOsRelease || '').match(/(\d+\.\d+[\.\d]*)/);
      return m ? `Alpine ${m[1]}` : (this.sysOsRelease || 'Alpine Linux');
    },

    get alpineVerBadgeClass() {
      const lvl = this.alpineUpdateLevel;
      return `ver-badge ver-${lvl === 'error' ? 'error' : lvl ? lvl : 'checking'}`;
    },

    get alpineVerBadgeLabel() {
      const lvl = this.alpineUpdateLevel;
      if (!lvl) return '…';
      if (lvl === 'ok') return 'up to date';
      if (lvl === 'error') return 'unavailable';
      return this.alpineLatestVer ? `${this.alpineLatestVer} available` : lvl;
    },

    get kernelVerBadgeClass() {
      const lvl = this.kernelUpdateLevel;
      return lvl ? `ver-badge ver-${lvl === 'error' ? 'error' : lvl}` : '';
    },

    get kernelVerBadgeLabel() {
      const lvl = this.kernelUpdateLevel;
      if (!lvl) return '';
      if (lvl === 'ok') return 'up to date';
      if (lvl === 'error') return 'unavailable';
      return this.kernelLatestVer ? `${this.kernelLatestVer} available` : lvl;
    },

	    get roleLabel() { return this.hostRoleLabelStr || '|'; },
	    get roleIcon() { return this._hostRoleIcon(this.hostRoleRole); },
	    get roleVerified() { return this.hostRoleVerified; },
	    get runtimeName() { return this.hostRoleRuntime || '|'; },
	    get parentRuntimeDisplay() {
	      if (!this.hostRoleParentRuntime || this.hostRoleParentRuntime === 'native') return 'native';
	      if (this.hostRoleVirtualization && this.hostRoleVirtualization !== 'none') {
	        const suffix = this.hostRoleVirtualizationRole && this.hostRoleVirtualizationRole !== 'none' ? ` · ${this.hostRoleVirtualizationRole}` : '';
	        return `${this.hostRoleVirtualization}${suffix}`;
	      }
	      return this.hostRoleParentRuntime;
	    },
	    get showParentRuntime() { return this.isInContainer && this.parentRuntimeDisplay !== 'native'; },

    get statHostIcon() {
      const rt = this.hostRoleRuntime;
      const role = this.hostRoleRole;
	      if (rt === 'docker') return 'fa-brands fa-docker';
	      if (rt === 'podman') return 'fa-solid fa-box';
	      if (rt === 'lxc' || rt === 'lxd') return 'fa-solid fa-cube';
	      if (rt === 'qemu-kvm' || rt === 'kvm' || rt === 'qemu') return 'fa-solid fa-display';
	      if (rt === 'xen' && role === 'Dom0') return 'icon-xen';
	      if (rt === 'xen' && role === 'DomU') return 'icon-alpine';
      if (role === 'Dom0') return 'icon-xen';
      if (role === 'DomU') return 'icon-alpine';
      if (role === 'Container') return 'fa-solid fa-box';
      if (role === 'Alpine') return 'icon-alpine';
      return 'fa-solid fa-tag';
    },

    get showRuntime() {
      const r = this.hostRoleRuntime;
      return r !== '' && r !== 'native' && r !== '|';
    },

    get xenLabel() { return this.hostRoleLabelStr || '|'; },
	    get isXenDom0() { return this.hostRoleCapabilities?.xen_control === true; },
	    get isXenDomU() { return this.hostRoleVirtualization === 'xen' && this.hostRoleVirtualizationRole === 'domu'; },
	    get isInContainer() { return this.hostRoleEnvironment === 'container' || this.hostRoleRole === 'Container'; },
	    get isVirtualMachine() { return this.hostRoleEnvironment === 'vm' || this.hostRoleRole === 'DomU'; },
	    get isBaremetal() { return this.hostRoleEnvironment === 'host' || this.hostRoleRole === 'Alpine'; },
	    get isXen() { return this.hostRoleVirtualization === 'xen' || this.isXenDom0 || this.isXenDomU; },
	    get canControlContainers() { return this.hostRoleCapabilities?.docker_control === true || this.hostRoleCapabilities?.podman_control === true; },
	    get canControlQEMU() { return this.hostRoleCapabilities?.qemu_control === true; },
	    get showVirtualMachinesSection() { return this.hostRoleCapabilities?.xen_control === true; },
    get showXenDomains() { return this.isXenDom0 && this.xenDomains?.length > 0; },
    get showXenInfo() { return this.isXenDom0 && this.xenInfo?.available === true; },
    get hostPanelSubtitle() {
      const label = this.xenLabel && this.xenLabel !== '|' ? this.xenLabel : this.hostPageTitle;
      return `Management panel | ${label}`;
    },
    get hostRoleRowLabel() {
	      if (this.isInContainer) return 'Execution';
	      if (this.isXen) return 'Xen role';
	      if (this.isVirtualMachine) return 'VM role';
	      return 'Host role';
	    },
	    get hostProfileTitle() {
	      if (this.isXenDom0) return 'Xen / Virtualization';
	      if (this.isInContainer) return 'Container runtime';
	      if (this.isVirtualMachine) return 'Virtualization';
	      return 'Host profile';
	    },
    get hostProfileIcon() {
      if (this.isXenDom0) return 'fa-solid fa-cubes';
      if (this.isXenDomU) return 'fa-solid fa-cube';
      if (this.isInContainer) return 'fa-solid fa-box';
      return 'fa-solid fa-server';
    },
    get hostPrimaryActionLabel() { return this.isXenDom0 ? 'View machines' : 'View host'; },
    get xenCPUCount() { return Number(this.xenInfo?.cpus) || this.sysCpuCores || 0; },
    get xenMemoryUsedMB() {
      const total = Number(this.xenInfo?.total_memory_mb) || 0;
      const free = Number(this.xenInfo?.free_memory_mb) || 0;
      return total > free ? total - free : 0;
    },
    get xenMemoryPct() {
      const total = Number(this.xenInfo?.total_memory_mb) || 0;
      if (!total) return 0;
      return Math.round((this.xenMemoryUsedMB / total) * 100);
    },

	    get panelHostTitle() {
	      if (this.isXenDom0) return 'Xen Alpine Linux';
	      if (this.isInContainer) return 'Container environment';
	      if (this.isVirtualMachine) return 'Virtual machine';
	      return 'Alpine host';
	    },

	    get hostPageTitle() {
	      if (this.isXenDom0) return 'Hypervisor';
	      if (this.isInContainer) return 'Container';
	      if (this.isVirtualMachine) return 'Virtual machine';
	      return 'Alpine host';
	    },

	    get hostPageSubtitle() {
	      if (this.isXenDom0) return 'Xen Dom0 hypervisor overview and domain status.';
	      if (this.isInContainer && this.showParentRuntime) return `Container runtime overview on ${this.parentRuntimeDisplay}.`;
	      if (this.isInContainer) return 'Container runtime overview.';
	      if (this.isVirtualMachine) return `${this.runtimeName} virtual machine overview.`;
	      return 'Alpine Linux host overview.';
	    },

    get hostMenuTitle() { return 'Open ' + this.hostPageTitle.toLowerCase() + ' overview'; },

	    get hostPageIcon() {
	      if (this.isXenDom0) return 'fa-solid fa-cubes';
	      if (this.isInContainer) return 'fa-solid fa-box';
	      if (this.isVirtualMachine) return 'fa-solid fa-display';
	      return 'fa-solid fa-server';
	    },

    get cpuBarClass() {
      if (this.cpuPct > 80) return 'crit';
      if (this.cpuPct > 60) return 'warn';
      return '';
    },

    get memBarClass() {
      if (this.memPct > 85) return 'crit';
      if (this.memPct > 65) return 'warn';
      return '';
    },

    get hostHealthScore() {
      return Math.max(0, 100 - Math.max(this.cpuPct, this.memPct));
    },

    get hostHealthLabel() {
      if (this.hostHealthScore < 20) return 'Critical load';
      if (this.hostHealthScore < 40) return 'Review recommended';
      return 'Healthy';
    },

    get hostHealthTone() {
      if (this.hostHealthScore < 20) return 'is-critical';
      if (this.hostHealthScore < 40) return 'is-warning';
      return 'is-healthy';
    },

    get showLbu() { return this.lbuPresent; },
    get showLbuDirty() { return this.lbuPresent && this.lbuState === 'dirty'; },
    get showLbuClean() { return this.lbuPresent && this.lbuState === 'clean'; },
    get lbuBoxClass() { return this.lbuState; },
    get lbuText() {
      if (this.lbuState === 'clean') return 'Committed';
      if (this.lbuState === 'dirty') return 'Uncommitted';
      return 'Not available';
    },

    get loadAvgFmt() {
      const l = this.sysLoadAvg;
      if (!l) return '| | |';
      return `${l.load1.toFixed(2)}  ${l.load5.toFixed(2)}  ${l.load15.toFixed(2)}`;
    },

    get cpuTempFmt() {
      const t = this.sysCPUTemps;
      return (t && t.length) ? `${t[0].temp_c.toFixed(1)}°C` : '|';
    },

    get diskTotalFmt() {
      const total = this.sysDisks.reduce((s, d) => s + (d.total_mb || 0), 0);
      return this._fmtMB(total);
    },

    get fanRPMDigits() {
      return String(Math.max(0, Math.min(9999, Math.round(Number(this.sysFanRPM) || 0))))
        .padStart(4, '0');
    },

    fanDigitClass(index) {
      return `is-${this.fanRPMDigits.charAt(index) || '0'}`;
    },

    get diskGroups() {
      const groups = window.UnyPortDiskGroups;
      return groups ? groups.group(this.sysDisks) : [];
    },

    get searchResults() {
      const routes = [
        ['dashboard', 'Dashboard', 'Host overview and quick actions', '/dashboard', 'fa-solid fa-gauge-high'],
        ['hypervisor', 'Hypervisor', 'Virtual machines and Xen controls', '/hypervisor', 'fa-solid fa-server'],
        ['resources', 'Resources', 'CPU, memory, processes and services', '/resources', 'fa-solid fa-heart-pulse'],
        ['network', 'Network', 'Interfaces, throughput and topology', '/network', 'fa-solid fa-network-wired'],
        ['storage', 'Storage', 'Physical disks, volumes and LBU', '/storage', 'fa-solid fa-hard-drive'],
        ['security', 'Security', 'Sessions, listeners and security checks', '/security', 'fa-solid fa-shield-halved'],
        ['settings', 'Settings', 'Profile, users and branding', '/settings', 'fa-solid fa-gear']
      ].map((r) => ({ key: 'page-' + r[0], label: r[1], detail: r[2], path: r[3], icon: r[4], kind: 'Page', terms: r.join(' ') }));
      const machines = (Array.isArray(this.xenDomains) ? this.xenDomains : []).map((dom, index) => ({
        key: 'machine-' + (dom.domid ?? index), label: dom.name || ('Domain ' + (dom.domid ?? index)), detail: 'Virtual machine · ' + (dom.state || 'unknown'), path: '/hypervisor', icon: 'fa-solid fa-display', kind: 'Machine', terms: [dom.name, dom.domid, dom.state, 'machine vm domain'].join(' ')
      }));
      const services = (Array.isArray(this.svcList) ? this.svcList : []).map((svc, index) => ({
        key: 'service-' + (svc.name || index), label: svc.name || 'Service', detail: 'Service · ' + (svc.state || 'unknown'), path: '/resources', icon: 'fa-solid fa-gears', kind: 'Service', terms: [svc.name, svc.state, 'service application'].join(' ')
      }));
      const packages = (Array.isArray(this.apkList) ? this.apkList : []).map((pkg, index) => ({
        key: 'package-' + (pkg.name || index), label: pkg.name || 'Package', detail: 'Installed package' + (pkg.version ? ' · ' + pkg.version : ''), path: '/resources', icon: 'fa-solid fa-box', kind: 'Package', terms: [pkg.name, pkg.version, 'package application apk'].join(' ')
      }));
      const query = String(this.searchQuery || '').trim().toLocaleLowerCase();
      const items = routes.concat(machines, services, packages);
      if (!query) return routes;
      return items.filter((item) => (item.label + ' ' + item.detail + ' ' + item.terms).toLocaleLowerCase().includes(query)).slice(0, 12);
    },

    openSearch() {
      if (this.page !== 'app') return;
      this.searchQuery = '';
      this.searchIndex = 0;
      this.searchOpen = true;
      this.$nextTick(() => document.getElementById('global-search-input')?.focus());
    },
    closeSearch() { this.searchOpen = false; this.searchQuery = ''; this.searchIndex = 0; },
    resetSearchIndex() { this.searchIndex = 0; },
    setSearchIndex(index) { this.searchIndex = Number(index) || 0; },
    moveSearch(delta) {
      const count = this.searchResults.length;
      if (!count) return;
      this.searchIndex = (this.searchIndex + Number(delta) + count) % count;
    },
    activateSearchIndex() { const item = this.searchResults[this.searchIndex]; if (item) this.activateSearch(item); },
    activateSearch(item) {
      if (!item || !item.path) return;
      this.closeSearch();
      this.navigate(item.path);
    },

    _bindSearchShortcut() {
      if (this._searchKeyHandler) return;
      this._searchKeyHandler = (event) => {
        if (this.page !== 'app') return;
        if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'k') {
          event.preventDefault();
          event.stopPropagation();
          if (this.searchOpen) this.closeSearch(); else this.openSearch();
        }
      };
      document.addEventListener('keydown', this._searchKeyHandler, true);
    },

    _diskTooltip(disk) {
      const groups = window.UnyPortDiskGroups;
      return groups ? groups.tooltip(disk, (mb) => this._fmtMB(mb)) : '';
    },

    get svcFiltered() {
      return this.svcFilter === 'all' ? this.svcList : this.svcList.filter(s => s.state === this.svcFilter);
    },

    get modFiltered() {
      return !this.modSearch ? this.modList : this.modList.filter(m => m.name.toLowerCase().includes(this.modSearch.toLowerCase()));
    },

    get apkFiltered() {
      if (this.apkSearch) {
        const q = this.apkSearch.toLowerCase();
        return this.apkList.filter(p => p.name.toLowerCase().includes(q)).slice(0, 200);
      }
      return this.apkShowAll ? this.apkList : this.apkList.slice(0, 50);
    },

    get svcStartedCount() { return this.svcStats.started || 0; },
    get svcCrashedCount() { return this.svcStats.crashed || 0; },

    get lbuSubText() {
      if (this.lbuState === 'clean') return this.lbuArchive || 'Configuration OK';
      if (this.lbuState === 'dirty') return 'lbu commit required';
      return '';
    },

    get rebootHeatmapCells() {
      const blanks = Array.from({ length: this.rebootHeatmapLeadBlank || 0 }, (_, idx) => ({
        key: `blank-${idx}`,
        blank: true,
        gridRow: idx % 7,
      }));
      let sourceDays = Array.isArray(this.rebootHeatmapDays) ? this.rebootHeatmapDays : [];
      if (sourceDays.length < 300) {
        const year = Number(this.rebootHeatmapYear) || new Date().getUTCFullYear();
        const daysInYear = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
        const countsByDate = new Map(sourceDays.map((day) => [day.date, day]));
        sourceDays = [];
        for (let i = 0; i < daysInYear; i += 1) {
          const day = new Date(Date.UTC(year, 0, 1 + i));
          const date = day.toISOString().slice(0, 10);
          const existing = countsByDate.get(date);
          sourceDays.push(existing || {
            date,
            count: 0,
            level: 0,
            label: day.toLocaleDateString('en-GB', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC',
            }),
          });
        }
      }
      const days = sourceDays.map((day, idx) => ({
        ...day,
        key: day.date,
        blank: false,
        gridRow: ((this.rebootHeatmapLeadBlank || 0) + idx) % 7,
      }));
      return blanks.concat(days);
    },

    get rebootHeatmapMonths() {
      const year = Number(this.rebootHeatmapYear) || new Date().getUTCFullYear();
      const lead = Number(this.rebootHeatmapLeadBlank) || 0;
      return Array.from({ length: 12 }, (_, monthIndex) => {
        const firstDay = new Date(Date.UTC(year, monthIndex, 1));
        const dayOfYear = Math.floor((firstDay - new Date(Date.UTC(year, 0, 1))) / 86400000);
        const weekColumn = Math.floor((lead + dayOfYear) / 7) + 1;
        return {
          key: `month-${monthIndex}`,
          label: firstDay.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
          columnClass: `col-${weekColumn}`,
        };
      });
    },

    get rebootHeatmapSummaryLabel() {
      const total = Number(this.rebootHeatmapTotal) || 0;
      return `${total} restart${total > 1 ? 's' : ''}`;
    },

    get rebootHeatmapSummaryCount() {
      return Number(this.rebootHeatmapTotal) || 0;
    },

    get rebootHeatmapSummaryText() {
      const total = Number(this.rebootHeatmapTotal) || 0;
      return `restart${total > 1 ? 's' : ''}`;
    },

    get rebootHeatmapToday() {
      return new Date().toISOString().slice(0, 10);
    },

    get rebootHeatmapDetailCountLabel() {
      const detail = this.rebootHeatmapDetail || {};
      const count = Number(detail.count) || 0;
      return `${count} restart${count > 1 ? 's' : ''}`;
    },

    get rebootHeatmapDetailLabel() {
      const detail = this.rebootHeatmapDetail || {};
      return detail.label || detail.date || '|';
    },

    get rebootHeatmapDetailDate() {
      const detail = this.rebootHeatmapDetail || {};
      return detail.date || '|';
    },

    get rebootHeatmapDetailLevel() {
      const detail = this.rebootHeatmapDetail || {};
      return Number(detail.level) || 0;
    },

    get rebootHeatmapDetailIsTodayLabel() {
      const detail = this.rebootHeatmapDetail || {};
      return detail.date === this.rebootHeatmapToday ? 'Yes' : 'No';
    },

    rebootHeatmapCellCountLabel(cell) {
      const count = Number(cell && cell.count) || 0;
      return `${count} restart${count > 1 ? 's' : ''}`;
    },

    rebootHeatmapCellLevelLabel(cell) {
      const level = Number(cell && cell.level) || 0;
      if (level >= 3) return 'High activity';
      if (level === 2) return 'Medium activity';
      if (level === 1) return 'Low activity';
      return 'No activity';
    },

    rebootHeatmapCellTodayLabel(cell) {
      return cell && cell.date === this.rebootHeatmapToday ? 'Current day' : 'Archived day';
    },

    get rebootHeatmapHoverCountLabel() {
      return this.rebootHeatmapCellCountLabel(this.rebootHeatmapHoverDetail);
    },

    get rebootHeatmapHoverLevelLabel() {
      return this.rebootHeatmapCellLevelLabel(this.rebootHeatmapHoverDetail);
    },

    get rebootHeatmapHoverTodayLabel() {
      return this.rebootHeatmapCellTodayLabel(this.rebootHeatmapHoverDetail);
    },

    _getRebootHoverRule() {
      if (this._rebootHoverRule) return this._rebootHoverRule;
      const styleSheets = Array.from(document.styleSheets || []);
      for (const sheet of styleSheets) {
        let rules;
        try {
          rules = sheet.cssRules || [];
        } catch (_) {
          continue;
        }
        for (const rule of rules) {
          if (rule && rule.selectorText === '.reboot-hover-card') {
            this._rebootHoverRule = rule;
            return rule;
          }
        }
      }
      for (const sheet of styleSheets) {
        try {
          const rules = sheet.cssRules || [];
          const index = rules.length;
          sheet.insertRule('.reboot-hover-card {}', index);
          this._rebootHoverRule = sheet.cssRules[index];
          return this._rebootHoverRule;
        } catch (_) {
          continue;
        }
      }
      return null;
    },

    _positionRebootHeatmapHover(event) {
      const rule = this._getRebootHoverRule();
      if (!rule || !event) return;
      const cardWidth = 304;
      const cardHeight = 220;
      const gutter = 12;
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      const rect = event.currentTarget && event.currentTarget.getBoundingClientRect
        ? event.currentTarget.getBoundingClientRect()
        : null;
      let left;
      let top;
      if (rect) {
        left = rect.right + gutter;
        top = rect.top + (rect.height / 2) - (cardHeight / 2);
        if (left + cardWidth > vw - 12) left = rect.left - cardWidth - gutter;
      } else {
        left = (Number(event.clientX) || 0) + gutter;
        top = (Number(event.clientY) || 0) + gutter;
        if (left + cardWidth > vw - 12) left = Math.max(12, (Number(event.clientX) || 0) - cardWidth - gutter);
      }
      top = Math.max(12, Math.min(top, vh - cardHeight - 12));
      left = Math.max(12, Math.min(left, vw - cardWidth - 12));
      rule.style.left = `${left}px`;
      rule.style.top = `${top}px`;
      rule.style.right = 'auto';
      rule.style.bottom = 'auto';
    },

    openRebootHeatmapHover(cell, event) {
      if (!cell || cell.blank) return;
      this.rebootHeatmapHoverDetail = cell;
      this.rebootHeatmapHoverOpen = true;
      this._positionRebootHeatmapHover(event);
    },

    moveRebootHeatmapHover(event) {
      if (!this.rebootHeatmapHoverOpen) return;
      this._positionRebootHeatmapHover(event);
    },

    closeRebootHeatmapHover() {
      this.rebootHeatmapHoverOpen = false;
      this.rebootHeatmapHoverDetail = null;
    },

    // ── Actions UI ───────────────────────────────────────────
    toggleDropdown() { this.dropdownOpen = !this.dropdownOpen; },
    closeDropdown() { this.dropdownOpen = false; },
    openMobileMenu() { this.mobileMenuOpen = true; },
    closeMobileMenu() { this.mobileMenuOpen = false; },
    navigateMobile(path) { this.navigate(path); this.mobileMenuOpen = false; },
    openProfileMenu() { this.closeDropdown(); this.openProfile(); },
    toggleThemeMenu() { this.closeDropdown(); this.toggleTheme(); },
    openAdminUsersMenu() { this.closeDropdown(); this.openAdminUsers(); },
    openProfileAndCloseMobileMenu() {
      this.closeMobileMenu();
      this.openProfile();
    },
    openAdminUsersAndCloseMobileMenu() {
      this.closeMobileMenu();
      this.openAdminUsers();
    },

    // ── Branding ─────────────────────────────────────────────
    async _loadBranding() {
      try {
        const b = await apiFetch('/api/branding');
        if (!b) return;
        this.brandingLogoSrc = b.logo_src || '';
        this.brandingHasLogo = b.has_logo || false;

        if (b.colors) {
          this.brandingColors = b.colors;
          this.brandingColorDom0 = b.colors.dom0 || '#3e3aab';
          this.brandingColorDomU = b.colors.domu || '#c80039';
          this.brandingColorContainer = b.colors.container || '#ff7800';
          this.brandingColorAlpine = b.colors.alpine || '#28587c';
        }
        this._applyBrandingCSS();
      } catch { /* Ignore, valeurs par défaut */ }
    },

    async _loadPublicVersion() {
      try {
        const meta = await apiFetch('/api/public/version?_=' + Date.now());
        if (meta?.version) this.sysUnyportVersion = meta.version;
        if (meta?.latest) this.sysUnyportLatestVersion = meta.latest;
        this.sysUnyportUpdateLevel = meta?.up_to_date === false ? 'outdated' : 'ok';
      } catch { /* no-op */ }
    },

    async openVersionModal() {
      this.versionModalOpen = true;
      this.systemUpdateMessage = '';
      this.systemUpdateError = '';
      this.systemUpdateEnabled = false;
      this.systemUpdateBusy = false;
      if (this.page !== 'app' || !this.isAdmin) return;
      try {
        const status = await apiFetch('/api/system/update?_=' + Date.now());
        this.systemUpdateEnabled = status?.enabled === true;
        this.systemUpdateBusy = status?.busy === true;
      } catch {
        this.systemUpdateEnabled = false;
      }
    },

    closeVersionModal() {
      if (this.systemUpdateBusy) return;
      this.versionModalOpen = false;
    },

    async startSystemUpdate() {
      if (!this.isAdmin || !this.systemUpdateEnabled || this.sysUnyportUpdateLevel !== 'outdated') return;
      const target = this.sysUnyportLatestVersion ? ` v${this.sysUnyportLatestVersion}` : '';
      if (!window.confirm(`Install UnyPort${target} now? The service may restart.`)) return;
      this.systemUpdateBusy = true;
      this.systemUpdateError = '';
      this.systemUpdateMessage = '';
      try {
        const result = await apiFetch('/api/system/update', { method: 'POST' });
        this.systemUpdateMessage = `Update to v${result.target_version} started. UnyPort may reconnect automatically.`;
      } catch (error) {
        this.systemUpdateBusy = false;
        this.systemUpdateError = error?.message || 'Unable to start the update.';
      }
    },

    async _loadOAuthProviders() {
      try {
        const providers = await apiFetch('/api/oauth/providers?_=' + Date.now());
        this.oauthProviders.github = providers?.github === true;
        this.oauthProviders.gitlab = providers?.gitlab === true;
      } catch {
        this.oauthProviders.github = false;
        this.oauthProviders.gitlab = false;
      }
    },

    _applyBrandingCSS() {
      const r = document.documentElement;
      setRuntimeStyles(r, {
        '--role-dom0': this.brandingColorDom0,
        '--role-domu': this.brandingColorDomU,
        '--role-container': this.brandingColorContainer,
        '--role-alpine': this.brandingColorAlpine
      });
      this.updateSwatches();
    },

    updateSwatches() {
      const map = {
        'swatch-dom0': this.brandingColorDom0,
        'swatch-domu': this.brandingColorDomU,
        'swatch-container': this.brandingColorContainer,
        'swatch-alpine': this.brandingColorAlpine,
      };
      for (const [id, color] of Object.entries(map)) {
        const el = document.getElementById(id);
        if (el) setRuntimeStyles(el, {'background': color});
      }
    },

    initBrandingEditor() {
      this.$nextTick(() => this.updateSwatches());
      this.brandingLogoUrl = this.brandingLogoSrc;
      this.brandingLogoUrlInput = this.brandingLogoSrc.startsWith('http') ? this.brandingLogoSrc : '';
      this.brandingLogoBase64 = this.brandingLogoSrc.startsWith('data:') ? this.brandingLogoSrc : '';
      this.brandingLogoPreview = this.brandingLogoSrc;
      this.brandingLogoMode = 'current';
      this.brandingLogoError = this.brandingError = this.brandingSuccess = '';
    },

    _denyBrandingEdit() {
      this.brandingSuccess = '';
      this.brandingError = 'Branding changes require an administrator role.';
    },

    setBrandingLogoFromFile(event) {
      this.brandingLogoError = '';
      if (!this.canEditBranding) {
        if (event?.target) event.target.value = '';
        this._denyBrandingEdit();
        return;
      }
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) return this.brandingLogoError = 'File must be an image (PNG, SVG, WebP…)';
      if (file.size > 2 * 1024 * 1024) return this.brandingLogoError = 'Image must be under 2 MB.';

      const reader = new FileReader();
      reader.onload = (e) => {
        this.brandingLogoPreview = e.target.result;
        this.brandingLogoBase64 = e.target.result;
        this.brandingLogoUrl = '';
      };
      reader.readAsDataURL(file);
    },

    applyBrandingLogoUrl() {
      this.brandingLogoError = '';
      if (!this.canEditBranding) {
        this._denyBrandingEdit();
        return;
      }
      const url = this.brandingLogoUrlInput.trim();
      if (!url) {
        this.brandingLogoPreview = this.brandingLogoBase64 = this.brandingLogoUrl = '';
        return;
      }
      if (!url.startsWith('http://') && !url.startsWith('https://')) return this.brandingLogoError = 'URL must start with http:// or https://';

      this.brandingLogoPreview = url;
      this.brandingLogoUrl = url;
      this.brandingLogoBase64 = '';
    },

    removeBrandingLogo() {
      if (!this.canEditBranding) {
        this._denyBrandingEdit();
        return;
      }
      this.brandingLogoPreview = this.brandingLogoBase64 = this.brandingLogoUrl = this.brandingLogoUrlInput = this.brandingLogoError = '';
    },

    async saveBranding() {
      if (!this.canEditBranding) {
        this._denyBrandingEdit();
        return;
      }
      this.brandingSaving = true;
      this.brandingError = this.brandingSuccess = '';
      try {
        await apiFetch('/api/branding/update', {
          method: 'PATCH',
          body: JSON.stringify({
            logo_base64: this.brandingLogoBase64,
            logo_url: this.brandingLogoUrl,
            colors: {
              dom0: this.brandingColorDom0,
              domu: this.brandingColorDomU,
              container: this.brandingColorContainer,
              alpine: this.brandingColorAlpine,
            },
          }),
        });
        this.brandingLogoSrc = this.brandingLogoBase64 || this.brandingLogoUrl;
        this.brandingColors = {
          dom0: this.brandingColorDom0, domu: this.brandingColorDomU,
          container: this.brandingColorContainer, alpine: this.brandingColorAlpine,
        };
        this._applyBrandingCSS();
        this.brandingSuccess = 'Branding saved.';
      } catch (e) {
        this.brandingError = e?.message || 'Save failed.';
      } finally {
        this.brandingSaving = false;
      }
    },

    async resetBranding() {
      if (!this.canEditBranding) {
        this._denyBrandingEdit();
        return;
      }
      if (!confirm('Reset branding to defaults?')) return;
      try {
        await apiFetch('/api/branding/reset', { method: 'DELETE' });
        this.brandingLogoSrc = this.brandingLogoPreview = this.brandingLogoBase64 = this.brandingLogoUrl = '';
        this.brandingColorDom0 = '#3e3aab';
        this.brandingColorDomU = '#c80039';
        this.brandingColorContainer = '#ff7800';
        this.brandingColorAlpine = '#28587c';
        this._applyBrandingCSS();
        this.brandingSuccess = 'Branding reset to defaults.';
      } catch (e) {
        this.brandingError = e?.message || 'Reset failed.';
      }
    },

    // ── Routeur SPA ─────────────────────────────────────────
    navigate(path) {
      path = this._authorizedPath(path);
      const key = (_ROUTES[path] || _ROUTES['/dashboard']).key;
      history.pushState({ page: key }, '', path);
      this._applyRoute(key);
    },

    _authorizedPath(path) {
      const route = _ROUTES[path] || _ROUTES['/dashboard'];
      if (this.simpleMode && route.key === 'hypervisor') return '/dashboard';
      if (route.role === 'admin' && !this.isAdmin) return '/dashboard';
      if (route.role === 'operator' && !this.isOperator) return '/dashboard';
      return _ROUTES[path] ? path : '/dashboard';
    },

    _applyRoute(key) {
      this.currentPage = key;
      if (key === 'resources' || key === 'dashboard') this.$nextTick(() => typeof initCharts === 'function' && initCharts());
      if (key === 'storage') this.$nextTick(() => typeof initDiskCharts === 'function' && initDiskCharts());
      if (key === 'network') {
        this.$nextTick(() => {
          if (typeof renderNetworkMap === 'function' && window._nmLastArgs) {
            const a = window._nmLastArgs;
            renderNetworkMap(a[0], a[1], a[2], a[3], a[4], 'netmap-container');
          }
        });
      }
      if (key === 'settings') this.initBrandingEditor();
      if (key === 'security') this.loadSecurity();
      const ws = document.querySelector('.main-scroll');
      if (ws) ws.scrollTop = 0;
    },

    _initRouter() {
      window.addEventListener('popstate', (e) => {
        const path = this._authorizedPath(window.location.pathname);
        const key = (_ROUTES[path] || _ROUTES['/dashboard']).key;
        if (path !== window.location.pathname) history.replaceState({ page: key }, '', path);
        this._applyRoute(key);
      });
      const path = this._authorizedPath(window.location.pathname);
      const route = _ROUTES[path] || _ROUTES['/dashboard'];
      history.replaceState({ page: route.key }, '', path);
      this._applyRoute(route.key);
    },

    scrollTo(id) {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    get themeToggleLabel() {
      if (this.theme === 'light') return 'Light theme';
      if (this.theme === 'dark') return 'Dark theme';
      return 'Auto theme';
    },
    get themeIsDark() { return this.theme === 'dark'; },
    get themeIsLight() { return this.theme === 'light'; },
    get themeIsAuto() { return this.theme === 'auto'; },
    get effectiveTheme() { return this._resolveTheme(); },
    get themeScheduleLabel() { return ` · ${this.themeLightStart}–${this.themeDarkStart}`; },
    get simpleMode() { return this.experienceMode === 'simple'; },
    get expertMode() { return this.experienceMode === 'expert'; },
    get experienceModeLabel() { return this.expertMode ? 'Expert' : 'Simple'; },
    get resourcesMenuLabel() { return this.simpleMode ? 'System health' : 'Host resources'; },
    get networkMenuLabel() { return this.simpleMode ? 'Connectivity' : 'Network'; },
    get securityMenuLabel() { return this.simpleMode ? 'Protection' : 'Security'; },
    get settingsMenuLabel() { return this.simpleMode ? 'Preferences' : 'Settings'; },

    get isAdmin() { return this.userRole === 'admin'; },
    get isOperator() { return this.userRole === 'admin' || this.userRole === 'operator'; },
    get isViewer() { return this.userRole === 'viewer'; },
    get canViewInfrastructure() { return this.isAdmin || this.isOperator || this.isViewer; },
    get canRunXenActions() { return this.isXenDom0 && this.isOperator; },
    get canEditBranding() { return this.isAdmin; },

    get brandingLogoEffective() { return this.brandingLogoPreview || this.brandingLogoSrc || ''; },
    get brandingHasLogoPreview() { return this.brandingLogoEffective !== ''; },

    get onDashboard() { return this.currentPage === 'dashboard'; },
    get onHypervisor() { return this.currentPage === 'hypervisor'; },
    get onResources() { return this.currentPage === 'resources'; },
    get onNetwork() { return this.currentPage === 'network'; },
    get onStorage() { return this.currentPage === 'storage'; },
    get onSecurity() { return this.currentPage === 'security'; },
    get onSettings() { return this.currentPage === 'settings'; },

    getPageTitle() {
      const titles = {
        hypervisor: this.hostPageTitle,
        resources: this.resourcesMenuLabel,
        network: this.networkMenuLabel,
        storage: 'Storage',
        security: this.securityMenuLabel,
        settings: this.settingsMenuLabel
      };
      return titles[this.currentPage] || (this.simpleMode ? 'Overview' : 'Dashboard');
    },

    get roleBadgeClass() {
      const cls = { admin: 'role-admin', operator: 'role-operator' };
      return cls[this.userRole] || 'role-viewer';
    },
    get roleBadgeLabel() {
      const lbl = { admin: 'Admin', operator: 'Operator' };
      return lbl[this.userRole] || 'Viewer';
    },
    get roleStickerLabel() {
      const lbl = { admin: 'A', operator: 'O' };
      return lbl[this.userRole] || 'V';
    },
    securityStatusClass(status) {
      return 'security-status-' + (status || 'unknown');
    },
    securityIconClass(status) {
      const icons = {
        ok: 'fa-solid fa-circle-check',
        warn: 'fa-solid fa-triangle-exclamation',
        critical: 'fa-solid fa-circle-xmark',
        unknown: 'fa-solid fa-circle-question',
      };
      return icons[status] || icons.unknown;
    },
    get securityTotal() {
      const s = this.securitySummary || {};
      return (s.ok || 0) + (s.warn || 0) + (s.critical || 0) + (s.unknown || 0);
    },
    get securityScore() {
      const total = this.securityTotal;
      if (!total) return 0;
      const s = this.securitySummary || {};
      return Math.max(0, Math.round((((s.ok || 0) + ((s.warn || 0) * .35)) / total) * 100));
    },
    get securityScoreLabel() {
      if (this.securitySummary.critical > 0) return 'Immediate action';
      if (this.securitySummary.warn > 0) return 'Review recommended';
      return this.securityTotal ? 'Hardened posture' : 'Waiting for data';
    },
    get securitySortedChecks() {
      const rank = { critical: 0, warn: 1, unknown: 2, ok: 3 };
      return [...(this.securityChecks || [])].sort((a, b) => (rank[a.status] ?? 4) - (rank[b.status] ?? 4));
    },
    get securityHealthyServices() {
      return (this.securityServices || []).filter((svc) => svc.status === 'ok').length;
    },
    get securityActiveProcesses() {
      return (this.securityProcesses || []).filter((proc) => Number(proc.count) > 0).length;
    },
    get securityUniquePorts() {
      return new Set((this.securityListeners || []).map((listener) => String(listener.port))).size;
    },
    pct1(value) {
      const n = Number(value) || 0;
      return n.toFixed(1) + '%';
    },
    xenActionKey(dom, action) {
      return `${dom?.name || ''}:${action}`;
    },
    canActOnXenDomain(dom) {
      const name = String(dom?.name || '');
      return this.canRunXenActions && name !== '' && name !== 'Domain-0' && String(dom?.domid) !== '0';
    },
    async runXenAction(dom, action) {
      if (!this.canActOnXenDomain(dom)) return;
      if (action === 'destroy' && !this.isAdmin) return;
      const name = dom.name;
      const label = action === 'destroy' ? 'force destroy' : action;
      if (!confirm(`${label} ${name}?`)) return;
      const key = this.xenActionKey(dom, action);
      this.xenActionBusy = key;
      this.xenActionError = '';
      try {
        await apiFetch(`/api/xen/domains/${encodeURIComponent(name)}/actions`, {
          method: 'POST',
          body: JSON.stringify({ action }),
        });
      } catch (e) {
        this.xenActionError = e?.message || 'Xen action failed.';
        alert(this.xenActionError);
      } finally {
        this.xenActionBusy = '';
      }
    },
    get userAvatarDisplay() { return this.userAvatar || this.userInitial || '?'; },
    get hasPhoto() { return this.userPhotoUrl !== '' && this.userPhotoUrl !== null; },
    get photoPreviewSrc() { return this.profilePhotoPreview || this.userPhotoUrl || ''; },
    get hasPhotoPreview() { return this.photoPreviewSrc !== ''; },

    // ── Init ─────────────────────────────────────────────────
    async init() {
      if (this.expertOnly) {
        this.experienceMode = 'expert';
        localStorage.setItem('unyport_experience_mode', 'expert');
      }
      this._bindSearchShortcut();
      document.documentElement.setAttribute('data-experience', this.experienceMode);
      this._applyTheme();
      this._startThemeTimer();

      // Optimisation: Parallélisation des appels indépendants
      await Promise.all([fetchCSRF(), this._loadBranding(), this._loadPublicVersion(), this._loadOAuthProviders()]);

      if (localStorage.getItem('_logged_out') === '1') {
        this._showLogin();
        return;
      }
      try {
        const session = await apiFetch('/api/session');
        if (session?.ok) {
          this._setUser(session);
          if (this.mustChangePassword) { this.page = 'must_change'; return; }
          await this._enterDashboard();
          return;
        }
        this._showLogin();
      } catch {
        this._showLogin();
      }
    },

    // ── Auth ─────────────────────────────────────────────────
    async doLogin() {
      this.loginError = '';
      this.loginLoading = true;
      try {
        await login(this.email, this.password);
        const session = await apiFetch('/api/session');
        if (session?.ok) this._setUser(session);
        if (this.mustChangePassword) { this.page = 'must_change'; return; }
        await this._enterDashboard();
      } catch (e) {
        if (e?.status === 401) this.loginError = 'Invalid email or password';
        else if (e?.status === 429) this.loginError = 'Too many attempts - try again in 1 minute';
        else this.loginError = 'Unable to sign in';
      } finally {
        this.loginLoading = false;
      }
    },

    async doForcedPasswordChange() {
      this.mustChangeError = '';
      if (this.mustChangeNew.length < 8) return this.mustChangeError = 'Minimum 8 caractères.';
      if (this.mustChangeNew !== this.mustChangeConfirm) return this.mustChangeError = 'Les mots de passe ne correspondent pas.';

      this.mustChangeLoading = true;
      try {
        await apiFetch('/api/profile/password', {
          method: 'POST',
          body: JSON.stringify({ old_password: this.mustChangeOld, new_password: this.mustChangeNew }),
        });
        this.mustChangePassword = false;
        this.userDefaultCredentials = false;
        this.mustChangeOld = this.mustChangeNew = this.mustChangeConfirm = '';
        await this._enterDashboard();
      } catch (e) {
        this.mustChangeError = e?.message || 'Échec du changement.';
      } finally {
        this.mustChangeLoading = false;
      }
    },

    async doLogout(event) {
      if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      this.dropdownOpen = false;
      this.mobileMenuOpen = false;
      this._stopSSE();
      if (typeof destroyCharts === 'function') destroyCharts();
      try {
        await logout();
      } finally {
        this._resetState();
        this._showLogin();
        this._updateThemeMetaColor('Dom0');
        setTimeout(() => {
          if (window.location.pathname !== '/') {
            history.replaceState({}, '', '/');
          }
          if (this.page !== 'login') {
            this._showLogin();
            this._updateThemeMetaColor('Dom0');
          }
          window.location.replace('/');
        }, 120);
      }
    },

    startOAuth(provider) {
      if (!this.oauthProviders[provider]) return;
      window.location.href = '/api/oauth/login?provider=' + encodeURIComponent(provider);
    },

    setExperienceMode(mode) {
      this.experienceMode = this.expertOnly || mode === 'expert' ? 'expert' : 'simple';
      localStorage.setItem('unyport_experience_mode', this.experienceMode);
      document.documentElement.setAttribute('data-experience', this.experienceMode);
      this.dropdownOpen = false;
      this.mobileMenuOpen = false;
      if (this.simpleMode && this.currentPage === 'hypervisor') this.navigate('/dashboard');
    },

    toggleExperienceMode() {
      this.setExperienceMode(this.expertMode ? 'simple' : 'expert');
    },

    toggleTheme() {
      this.theme = this.theme === 'light' ? 'dark' : (this.theme === 'dark' ? 'auto' : 'light');
      localStorage.setItem('theme', this.theme);
      this._applyTheme();
      this._startThemeTimer();
    },

    _resolveTheme() {
      if (this.theme !== 'auto') return this.theme === 'dark' ? 'dark' : 'light';
      const now = new Date();
      const current = (now.getHours() * 60) + now.getMinutes();
      const lightStart = this._themeTimeMinutes(this.themeLightStart, 480);
      const darkStart = this._themeTimeMinutes(this.themeDarkStart, 1200);
      const isLight = lightStart < darkStart
        ? current >= lightStart && current < darkStart
        : current >= lightStart || current < darkStart;
      return isLight ? 'light' : 'dark';
    },

    _themeTimeMinutes(value, fallback) {
      const parts = String(value || '').split(':');
      if (parts.length !== 2) return fallback;
      const hours = Number(parts[0]);
      const minutes = Number(parts[1]);
      if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return fallback;
      return (hours * 60) + minutes;
    },

    saveThemeSchedule() {
      this.themeLightStart = _themeTimeSettingValue(this.themeLightStart, '08:00');
      this.themeDarkStart = _themeTimeSettingValue(this.themeDarkStart, '20:00');
      localStorage.setItem('theme_light_start', this.themeLightStart);
      localStorage.setItem('theme_dark_start', this.themeDarkStart);
      if (this.theme === 'auto') this._applyTheme();
    },

    _startThemeTimer() {
      if (this._themeTimer) clearInterval(this._themeTimer);
      this._themeTimer = null;
      if (this.theme !== 'auto') return;
      this._themeTimer = setInterval(() => this._applyTheme(), 60000);
    },

    _applyTheme() {
      const effective = this._resolveTheme();
      document.documentElement.setAttribute('data-theme', effective);
      this._updateThemeMetaColor(this.hostRoleRole || 'Dom0');
      if (window.__unyportSyncThemeColor) {
        window.__unyportSyncThemeColor(effective, this.hostRoleRole || 'Dom0');
      }
      var evt;
      if (typeof window.CustomEvent === 'function') {
        evt = new CustomEvent('themechange');
      } else if (document.createEvent) {
        evt = document.createEvent('Event');
        evt.initEvent('themechange', false, false);
      } else {
        evt = null;
      }
      if (evt && window.dispatchEvent) window.dispatchEvent(evt);
    },

    // ── Profil ───────────────────────────────────────────────
    openProfile() {
      this.profileDisplayName = this.userDisplayName;
      this.profileEmail = this.userEmail;
      this.profileAvatar = this.userAvatar;
      this.profileSSHKey = this.userSSHKey;
      this.profilePhotoUrl = this.userPhotoUrl;
      this.profilePhotoPreview = '';
      this.profilePhotoMode = 'current';
      this.profilePhotoUrlInput = this.userPhotoUrl;
      this.profilePhotoError = '';
      this.profilePage = 'info';
      this.profileError = this.profileSuccess = '';
      this.pwdOld = this.pwdNew = this.pwdConfirm = '';
      this.pwdError = this.pwdSuccess = '';
      this.profileOpen = true;
    },

    closeProfile() { this.profileOpen = false; },

    _denyViewerProfileAction() {
      this.profileSuccess = '';
      this.pwdSuccess = '';
      this.profileError = 'Viewer role is read-only.';
      this.pwdError = 'Viewer role is read-only.';
    },

    async saveProfile() {
      if (this.isViewer) {
        this._denyViewerProfileAction();
        return;
      }
      this.profileSaving = true;
      this.profileError = this.profileSuccess = '';
      try {
        await apiFetch('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({
            email: this.profileEmail,
            display_name: this.profileDisplayName,
            avatar: this.profileAvatar,
            photo_url: this.profilePhotoUrl,
            ssh_key: this.profileSSHKey,
          }),
        });
        const profile = await apiFetch('/api/profile');
        this._setUser(profile);
        this.profileEmail = this.userEmail;
        this.userDisplayName = this.profileDisplayName;
        this.userAvatar = this.profileAvatar;
        this.userSSHKey = this.profileSSHKey;
        this.userPhotoUrl = this.profilePhotoUrl;
        this._setUserName(this.userDisplayName || this.userEmail);
        this.profileSuccess = 'Profile updated.';
      } catch (e) {
        this.profileError = e?.message || 'Save failed.';
      } finally {
        this.profileSaving = false;
      }
    },

    setPhotoFromFile(event) {
      this.profilePhotoError = '';
      if (this.isViewer) {
        if (event?.target) event.target.value = '';
        this._denyViewerProfileAction();
        return;
      }
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) return this.profilePhotoError = 'File must be an image (PNG, JPG, WebP…)';
      if (file.size > 2 * 1024 * 1024) return this.profilePhotoError = 'Image must be under 2 MB.';

      const reader = new FileReader();
      reader.onload = (e) => {
        this.profilePhotoPreview = e.target.result;
        this.profilePhotoUrl = e.target.result;
        this.profilePhotoMode = 'current';
      };
      reader.readAsDataURL(file);
    },

    applyPhotoUrl() {
      this.profilePhotoError = '';
      if (this.isViewer) {
        this._denyViewerProfileAction();
        return;
      }
      const url = this.profilePhotoUrlInput.trim();
      if (!url) {
        this.profilePhotoPreview = this.profilePhotoUrl = '';
        this.profilePhotoMode = 'current';
        return;
      }
      if (!url.startsWith('http://') && !url.startsWith('https://')) return this.profilePhotoError = 'URL must start with http:// or https://';
      this.profilePhotoPreview = url;
      this.profilePhotoUrl = url;
      this.profilePhotoMode = 'current';
    },

    removePhoto() {
      if (this.isViewer) {
        this._denyViewerProfileAction();
        return;
      }
      this.profilePhotoPreview = this.profilePhotoUrl = this.profilePhotoUrlInput = this.profilePhotoError = '';
      this.profilePhotoMode = 'current';
    },

    async savePassword() {
      if (this.isViewer) {
        this._denyViewerProfileAction();
        return;
      }
      this.pwdError = this.pwdSuccess = '';
      if (this.pwdNew !== this.pwdConfirm) return this.pwdError = 'Passwords do not match.';
      if (this.pwdNew.length < 8) return this.pwdError = 'Minimum 8 characters.';

      try {
        await fetchCSRF();
        await apiFetch('/api/profile/password', {
          method: 'POST',
          body: JSON.stringify({ old_password: this.pwdOld, new_password: this.pwdNew }),
        });
        this.pwdOld = this.pwdNew = this.pwdConfirm = '';
        this.userDefaultCredentials = false;
        this.pwdSuccess = 'Password changed.';
      } catch (e) {
        this.pwdError = e?.message || 'Change failed.';
      }
    },

    // ── Admin users ──────────────────────────────────────────
    async openAdminUsers() {
      this.adminUsersOpen = true;
      this.adminUsersLoading = true;
      this.adminCreateError = '';
      try {
        const list = await apiFetch('/api/admin/users');
        this.adminUsers = Array.isArray(list) ? list : [];
      } catch { this.adminUsers = []; }
      finally { this.adminUsersLoading = false; }
    },

    closeAdminUsers() { this.adminUsersOpen = false; },

    async adminCreateUser() {
      this.adminCreateError = '';
      try {
        await apiFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            email: this.adminNewEmail,
            password: this.adminNewPassword,
            role: this.adminNewRole,
          }),
        });
        this.adminNewEmail = this.adminNewPassword = '';
        this.adminNewRole = 'viewer';
        await this.openAdminUsers();
      } catch (e) {
        this.adminCreateError = e?.message || 'Create failed.';
      }
    },

    async adminDeleteUser(email) {
      if (!confirm(`Delete ${email}?`)) return;
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(email)}`, { method: 'DELETE' });
        await this.openAdminUsers();
      } catch (e) {
        alert(e?.message || 'Delete failed.');
      }
    },

    async adminSetRole(email, role) {
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(email)}`, {
          method: 'PATCH',
          body: JSON.stringify({ role }),
        });
        await this.openAdminUsers();
      } catch (e) {
        alert(e?.message || 'Role change failed.');
      }
    },

    // ── Dashboard ────────────────────────────────────────────
    async _enterDashboard() {
      this.page = 'app';
      document.documentElement.removeAttribute('data-auth-page');
      this._lockShellScroll(false);
      await Promise.all([this._loadSysInfo(), this.loadRebootHistory()]);
      this._initRouter();

      if (window.FontAwesome?.dom) window.FontAwesome.dom.i2svg();

      if (this._postLoginTimer) clearTimeout(this._postLoginTimer);
      this._postLoginTimer = setTimeout(() => {
        this._postLoginTimer = null;
        if (this.page !== 'app') return;
        this._startSSE();
        this._loadExtended();
      }, 500);
    },

    async _loadSysInfo() {
      try {
        const info = await apiFetch('/api/system');
        if (!info) return;

        this._applyHostRole(info.host_role, info.xen_role);

        // Application optimisée via SYS_STATE_MAP
        this._applySys({
          os_release: info.os_release,
          kernel: info.kernel,
          date: info.date,
          cpu_model: info.cpu_model,
          cpu_vendor: info.cpu_vendor,
          cpu_cores: info.cpu_cores,
          cpu_usage: info.cpu_usage,
          cpu_freq_avg_mhz: info.cpu_freq_avg_mhz,
          cpu_freq_max_mhz: info.cpu_freq_max_mhz,
          mem_total_mb: info.mem_total_mb ?? info.mem_total,
          mem_used_mb: info.mem_used_mb ?? info.mem_used,
          mem_free_mb: info.mem_free_mb ?? info.mem_free,
          net_iface: info.net_iface,
          net_ip: info.net_ip,
        });

        if (info.hostname) this.sysHostname = info.hostname;
        if (info.os_version) { this.sysOsVersion = info.os_version; this._checkVersions(info.os_version); }
        if (info.unyport_version) this.sysUnyportVersion = info.unyport_version;
        this._startUptimeTicker(info.uptime);
        this._updateLBU(info);
        if (info.disks) this.sysDisks = info.disks;
        if (info.load_avg) this.sysLoadAvg = info.load_avg;
        if (info.cpu_temps) this.sysCPUTemps = info.cpu_temps;
        if (info.top_procs) this.sysTopProcs = info.top_procs;
        this._applyXenState(info);
        if (info.board_name) this.sysBoardName = info.board_name;
        if (info.board_vendor) this.sysBoardVendor = info.board_vendor;
        if (info.board_version) this.boardVersion = info.board_version;
        if (info.bios) { this.biosInfo = info.bios; this.biosAvailable = !!info.bios.bios_vendor; }
        if (info.gpus) { this.gpuList = info.gpus; this.gpuCount = info.gpus.length; }
        if (info.apk) { this.apkCount = info.apk.count || 0; this.apkDbExists = info.apk.db_exists || false; }
        if (info.modules) this.modCount = info.modules.count || 0;
      } catch { /* SSE relais */ }
    },

    // ── Loaders portage ACF ──────────────────────────────────
    async loadServices() {
      if (this.svcLoading) return;
      this.svcLoading = true;
      try {
        const r = await apiFetch('/api/services');
        if (r) { this.svcList = r.services || []; this.svcStats = r.stats || {}; }
      } catch { this.svcList = []; }
      finally { this.svcLoading = false; }
    },

    async loadModules() {
      if (this.modLoading) return;
      this.modLoading = true;
      try {
        const r = await apiFetch('/api/modules');
        if (r) { this.modList = r.modules || []; this.modCount = r.count || 0; }
      } catch { this.modList = []; }
      finally { this.modLoading = false; }
    },

    async loadAPK() {
      if (this.apkLoading) return;
      this.apkLoading = true; this.apkShowAll = false;
      try {
        const r = await apiFetch('/api/packages');
        if (r) { this.apkList = r.packages || []; this.apkCount = r.count || 0; this.apkDbExists = r.db_exists || false; }
      } catch { this.apkList = []; }
      finally { this.apkLoading = false; }
    },

    async loadLogs() {
      try {
        const r = await apiFetch('/api/logs');
        this.logFiles = Array.isArray(r) ? r : [];
        if (this.logFiles.length > 0 && !this.logSelectedFile) this.logSelectedFile = this.logFiles[0].name;
      } catch { this.logFiles = []; }
    },

    async loadRebootHistory() {
      if (this.rebootHeatmapLoading) return;
      this.rebootHeatmapLoading = true;
      this.rebootHeatmapError = '';
      try {
        const r = await apiFetch(`/api/reboots?_=${Date.now()}`);
        this.rebootHeatmapYear = Number(r?.year) || new Date().getUTCFullYear();
        this.rebootHeatmapLeadBlank = Number(r?.lead_blank) || 0;
        this.rebootHeatmapDays = Array.isArray(r?.days) ? r.days : [];
        this.rebootHeatmapTotal = Number(r?.total_reboots) || 0;
        this.rebootHeatmapMaxPerDay = Number(r?.max_per_day) || 0;
      } catch (e) {
        this.rebootHeatmapDays = [];
        this.rebootHeatmapTotal = 0;
        this.rebootHeatmapMaxPerDay = 0;
        this.rebootHeatmapLeadBlank = 0;
        this.rebootHeatmapError = e?.message || 'Startup history unavailable.';
      } finally {
        this.rebootHeatmapLoading = false;
      }
    },

    rebootHeatmapCellClass(cell) {
      if (!cell || cell.blank) return 'reboot-heatmap-cell is-blank';
      const classes = ['reboot-heatmap-cell', `level-${Number(cell.level) || 0}`];
      if (cell.date === this.rebootHeatmapToday) classes.push('is-today');
      return classes.join(' ');
    },

    rebootHeatmapCellTitle(cell) {
      if (!cell || cell.blank) return '';
      return cell.label || `${cell.date}: ${cell.count || 0} restart${(cell.count || 0) > 1 ? 's' : ''}`;
    },

    openRebootHeatmapDetail(cell) {
      if (!cell || cell.blank) return;
      this.rebootHeatmapDetail = cell;
      this.rebootHeatmapDetailOpen = true;
    },

    closeRebootHeatmapDetail() {
      this.rebootHeatmapDetailOpen = false;
      this.rebootHeatmapDetail = null;
    },

    async loadSecurity() {
      if (this.securityLoading) return;
      this.securityLoading = true;
      this.securityError = '';
      try {
        const r = await apiFetch('/api/security');
        if (r) {
          this.securitySummary = r.summary || { ok: 0, warn: 0, critical: 0, unknown: 0 };
          this.securityChecks = r.checks || [];
          this.securityServices = r.services || [];
          this.securityProcesses = r.processes || [];
          this.securityListeners = r.listeners || [];
          if (window.UnyPortSecurityCharts) window.UnyPortSecurityCharts.render({ summary: this.securitySummary, checks: this.securityChecks, services: this.securityServices });
        }
      } catch (e) {
        this.securityError = e?.message || 'Security status unavailable.';
      } finally {
        this.securityLoading = false;
      }
    },

    async tailLog(filename) {
      if (!filename) return;
      this.logSelectedFile = filename;
      this.logLoading = true; this.logLines = [];
      try {
        const r = await apiFetch('/api/logs/tail?file=' + encodeURIComponent(filename) + '&n=' + this.logLinesCount);
        this.logLines = r?.lines || [];
      } catch { this.logLines = []; }
      finally { this.logLoading = false; }
    },

    // ── Vérification versions ────────────────────────────────
    async _checkVersions(currentAlpineVer) {
      if (!currentAlpineVer) return;
      try {
        const data = await apiFetch('/api/versions');
        if (!data) throw new Error('empty');
        if (data.kernel_lts) this._compareKernel(data.kernel_lts); else this.kernelUpdateLevel = 'error';
        if (data.alpine) this._compareAlpine(currentAlpineVer, data.alpine); else this.alpineUpdateLevel = 'error';
      } catch {
        this.kernelUpdateLevel = 'error';
        this.alpineUpdateLevel = 'error';
      }
    },

    _compareAlpine(current, latest) {
      if (!latest) { this.alpineUpdateLevel = 'ok'; return; }
      const [cM, cm, cp = 0] = current.split('.').map(Number);
      const [lM, lm, lp = 0] = latest.split('.').map(Number);
      this.alpineLatestVer = latest;
      if (lM > cM) this.alpineUpdateLevel = 'major';
      else if (lm > cm) this.alpineUpdateLevel = 'minor';
      else if (lp > cp) this.alpineUpdateLevel = 'patch';
      else this.alpineUpdateLevel = 'ok';
    },

    _compareKernel(latestLts) {
      if (!latestLts) return;
      const cur = this.sysKernel;
      if (!cur || cur === '|') return;
      const parseKer = (value) => {
        const match = String(value || '').match(/(\d+)\.(\d+)\.(\d+)/);
        if (!match) return null;
        return [Number(match[1]), Number(match[2]), Number(match[3])];
      };
      const currentParts = parseKer(cur);
      const latestParts = parseKer(latestLts);
      this.kernelLatestVer = latestLts;
      if (!currentParts || !latestParts) {
        this.kernelUpdateLevel = 'error';
        return;
      }
      const [cM, cm, cp] = currentParts;
      const [lM, lm, lp] = latestParts;
      if (lM > cM) this.kernelUpdateLevel = 'major';
      else if (lM === cM && lm > cm) this.kernelUpdateLevel = 'minor';
      else if (lM === cM && lm === cm && lp > cp) this.kernelUpdateLevel = 'patch';
      else this.kernelUpdateLevel = 'ok';
    },

    _loadExtended() {
      Promise.all([this.loadServices(), this.loadLogs()]).catch(() => { });
    },

    // ── SSE ──────────────────────────────────────────────────
    _startSSE() {
      if (this._sse) return;
      this._sse = new SystemSSE(
        (snap) => this._onSnapshot(snap),
        (ok) => { this.sseConnected = ok; },
      );
      this._sse.connect();
    },

    _stopSSE() {
      if (this._postLoginTimer) {
        clearTimeout(this._postLoginTimer);
        this._postLoginTimer = null;
      }
      this._sse?.disconnect();
      this._sse = null;
    },

    _onSnapshot(snap) {
      if (!snap) return;

      this._applySys(snap);
      this._updateLBU(snap);

      // Resync uptime
      if (snap.uptime) {
        const s = parseInt(String(snap.uptime).split(' ')[0], 10);
        if (Number.isFinite(s)) this.uptimeSecs = s;
      }

      // Nouvelles métriques
      if (snap.disks) this.sysDisks = snap.disks;
      if (snap.load_avg) this.sysLoadAvg = snap.load_avg;
      if (snap.cpu_temps) this.sysCPUTemps = snap.cpu_temps;
      if (snap.top_procs) this.sysTopProcs = snap.top_procs;
      if (snap.mem_cached_mb !== undefined) this.sysMemCachedMb = Number(snap.mem_cached_mb) || 0;
      this._applyXenState(snap);

      // Chaque vue temps réel est isolée : un graphe défaillant ne doit jamais
      // empêcher la topologie réseau de recevoir le même instantané SSE.
      if (typeof _updateNetGauge === 'function') {
        try {
          _updateNetGauge(this, snap.net_rx_bps || 0, snap.net_tx_bps || 0);
        } catch (error) {
          console.error('Network gauge update failed:', error);
        }
      }
      if (typeof renderNetworkMap === 'function' && snap.net_map) {
        const _role = this.hostRoleRole || 'Alpine';
        const _runtime = this.hostRoleRuntime || '';
        const _host = this.sysHostname || this.userName || 'host';
        const _ip = this.sysNetIp || '';
        window._nmLastArgs = [snap.net_map, _role, _runtime, _host, _ip];
        document.querySelectorAll('.netmap-container').forEach(el => {
          if (!el.id || el.offsetParent === null) return;
          try {
            renderNetworkMap(snap.net_map, _role, _runtime, _host, _ip, el.id);
          } catch (error) {
            console.error('Network map rendering failed:', error);
          }
        });
      }
      if (typeof pushSnapshot === 'function') {
        try {
          pushSnapshot(snap);
        } catch (error) {
          console.error('Resource chart update failed:', error);
        }
      }

      _updatePerCoreGrid(snap.cpu_per_core, snap.cpu_freq_core);
      _updateNetIfacesGrid(snap.net_map);
      _updateDiskBars(snap.disks);
      _updateTempBars(snap.cpu_temps);
      _updateHtop(snap);

      this.$nextTick(() => _updateTopProcBars());
    },

    // ── Helpers internes ─────────────────────────────────────
    _setUser(data) {
      if (!data) return;
      this.userEmail = data.email || '';
      this.userRole = data.role || 'viewer';
      this.userDisplayName = data.display_name || '';
      this.userAvatar = data.avatar || '';
      this.userSSHKey = data.ssh_key || '';
      this.userPhotoUrl = data.photo_url || '';
      this.userDefaultCredentials = data.default_credentials === true;
      this.mustChangePassword = data.must_change === true;
      this._setUserName(data.display_name || data.email || '');
    },

    _setUserName(nameOrEmail) {
      const name = (nameOrEmail || '').split('@')[0] || 'admin';
      this.userName = name;
      this.userInitial = name.charAt(0).toUpperCase() || 'A';
    },

    _applySys(d) {
      if (!d) return;
      const s = (v, fb) => (v !== undefined && v !== null && v !== '') ? v : fb;
      const n = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;

      // Boucle optimisée sur SYS_STATE_MAP
      for (const [srcKey, destKey] of Object.entries(SYS_STATE_MAP)) {
        if (d[srcKey] !== undefined) {
          this[destKey] = (srcKey.includes('_mb') || srcKey.includes('_bytes') || srcKey.includes('_bps') || srcKey.includes('cores') || srcKey.includes('usage') || srcKey.includes('rpm'))
            ? n(d[srcKey])
            : s(d[srcKey], destKey.startsWith('sysNet') ? '|' : (destKey === 'sysOsRelease' ? 'Alpine Linux' : '|'));
        }
      }

      // Calculs dérivés
      const usage = this.sysCpuUsage;
      this.cpuPct = Math.round(Math.max(0, Math.min(100, usage)));
      const mt = this.sysMemTotalMb;
      const mu = this.sysMemUsedMb;
      this.memPct = mt > 0 ? Math.round((mu / mt) * 100) : 0;

      this._updateCSS();
    },

    _applyXenState(d) {
      if (!this.isXenDom0) {
        this.xenInfo = {};
        this.xenDomains = [];
        this.xenActionBusy = '';
        this.xenActionError = '';
        return;
      }
      if (!d) return;
      if (Object.prototype.hasOwnProperty.call(d, 'xen_info')) this.xenInfo = d.xen_info || {};
      if (Object.prototype.hasOwnProperty.call(d, 'xen_domains')) this.xenDomains = Array.isArray(d.xen_domains) ? d.xen_domains : [];
    },

	    _applyHostRole(hostRole, xenRoleLegacy) {
	      if (hostRole && typeof hostRole === 'object') {
	        const {
	          role = '',
	          runtime = '',
	          label = role || '|',
	          verified = false,
	          environment = '',
	          virtualization = '',
	          virtualization_role = '',
	          container_runtime = '',
	          parent_runtime = '',
	          capabilities = {},
	          layers = [],
	        } = hostRole;
	        if (role) {
	          this.hostRoleRole = role;
	          this.hostRoleRuntime = runtime;
	          this.hostRoleLabelStr = label;
	          this.hostRoleVerified = verified;
	          this.hostRoleEnvironment = environment;
	          this.hostRoleVirtualization = virtualization;
	          this.hostRoleVirtualizationRole = virtualization_role;
	          this.hostRoleContainerRuntime = container_runtime;
	          this.hostRoleParentRuntime = parent_runtime;
	          this.hostRoleCapabilities = {
	            xen_control: capabilities?.xen_control === true,
	            docker_control: capabilities?.docker_control === true,
	            podman_control: capabilities?.podman_control === true,
	            qemu_control: capabilities?.qemu_control === true,
	          };
	          this.hostRoleLayers = Array.isArray(layers) ? layers : [];
	          this._applyRoleColor(role);
	          return;
	        }
	      }
	      if (xenRoleLegacy) {
	        this.hostRoleRole = xenRoleLegacy;
	        this.hostRoleRuntime = 'xen';
	        this.hostRoleLabelStr = this._xenRoleLabel(xenRoleLegacy);
	        this.hostRoleVerified = true;
	        this.hostRoleEnvironment = xenRoleLegacy === 'Dom0' ? 'hypervisor' : 'vm';
	        this.hostRoleVirtualization = 'xen';
	        this.hostRoleVirtualizationRole = xenRoleLegacy === 'Dom0' ? 'dom0' : 'domu';
	        this.hostRoleContainerRuntime = 'none';
	        this.hostRoleParentRuntime = 'xen';
	        this.hostRoleCapabilities = {
	          xen_control: xenRoleLegacy === 'Dom0',
	          docker_control: false,
	          podman_control: false,
	          qemu_control: false,
	        };
	        this.hostRoleLayers = [];
	        this._applyRoleColor(xenRoleLegacy);
	        return;
	      }
	      this.hostRoleRole = 'Alpine';
	      this.hostRoleRuntime = 'native';
	      this.hostRoleLabelStr = 'Alpine Linux';
	      this.hostRoleVerified = false;
	      this.hostRoleEnvironment = 'host';
	      this.hostRoleVirtualization = 'none';
	      this.hostRoleVirtualizationRole = 'host';
	      this.hostRoleContainerRuntime = 'none';
	      this.hostRoleParentRuntime = 'native';
	      this.hostRoleCapabilities = { xen_control: false, docker_control: false, podman_control: false, qemu_control: false };
	      this.hostRoleLayers = [];
	      this._applyRoleColor('Alpine');
	    },

    _applyRoleColor(role) {
      const roleKey = (String(role || '').trim().toLowerCase()) || 'alpine';
      const map = { dom0: 'dom0', domu: 'domu', container: 'container', alpine: 'alpine' };
      const normalizedRole = map[roleKey] || 'alpine';
      document.documentElement.setAttribute('data-role', normalizedRole);
      this._updateThemeMetaColor(role || 'Dom0');
      if (window && window.__unyportSyncThemeColor) {
        window.__unyportSyncThemeColor(this.effectiveTheme, role || 'Dom0');
      }
    },

    _themeColorByRole(theme, role) {
      const key = String(role || '').trim().toLowerCase();
      const light = {
        dom0: '#3e3aab',
        domu: '#c80039',
        container: '#ff7800',
        alpine: '#28587c',
      };
      const dark = {
        dom0: '#6864d4',
        domu: '#e55c80',
        container: '#ff9b47',
        alpine: '#4d8cb0',
      };
      const palette = (theme === 'dark') ? dark : light;
      return palette[key] || palette.dom0;
    },

    _updateThemeMetaColor(role) {
      const currentTheme = (document.documentElement.getAttribute('data-theme') || this.effectiveTheme || 'light');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', this._themeColorByRole(currentTheme, role || this.hostRoleRole || 'Dom0'));
      }
    },

    _setLoginThemeMetaColor() {
      const meta = document.querySelector('meta[name="theme-color"]');
      const isMobileLogin = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;
      if (meta) meta.setAttribute('content', isMobileLogin ? 'rgb(7 3 12)' : '#3e3aab');
    },

    _updateCSS() {
      const r = document.documentElement;
      const cpuCol = this.cpuPct > 80 ? '#dc2626' : this.cpuPct > 60 ? '#d97706' : '#3e3aab';
      const memCol = this.memPct > 85 ? '#dc2626' : this.memPct > 65 ? '#d97706' : '#16a34a';
      setRuntimeStyles(r, {
        '--cpu-pct': `${this.cpuPct}%`,
        '--mem-pct': `${this.memPct}%`,
        '--cpu-color': cpuCol,
        '--mem-color': memCol
      });
    },

    _updateLBU(data) {
      if (!data) return;
      const lbu = data.lbu;
      if (lbu && typeof lbu === 'object') {
        this.lbuPresent = lbu.present === true;
        this.lbuState = lbu.state || 'absent';
        this.lbuArchive = lbu.archive || '';
        return;
      }
      if (typeof data.lbu_dirty !== 'undefined') {
        this.lbuPresent = true;
        this.lbuState = data.lbu_dirty === true ? 'dirty' : 'clean';
      }
    },

    _formatUptime(str) {
      const secs = parseInt(String(str || '').split(' ')[0], 10);
      if (!Number.isFinite(secs)) return '|';
      let r = secs;
      const d = Math.floor(r / 86400); r %= 86400;
      const h = Math.floor(r / 3600); r %= 3600;
      const m = Math.floor(r / 60);
      const s = r % 60;
      const parts = [];
      if (d) parts.push(`${d}d`);
      if (h) parts.push(`${h}h`);
      if (m) parts.push(`${m}m`);
      if (s || !parts.length) parts.push(`${s}s`);
      return parts.join(' ');
    },

    _primaryFirst(value) {
      const text = String(value ?? '|').trim();
      if (!text) return '|';
      return text.split(/\s+/)[0] || '|';
    },

    _primaryRest(value) {
      const text = String(value ?? '').trim();
      if (!text) return '';
      const first = text.split(/\s+/)[0] || '';
      return text.slice(first.length);
    },

    _startUptimeTicker(rawUptime) {
      const secs = parseInt(String(rawUptime || '').split(' ')[0], 10);
      if (!Number.isFinite(secs)) return;
      this.uptimeSecs = secs;
      this.uptime = this._formatUptime(String(this.uptimeSecs));
      if (this._uptimeTimer) clearInterval(this._uptimeTimer);
      this._uptimeTimer = setInterval(() => {
        this.uptimeSecs += 1;
        this.uptime = this._formatUptime(String(this.uptimeSecs));
      }, 1000);
    },

    _resetState() {
      this._stopSSE();
      document.documentElement.removeAttribute('data-role');
      this.sysHostname = '|';
      this.sysOsRelease = 'Alpine Linux';
      this.sysOsVersion = '';
      this.sysKernel = '|';
      this.alpineLatestVer = '';
      this.alpineUpdateLevel = '';
      this.kernelLatestVer = '';
      this.kernelUpdateLevel = '';
      this.sysDate = '|';
      this.sysCpuModel = '|';
      this.sysCpuVendor = '|';
      this.sysCpuCores = 0;
      this.sysCpuUsage = 0;
      this.sysCpuFreqAvg = 0;
      this.sysCpuFreqMax = 0;
      this.sysMemTotalMb = 0;
      this.sysMemUsedMb = 0;
      this.sysMemFreeMb = 0;
      this.sysNetIface = '|';
      this.sysNetIp = '|';
      this.sysNetRxBytes = 0;
      this.sysNetTxBytes = 0;
      this.sysNetRxBps = 0;
      this.sysNetTxBps = 0;
	      this.hostRoleRole = '';
	      this.hostRoleRuntime = '';
	      this.hostRoleLabelStr = '|';
	      this.hostRoleVerified = false;
	      this.hostRoleEnvironment = '';
	      this.hostRoleVirtualization = '';
	      this.hostRoleVirtualizationRole = '';
	      this.hostRoleContainerRuntime = '';
	      this.hostRoleParentRuntime = '';
	      this.hostRoleCapabilities = { xen_control: false, docker_control: false, podman_control: false, qemu_control: false };
	      this.hostRoleLayers = [];
	      this.vms = [];
      this.uptime = '|';
      this.uptimeSecs = 0;
      if (this._uptimeTimer) { clearInterval(this._uptimeTimer); this._uptimeTimer = null; }
      this.cpuPct = 0;
      this.memPct = 0;
      this.lbuPresent = false;
      this.lbuState = 'absent';
      this.lbuArchive = '';
      this.sysDisks = [];
      this.sysLoadAvg = { load1: 0, load5: 0, load15: 0 };
      this.sysCPUTemps = [];
      this.sysFanRPM = 0;
      this.sysTopProcs = [];
      this.sysMemCachedMb = 0;
      this.sysBoardName = ''; this.sysBoardVendor = ''; this.boardVersion = '';
      this.biosInfo = { bios_vendor: '', bios_version: '', bios_date: '', bios_year: '' }; this.biosAvailable = false;
      this.gpuList = []; this.gpuCount = 0;
      this.apkList = []; this.apkCount = 0; this.apkDbExists = false;
      this.modList = []; this.modCount = 0;
      this.svcList = []; this.svcStats = { started: 0, stopped: 0, crashed: 0, inactive: 0 }; this.svcFilter = 'all';
      this.logFiles = []; this.logLines = []; this.logSelectedFile = '';
      this.securitySummary = { ok: 0, warn: 0, critical: 0, unknown: 0 };
      this.securityChecks = []; this.securityServices = []; this.securityProcesses = []; this.securityListeners = [];
      this.securityError = ''; this.securityLoading = false;
      this.rebootHeatmapYear = new Date().getUTCFullYear();
      this.rebootHeatmapLeadBlank = 0;
      this.rebootHeatmapDays = [];
      this.rebootHeatmapLoading = false;
      this.rebootHeatmapError = '';
      this.rebootHeatmapTotal = 0;
      this.rebootHeatmapMaxPerDay = 0;
      this.rebootHeatmapDetailOpen = false;
      this.rebootHeatmapDetail = null;
      this.rebootHeatmapHoverOpen = false;
      this.rebootHeatmapHoverDetail = null;
      this.sseConnected = false;
      this.netRxVal = '0 B/s';
      this.netTxVal = '0 B/s';
      this.xenDomains = [];
      this.xenInfo = {};
      this.mustChangePassword = false;
      this.mustChangeOld = this.mustChangeNew = this.mustChangeConfirm = '';
      this.mustChangeError = '';
      this.userEmail = '';
      this.profileEmail = '';
      this.userRole = '';
      this.userDisplayName = '';
      this.userAvatar = '';
      this.userPhotoUrl = '';
      this.userSSHKey = '';
      this.userDefaultCredentials = false;
      this.email = '';
      this.password = '';
      this.loginPasswordVisible = false;
      this.profileOpen = false;
      this.dropdownOpen = false;
      this.currentPage = 'dashboard';
      this.brandingLogoSrc = '';
      this.brandingLogoPreview = '';
      this.adminUsersOpen = false;
    },

    _showLogin() {
      document.documentElement.setAttribute('data-auth-page', 'login');
      this._stopSSE();
      this._lockShellScroll(true);
      this._setLoginThemeMetaColor();
      this.page = 'login';
      this.mobileMenuOpen = false;
      if (window.location.pathname !== '/') {
        history.replaceState({}, '', '/');
      }
    },
    _lockShellScroll(locked) {
      const shell = document.getElementById('app-shell');
      const mainScroll = document.querySelector('.main-scroll');
      if (mainScroll) {
        if (locked) mainScroll.scrollTop = 0;
        setRuntimeStyles(mainScroll, {
          'overflow-y': locked ? 'hidden' : 'auto',
          'touch-action': locked ? 'none' : ''
        });
      }
      if (shell) {
        setRuntimeStyles(shell, {'pointer-events': locked ? 'none' : ''});
      }
    },
  }));
});
