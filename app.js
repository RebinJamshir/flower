/* ======================================================
   app.js — 3D Romantic Flower Website Interactive Layer
   ====================================================== */

// ———————————————————————————————
// GLOBAL STATE
// ———————————————————————————————
let petalShowerInterval = null;
let messageRevealed = false;

// ———————————————————————————————
// THREE.JS 3D BOUQUET IN HERO
// ———————————————————————————————
(function initThreeScene() {
  const canvas = document.getElementById('three-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const wrapper = document.getElementById('hero-bouquet');
  const W = wrapper.clientWidth;
  const H = wrapper.clientHeight;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 100);
  camera.position.set(0, 1, 7);
  camera.lookAt(0, 0, 0);

  // Lighting
  const ambient = new THREE.AmbientLight(0xffc0cb, 1.2);
  scene.add(ambient);

  const point1 = new THREE.PointLight(0xff6699, 3, 20);
  point1.position.set(3, 4, 3);
  scene.add(point1);

  const point2 = new THREE.PointLight(0xc8a8e9, 2, 20);
  point2.position.set(-3, 2, 3);
  scene.add(point2);

  const point3 = new THREE.PointLight(0xffd6e7, 2, 15);
  point3.position.set(0, -2, 4);
  scene.add(point3);

  // Helper: create a flower petal (single)
  function createPetal(color, roughness = 0.45) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.3, 0.4, 0.5, 0.9, 0, 1.5);
    shape.bezierCurveTo(-0.5, 0.9, -0.3, 0.4, 0, 0);

    const extrudeSettings = {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 12,
    };

    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    return new THREE.Mesh(geometry, material);
  }

  // Helper: create a full flower
  function createFlower(petalColor, centerColor, petalCount = 6, scale = 1) {
    const group = new THREE.Group();

    for (let i = 0; i < petalCount; i++) {
      const petal = createPetal(petalColor);
      const angle = (i / petalCount) * Math.PI * 2;
      petal.rotation.z = angle;
      petal.scale.setScalar(scale);
      // Slight tilt outward
      petal.rotation.x = 0.25;
      group.add(petal);
    }

    // Center sphere
    const centerGeo = new THREE.SphereGeometry(0.28 * scale, 16, 16);
    const centerMat = new THREE.MeshStandardMaterial({
      color: centerColor,
      roughness: 0.3,
      metalness: 0.1,
    });
    const center = new THREE.Mesh(centerGeo, centerMat);
    center.position.z = 0.08;
    group.add(center);

    return group;
  }

  // Helper: create a stem
  function createStem(length, color = 0x3a7d1e) {
    const geo = new THREE.CylinderGeometry(0.05, 0.07, length, 8);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    const mesh = new THREE.Mesh(geo, mat);
    return mesh;
  }

  // ——— Build Bouquet ———
  const bouquet = new THREE.Group();

  // Flower data: [petalColor, centerColor, x, y, z, rotX, rotZ, scale, petalCount]
  const flowers = [
    [0xff6699, 0xf5d76e, 0, 2.2, 0, -0.2, 0, 1.15, 7],         // Big pink - center top
    [0xc8a8e9, 0xffffff, -1.4, 1.5, -0.3, -0.3, 0.3, 0.9, 5],   // Lavender left
    [0xffffff, 0xffb340, 1.4, 1.5, -0.3, -0.3, -0.3, 0.9, 5],   // White right
    [0xff4d8b, 0xffb340, -0.8, 0.8, 0.2, -0.4, 0.2, 0.8, 6],    // Hot pink lower-left
    [0xffab76, 0xfff0a0, 0.8, 0.8, 0.2, -0.4, -0.2, 0.8, 6],    // Peach lower-right
    [0xc0184e, 0xf5d76e, 0, 0.3, 0.4, -0.5, 0, 0.75, 8],         // Deep rose center-low
    [0xe0c8f8, 0xffd6a5, -1.8, 0.5, -0.5, -0.5, 0.5, 0.65, 5],  // Light lavender far left
    [0xffd6e7, 0xf5d76e, 1.8, 0.5, -0.5, -0.5, -0.5, 0.65, 5],  // Pink far right
  ];

  flowers.forEach(([pCol, cCol, x, y, z, rx, rz, scale, count]) => {
    const f = createFlower(pCol, cCol, count, scale);
    f.position.set(x, y, z);
    f.rotation.x = rx;
    f.rotation.z = rz;
    bouquet.add(f);
  });

  // Stems
  const stemPositions = [
    [0, -1, 0, 3.5, 0, 0],
    [-0.5, -1, 0, 3.0, 0.15, 0.1],
    [0.5, -1, 0, 2.8, -0.1, -0.1],
    [-1.0, -1.2, 0, 2.5, 0.3, 0.2],
    [1.0, -1.2, 0, 2.3, -0.25, -0.2],
  ];

  stemPositions.forEach(([x, y, z, len, rx, rz]) => {
    const stem = createStem(len);
    stem.position.set(x, y - len / 2, z);
    stem.rotation.x = rx;
    stem.rotation.z = rz;
    bouquet.add(stem);
  });

  // Ribbon
  const ribbonGeo = new THREE.TorusGeometry(0.6, 0.12, 8, 24);
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe8437a, roughness: 0.3, metalness: 0.1 });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.set(0, -2.3, 0);
  ribbon.rotation.x = Math.PI / 2;
  ribbon.scale.set(1, 0.4, 1);
  bouquet.add(ribbon);

  // Floating sparkles
  const sparkleGeo = new THREE.BufferGeometry();
  const sparkleCount = 120;
  const positions = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
  }
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: 0xffd6e7,
    size: 0.06,
    transparent: true,
    opacity: 0.8,
  });
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  scene.add(sparkles);

  scene.add(bouquet);

  // Mouse-follow rotation
  let targetRotX = 0, targetRotY = 0;
  let currentRotX = 0, currentRotY = 0;

  document.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    targetRotY = nx * 0.5;
    targetRotX = -ny * 0.3;
  });

  // Animation loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Smooth mouse follow
    currentRotX += (targetRotX - currentRotX) * 0.05;
    currentRotY += (targetRotY - currentRotY) * 0.05;

    bouquet.rotation.y = currentRotY + Math.sin(t * 0.4) * 0.1;
    bouquet.rotation.x = currentRotX + Math.sin(t * 0.3) * 0.05;
    bouquet.position.y = Math.sin(t * 0.6) * 0.15;

    // Animate point lights
    point1.position.x = Math.sin(t * 0.7) * 4;
    point1.position.z = Math.cos(t * 0.7) * 4;
    point2.position.x = Math.cos(t * 0.5) * -4;
    point2.position.z = Math.sin(t * 0.5) * 3;

    // Sparkle rotation
    sparkles.rotation.y = t * 0.15;
    sparkles.rotation.x = t * 0.07;

    renderer.render(scene, camera);
  }

  animate();

  // Resize
  window.addEventListener('resize', () => {
    const nW = wrapper.clientWidth;
    const nH = wrapper.clientHeight;
    renderer.setSize(nW, nH);
    camera.aspect = nW / nH;
    camera.updateProjectionMatrix();
  });
})();

