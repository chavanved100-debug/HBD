const screens = {
  question: document.getElementById('screen-question'),
  form: document.getElementById('screen-form'),
  confirm: document.getElementById('screen-confirm')
};

const yesBtn = document.getElementById('yes-btn');
const noBtn = document.getElementById('no-btn');
const teaser = document.getElementById('teaser');
const partyForm = document.getElementById('party-form');
const dateInput = document.getElementById('party-date');
const timeInput = document.getElementById('party-time');
const guestsInput = document.getElementById('party-guests');
const againBtn = document.getElementById('again-btn');

const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');

const confettiColors = ['#ff5fa2', '#a855f7', '#ec4899', '#8b5cf6', '#ffd3e6', '#fde68a', '#ffffff'];

const teaserLines = [
  'Soch lo... sahi jawab chuna hai? 😉',
  'Arre NO kahan gaya? 🏃💨',
  'Pakad ke dikhao! 😜',
  'Nahi nahi, yeh button bahut sharmila hai 🙈',
  'YES dabao, warna yeh bhagta rahega! 🎈',
  'Haha! Ab toh YES hi bach gaya 😎',
  'Party toh pakki hai, bas YES chahiye! 🎉'
];

let noEscaped = false;
let dodgeInterval = null;
let teaserIndex = 0;
let lastDodgeTime = 0;
let particles = [];
let confettiFrame = null;
let confettiEndTime = 0;

function showScreen(name) {
  Object.values(screens).forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove('active');
  });

  const target = screens[name];
  target.hidden = false;
  void target.offsetWidth;
  target.classList.add('active');
}

function rectsOverlap(a, b, margin = 0) {
  return !(
    a.right + margin < b.left ||
    a.left - margin > b.right ||
    a.bottom + margin < b.top ||
    a.top - margin > b.bottom
  );
}

function pickSafePosition() {
  const width = noBtn.offsetWidth || 132;
  const height = noBtn.offsetHeight || 56;
  const pad = 12;
  const maxX = Math.max(pad, window.innerWidth - width - pad);
  const maxY = Math.max(pad, window.innerHeight - height - pad);
  const yesRect = yesBtn.getBoundingClientRect();
  const currentRect = noBtn.getBoundingClientRect();
  let fallback = { x: pad, y: pad };

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const x = pad + Math.random() * Math.max(0, maxX - pad);
    const y = pad + Math.random() * Math.max(0, maxY - pad);
    const candidate = { left: x, top: y, right: x + width, bottom: y + height };
    fallback = { x, y };

    const movedFarEnough =
      !noEscaped ||
      Math.hypot(candidate.left - currentRect.left, candidate.top - currentRect.top) > 110;

    if (movedFarEnough && !rectsOverlap(candidate, yesRect, 28)) {
      return { x, y };
    }
  }

  return fallback;
}

function updateTeaser() {
  teaserIndex = (teaserIndex + 1) % teaserLines.length;
  teaser.textContent = teaserLines[teaserIndex];
}

function moveNoButton() {
  if (screens.question.hidden) return;

  const now = Date.now();
  if (now - lastDodgeTime < 160) return;
  lastDodgeTime = now;

  if (!noEscaped) {
    const rect = noBtn.getBoundingClientRect();
    noBtn.style.width = `${rect.width}px`;
    noBtn.style.height = `${rect.height}px`;
    noBtn.style.left = `${rect.left}px`;
    noBtn.style.top = `${rect.top}px`;
    noEscaped = true;
    noBtn.classList.add('escaping');
    void noBtn.offsetWidth;
  }

  const pos = pickSafePosition();
  const tilt = Math.round(Math.random() * 24 - 12);
  noBtn.style.left = `${pos.x}px`;
  noBtn.style.top = `${pos.y}px`;
  noBtn.style.setProperty('--tilt', `${tilt}deg`);
  updateTeaser();

  if (!dodgeInterval) {
    dodgeInterval = window.setInterval(moveNoButton, 1500);
  }
}

function stopNoButton() {
  if (dodgeInterval) {
    window.clearInterval(dodgeInterval);
    dodgeInterval = null;
  }
}

function resetNoButton() {
  stopNoButton();
  noEscaped = false;
  lastDodgeTime = 0;
  teaserIndex = 0;
  noBtn.classList.remove('escaping');
  noBtn.style.removeProperty('left');
  noBtn.style.removeProperty('top');
  noBtn.style.removeProperty('width');
  noBtn.style.removeProperty('height');
  noBtn.style.removeProperty('--tilt');
  teaser.textContent = teaserLines[0];
}

function blockNo(event) {
  if (event.cancelable) event.preventDefault();
  event.stopPropagation();
  moveNoButton();
}

noBtn.addEventListener('mouseenter', moveNoButton);
noBtn.addEventListener('pointerenter', moveNoButton);
noBtn.addEventListener('pointerdown', blockNo);
noBtn.addEventListener('touchstart', blockNo, { passive: false });
noBtn.addEventListener('click', blockNo);
noBtn.addEventListener('focus', moveNoButton);

