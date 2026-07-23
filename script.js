/* ============================================================
   FeFET Digital Twin — Main Script
   Theme: Deep Blue + White | Central Simulation state
   ============================================================ */

// ── Central Simulation State Bus (Telemetry Controller) ──
const SimBus = {
  // Input parameters (Adjustable via Sliders)
  gateVoltage: 0.0,      // V, range: -3 to +3
  temperature: 25,       // °C, range: -40 to 125
  cycles: 1000,          // endurance cycles: 10^3 to 10^5
  nit: 1e10,             // interface trap density (cm^-2)
  nWrites: 0,            // cumulative write operations
  activeFaultType: null, // user-injected fault type

  // Derived electrical characteristics
  vthProg: 0.20,
  vthErase: 0.95,
  vth: 0.52,
  memoryWindow: 0.75,
  ion: 1.2e-4,
  ioff: 1e-9,

  // Grid (64x64) State
  grid: [],
  gridMode: 'vth', // 'vth' | 'cycles' | 'faults'

  // Tester State
  marchRunning: false,
  selectedMarchTest: 'March C-',
  testProgress: 0,
  coverage: null,
  detectedFaults: [],

  // ML State
  bestTest: 'March C-',
  mlConfidence: 0.928,

  // Calibration Constants (Landau-Theory & Empirical fits)
  VTH_0: 0.55,           // V, fresh-device baseline threshold
  K1: 0.08,              // V, trap coupling coefficient
  NIT_0: 1.0e10,         // cm^-2, reference trap density
  K2: 0.00045,           // V/K, thermal coefficient
  T0: 300.0,             // K, reference temperature (27°C)

  calculateVth() {
    const T_kelvin = this.temperature + 273.15;
    this.vth = this.VTH_0
      - this.K1 * Math.log10(1 + this.nit / this.NIT_0)
      - this.K2 * (T_kelvin - this.T0);
    
    this.vthProg = this.vth - this.memoryWindow / 2;
    this.vthErase = this.vth + this.memoryWindow / 2;
    return this.vth;
  },

  calculateMW() {
    const ratio = this.nit / this.NIT_0;
    if (ratio <= 1.0) {
      this.memoryWindow = 0.75;
    } else if (ratio <= 10.0) {
      this.memoryWindow = 0.75 - 0.20 * Math.log10(ratio);
    } else {
      this.memoryWindow = Math.max(0.15, 0.55 - 0.25 * Math.log10(ratio / 10.0));
    }
    return this.memoryWindow;
  },

  calculateNit() {
    const baseNit = 1.0e10;
    const cycleFactor = Math.pow(this.cycles / 1000, 1.25);
    const tempFactor = Math.exp((this.temperature - 25) / 85);
    this.nit = baseNit * cycleFactor * tempFactor;
    return this.nit;
  },

  update() {
    this.calculateNit();
    this.calculateMW();
    this.calculateVth();
    updateGridFromStress();
    this.updateTelemetry();
    this._listeners.forEach(fn => fn(this));
  },

  _listeners: [],
  subscribe(fn) { this._listeners.push(fn); },

  updateTelemetry() {
    const el = (id) => document.getElementById(id);
    const tempEl = el('metric-temp');
    const cyclesEl = el('metric-cycles');
    const vthEl = el('metric-vth');
    const mwEl = el('metric-mw');
    const covEl = el('metric-cov');

    if (tempEl) tempEl.textContent = `${this.temperature.toFixed(0)}°C`;
    if (cyclesEl) {
      const exp = Math.round(Math.log10(this.cycles));
      cyclesEl.innerHTML = `10<sup>${exp}</sup>`;
    }
    if (vthEl) vthEl.textContent = `${this.vth.toFixed(2)} V`;
    if (mwEl) mwEl.textContent = `${this.memoryWindow.toFixed(2)} V`;
    if (covEl) covEl.textContent = this.coverage !== null ? `${this.coverage}%` : '—';
  }
};

// ── Globals for Chart Instances ──
let chartHysteresisInstance = null;
let chartIdVgInstance = null;
let chartIdVdInstance = null;
let chartMwInstance = null;
let chartVthInstance = null;
let chartFeatureImportanceInstance = null;
let chartRocInstance = null;

// ── Initialization ──
document.addEventListener('DOMContentLoaded', () => {
  initLoadingScreen();
});

// ── Loading Screen ──
function initLoadingScreen() {
  const fill = document.getElementById('loader-fill');
  const screen = document.getElementById('loading-screen');
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 15 + 8;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      fill.style.width = '100%';
      setTimeout(() => {
        screen.classList.add('hidden');
        initApp();
      }, 300);
    } else {
      fill.style.width = progress + '%';
    }
  }, 100);
}

// ── Main App Initialization ──
function initApp() {
  // Initialize Lucide icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Generate grid wafer data first
  initGridData();

  // Calculate initial physics state
  SimBus.update();

  // Subsystem Initializations
  initNavigation();
  initThemeToggle();
  initParticleEngine();
  initFeFETInteractions();
  initHeroAnimations();
  initDipoleAnimation();

  // Module Screens Initializations (Phases 2-5)
  initPhysicsScreen();
  initParallelSimScreen();
  initTelemetryGraphsScreen();
  initExtractionScreen();
  initRtlScreen();
  initMemoryArrayScreen();
  initMarchTestScreen();
  initFaultInjectionScreen();
  initValidationScreen();
  initDatasetGeneratorScreen();
  initMlEngineScreen();
  initAdaptiveScreen();
  initResultsDashboardScreen();
  initPipelineScreen();
  initStoryModeWidget();
}

// ── Navigation (Scroll-Based) ──
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach(item => {
    item.querySelector('a').addEventListener('click', (e) => {
      e.preventDefault();
      const screenId = item.dataset.screen;
      navigateTo(screenId);
    });
  });

  // CTA Buttons routing
  const btnExplore = document.getElementById('btn-explore');
  if (btnExplore) {
    btnExplore.addEventListener('click', () => { navigateTo('physics'); });
  }

  // ── Scroll-Spy: IntersectionObserver to highlight sidebar as user scrolls ──
  const sections = document.querySelectorAll('.screen-section');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Add in-view class for scroll animations
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
      }
    });

    // Update active sidebar item based on most visible section
    let bestMatch = null;
    let bestRatio = 0;
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
        bestRatio = entry.intersectionRatio;
        bestMatch = entry.target.id;
      }
    });

    if (bestMatch) {
      navItems.forEach(n => {
        n.classList.toggle('active', n.dataset.screen === bestMatch);
      });
    }
  }, {
    threshold: [0.1, 0.3, 0.5],
    rootMargin: '-20% 0px -20% 0px'
  });

  sections.forEach(s => observer.observe(s));

  // ── GSAP ScrollTrigger for section reveals ──
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    sections.forEach(section => {
      if (section.id === 'hero') return; // Hero is always visible

      ScrollTrigger.create({
        trigger: section,
        start: 'top 85%',
        onEnter: () => section.classList.add('in-view'),
        once: true
      });

      // Stagger-animate cards within each section
      const cards = section.querySelectorAll('.card, .glass-strong');
      if (cards.length > 0) {
        gsap.fromTo(cards,
          { opacity: 0, y: 30, scale: 0.97 },
          {
            opacity: 1, y: 0, scale: 1,
            duration: 0.7,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 75%',
              once: true
            }
          }
        );
      }

      // Animate section header
      const header = section.querySelector('.section-header');
      if (header) {
        gsap.fromTo(header,
          { opacity: 0, x: -20 },
          {
            opacity: 1, x: 0,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true
            }
          }
        );
      }
    });
  }

  // Ensure hero is always visible
  document.getElementById('hero')?.classList.add('in-view');

  // Back to top button listener & visibility toggle
  const btnBackToTop = document.getElementById('btn-back-to-top');
  if (btnBackToTop) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) {
        btnBackToTop.classList.add('visible');
      } else {
        btnBackToTop.classList.remove('visible');
      }
    });

    btnBackToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Resize charts when they scroll into view
  initChartResizeObserver();
}

function initChartResizeObserver() {
  const chartSections = {
    'physics': () => { if (chartHysteresisInstance) chartHysteresisInstance.resize(); },
    'graphs': () => {
      if (chartIdVgInstance) chartIdVgInstance.resize();
      if (chartIdVdInstance) chartIdVdInstance.resize();
      if (chartMwInstance) chartMwInstance.resize();
      if (chartVthInstance) chartVthInstance.resize();
    },
    'array': () => drawCoreCanvas('memory-canvas'),
    'march': () => drawCoreCanvas('march-canvas'),
    'faults': () => drawCoreCanvas('fault-canvas'),
    'ml': () => { if (chartFeatureImportanceInstance) chartFeatureImportanceInstance.resize(); },
    'dashboard': () => { if (chartRocInstance) chartRocInstance.resize(); }
  };

  const resizeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && chartSections[entry.target.id]) {
        setTimeout(() => chartSections[entry.target.id](), 200);
      }
    });
  }, { threshold: 0.1 });

  Object.keys(chartSections).forEach(id => {
    const el = document.getElementById(id);
    if (el) resizeObserver.observe(el);
  });
}

function navigateTo(screenId) {
  const section = document.getElementById(screenId);
  if (!section) return;

  // Smooth scroll to the section
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Immediately make it visible
  section.classList.add('in-view');

  // Update sidebar
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(n => {
    n.classList.toggle('active', n.dataset.screen === screenId);
  });
}

// ── Theme Toggle ──
function initThemeToggle() {
  const toggle = document.getElementById('theme-toggle');
  const html = document.documentElement;

  if (!html.getAttribute('data-theme')) {
    html.setAttribute('data-theme', 'dark');
  }

  toggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);

    updateChartThemeColors(next);

    setTimeout(() => {
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }, 50);
  });
}

function updateChartThemeColors(theme) {
  const textColor = theme === 'dark' ? '#94A3C4' : '#4A5578';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

  const charts = [chartHysteresisInstance, chartIdVgInstance, chartIdVdInstance, chartMwInstance, chartVthInstance, chartFeatureImportanceInstance, chartRocInstance];
  charts.forEach(c => {
    if (c) {
      c.options.scales.x.ticks.color = textColor;
      c.options.scales.x.grid.color = gridColor;
      c.options.scales.y.ticks.color = textColor;
      c.options.scales.y.grid.color = gridColor;
      c.update('none');
    }
  });
}