// ———————————————————————————————
// CANVAS PETAL RAIN
// ———————————————————————————————
(function initPetalCanvas() {
  const canvas = document.getElementById('petal-canvas');
  const ctx = canvas.getContext('2d');

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const petalColors = [
    '#ff9ec6', '#ffaac9', '#ff7aad', '#e8437a',
    '#f5c2d4', '#c8a8e9', '#e0c8f8', '#ffd6e7',
    '#ff4d8b', '#ffffff',
  ];

  const petals = [];
  const PETAL_COUNT = 28;

  class Petal {
    constructor() { this.reset(true); }
    reset(init = false) {
      this.x = Math.random() * canvas.width;
      this.y = init ? Math.random() * canvas.height * -1.5 : -30;
      this.size = Math.random() * 14 + 6;
      this.speedY = Math.random() * 1.5 + 0.5;
      this.speedX = (Math.random() - 0.5) * 1.2;
      this.rotation = Math.random() * Math.PI * 2;
      this.rotSpeed = (Math.random() - 0.5) * 0.05;
      this.opacity = Math.random() * 0.6 + 0.3;
      this.color = petalColors[Math.floor(Math.random() * petalColors.length)];
      this.sway = Math.random() * 3;
      this.swayOffset = Math.random() * Math.PI * 2;
    }
    update(t) {
      this.y += this.speedY;
      this.x += this.speedX + Math.sin(t * 0.5 + this.swayOffset) * this.sway * 0.02;
      this.rotation += this.rotSpeed;
      if (this.y > canvas.height + 40) this.reset();
    }
    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.size * 0.5, this.size, 0, 0, Math.PI * 2);
      ctx.fill();
      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(-this.size * 0.08, -this.size * 0.2, this.size * 0.15, this.size * 0.35, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < PETAL_COUNT; i++) petals.push(new Petal());

  // Extra burst petals for petal shower
  let burstPetals = [];

  function canvasLoop(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    petals.forEach(p => { p.update(t * 0.001); p.draw(); });
    burstPetals.forEach((p, i) => {
      p.update(t * 0.001);
      p.draw();
      if (p.y > canvas.height + 40) burstPetals.splice(i, 1);
    });
    requestAnimationFrame(canvasLoop);
  }

  requestAnimationFrame(canvasLoop);

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });

  // Expose burst function
  window.triggerPetalBurst = function (count = 60) {
    for (let i = 0; i < count; i++) {
      const p = new Petal();
      p.x = Math.random() * canvas.width;
      p.y = -30;
      p.speedY = Math.random() * 3 + 1;
      p.size = Math.random() * 20 + 8;
      p.opacity = Math.random() * 0.8 + 0.2;
      burstPetals.push(p);
    }
  };
})();