document.addEventListener('pointermove', (event) => {
  if (screens.question.hidden || !noEscaped) return;
  const rect = noBtn.getBoundingClientRect();
  const expanded = {
    left: rect.left - 55,
    top: rect.top - 55,
    right: rect.right + 55,
    bottom: rect.bottom + 55
  };
  if (event.clientX >= expanded.left && event.clientX <= expanded.right &&
      event.clientY >= expanded.top && event.clientY <= expanded.bottom) {
    moveNoButton();
  }
});

window.addEventListener('resize', () => {
  resizeCanvas();
  if (noEscaped && !screens.question.hidden) {
    const pos = pickSafePosition();
    noBtn.style.left = `${pos.x}px`;
    noBtn.style.top = `${pos.y}px`;
  }
});

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function createParticle(fromTop = false) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 2 + Math.random() * 5;
  return {
    x: fromTop ? Math.random() * window.innerWidth : window.innerWidth / 2 + (Math.random() - 0.5) * 260,
    y: fromTop ? -20 : window.innerHeight / 2 + (Math.random() - 0.5) * 120,
    vx: Math.cos(angle) * speed,
    vy: fromTop ? 2 + Math.random() * 3 : Math.sin(angle) * speed - 4,
    size: 6 + Math.random() * 8,
    color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.25,
    wobble: Math.random() * Math.PI * 2,
    shape: Math.random() > 0.35 ? 'rect' : 'circle',
    opacity: 1
  };
}

function burstConfetti(count = 120, fromTop = false) {
  for (let i = 0; i < count; i += 1) {
    particles.push(createParticle(fromTop));
  }
  if (!confettiFrame) {
    animateConfetti();
  }
}

function animateConfetti() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  particles = particles.filter((p) => p.y < window.innerHeight + 40 && p.opacity > 0);

  particles.forEach((p) => {
    p.wobble += 0.08;
    p.vy += 0.12;
    p.vx += Math.sin(p.wobble) * 0.05;
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.rotationSpeed;
    if (p.y > window.innerHeight * 0.75) p.opacity -= 0.012;

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.opacity);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    }
    ctx.restore();
  });

  if (Date.now() < confettiEndTime) {
    if (particles.length < 160 && Math.random() < 0.6) {
      particles.push(createParticle(true));
    }
  }

  if (particles.length > 0 || Date.now() < confettiEndTime) {
    confettiFrame = window.requestAnimationFrame(animateConfetti);
  } else {
    confettiFrame = null;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function celebrate(duration = 2600) {
  confettiEndTime = Date.now() + duration;
  burstConfetti(110);
  burstConfetti(60, true);
}

function setFieldError(input, errorId, message) {
  const errorEl = document.getElementById(errorId);
  errorEl.textContent = message;
  input.classList.toggle('invalid', Boolean(message));
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function formatTime(value) {
  const [hourStr, minute] = value.split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return value;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${suffix}`;
}

yesBtn.addEventListener('click', () => {
  stopNoButton();
  showScreen('form');
  celebrate(1800);
  dateInput.focus({ preventScroll: true });
});

partyForm.addEventListener('submit', (event) => {
  event.preventDefault();

  let valid = true;
  const dateVal = dateInput.value.trim();
  const timeVal = timeInput.value.trim();
  const guestsVal = guestsInput.value.trim();
  const guestsNum = Number(guestsVal);

  if (!dateVal || Number.isNaN(new Date(`${dateVal}T00:00:00`).getTime())) {
    setFieldError(dateInput, 'date-error', 'Party ki date toh batao! 📅');
    valid = false;
  } else {
    setFieldError(dateInput, 'date-error', '');
  }

  if (!timeVal) {
    setFieldError(timeInput, 'time-error', 'Kitne baje milna hai? ⏰');
    valid = false;
  } else {
    setFieldError(timeInput, 'time-error', '');
  }

  if (!guestsVal || !Number.isInteger(guestsNum) || guestsNum < 1 || guestsNum > 9999) {
    setFieldError(guestsInput, 'guests-error', '1 se 9999 ke beech me logon ki ginti likho! 👥');
    valid = false;
  } else {
    setFieldError(guestsInput, 'guests-error', '');
  }

  if (!valid) return;

  document.getElementById('display-date').textContent = formatDate(dateVal);
  document.getElementById('display-time').textContent = formatTime(timeVal);
  document.getElementById('display-guests').textContent = `${guestsNum} log 🎈`;

  showScreen('confirm');
  celebrate(3600);
});

const errorMap = [
  [dateInput, 'date-error'],
  [timeInput, 'time-error'],
  [guestsInput, 'guests-error']
];

errorMap.forEach(([input, errorId]) => {
  input.addEventListener('input', () => {
    input.classList.remove('invalid');
    document.getElementById(errorId).textContent = '';
  });
});

againBtn.addEventListener('click', () => {
  partyForm.reset();
  [dateInput, timeInput, guestsInput].forEach((input) => {
    input.classList.remove('invalid');
  });
  ['date-error', 'time-error', 'guests-error'].forEach((id) => {
    document.getElementById(id).textContent = '';
  });
  resetNoButton();
  showScreen('question');
});

resizeCanvas();