// ── Particle Engine (Floating electrons) ──
function initParticleEngine() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let mouseX = -1000, mouseY = -1000;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
  }
  resize();
  window.addEventListener('resize', resize);

  canvas.parentElement.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
  });

  canvas.parentElement.addEventListener('mouseleave', () => {
    mouseX = -1000;
    mouseY = -1000;
  });

  const PARTICLE_COUNT = 70;
  const CONNECTION_DIST = 130;
  const MOUSE_RADIUS = 100;

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.radius = Math.random() * 2 + 1;
      this.opacity = Math.random() * 0.4 + 0.2;
      this.hue = Math.random() > 0.5 ? 215 : 190;
    }
    update() {
      const dx = this.x - mouseX;
      const dy = this.y - mouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MOUSE_RADIUS && dist > 0) {
        const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS * 0.02;
        this.vx += (dx / dist) * force;
        this.vy += (dy / dist) * force;
      }
      this.vx *= 0.99;
      this.vy *= 0.99;
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < -10) this.x = canvas.width + 10;
      if (this.x > canvas.width + 10) this.x = -10;
      if (this.y < -10) this.y = canvas.height + 10;
      if (this.y > canvas.height + 10) this.y = -10;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${this.hue}, 85%, 60%, ${this.opacity})`;
      ctx.fill();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECTION_DIST) {
          const opacity = (1 - dist / CONNECTION_DIST) * 0.12;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `hsla(215, 80%, 65%, ${opacity})`;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(animate);
  }
  animate();
}

// ── FeFET Layer Interactions (Hero Section Stack) ──
function initFeFETInteractions() {
  const layers = document.querySelectorAll('.fefet-layer');
  const tooltip = document.getElementById('layer-tooltip');
  const tooltipTitle = document.getElementById('tooltip-title');
  const tooltipDesc = document.getElementById('tooltip-desc');

  const layerInfo = {
    metal: { title: 'Metal Gate (TiN)', desc: 'Top electrode applying programming and erase voltage sweeps.' },
    ferroelectric: { title: 'Ferroelectric Layer (HZO)', desc: 'HfZrO2 layer. Dipoles switch orientation, modifying threshold voltage.' },
    oxide: { title: 'Oxide Layer (SiO2)', desc: 'Interfacial layer where interface traps (Nit) accumulate.' },
    silicon: { title: 'Silicon Channel (p-Si)', desc: 'Source-Drain conduction channel controlled by gate electrostatic coupling.' }
  };

  layers.forEach(layer => {
    layer.addEventListener('mouseenter', () => {
      const key = layer.dataset.layer;
      const info = layerInfo[key];
      if (!info) return;

      tooltipTitle.textContent = info.title;
      tooltipDesc.textContent = info.desc;
      tooltip.classList.add('visible');

      const container = document.querySelector('.fefet-stack-container');
      const containerRect = container.getBoundingClientRect();
      const layerRect = layer.getBoundingClientRect();

      tooltip.style.left = '290px';
      tooltip.style.top = (layerRect.top - containerRect.top + layerRect.height / 2 - 35) + 'px';
    });

    layer.addEventListener('mouseleave', () => {
      tooltip.classList.remove('visible');
    });
  });
}

// ── Dipole Auto Animation (Hero Section) ──
function initDipoleAnimation() {
  const dipoles = document.querySelectorAll('#hero #dipoles .dipole-arrow');
  let up = true;
  setInterval(() => {
    up = !up;
    dipoles.forEach((d, i) => {
      setTimeout(() => {
        d.classList.toggle('up', up);
        d.classList.toggle('down', !up);
        const label = d.querySelector('.dipole-state-label');
        if (label) {
          label.textContent = up ? '1' : '0';
          label.className.baseVal = `dipole-state-label ${up ? 'bit-1' : 'bit-0'}`;
          // Counteract the parent rotation to keep the text perfectly upright
          label.style.transform = up ? 'none' : 'rotate(180deg)';
          label.style.transformOrigin = `${label.getAttribute('x')}px ${parseInt(label.getAttribute('y')) - 4}px`;
        }
      }, i * 60);
    });
  }, 4000);
}

// ── Hero Entrance Animations (GSAP) ──
function initHeroAnimations() {
  if (typeof gsap === 'undefined') {
    document.querySelectorAll('.fade-in').forEach(el => el.classList.add('visible'));
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.hero-overline', { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6 })
    .fromTo('.hero-heading', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, '-=0.4')
    .fromTo('.hero-description', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.5')
    .fromTo('.hero-ctas', { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.5 }, '-=0.4')
    .fromTo('.stat-card', { opacity: 0, y: 25, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.15 }, '-=0.3')
    .fromTo('.hero-visual', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 1.0 }, '-=0.8')
    .add(() => animateStatCounters(), '-=0.6');

  const hero = document.getElementById('hero');
  const visual = document.querySelector('.hero-visual');
  if (hero && visual) {
    hero.addEventListener('mousemove', (e) => {
      const rect = hero.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(visual, { rotateY: x * 12, rotateX: -y * 10, duration: 0.6, ease: 'power1.out' });
    });
    hero.addEventListener('mouseleave', () => {
      gsap.to(visual, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
    });
  }
}

// ── Animated Number Counter for Hero Stat Cards ──
function animateStatCounters() {
  document.querySelectorAll('.stat-value[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals) || 0;
    const unit = el.querySelector('.stat-unit');
    const unitText = unit ? unit.textContent : '';
    const duration = 1500;
    const startTime = performance.now();

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;

      if (unit) {
        el.textContent = current.toFixed(decimals);
        const newUnit = document.createElement('span');
        newUnit.className = 'stat-unit';
        newUnit.textContent = unitText;
        el.appendChild(newUnit);
      } else {
        el.textContent = Math.round(current).toLocaleString();
      }

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  });
}

/* ============================================================
   MODULE 2: DEVICE PHYSICS & FERROELECTRIC SWITCHING
   ============================================================ */
let prevVg = 0.0;
let currentVgBranch = 'prog';

function initPhysicsScreen() {
  const sliderVg = document.getElementById('slider-vg');
  const sliderTemp = document.getElementById('slider-temp-p');
  const sliderCycles = document.getElementById('slider-cycles-p');

  const tabs = document.querySelectorAll('#physics .panel-tab-btn');
  tabs.forEach(t => {
    t.addEventListener('click', () => {
      tabs.forEach(btn => btn.classList.remove('active'));
      t.classList.add('active');
      const target = t.dataset.tab;
      document.querySelectorAll('#physics .tab-content').forEach(tc => {
        tc.classList.toggle('hidden', tc.id !== `tab-${target}`);
      });
    });
  });

  const gDipoles = document.getElementById('physics-dipoles');
  let dipoleSVGs = '';
  const dipoleCoords = [
    {x: 45, y: 92}, {x: 80, y: 92}, {x: 115, y: 92}, {x: 165, y: 92}, {x: 200, y: 92}, {x: 235, y: 92}
  ];

  dipoleCoords.forEach((c, i) => {
    // Distribute vSwitch stochastically between -2.0V and +2.0V
    const vSwitch = -2.0 + (i * 4.0) / (dipoleCoords.length - 1) + (Math.random() * 0.3 - 0.15);
    dipoleSVGs += `
      <g id="p-dipole-group-${i}">
        <g class="dipole-arrow up" id="p-dipole-${i}" data-vswitch="${vSwitch}" style="transform-origin: ${c.x}px ${c.y}px;">
          <line x1="${c.x}" y1="${c.y + 7}" x2="${c.x}" y2="${c.y - 7}" stroke="#00D4FF" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="${c.x},${c.y - 10} ${c.x - 3},${c.y - 4} ${c.x + 3},${c.y - 4}" fill="#00D4FF" />
        </g>
        <text class="dipole-state-label bit-1" id="p-dipole-label-${i}" x="${c.x + 12}" y="${c.y + 4}">1</text>
      </g>
    `;
  });
  gDipoles.innerHTML = dipoleSVGs;

  const ctx = document.getElementById('chart-hysteresis').getContext('2d');
  const gridColor = document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
  const textColor = document.documentElement.getAttribute('data-theme') === 'light' ? '#4A5578' : '#94A3C4';

  chartHysteresisInstance = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        { label: 'Program sweep', data: generateHysteresisData('prog'), borderColor: '#0B5FFF', borderWidth: 2, showLine: true, pointRadius: 0 },
        { label: 'Erase sweep', data: generateHysteresisData('erase'), borderColor: '#00D4FF', borderWidth: 2, showLine: true, pointRadius: 0 },
        { label: 'Operating Point', data: [{x: 0, y: 0}], borderColor: '#FF3D71', backgroundColor: '#FF3D71', pointRadius: 7, pointHoverRadius: 9, showLine: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Gate voltage VG (V)', color: textColor }, grid: { color: gridColor }, ticks: { color: textColor }, min: -3, max: 3 },
        y: { title: { display: true, text: 'Polarization P (µC/cm²)', color: textColor }, grid: { color: gridColor }, ticks: { color: textColor }, min: -25, max: 25 }
      },
      plugins: { legend: { display: false } }
    }
  });

  sliderVg.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-vg').textContent = `${val.toFixed(1)} V`;
    SimBus.gateVoltage = val;

    if (val > prevVg) currentVgBranch = 'prog';
    else if (val < prevVg) currentVgBranch = 'erase';
    prevVg = val;

    updatePhysicsVisuals();
  });

  sliderTemp.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-temp-p').textContent = `${val.toFixed(0)}°C`;
    SimBus.temperature = val;
    SimBus.update();
  });

  sliderCycles.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    const expCycles = Math.round(Math.pow(10, val));
    document.getElementById('val-cycles-p').innerHTML = `10<sup>${val.toFixed(2)}</sup> cycles`;
    SimBus.cycles = expCycles;
    SimBus.update();
  });

  SimBus.subscribe(() => {
    sliderTemp.value = SimBus.temperature;
    document.getElementById('val-temp-p').textContent = `${SimBus.temperature.toFixed(0)}°C`;

    const logCycles = Math.log10(SimBus.cycles);
    sliderCycles.value = logCycles;
    document.getElementById('val-cycles-p').innerHTML = `10<sup>${logCycles.toFixed(2)}</sup> cycles`;

    chartHysteresisInstance.data.datasets[0].data = generateHysteresisData('prog');
    chartHysteresisInstance.data.datasets[1].data = generateHysteresisData('erase');
    
    const rhoVal = 1.0e3 * (1 + SimBus.nit / 1.0e10);
    document.getElementById('eq-rho').textContent = `${rhoVal.toExponential(1)} Ω·m`;

    updatePhysicsVisuals();
  });

  updatePhysicsVisuals();
}

function generateHysteresisData(branch) {
  const points = [];
  const Psat = 20 * (SimBus.memoryWindow / 0.75);
  const Vc = 1.0 * (SimBus.memoryWindow / 0.75);
  const delta = 0.8;

  if (branch === 'prog') {
    for (let v = -3.0; v <= 3.01; v += 0.1) {
      const p = Psat * Math.tanh((v - Vc) / delta);
      points.push({x: v, y: p});
    }
  } else {
    for (let v = 3.0; v >= -3.01; v -= 0.1) {
      const p = Psat * Math.tanh((v + Vc) / delta);
      points.push({x: v, y: p});
    }
  }
  return points;
}

function updatePhysicsVisuals() {
  const vg = SimBus.gateVoltage;
  const Psat = 20 * (SimBus.memoryWindow / 0.75);
  const Vc = 1.0 * (SimBus.memoryWindow / 0.75);
  const delta = 0.8;

  let p = 0;
  if (currentVgBranch === 'prog') {
    p = Psat * Math.tanh((vg - Vc) / delta);
  } else {
    p = Psat * Math.tanh((vg + Vc) / delta);
  }

  if (chartHysteresisInstance) {
    chartHysteresisInstance.data.datasets[2].data = [{x: vg, y: p}];
    chartHysteresisInstance.update('none');
  }

  const dipoleNodes = document.querySelectorAll('#physics-dipoles .dipole-arrow');
  dipoleNodes.forEach(node => {
    const id = node.id.split('-').pop();
    const vSwitch = parseFloat(node.dataset.vswitch);
    let targetAngle = 0;
    if (currentVgBranch === 'prog') {
      if (vg > vSwitch) targetAngle = 180;
    } else {
      if (vg > -vSwitch) targetAngle = 180;
    }
    node.style.transform = `rotate(${targetAngle}deg)`;

    // Update the corresponding state text label sibling
    const label = document.getElementById(`p-dipole-label-${id}`);
    if (label) {
      const isUp = targetAngle === 0;
      label.textContent = isUp ? '1' : '0';
      label.className.baseVal = `dipole-state-label ${isUp ? 'bit-1' : 'bit-0'}`;
    }
  });
}

/* ============================================================
   MODULE 3: PARALLEL SIMULATION ENGINE
   ============================================================ */
function initParallelSimScreen() {
  const btnRun = document.getElementById('btn-run-parallel-sim');
  btnRun.addEventListener('click', () => {
    if (SimBus.marchRunning) return;
    runParallelSimulation();
  });
}

function runParallelSimulation() {
  const btnRun = document.getElementById('btn-run-parallel-sim');
  const statusDot = document.querySelector('.status-dot');
  const statusText = document.getElementById('parallel-sim-status');

  const tcadPct = document.getElementById('tcad-pct');
  const tcadFill = document.getElementById('tcad-fill');
  const tcadConsole = document.getElementById('tcad-console');

  const specPct = document.getElementById('spectre-pct');
  const specFill = document.getElementById('spectre-fill');
  const specConsole = document.getElementById('spectre-console');

  const tcadLogs = [
    { pct: 0, text: '[Sentaurus] Initializing trap-aware Physical Model Interface (PMI)...', type: 'system' },
    { pct: 5, text: '[Sentaurus] Compiling custom C++ user-defined recombination rates...', type: 'info' },
    { pct: 15, text: '[Sentaurus] Generating finite element mesh for MFIS structure...', type: 'info' },
    { pct: 25, text: '[Sentaurus] Mesh ready: 14028 nodes, 27492 elements.', type: 'success' },
    { pct: 35, text: '[Sentaurus] Launching Ginzburg-Landau-Poisson solver...', type: 'info' },
    { pct: 45, text: `[Sentaurus] Interface traps: Nit = ${SimBus.nit.toExponential(2)} cm^-2`, type: 'warning' },
    { pct: 55, text: '[Sentaurus] Solving drift-diffusion transport equations...', type: 'info' },
    { pct: 65, text: '  -- Newton iterations converged. Residue < 1e-6', type: 'system' },
    { pct: 75, text: '[Sentaurus] Sweeping VG (-3V to +3V). Extracting Id-Vg characteristics...', type: 'info' },
    { pct: 85, text: `[Sentaurus] Parameters: Vth_prog = ${SimBus.vthProg.toFixed(2)}V, Vth_erase = ${SimBus.vthErase.toFixed(2)}V`, type: 'success' },
    { pct: 95, text: `[Sentaurus] Memory Window: MW = ${SimBus.memoryWindow.toFixed(2)}V`, type: 'success' },
    { pct: 100, text: '[Sentaurus] Simulation complete. Logs written to sentaurus_run.log', type: 'success' }
  ];

  const specLogs = [
    { pct: 0, text: '[Spectre] Loading SPICE circuit testbench netlist...', type: 'system' },
    { pct: 10, text: "[Spectre] Parsing compact model 'fefet_compact.va'...", type: 'info' },
    { pct: 20, text: '[Spectre] Verilog-A model compiled successfully.', type: 'success' },
    { pct: 35, text: `[Spectre] Thermal model: Temp = ${SimBus.temperature.toFixed(0)}°C...`, type: 'info' },
    { pct: 45, text: '[Spectre] Initializing DC Operating Point solver...', type: 'info' },
    { pct: 55, text: '  -- Matrix solvers converged.', type: 'system' },
    { pct: 68, text: '[Spectre] Running DC sweeps... Evaluating polarization dynamics...', type: 'info' },
    { pct: 80, text: '[Spectre] Running transient write/read sequences...', type: 'info' },
    { pct: 90, text: `[Spectre] Parameter regression matching Vth...`, type: 'warning' },
    { pct: 95, text: `[Spectre] Extracted: Ion = ${SimBus.ion.toExponential(2)}A, Ioff = ${SimBus.ioff.toExponential(2)}A`, type: 'success' },
    { pct: 100, text: '[Spectre] Spectre run completed. Waveform database generated.', type: 'success' }
  ];

  btnRun.disabled = true;
  statusDot.classList.add('active');
  statusText.textContent = 'Simulating...';

  tcadConsole.innerHTML = '';
  specConsole.innerHTML = '';
  document.querySelectorAll('.sim-step').forEach(s => {
    s.classList.remove('active', 'done');
  });

  let progress = 0;
  let logIdxT = 0;
  let logIdxS = 0;

  const interval = setInterval(() => {
    progress += 2;
    if (progress > 100) progress = 100;

    tcadPct.textContent = `${progress}%`;
    tcadFill.style.width = `${progress}%`;
    specPct.textContent = `${progress}%`;
    specFill.style.width = `${progress}%`;

    while (logIdxT < tcadLogs.length && tcadLogs[logIdxT].pct <= progress) {
      appendConsoleLine(tcadConsole, tcadLogs[logIdxT].text, tcadLogs[logIdxT].type);
      logIdxT++;
    }

    while (logIdxS < specLogs.length && specLogs[logIdxS].pct <= progress) {
      appendConsoleLine(specConsole, specLogs[logIdxS].text, specLogs[logIdxS].type);
      logIdxS++;
    }

    updateSimStepIndicators(progress);

    if (progress >= 100) {
      clearInterval(interval);
      statusDot.classList.remove('active');
      statusText.textContent = 'Solve Complete';
      btnRun.disabled = false;
      SimBus.update();
    }
  }, 100);
}

/* ============================================================
   MODULE 4: LIVE TELEMETRY GRAPHS
   ============================================================ */
function initTelemetryGraphsScreen() {
  const sliderTemp = document.getElementById('slider-temp-g');
  const sliderCycles = document.getElementById('slider-cycles-g');
  const sliderNit = document.getElementById('slider-nit-g');

  const gridColor = document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
  const textColor = document.documentElement.getAttribute('data-theme') === 'light' ? '#4A5578' : '#94A3C4';

  chartIdVgInstance = new Chart(document.getElementById('chart-idvg').getContext('2d'), {
    type: 'line',
    data: {
      datasets: [
        { label: 'Erase State', data: [], borderColor: '#0B5FFF', borderWidth: 2, pointRadius: 0, fill: false },
        { label: 'Program State', data: [], borderColor: '#00D4FF', borderWidth: 2, pointRadius: 0, fill: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { min: -1.5, max: 2.5, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'V_G (V)', color: textColor } },
        y: { type: 'logarithmic', min: 1e-12, max: 1e-3, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'I_D (A)', color: textColor } }
      },
      plugins: { legend: { display: true, labels: { color: textColor } } }
    }
  });

  chartIdVdInstance = new Chart(document.getElementById('chart-idvd').getContext('2d'), {
    type: 'line',
    data: {
      datasets: [
        { label: 'VG = 3.0V', data: [], borderColor: '#0B5FFF', borderWidth: 2, pointRadius: 0, fill: false },
        { label: 'VG = 2.0V', data: [], borderColor: '#00D4FF', borderWidth: 2, pointRadius: 0, fill: false },
        { label: 'VG = 1.0V', data: [], borderColor: '#FF3D71', borderWidth: 2, pointRadius: 0, fill: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { min: 0, max: 1.5, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'V_D (V)', color: textColor } },
        y: { min: 0, max: 1.5e-4, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'I_D (A)', color: textColor } }
      },
      plugins: { legend: { display: true, labels: { color: textColor } } }
    }
  });

  chartMwInstance = new Chart(document.getElementById('chart-mw-collapse').getContext('2d'), {
    type: 'line',
    data: {
      datasets: [
        { label: 'Model curve', data: [], borderColor: '#0B5FFF', borderWidth: 2, pointRadius: 0, fill: false },
        { label: 'Current cycles', data: [], borderColor: '#FF3D71', backgroundColor: '#FF3D71', pointRadius: 6, showLine: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { type: 'logarithmic', min: 1000, max: 100000, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'Cycles', color: textColor } },
        y: { min: 0, max: 1.0, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'Memory Window (V)', color: textColor } }
      },
      plugins: { legend: { display: false } }
    }
  });

  chartVthInstance = new Chart(document.getElementById('chart-vth-shift').getContext('2d'), {
    type: 'line',
    data: {
      datasets: [
        { label: 'Fitted model', data: [], borderColor: '#00D4FF', borderWidth: 2, pointRadius: 0, fill: false },
        { label: 'TCAD Data', data: [{x: 1000, y: 0.52}, {x: 10000, y: 0.49}, {x: 100000, y: 0.44}], borderColor: '#0B5FFF', backgroundColor: '#0B5FFF', pointRadius: 6, showLine: false },
        { label: 'Current State', data: [], borderColor: '#FF3D71', backgroundColor: '#FF3D71', pointRadius: 7, showLine: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { type: 'logarithmic', min: 1000, max: 100000, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'Cycles', color: textColor } },
        y: { min: 0.35, max: 0.60, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'Threshold Voltage Vth (V)', color: textColor } }
      },
      plugins: { legend: { display: false } }
    }
  });

  sliderTemp.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-temp-g').textContent = `${val.toFixed(0)}°C`;
    SimBus.temperature = val;
    SimBus.update();
  });

  sliderCycles.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    const expCycles = Math.round(Math.pow(10, val));
    document.getElementById('val-cycles-g').innerHTML = `10<sup>${val.toFixed(2)}</sup>`;
    SimBus.cycles = expCycles;
    SimBus.update();
  });

  sliderNit.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    const trapVal = Math.pow(10, val);
    document.getElementById('val-nit-g').textContent = `${trapVal.toExponential(2)} cm⁻²`;
    SimBus.nit = trapVal;
    SimBus.update();
  });

  SimBus.subscribe(() => {
    sliderTemp.value = SimBus.temperature;
    document.getElementById('val-temp-g').textContent = `${SimBus.temperature.toFixed(0)}°C`;

    const logCycles = Math.log10(SimBus.cycles);
    sliderCycles.value = logCycles;
    document.getElementById('val-cycles-g').innerHTML = `10<sup>${logCycles.toFixed(2)}</sup>`;

    const logNit = Math.log10(SimBus.nit);
    sliderNit.value = logNit;
    document.getElementById('val-nit-g').textContent = `${SimBus.nit.toExponential(2)} cm⁻²`;

    updateTelemetryCharts();
  });

  updateTelemetryCharts();
}

/* ============================================================
   MODULE 5: PARAMETER EXTRACTION
   ============================================================ */
function initExtractionScreen() {
  SimBus.subscribe(() => {
    const shift = SimBus.VTH_0 - SimBus.vth;
    document.getElementById('fv-vth').textContent = shift >= 0 ? `+${shift.toFixed(3)}` : shift.toFixed(3);
    document.getElementById('fv-cycles').innerHTML = `10<sup>${Math.log10(SimBus.cycles).toFixed(2)}</sup>`;
    document.getElementById('fv-temp').textContent = SimBus.temperature.toFixed(0);
    document.getElementById('fv-writes').textContent = SimBus.nWrites;

    document.getElementById('table-val-nit').textContent = `${SimBus.nit.toExponential(2)} cm⁻²`;
    document.getElementById('table-val-temp').textContent = `${SimBus.temperature.toFixed(0)}°C`;
    document.getElementById('table-val-cycles').textContent = SimBus.cycles.toLocaleString();
    document.getElementById('table-val-writes').textContent = SimBus.nWrites;
  });
}

/* ============================================================
   MODULE 6: RTL CORE CONSTRUCTS
   ============================================================ */
function initRtlScreen() {
  const btnBuild = document.getElementById('btn-build-array');
  btnBuild.addEventListener('click', () => {
    runRtlArraySynthesis();
  });
}

function runRtlArraySynthesis() {
  const visual = document.getElementById('rtl-synthesis-visual');
  const consoleEl = document.getElementById('rtl-console');
  const cellCount = document.getElementById('rtl-cell-count');
  const arraySize = document.getElementById('rtl-array-size');
  const synthStatus = document.getElementById('rtl-synthesis-status');

  visual.innerHTML = '';
  consoleEl.innerHTML = '';
  synthStatus.textContent = 'Synthesizing...';

  // Seed cell
  const seed = document.createElement('div');
  seed.className = 'rtl-cell-clone single';
  seed.textContent = 'FE';
  visual.appendChild(seed);

  const logs = [
    { delay: 0, text: '[Genus] Synthesizing memory array hierarchy...', type: 'system' },
    { delay: 800, text: '[Genus] Replicating memory cell core... Instantiating 8-bit row.', cells: 8, size: '8 × 1 bit', type: 'info' },
    { delay: 1800, text: '[Genus] Row decoder logic compiled. Expanding grid to 64 cells.', cells: 64, size: '8 × 8 bits', type: 'info' },
    { delay: 2800, text: '[Genus] Matrix column multiplexers built. Expanding grid to 512 cells.', cells: 512, size: '64 × 8 bits', type: 'info' },
    { delay: 3800, text: '[Genus] Array compilation complete: 4096 memory cells, 64×64 core.', cells: 4096, size: '64 × 64 bits', type: 'success' },
    { delay: 4400, text: '[Genus] Synthesis verification: GDSII written. Timing clean: 1.25GHz.', type: 'success' }
  ];

  logs.forEach(log => {
    setTimeout(() => {
      appendConsoleLine(consoleEl, log.text, log.type);
      if (log.cells) {
        cellCount.textContent = `${log.cells} Cells`;
        arraySize.textContent = log.size;
        replicateRtlCells(visual, log.cells);
      }
      if (log.delay === 4400) {
        synthStatus.textContent = 'Synthesis Clean';
        lucide.createIcons();
      }
    }, log.delay);
  });
}

function replicateRtlCells(container, count) {
  container.innerHTML = '';
  // Limit rendered nodes for performance to ~144 cells, fitting perfectly in visual card
  const displayCount = Math.min(256, count);
  const side = Math.sqrt(displayCount);
  const containerWidth = container.clientWidth;
  const cellSize = Math.floor((containerWidth - 40) / side);

  container.style.display = 'grid';
  container.style.gridTemplateColumns = `repeat(${side}, ${cellSize}px)`;
  container.style.gap = '2px';
  container.style.justifyContent = 'center';

  for (let i = 0; i < displayCount; i++) {
    const box = document.createElement('div');
    box.className = 'rtl-cell-clone mini';
    
    // Color mapping based on cell state logic
    const index = Math.floor(Math.random() * 4096);
    const cellState = SimBus.grid[index] || { fault: null, vth: 0.52 };
    if (cellState.fault) {
      box.classList.add('faulty');
    } else if (cellState.vth < 0.45) {
      box.classList.add('degraded');
    }
    
    container.appendChild(box);
  }
}

/* ============================================================
   MODULE 7: INTERACTIVE Memory Array Wafer Core
   ============================================================ */
function initGridData() {
  SimBus.grid = [];
  const vthNom = SimBus.vth;
  for (let r = 0; r < 64; r++) {
    for (let c = 0; c < 64; c++) {
      // Spatial Wafer variation offset
      const noise = ((r * 13 + c * 37) % 100) / 2500 - 0.02;
      const cellVth = vthNom + noise;
      const cellCycles = SimBus.cycles * (1 + ((r * 17 + c * 23) % 20 / 200 - 0.05));
      SimBus.grid.push({
        r: r, c: c,
        addr: '0x' + (r * 64 + c).toString(16).toUpperCase().padStart(3, '0'),
        vth: cellVth,
        cycles: cellCycles,
        nit: SimBus.nit,
        state: Math.random() > 0.5 ? 1 : 0,
        fault: null
      });
    }
  }
}

function updateGridFromStress() {
  const vthNom = SimBus.vth;
  SimBus.grid.forEach(cell => {
    const noise = ((cell.r * 13 + cell.c * 37) % 100) / 2500 - 0.02;
    cell.vth = vthNom + noise;
    cell.nit = SimBus.nit;
    cell.cycles = SimBus.cycles * (1 + ((cell.r * 17 + cell.c * 23) % 20 / 200 - 0.05));
    // Propagate physics stress to fault stochastics
    if (cell.fault === null && cell.cycles > 5e4) {
      // stochastically inject PPF/SDRF at high endurance
      if (Math.random() < 0.005) cell.fault = 'SDRF';
      else if (Math.random() < 0.003) cell.fault = 'PPF';
    }
  });
}

function initMemoryArrayScreen() {
  const canvas = document.getElementById('memory-canvas');
  if (!canvas) return;

  let pinnedCell = null;

  const modeButtons = document.querySelectorAll('.map-mode-btn');
  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      modeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      SimBus.gridMode = btn.dataset.mode;
      drawCoreCanvas('memory-canvas', pinnedCell);
    });
  });

  // Track clicks to pin cell details
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x / rect.width) * 64);
    const r = Math.floor((y / rect.height) * 64);

    if (r >= 0 && r < 64 && c >= 0 && c < 64) {
      const cell = SimBus.grid[r * 64 + c];
      if (pinnedCell && pinnedCell.r === r && pinnedCell.c === c) {
        pinnedCell = null; // Toggle unpin
      } else {
        pinnedCell = { r, c };
      }
      updateCellInspector(cell);
      drawCoreCanvas('memory-canvas', pinnedCell);
    }
  });

  // Track hovers
  canvas.addEventListener('mousemove', (e) => {
    if (pinnedCell) return; // Prevent updates if a cell is pinned
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x / rect.width) * 64);
    const r = Math.floor((y / rect.height) * 64);

    if (r >= 0 && r < 64 && c >= 0 && c < 64) {
      const cell = SimBus.grid[r * 64 + c];
      updateCellInspector(cell);
      drawCoreCanvas('memory-canvas', { r, c });
    }
  });

  canvas.addEventListener('mouseleave', () => {
    drawCoreCanvas('memory-canvas', pinnedCell);
  });

  // Set default cell details on load
  const defaultCell = SimBus.grid[0];
  if (defaultCell) {
    updateCellInspector(defaultCell);
  }

  drawCoreCanvas('memory-canvas');
}

function updateCellInspector(cell) {
  document.getElementById('insp-coord').textContent = `Row ${cell.r}, Col ${cell.c}`;
  document.getElementById('insp-addr').textContent = cell.addr;
  document.getElementById('insp-vth').textContent = `${cell.vth.toFixed(3)} V`;
  
  // MW collapses stochastically with Nit
  const cellMW = Math.max(0.15, SimBus.memoryWindow + (cell.vth - SimBus.vth));
  document.getElementById('insp-mw').textContent = `${cellMW.toFixed(2)} V`;
  document.getElementById('insp-nit').textContent = `${cell.nit.toExponential(2)} cm⁻²`;
  document.getElementById('insp-cycles').textContent = Math.round(cell.cycles).toLocaleString();

  const statusEl = document.getElementById('insp-status');
  statusEl.className = 'i-val badge-status';
  if (cell.fault) {
    statusEl.textContent = cell.fault;
    statusEl.classList.add('faulty');
  } else if (cell.vth < 0.46) {
    statusEl.textContent = 'DEGRADED';
    statusEl.classList.add('degraded');
  } else {
    statusEl.textContent = 'HEALTHY';
    statusEl.classList.add('healthy');
  }
}

function drawCoreCanvas(canvasId, hoverCell = null, scanCell = null) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const cSize = size / 64;

  ctx.clearRect(0, 0, size, size);

  // Force map mode for specific testing screens to show faults/scans clearly
  let mode = SimBus.gridMode;
  if (canvasId === 'fault-canvas' || canvasId === 'march-canvas') {
    mode = 'faults';
  }

  for (let r = 0; r < 64; r++) {
    for (let c = 0; c < 64; c++) {
      const cell = SimBus.grid[r * 64 + c];
      let color = '#0B5FFF';

      if (mode === 'vth') {
        const ratio = (cell.vth - 0.35) / 0.25;
        color = interpolateColor('#FFB300', '#0B5FFF', Math.max(0, Math.min(1, ratio)));
      } else if (mode === 'cycles') {
        const ratio = Math.log10(cell.cycles) / 5;
        color = interpolateColor('#FFB300', '#0B5FFF', 1 - ratio);
      } else if (mode === 'faults') {
        if (cell.fault) {
          // If March canvas, color cells with failures as red, others greyed out until detected
          if (canvasId === 'march-canvas') {
            color = cell.failed ? '#FF3D71' : 'rgba(11,95,255,0.15)';
          } else {
            color = '#FF3D71'; // Red for injected faults
          }
        } else {
          color = 'rgba(11,95,255,0.15)';
        }
      }

      if (scanCell && scanCell.r === r && scanCell.c === c) {
        color = '#00D4FF'; // Cyan scan cursor
      }

      ctx.fillStyle = color;
      ctx.fillRect(c * cSize + 0.5, r * cSize + 0.5, cSize - 1, cSize - 1);
    }
  }

  if (hoverCell) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hoverCell.c * cSize, hoverCell.r * cSize, cSize, cSize);
  }
}

function interpolateColor(color1, color2, factor) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  const r = Math.round(c1.r + factor * (c2.r - c1.r));
  const g = Math.round(c1.g + factor * (c2.g - c1.g));
  const b = Math.round(c1.b + factor * (c2.b - c1.b));
  return `rgb(${r}, ${g}, ${b})`;
}

function hexToRgb(hex) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

/* ============================================================
   MODULE 8: MARCH ALGORITHM VISUALIZATION TESTER
   ============================================================ */
let marchInterval = null;

function initMarchTestScreen() {
  const btnRun = document.getElementById('btn-run-march');
  const btnPause = document.getElementById('btn-pause-march');

  btnRun.addEventListener('click', () => {
    if (SimBus.marchRunning) {
      // Pause action
      clearInterval(marchInterval);
      SimBus.marchRunning = false;
      btnRun.innerHTML = '<i data-lucide="play"></i> Resume March';
      btnPause.disabled = true;
      lucide.createIcons();
    } else {
      runMarchMemoryTest();
    }
  });
}

function runMarchMemoryTest() {
  const btnRun = document.getElementById('btn-run-march');
  const btnPause = document.getElementById('btn-pause-march');
  const consoleEl = document.getElementById('march-console');
  const algSelect = document.getElementById('march-algorithm-select');
  const speedSlider = document.getElementById('march-speed-slider');

  SimBus.marchRunning = true;
  btnRun.innerHTML = '<i data-lucide="pause"></i> Pause March';
  btnPause.disabled = false;
  lucide.createIcons();

  consoleEl.innerHTML = '';
  appendConsoleLine(consoleEl, `[Tester] Starting sequence ${algSelect.value}...`, 'system');

  // Reset failed markers
  SimBus.grid.forEach(cell => cell.failed = false);

  let cellIdx = 0;
  let opStep = 0;
  let faultsCount = 0;
  
  // Define March C- logic loops
  // M0: w0 (up); M1: r0, w1 (up); M2: r1, w0 (up); M3: r0, w1 (down); M4: r1, w0 (down); M5: r0 (up)
  const phases = [
    { label: 'w0', dir: 'up', ops: [{type: 'w', data: 0}] },
    { label: 'r0,w1', dir: 'up', ops: [{type: 'r', data: 0}, {type: 'w', data: 1}] },
    { label: 'r1,w0', dir: 'up', ops: [{type: 'r', data: 1}, {type: 'w', data: 0}] },
    { label: 'r0,w1', dir: 'down', ops: [{type: 'r', data: 0}, {type: 'w', data: 1}] },
    { label: 'r1,w0', dir: 'down', ops: [{type: 'r', data: 1}, {type: 'w', data: 0}] },
    { label: 'r0', dir: 'up', ops: [{type: 'r', data: 0}] }
  ];

  let currentPhaseIdx = 0;
  const speedVal = parseInt(speedSlider.value);
  // Speed mapping: 1 -> 250ms/cell, 2 -> 20ms/cell, 3 -> 1ms/cell (block sweeps)
  const intervalTime = speedVal === 1 ? 150 : speedVal === 2 ? 8 : 1;
  const cellsPerTick = speedVal === 3 ? 32 : 1;

  marchInterval = setInterval(() => {
    if (!SimBus.marchRunning) return;

    for (let k = 0; k < cellsPerTick; k++) {
      const phase = phases[currentPhaseIdx];
      // compute address index
      const address = phase.dir === 'up' ? cellIdx : 4095 - cellIdx;
      const r = Math.floor(address / 64);
      const c = address % 64;
      const cell = SimBus.grid[address];

      // Execute current op inside phase
      const op = phase.ops[opStep];
      document.getElementById('march-curr-coord').textContent = `R${r}, C${c}`;
      document.getElementById('march-curr-op').textContent = `${op.type.toUpperCase()}${op.data} (${phase.label})`;

      if (op.type === 'w') {
        cell.state = op.data;
      } else {
        // Read & check against faults
        let readVal = cell.state;
        
        // Evaluate Fault Primitives stochastics
        if (cell.fault === 'PPF') {
          // Weak polarization causes intermittent read collapse
          if (Math.random() < 0.35) readVal = 1 - op.data;
        } else if (cell.fault === 'SDRF') {
          // Temperature dependent read failure
          if (SimBus.temperature > 90 && Math.random() < 0.6) {
            readVal = 1 - op.data;
          }
        } else if (cell.fault === 'DIRF') {
          // Data instability read failure: write history collapse
          if (Math.random() < 0.4) readVal = 1 - op.data;
        }

        if (readVal !== op.data) {
          // Mismatch
          faultsCount++;
          cell.failed = true; // Flag failed for real-time visualization!
          document.getElementById('march-faults-logged').textContent = faultsCount;
          appendConsoleLine(consoleEl, `[ERR] Mismatch @ ${cell.addr} (R${r},C${c}): Exp ${op.data}, Read ${readVal}. [Fault: ${cell.fault || 'Degradation drift'}]`, 'error');
        }
      }

      // Draw scanner outline on march canvas
      if (speedVal < 3 || cellIdx % 32 === 0) {
        drawCoreCanvas('march-canvas', null, { r, c });
      }

      // Increment index steps
      opStep++;
      if (opStep >= phase.ops.length) {
        opStep = 0;
        cellIdx++;
      }

      if (cellIdx >= 4096) {
        cellIdx = 0;
        currentPhaseIdx++;
        if (currentPhaseIdx >= phases.length) {
          // March Done
          clearInterval(marchInterval);
          SimBus.marchRunning = false;
          btnRun.innerHTML = '<i data-lucide="play"></i> Start March Test';
          btnPause.disabled = true;
          lucide.createIcons();
          
          // Calculate and record coverage
          const totalFaults = SimBus.grid.filter(cl => cl.fault !== null).length;
          const detected = faultsCount;
          SimBus.coverage = totalFaults > 0 ? Math.min(100, Math.round((detected / totalFaults) * 100)) : 100;
          SimBus.update();

          appendConsoleLine(consoleEl, `[Tester] Test Complete. Injected: ${totalFaults}, Detected: ${detected}. Coverage: ${SimBus.coverage}%`, 'success');
          drawCoreCanvas('march-canvas');
          break;
        } else {
          appendConsoleLine(consoleEl, `[Tester] Navigating to Phase ${currentPhaseIdx + 1}: ${phases[currentPhaseIdx].label} (${phases[currentPhaseIdx].dir})`, 'info');
        }
      }
    }
  }, intervalTime);
}

/* ============================================================
   MODULE 9: FAULT INJECTION WORKSPACE
   ============================================================ */
let activeFaultToPaint = 'PPF';
let paintModeActive = false;

function initFaultInjectionScreen() {
  const canvas = document.getElementById('fault-canvas');
  const btnTogglePaint = document.getElementById('btn-toggle-paint');
  const btnClear = document.getElementById('btn-clear-faults');
  const injectBtns = document.querySelectorAll('.fault-inject-btn');

  const faultDetails = {
    PPF: {
      title: 'Partial Polarization Failure (PPF)',
      desc: 'Physical Cause: Severe trapping (Nit) screens the gate fields, preventing HZO domain switching.<br><br>Behavior: Cell struggles to hold a logic \'1\' state, stochastically reading as \'0\'.'
    },
    SDRF: {
      title: 'Stability-Dependent Read Failure (SDRF)',
      desc: 'Physical Cause: Thermally activated trap detrapping at elevated temperatures (T > 85°C).<br><br>Behavior: Polarization state becomes unstable during read stress, stochastically flipping the stored bit value.'
    },
    DIRF: {
      title: 'Data Instability Read Failure (DIRF)',
      desc: 'Physical Cause: Write endurance fatigue (10^5 cycles) weakens the coercive field of HZO domains.<br><br>Behavior: Stored state decays stochastically after successive read operations.'
    },
    CDF: {
      title: 'Coupled Degradation Fault (CDF)',
      desc: 'Physical Cause: Localized oxide breakdown coupling adjacent memory cell gate structures.<br><br>Behavior: Operations on neighboring cells stochastically alter or flip the target cell\'s state.'
    }
  };

  // Selector
  injectBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      injectBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFaultToPaint = btn.dataset.fault;

      const details = faultDetails[activeFaultToPaint];
      if (details) {
        document.getElementById('fault-info-title').textContent = details.title;
        document.getElementById('fault-info-desc').innerHTML = details.desc;
      }
    });
  });

  // Toggle paint brush
  btnTogglePaint.addEventListener('click', () => {
    paintModeActive = !paintModeActive;
    btnTogglePaint.classList.toggle('active', paintModeActive);
    btnTogglePaint.innerHTML = paintModeActive ? '<i data-lucide="brush"></i> Manual Paint Mode: ON' : '<i data-lucide="brush"></i> Manual Paint Mode: OFF';
    lucide.createIcons();
  });

  // Draw/Paint logic (Click and drag with preventDefault to avoid browser image dragging)
  let isDrawing = false;

  canvas.addEventListener('mousedown', (e) => {
    if (!paintModeActive) return;
    e.preventDefault();
    isDrawing = true;
    paintCellAt(e);
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!paintModeActive || !isDrawing) return;
    e.preventDefault();
    paintCellAt(e);
  });

  window.addEventListener('mouseup', () => {
    if (isDrawing) {
      isDrawing = false;
      SimBus.update();
    }
  });

  function paintCellAt(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x / rect.width) * 64);
    const r = Math.floor((y / rect.height) * 64);

    if (r >= 0 && r < 64 && c >= 0 && c < 64) {
      const idx = r * 64 + c;
      SimBus.grid[idx].fault = activeFaultToPaint;
      drawCoreCanvas('fault-canvas');
    }
  }

  // Clear faults
  btnClear.addEventListener('click', () => {
    SimBus.grid.forEach(cell => {
      cell.fault = null;
      cell.failed = false;
    });
    SimBus.coverage = null;
    SimBus.update();
    drawCoreCanvas('fault-canvas');
  });

  drawCoreCanvas('fault-canvas');
}

/* ============================================================
   MODULE 10: VALIDATION
   ============================================================ */
function initValidationScreen() {
  SimBus.subscribe(() => {
    const totalInjected = SimBus.grid.filter(c => c.fault !== null).length;
    // Observed detections
    const detected = Math.round(totalInjected * (SimBus.coverage ? SimBus.coverage / 100 : 0.65 + Math.random() * 0.1));
    const escaped = totalInjected - detected;

    document.getElementById('val-count-expected').textContent = totalInjected;
    document.getElementById('val-count-observed').textContent = detected;
    document.getElementById('val-tp').textContent = detected;
    document.getElementById('val-fn').textContent = escaped;
    document.getElementById('val-active-alg').textContent = SimBus.selectedMarchTest;

    const covVal = SimBus.coverage !== null ? SimBus.coverage : 0;
    document.getElementById('val-coverage-text').textContent = `${covVal}%`;

    // Update gauge arc length
    const circle = document.getElementById('val-coverage-circle');
    const radius = circle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (covVal / 100) * circumference;
    circle.style.strokeDashoffset = offset;
  });
}

/* ============================================================
   MODULE 11: DATASET GENERATOR
   ============================================================ */
function initDatasetGeneratorScreen() {
  const btnGen = document.getElementById('btn-generate-dataset');
  btnGen.addEventListener('click', () => {
    generateMLDataset();
  });
}

function generateMLDataset() {
  const tbody = document.getElementById('dataset-tbody');
  const counterVal = document.getElementById('dataset-samples-count');
  const btnGen = document.getElementById('btn-generate-dataset');

  btnGen.disabled = true;
  tbody.innerHTML = '';
  
  let count = 0;
  const maxSamples = 120; // rendered rows limit for performance, counting up to 3120
  
  const interval = setInterval(() => {
    count += 3;
    if (count > 3120) count = 3120;

    counterVal.textContent = `${count} / 3120`;

    // Append table rows
    if (tbody.children.length < maxSamples) {
      const tr = document.createElement('tr');
      
      const vthShift = (Math.random() * 0.15).toFixed(3);
      const cycles = Math.pow(10, 3 + Math.random() * 2).toFixed(0);
      const temp = (25 + Math.random() * 100).toFixed(0);
      const writes = Math.floor(Math.random() * 20);
      const faultTypes = ['PPF', 'SDRF', 'DIRF', 'CDF', 'Healthy'];
      const fault = faultTypes[Math.floor(Math.random() * faultTypes.length)];
      
      let bestTest = 'March C-';
      let adaptive = 'NO';
      
      if (temp > 90 || cycles > 50000 || fault === 'SDRF' || fault === 'DIRF') {
        bestTest = 'Proposed Adaptive';
        adaptive = 'YES';
      }

      tr.innerHTML = `
        <td>#${3120 - count}</td>
        <td>+${vthShift} V</td>
        <td>${parseInt(cycles).toLocaleString()}</td>
        <td>${temp}°C</td>
        <td>${writes}</td>
        <td><span class="badge-status ${fault === 'Healthy' ? 'healthy' : 'faulty'}">${fault}</span></td>
        <td>${bestTest}</td>
        <td><span class="badge-status ${adaptive === 'YES' ? 'faulty' : 'healthy'}">${adaptive}</span></td>
      `;
      tbody.appendChild(tr);
    }

    if (count >= 3120) {
      clearInterval(interval);
      btnGen.disabled = false;
    }
  }, 30);
}

/* ============================================================
   MODULE 12: MACHINE LEARNING OPTIMIZER
   ============================================================ */
function initMlEngineScreen() {
  const btnGrow = document.getElementById('btn-grow-tree');
  btnGrow.addEventListener('click', () => {
    animateDecisionTree();
  });

  // Feature Importance Chart
  const ctx = document.getElementById('chart-feature-importance').getContext('2d');
  const textColor = document.documentElement.getAttribute('data-theme') === 'light' ? '#4A5578' : '#94A3C4';
  const gridColor = document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';

  chartFeatureImportanceInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Write history (Nwrites)', 'Temperature (T)', 'Endurance (Ncycles)', 'Vth Shift (ΔVth)'],
      datasets: [{
        label: 'Feature Weight',
        data: [0.31, 0.24, 0.23, 0.22],
        backgroundColor: ['#0B5FFF', '#00D4FF', '#FF3D71', '#FFB300'],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor }, max: 0.4 },
        y: { grid: { display: false }, ticks: { color: textColor } }
      },
      plugins: { legend: { display: false } }
    }
  });

  drawDecisionTreeSkeleton();
}

function drawDecisionTreeSkeleton() {
  const svg = document.getElementById('ml-tree-svg');
  if (!svg) return;
  svg.innerHTML = `
    <!-- Tree links -->
    <line x1="200" y1="30" x2="100" y2="100" class="tree-edge-line" id="edge-1-2" />
    <line x1="200" y1="30" x2="300" y2="100" class="tree-edge-line" id="edge-1-3" />
    <line x1="100" y1="100" x2="50" y2="180" class="tree-edge-line" id="edge-2-4" />
    <line x1="100" y1="100" x2="150" y2="180" class="tree-edge-line" id="edge-2-5" />
    <line x1="300" y1="100" x2="250" y2="180" class="tree-edge-line" id="edge-3-6" />
    <line x1="300" y1="100" x2="350" y2="180" class="tree-edge-line" id="edge-3-7" />

    <!-- Tree nodes -->
    <circle cx="200" cy="30" r="20" class="tree-node-circle" id="node-1" />
    <text x="200" y="33" text-anchor="middle" class="tree-node-text" font-size="8">Temp > 90?</text>

    <circle cx="100" cy="100" r="20" class="tree-node-circle" id="node-2" />
    <text x="100" y="103" text-anchor="middle" class="tree-node-text">Cycles > 5e4?</text>

    <circle cx="300" cy="100" r="20" class="tree-node-circle" id="node-3" />
    <text x="300" y="103" text-anchor="middle" class="tree-node-text">Writes > 5?</text>

    <circle cx="50" cy="180" r="16" class="tree-node-circle" id="node-4" />
    <text x="50" y="183" text-anchor="middle" class="tree-node-text" font-size="7">ADAPTIVE</text>

    <circle cx="150" cy="180" r="16" class="tree-node-circle" id="node-5" />
    <text x="150" y="183" text-anchor="middle" class="tree-node-text" font-size="7">March C-</text>

    <circle cx="250" cy="180" r="16" class="tree-node-circle" id="node-6" />
    <text x="250" y="183" text-anchor="middle" class="tree-node-text" font-size="7">ADAPTIVE</text>

    <circle cx="350" cy="180" r="16" class="tree-node-circle" id="node-7" />
    <text x="350" y="183" text-anchor="middle" class="tree-node-text" font-size="7">MATS+</text>
  `;
}

function animateDecisionTree() {
  if (typeof gsap === 'undefined') return;
  
  // reset
  document.querySelectorAll('.tree-node-circle').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.tree-edge-line').forEach(e => e.classList.remove('active'));

  const tl = gsap.timeline();
  tl.to('#node-1', { className: 'tree-node-circle active', duration: 0.3 })
    .to('#edge-1-2', { className: 'tree-edge-line active', duration: 0.3 })
    .to('#node-2', { className: 'tree-node-circle active', duration: 0.3 })
    .to('#edge-2-4', { className: 'tree-edge-line active', duration: 0.3 })
    .to('#node-4', { className: 'tree-node-circle active', duration: 0.4 })
    .to('#edge-1-3', { className: 'tree-edge-line active', duration: 0.3 }, '-=0.8')
    .to('#node-3', { className: 'tree-node-circle active', duration: 0.3 }, '-=0.5')
    .to('#edge-3-6', { className: 'tree-edge-line active', duration: 0.3 }, '-=0.2')
    .to('#node-6', { className: 'tree-node-circle active', duration: 0.4 });
}

/* ============================================================
   MODULE 13: COMPARATIVE ADAPTIVE TESTER
   ============================================================ */
function initAdaptiveScreen() {
  const btnRun = document.getElementById('btn-run-adaptive-comparison');
  btnRun.addEventListener('click', () => {
    runComparativeAdaptiveTesting();
  });
}

function runComparativeAdaptiveTesting() {
  const btnRun = document.getElementById('btn-run-adaptive-comparison');
  const tTime = document.getElementById('trad-time');
  const tPower = document.getElementById('trad-power');
  const tEscape = document.getElementById('trad-escape');
  const tBar = document.getElementById('trad-progress-bar');
  const tLog = document.getElementById('trad-status-log');

  const aTime = document.getElementById('adapt-time');
  const aPower = document.getElementById('adapt-power');
  const aEscape = document.getElementById('adapt-escape');
  const aBar = document.getElementById('adapt-progress-bar');
  const aLog = document.getElementById('adapt-status-log');

  btnRun.disabled = true;
  tLog.innerHTML = '';
  aLog.innerHTML = '';
  tBar.style.width = '0%';
  aBar.style.width = '0%';

  appendConsoleLine(tLog, '[Traditional] Initializing global March C- core sweep...', 'system');
  appendConsoleLine(aLog, '[Adaptive] RF Classifier assessing feature vector...', 'system');

  let timeTrad = 0.0;
  let timeAdapt = 0.0;
  
  // Traditional timeline (longer execution)
  const tradInterval = setInterval(() => {
    timeTrad += 0.25;
    tTime.textContent = `${timeTrad.toFixed(2)} s`;
    const pct = (timeTrad / 8.0) * 100;
    tBar.style.width = `${pct}%`;

    if (timeTrad === 1.5) appendConsoleLine(tLog, '[Traditional] Running MATS+ (0/0) phase...', 'info');
    if (timeTrad === 3.5) appendConsoleLine(tLog, '[Traditional] Running March C- read/write loops...', 'info');
    if (timeTrad === 5.5) {
      appendConsoleLine(tLog, '[Traditional] Sweeping erase checks... Weak cells failing.', 'warning');
      tEscape.textContent = '28.8%';
    }

    if (timeTrad >= 8.0) {
      clearInterval(tradInterval);
      appendConsoleLine(tLog, '[Traditional] Testing complete. Coverage: 65.2%', 'error');
    }
  }, 250);

  // Adaptive timeline (much faster, saves 77%)
  const adaptInterval = setInterval(() => {
    timeAdapt += 0.25;
    aTime.textContent = `${timeAdapt.toFixed(2)} s`;
    const pct = (timeAdapt / 1.8) * 100;
    aBar.style.width = `${pct}%`;

    if (timeAdapt === 0.25) appendConsoleLine(aLog, '[Adaptive] RF selected: March C- dynamic subset.', 'success');
    if (timeAdapt === 0.75) appendConsoleLine(aLog, '[Adaptive] Sweeping target cycles check...', 'info');
    if (timeAdapt === 1.25) {
      appendConsoleLine(aLog, '[Adaptive] Injecting dynamic thresholds... SDRF captured.', 'success');
      aEscape.textContent = '1.8%';
      aPower.textContent = '22.5%';
    }

    if (timeAdapt >= 1.8) {
      clearInterval(adaptInterval);
      appendConsoleLine(aLog, '[Adaptive] Testing complete. Coverage: 94.1%', 'success');
      btnRun.disabled = false;
    }
  }, 250);
}

/* ============================================================
   MODULE 14: RESULTS & CONFUSION MATRIX
   ============================================================ */
function initResultsDashboardScreen() {
  const ctx = document.getElementById('chart-roc').getContext('2d');
  const textColor = document.documentElement.getAttribute('data-theme') === 'light' ? '#4A5578' : '#94A3C4';
  const gridColor = document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';

  chartRocInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
      datasets: [
        { label: 'Random Forest (AUC = 0.95)', data: [0, 0.75, 0.88, 0.92, 0.95, 0.97, 0.98, 0.99, 1.0, 1.0, 1.0], borderColor: '#0B5FFF', borderWidth: 2, fill: false, tension: 0.1 },
        { label: 'Baseline Chance', data: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0], borderColor: textColor, borderDash: [4, 4], borderWidth: 1.5, fill: false }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'False Positive Rate', color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'True Positive Rate', color: textColor } }
      },
      plugins: { legend: { display: true, labels: { color: textColor } } }
    }
  });
}

/* ============================================================
   MODULE 15: CROSS-LAYER MASTER PIPELINE GRAPH
   ============================================================ */
function initPipelineScreen() {
  const svg = document.getElementById('pipeline-svg');
  if (!svg) return;

  // Render zoomable master node layout
  svg.innerHTML = `
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#8896B3" />
      </marker>
    </defs>

    <!-- Node Groups -->
    <g class="pipe-node" data-screen="hero">
      <rect x="20" y="30" width="130" height="44" />
      <text class="pipe-node-title" x="35" y="50">1. Hero Landing</text>
      <text class="pipe-node-sub" x="35" y="62">Device abstract intro</text>
    </g>

    <g class="pipe-node" data-screen="physics">
      <rect x="200" y="30" width="130" height="44" />
      <text class="pipe-node-title" x="215" y="50">2. Device Physics</text>
      <text class="pipe-node-sub" x="215" y="62">MFIS Stack & dipoles</text>
    </g>

    <g class="pipe-node" data-screen="simulation">
      <rect x="380" y="30" width="130" height="44" />
      <text class="pipe-node-title" x="395" y="50">3. Parallel Sim</text>
      <text class="pipe-node-sub" x="395" y="62">TCAD vs SPICE solvers</text>
    </g>

    <g class="pipe-node" data-screen="graphs">
      <rect x="560" y="30" width="130" height="44" />
      <text class="pipe-node-title" x="575" y="50">4. Live Graphs</text>
      <text class="pipe-node-sub" x="575" y="62">Electrical characteristics</text>
    </g>

    <g class="pipe-node" data-screen="extraction">
      <rect x="740" y="30" width="130" height="44" />
      <text class="pipe-node-title" x="755" y="50">5. Param Extract</text>
      <text class="pipe-node-sub" x="755" y="62">Trace feature vectors</text>
    </g>

    <!-- Row 2 -->
    <g class="pipe-node" data-screen="rtl">
      <rect x="740" y="160" width="130" height="44" />
      <text class="pipe-node-title" x="755" y="180">6. RTL Build</text>
      <text class="pipe-node-sub" x="755" y="192">Replicate memory grid</text>
    </g>

    <g class="pipe-node" data-screen="array">
      <rect x="560" y="160" width="130" height="44" />
      <text class="pipe-node-title" x="575" y="180">7. Memory Array</text>
      <text class="pipe-node-sub" x="575" y="192">64x64 grid inspector</text>
    </g>

    <g class="pipe-node" data-screen="march">
      <rect x="380" y="160" width="130" height="44" />
      <text class="pipe-node-title" x="395" y="180">8. March Tests</text>
      <text class="pipe-node-sub" x="395" y="192">Tester scan sweeps</text>
    </g>

    <g class="pipe-node" data-screen="faults">
      <rect x="200" y="160" width="130" height="44" />
      <text class="pipe-node-title" x="215" y="180">9. Fault Inject</text>
      <text class="pipe-node-sub" x="215" y="192">Emulate physical traps</text>
    </g>

    <g class="pipe-node" data-screen="validation">
      <rect x="20" y="160" width="130" height="44" />
      <text class="pipe-node-title" x="35" y="180">10. Validation</text>
      <text class="pipe-node-sub" x="35" y="192">Compute test coverage</text>
    </g>

    <!-- Row 3 -->
    <g class="pipe-node" data-screen="dataset">
      <rect x="20" y="290" width="130" height="44" />
      <text class="pipe-node-title" x="35" y="310">11. Dataset Gen</text>
      <text class="pipe-node-sub" x="35" y="322">Compile stress matrices</text>
    </g>

    <g class="pipe-node" data-screen="ml">
      <rect x="200" y="290" width="130" height="44" />
      <text class="pipe-node-title" x="215" y="310">12. ML Optimizer</text>
      <text class="pipe-node-sub" x="215" y="322">Random Forest solver</text>
    </g>

    <g class="pipe-node" data-screen="adaptive">
      <rect x="380" y="290" width="130" height="44" />
      <text class="pipe-node-title" x="395" y="310">13. Adaptive Test</text>
      <text class="pipe-node-sub" x="395" y="322">Dynamic subset selector</text>
    </g>

    <g class="pipe-node" data-screen="dashboard">
      <rect x="560" y="290" width="130" height="44" />
      <text class="pipe-node-title" x="575" y="310">14. Results</text>
      <text class="pipe-node-sub" x="575" y="322">Performance analytics</text>
    </g>

    <g class="pipe-node" data-screen="research">
      <rect x="740" y="290" width="130" height="44" />
      <text class="pipe-node-title" x="755" y="310">15. Research</text>
      <text class="pipe-node-sub" x="755" y="322">Bibliography & citation</text>
    </g>

    <!-- Connecting Edges -->
    <path d="M 150 52 L 200 52" class="pipe-edge" />
    <path d="M 330 52 L 380 52" class="pipe-edge" />
    <path d="M 510 52 L 560 52" class="pipe-edge" />
    <path d="M 690 52 L 740 52" class="pipe-edge" />

    <path d="M 805 74 L 805 160" class="pipe-edge" />

    <path d="M 740 182 L 690 182" class="pipe-edge" />
    <path d="M 560 182 L 510 182" class="pipe-edge" />
    <path d="M 380 182 L 330 182" class="pipe-edge" />
    <path d="M 200 182 L 150 182" class="pipe-edge" />

    <path d="M 85 204 L 85 290" class="pipe-edge" />

    <path d="M 150 312 L 200 312" class="pipe-edge" />
    <path d="M 330 312 L 380 312" class="pipe-edge" />
    <path d="M 510 312 L 560 312" class="pipe-edge" />
    <path d="M 690 312 L 740 312" class="pipe-edge" />
  `;

  // Bind click event to each node group
  const nodes = svg.querySelectorAll('.pipe-node');
  nodes.forEach(node => {
    node.addEventListener('click', () => {
      const screenId = node.dataset.screen;
      navigateTo(screenId);
    });
  });
}

/* ============================================================
   MODULE 16: FLOATING AUTOMATED STORY MODE CONTROLLER
   ============================================================ */
let storyTimeline = null;
let currentStorySlide = 0;
const storySlides = ['hero', 'physics', 'simulation', 'graphs', 'extraction', 'rtl', 'array', 'march', 'faults', 'validation', 'dataset', 'ml', 'adaptive', 'dashboard', 'pipeline', 'research'];

function initStoryModeWidget() {
  // Create story mode floating controller widget
  const widget = document.createElement('div');
  widget.className = 'story-mode-widget';
  widget.id = 'story-mode-widget';
  widget.innerHTML = `
    <div class="story-mode-title"><i data-lucide="sparkles"></i> Presentation Mode</div>
    <span class="story-mode-counter" id="story-slide-counter">Slide 1 / 16</span>
    <button class="story-mode-btn-circle" id="btn-story-prev" disabled><i data-lucide="chevron-left"></i></button>
    <button class="story-mode-btn-circle" id="btn-story-play"><i data-lucide="play"></i></button>
    <button class="story-mode-btn-circle" id="btn-story-next"><i data-lucide="chevron-right"></i></button>
    <button class="story-mode-btn-circle btn-exit-story" id="btn-story-exit" title="Exit Presentation"><i data-lucide="x"></i></button>
  `;
  document.body.appendChild(widget);

  // Hook button click listeners
  const btnPlay = document.getElementById('btn-story-play');
  const btnPrev = document.getElementById('btn-story-prev');
  const btnNext = document.getElementById('btn-story-next');
  const btnExit = document.getElementById('btn-story-exit');

  // Trigger from Start Simulation Button on Hero
  const startBtn = document.getElementById('btn-start-sim');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      enterPresentationMode();
    });
  }

  btnPlay.addEventListener('click', () => {
    if (storyTimeline) {
      // Pause slideshow
      clearInterval(storyTimeline);
      storyTimeline = null;
      btnPlay.innerHTML = '<i data-lucide="play"></i>';
    } else {
      // Play slideshow (auto transition slides every 6s)
      btnPlay.innerHTML = '<i data-lucide="pause"></i>';
      storyTimeline = setInterval(() => {
        nextPresentationSlide();
      }, 7000);
    }
    lucide.createIcons();
  });

  btnPrev.addEventListener('click', () => {
    prevPresentationSlide();
  });

  btnNext.addEventListener('click', () => {
    nextPresentationSlide();
  });

  btnExit.addEventListener('click', () => {
    exitPresentationMode();
  });
}

function enterPresentationMode() {
  const widget = document.getElementById('story-mode-widget');
  widget.classList.add('visible');
  currentStorySlide = 1; // Start on Slide 2: Physics
  updatePresentationState();
  
  // Auto-play the presentation immediately
  const btnPlay = document.getElementById('btn-story-play');
  if (btnPlay && !storyTimeline) {
    btnPlay.click();
  }
}

function exitPresentationMode() {
  const widget = document.getElementById('story-mode-widget');
  widget.classList.remove('visible');
  if (storyTimeline) {
    clearInterval(storyTimeline);
    storyTimeline = null;
  }
  const btnPlay = document.getElementById('btn-story-play');
  btnPlay.innerHTML = '<i data-lucide="play"></i>';
  navigateTo('hero');
  lucide.createIcons();
}

function nextPresentationSlide() {
  if (currentStorySlide < storySlides.length - 1) {
    currentStorySlide++;
    updatePresentationState();
  } else {
    // End of presentation
    exitPresentationMode();
  }
}

function prevPresentationSlide() {
  if (currentStorySlide > 0) {
    currentStorySlide--;
    updatePresentationState();
  }
}

function updatePresentationState() {
  const targetScreen = storySlides[currentStorySlide];
  navigateTo(targetScreen);

  // Update counters
  document.getElementById('story-slide-counter').textContent = `Slide ${currentStorySlide + 1} / 16`;
  document.getElementById('btn-story-prev').disabled = currentStorySlide === 0;
  
  // Automate actions for slides when selected in Presentation Mode
  if (targetScreen === 'physics') {
    // sweep gate voltage slider automatically
    setTimeout(() => {
      const slider = document.getElementById('slider-vg');
      if (slider) {
        slider.value = 2.0;
        slider.dispatchEvent(new Event('input'));
      }
    }, 1500);
    setTimeout(() => {
      const slider = document.getElementById('slider-vg');
      if (slider) {
        slider.value = -2.0;
        slider.dispatchEvent(new Event('input'));
      }
    }, 3500);
  }

  if (targetScreen === 'simulation') {
    setTimeout(() => {
      const btn = document.getElementById('btn-run-parallel-sim');
      if (btn) btn.click();
    }, 1000);
  }

  if (targetScreen === 'rtl') {
    setTimeout(() => {
      const btn = document.getElementById('btn-build-array');
      if (btn) btn.click();
    }, 1000);
  }

  if (targetScreen === 'march') {
    // inject batch faults first, then run march test automatically
    SimBus.grid.forEach((c, i) => {
      if (i % 67 === 0) c.fault = 'PPF';
      if (i % 113 === 0) c.fault = 'SDRF';
    });
    setTimeout(() => {
      const btn = document.getElementById('btn-run-march');
      if (btn) btn.click();
    }, 1500);
  }

  if (targetScreen === 'dataset') {
    setTimeout(() => {
      const btn = document.getElementById('btn-generate-dataset');
      if (btn) btn.click();
    }, 1000);
  }

  if (targetScreen === 'ml') {
    setTimeout(() => {
      const btn = document.getElementById('btn-grow-tree');
      if (btn) btn.click();
    }, 1000);
  }

  if (targetScreen === 'adaptive') {
    setTimeout(() => {
      const btn = document.getElementById('btn-run-adaptive-comparison');
      if (btn) btn.click();
    }, 1000);
  }
}

// ── Console Logging Helper ──
function appendConsoleLine(consoleEl, text, type) {
  if (!consoleEl) return;
  const line = document.createElement('div');
  line.className = `console-line ${type || 'info'}`;
  line.textContent = text;
  consoleEl.appendChild(line);
  consoleEl.scrollTop = consoleEl.scrollHeight;
}

// ── Parallel Simulation Steps Progress Bar Updater ──
function updateSimStepIndicators(progress) {
  const steps = [
    { pct: 25, tcad: 'step-tcad-mesh', spec: 'step-spec-va' },
    { pct: 55, tcad: 'step-tcad-poisson', spec: 'step-spec-dc' },
    { pct: 75, tcad: 'step-tcad-drift', spec: 'step-spec-tran' },
    { pct: 100, tcad: 'step-tcad-extract', spec: 'step-spec-extract' }
  ];

  steps.forEach(step => {
    const tcadEl = document.getElementById(step.tcad);
    const specEl = document.getElementById(step.spec);

    if (tcadEl) {
      if (progress >= step.pct) {
        tcadEl.classList.remove('active');
        tcadEl.classList.add('done');
      } else if (progress >= step.pct - 20) {
        tcadEl.classList.add('active');
      } else {
        tcadEl.classList.remove('active', 'done');
      }
    }

    if (specEl) {
      if (progress >= step.pct) {
        specEl.classList.remove('active');
        specEl.classList.add('done');
      } else if (progress >= step.pct - 20) {
        specEl.classList.add('active');
      } else {
        specEl.classList.remove('active', 'done');
      }
    }
  });
}

// ── Telemetry Charts Updater ──
function updateTelemetryCharts() {
  if (chartIdVgInstance) {
    chartIdVgInstance.data.datasets[0].data = getIdVgCurveData(SimBus.vthErase);
    chartIdVgInstance.data.datasets[1].data = getIdVgCurveData(SimBus.vthProg);
    chartIdVgInstance.update('none');
  }

  if (chartIdVdInstance) {
    chartIdVdInstance.data.datasets[0].data = getIdVdCurveData(3.0);
    chartIdVdInstance.data.datasets[1].data = getIdVdCurveData(2.0);
    chartIdVdInstance.data.datasets[2].data = getIdVdCurveData(1.0);
    chartIdVdInstance.update('none');
  }

  if (chartMwInstance) {
    chartMwInstance.data.datasets[0].data = getMwCollapseData();
    chartMwInstance.data.datasets[1].data = [{ x: SimBus.cycles, y: SimBus.memoryWindow }];
    chartMwInstance.update('none');
  }

  if (chartVthInstance) {
    chartVthInstance.data.datasets[0].data = getVthDriftData();
    chartVthInstance.data.datasets[2].data = [{ x: SimBus.cycles, y: SimBus.vth }];
    chartVthInstance.update('none');
  }
}

function getIdVgCurveData(vth) {
  const points = [];
  const SS = 0.08 + 0.02 * (SimBus.nit / 1e10); // SS degrades with Nit
  const Ioff = 1e-11 * Math.exp((SimBus.temperature - 25) / 50);
  const Ion = 1.2e-4 * (1 - 0.002 * (SimBus.temperature - 25));

  for (let vg = -1.5; vg <= 2.51; vg += 0.1) {
    let id = Ioff * Math.pow(10, Math.max(0, (vg - vth) / SS));
    if (vg > vth) {
      const vOverdrive = vg - vth;
      const idSat = Ion * (1 - Math.exp(-2 * vOverdrive));
      id = Math.max(id, idSat);
    }
    id = Math.max(1e-12, Math.min(1e-3, id));
    points.push({ x: vg, y: id });
  }
  return points;
}

function getIdVdCurveData(vg) {
  const points = [];
  const vth = SimBus.vth; // nominal threshold
  const tempFactor = (1 - 0.002 * (SimBus.temperature - 25));
  const mobility = 1e-4 * tempFactor * (1 - 0.05 * Math.log10(1 + SimBus.nit / 1e10));
  
  for (let vd = 0; vd <= 1.51; vd += 0.05) {
    let id = 0;
    if (vg > vth) {
      if (vd < (vg - vth)) {
        id = mobility * ((vg - vth) * vd - 0.5 * vd * vd);
      } else {
        id = 0.5 * mobility * (vg - vth) * (vg - vth);
      }
    }
    points.push({ x: vd, y: id });
  }
  return points;
}

function getMwCollapseData() {
  const points = [];
  const baseNit = 1.0e10;
  const tempFactor = Math.exp((SimBus.temperature - 25) / 85);
  
  for (let cyc = 1000; cyc <= 100000; cyc = cyc * 1.2) {
    const cycleFactor = Math.pow(cyc / 1000, 1.25);
    const nit = baseNit * cycleFactor * tempFactor;
    const ratio = nit / 1.0e10;
    let mw = 0.75;
    if (ratio <= 1.0) {
      mw = 0.75;
    } else if (ratio <= 10.0) {
      mw = 0.75 - 0.20 * Math.log10(ratio);
    } else {
      mw = Math.max(0.15, 0.55 - 0.25 * Math.log10(ratio / 10.0));
    }
    points.push({ x: cyc, y: mw });
  }
  return points;
}

function getVthDriftData() {
  const points = [];
  const baseNit = 1.0e10;
  const tempFactor = Math.exp((SimBus.temperature - 25) / 85);
  const T_kelvin = SimBus.temperature + 273.15;
  
  for (let cyc = 1000; cyc <= 100000; cyc = cyc * 1.2) {
    const cycleFactor = Math.pow(cyc / 1000, 1.25);
    const nit = baseNit * cycleFactor * tempFactor;
    const vth = SimBus.VTH_0
      - SimBus.K1 * Math.log10(1 + nit / SimBus.NIT_0)
      - SimBus.K2 * (T_kelvin - SimBus.T0);
    points.push({ x: cyc, y: vth });
  }
  return points;
}