// ———————————————————————————————
// FLOATING PARTICLES
// ———————————————————————————————
(function initParticles() {
  const field = document.getElementById('particle-field');
  const COLORS = ['#ff9ec6', '#c8a8e9', '#ffd6e7', '#ffaac9', '#e0c8f8'];

  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 5 + 2;
    Object.assign(p.style, {
      width: size + 'px',
      height: size + 'px',
      left: Math.random() * 100 + 'vw',
      background: COLORS[Math.floor(Math.random() * COLORS.length)],
      animationDuration: (Math.random() * 18 + 8) + 's',
      animationDelay: (Math.random() * 12) + 's',
    });
    field.appendChild(p);
  }
})();

// ———————————————————————————————
// FLOWER GARDEN CARDS
// ———————————————————————————————
(function buildFlowerGrid() {
  const grid = document.getElementById('flower-grid');
  if (!grid) return;

  const flowers = [
    { emoji: '🌹', name: 'Red Rose', meaning: 'Passionate love & desire', color: 'rgba(200,24,78,0.15)' },
    { emoji: '🌸', name: 'Cherry Blossom', meaning: 'Graceful, fleeting beauty', color: 'rgba(255,150,180,0.12)' },
    { emoji: '🌺', name: 'Hibiscus', meaning: 'Rare, delicate & precious', color: 'rgba(220,80,120,0.12)' },
    { emoji: '🌻', name: 'Sunflower', meaning: 'You are my sunshine', color: 'rgba(245,215,110,0.1)' },
    { emoji: '💜', name: 'Lavender', meaning: 'Calm devotion & serenity', color: 'rgba(200,168,233,0.12)' },
    { emoji: '🤍', name: 'White Lily', meaning: 'Purity, radiance & grace', color: 'rgba(255,255,255,0.06)' },
    { emoji: '🌼', name: 'Daisy', meaning: 'Innocence & cheerfulness', color: 'rgba(245,245,180,0.08)' },
    { emoji: '🪷', name: 'Lotus', meaning: 'Rising above, divine beauty', color: 'rgba(255,180,210,0.12)' },
    { emoji: '🌷', name: 'Tulip', meaning: 'Perfect love, undying faith', color: 'rgba(255,100,150,0.12)' },
    { emoji: '🍀', name: 'Clover', meaning: 'Luck in all that we share', color: 'rgba(60,180,80,0.08)' },
    { emoji: '🌿', name: 'Green Leaves', meaning: 'Eternal growth together', color: 'rgba(80,160,80,0.08)' },
    { emoji: '⭐', name: 'Baby\'s Breath', meaning: 'Everlasting, pure love', color: 'rgba(220,220,255,0.06)' },
  ];

  flowers.forEach((f, i) => {
    const card = document.createElement('div');
    card.className = 'flower-card reveal';
    card.style.animationDelay = (i * 0.1) + 's';
    card.style.background = f.color;
    card.innerHTML = `
      <span class="flower-emoji">${f.emoji}</span>
      <div class="flower-name">${f.name}</div>
      <div class="flower-meaning">${f.meaning}</div>
    `;
    card.addEventListener('click', () => {
      card.style.animation = 'none';
      card.querySelector('.flower-emoji').style.transform = 'scale(1.4) rotate(15deg)';
      setTimeout(() => {
        card.querySelector('.flower-emoji').style.transform = '';
      }, 400);
    });
    grid.appendChild(card);
  });
})();

// ———————————————————————————————
// REVEAL ON SCROLL
// ———————————————————————————————
(function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
})();

// ———————————————————————————————
// ANIMATED COUNTERS
// ———————————————————————————————
(function initCounters() {
  const counters = document.querySelectorAll('.count-number');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.dataset.special === 'true') {
        animateInfinity(el);
      } else {
        animateCount(el, parseInt(el.dataset.target));
      }
      observer.unobserve(el);
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));

  function animateCount(el, target) {
    let current = 0;
    const step = target / 80;
    const interval = setInterval(() => {
      current += step;
      if (current >= target) { current = target; clearInterval(interval); }
      el.textContent = Math.floor(current).toLocaleString();
    }, 20);
  }

  function animateInfinity(el) {
    let count = 0;
    const interval = setInterval(() => {
      count++;
      el.textContent = count;
      if (count >= 999) {
        clearInterval(interval);
        setTimeout(() => {
          el.style.transition = 'all 0.5s ease';
          el.textContent = '∞';
        }, 300);
      }
    }, 3);
  }
})();

// ———————————————————————————————
// REVEAL MESSAGE
// ———————————————————————————————
function revealMessage() {
  const section = document.getElementById('message-section');
  if (messageRevealed) {
    section.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  messageRevealed = true;
  section.classList.remove('hidden');
  section.removeAttribute('aria-hidden');
  section.scrollIntoView({ behavior: 'smooth' });

  // Trigger burst
  if (window.triggerPetalBurst) window.triggerPetalBurst(50);
}

// ———————————————————————————————
// PETAL SHOWER
// ———————————————————————————————
function triggerPetalShower() {
  if (window.triggerPetalBurst) {
    window.triggerPetalBurst(120);
  }
  // Shake the heart
  const heart = document.querySelector('.heartbig');
  if (heart) {
    heart.style.animation = 'none';
    heart.style.transform = 'scale(1.5)';
    setTimeout(() => {
      heart.style.transform = '';
      heart.style.animation = 'heartbeat 1.5s ease-in-out infinite';
    }, 400);
  }
}

// ———————————————————————————————
// AMBIENT GLOW MOUSE FOLLOW
// ———————————————————————————————
(function initAmbientGlow() {
  const glow = document.createElement('div');
  glow.className = 'ambient-glow';
  document.body.appendChild(glow);

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let cx = mx, cy = my;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
  });

  function animateGlow() {
    cx += (mx - cx) * 0.06;
    cy += (my - cy) * 0.06;
    glow.style.transform = `translate(${cx - 300}px, ${cy - 300}px)`;
    requestAnimationFrame(animateGlow);
  }

  animateGlow();
})();

// ———————————————————————————————
// TOUCH PETAL BURST
// ———————————————————————————————
document.addEventListener('click', (e) => {
  if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
  spawnClickPetals(e.clientX, e.clientY);
});

function spawnClickPetals(x, y) {
  const canvas = document.getElementById('petal-canvas');
  const ctx = canvas.getContext('2d');
  const colors = ['#ff9ec6', '#ff4d8b', '#c8a8e9', '#ffd6e7'];

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const speed = Math.random() * 3 + 1;
    const size = Math.random() * 10 + 5;
    let px = x, py = y;
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;
    let opacity = 1;
    const color = colors[Math.floor(Math.random() * colors.length)];

    function drawBurst() {
      if (opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, size * 0.4, size, angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      px += vx;
      py += vy;
      vy += 0.15;
      opacity -= 0.03;
      requestAnimationFrame(drawBurst);
    }

    requestAnimationFrame(drawBurst);
  }
}
