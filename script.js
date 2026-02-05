const playArea = document.getElementById("playArea");
const noWrap = document.getElementById("noWrap");
const noBtn = document.getElementById("noBtn");
const yesBtn = document.getElementById("yesBtn");
const celebrate = document.getElementById("celebrate");
const celebrateImages = Array.from(
  document.querySelectorAll(".celebrate-tile img")
);

const state = {
  isTouch:
    window.matchMedia("(hover: none) and (pointer: coarse)").matches ||
    "ontouchstart" in window,
};

const padding = 12;
const threshold = 90;
let isDodging = false;
let dodgeOrigin = null;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const isInsideRect = (x, y, rect) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

const getAreaRect = () => playArea.getBoundingClientRect();
const getNoRect = () => noWrap.getBoundingClientRect();

const randomSpot = () => {
  const area = getAreaRect();
  const width = noWrap.offsetWidth;
  const height = noWrap.offsetHeight;

  const maxX = Math.max(padding, area.width - width - padding);
  const maxY = Math.max(padding, area.height - height - padding);

  return {
    x: Math.random() * (maxX - padding) + padding,
    y: Math.random() * (maxY - padding) + padding,
  };
};

const placeNo = (x, y) => {
  if (!dodgeOrigin) return;
  const dx = x - dodgeOrigin.x;
  const dy = y - dodgeOrigin.y;
  noWrap.style.transform = `translate(${dx}px, ${dy}px)`;
};

const startDodging = () => {
  if (isDodging) return;
  const area = getAreaRect();
  const rect = getNoRect();

  isDodging = true;
  dodgeOrigin = {
    x: rect.left - area.left,
    y: rect.top - area.top,
  };
  placeNo(dodgeOrigin.x, dodgeOrigin.y);
};

const wiggleNo = () => {
  noBtn.classList.remove("wiggle");
  void noBtn.offsetWidth;
  noBtn.classList.add("wiggle");
};

const teleportNo = () => {
  startDodging();
  const { x, y } = randomSpot();
  placeNo(x, y);
  wiggleNo();
};

const escapeFromPoint = (clientX, clientY) => {
  const area = getAreaRect();

  if (!isInsideRect(clientX, clientY, area)) return;

  const rect = getNoRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const distance = Math.hypot(clientX - centerX, clientY - centerY);

  if (distance > threshold) return;

  startDodging();

  const activeRect = getNoRect();
  const activeCenterX = activeRect.left + activeRect.width / 2;
  const activeCenterY = activeRect.top + activeRect.height / 2;

  const angle = Math.atan2(activeCenterY - clientY, activeCenterX - clientX);
  const escape = state.isTouch ? 150 : 120;

  let targetX =
    activeCenterX -
    area.left +
    Math.cos(angle) * escape -
    activeRect.width / 2;
  let targetY =
    activeCenterY -
    area.top +
    Math.sin(angle) * escape -
    activeRect.height / 2;

  const maxX = Math.max(padding, area.width - activeRect.width - padding);
  const maxY = Math.max(padding, area.height - activeRect.height - padding);

  targetX = clamp(targetX, padding, maxX);
  targetY = clamp(targetY, padding, maxY);

  const newCenterX = targetX + activeRect.width / 2 + area.left;
  const newCenterY = targetY + activeRect.height / 2 + area.top;

  if (Math.hypot(clientX - newCenterX, clientY - newCenterY) < threshold) {
    const fallback = randomSpot();
    targetX = fallback.x;
    targetY = fallback.y;
  }

  placeNo(targetX, targetY);
};

const ensureNoInsideBounds = () => {
  if (!isDodging) return;
  const area = getAreaRect();
  const rect = getNoRect();
  const maxX = Math.max(padding, area.width - rect.width - padding);
  const maxY = Math.max(padding, area.height - rect.height - padding);

  const nextX = clamp(rect.left - area.left, padding, maxX);
  const nextY = clamp(rect.top - area.top, padding, maxY);

  placeNo(nextX, nextY);
};

const celebrateYes = () => {
  document.body.classList.add("celebrating");
  celebrate.classList.add("active");
  celebrate.setAttribute("aria-hidden", "false");
};

let isMouseInPlayArea = false;

const handlePointerMove = (event) => {
  if (event.pointerType === "mouse" && !isMouseInPlayArea) return;
  escapeFromPoint(event.clientX, event.clientY);
};

const handlePointerDown = (event) => {
  if (event.pointerType === "touch") {
    event.preventDefault();
    teleportNo();
  }
};

const handleTouchMove = (event) => {
  const touch = event.touches[0];
  if (!touch) return;
  escapeFromPoint(touch.clientX, touch.clientY);
};

playArea.addEventListener("pointermove", handlePointerMove);
playArea.addEventListener("pointerenter", (event) => {
  if (event.pointerType === "mouse") {
    isMouseInPlayArea = true;
  }
});
playArea.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") {
    isMouseInPlayArea = false;
  }
});
noBtn.addEventListener("pointerdown", handlePointerDown);
playArea.addEventListener("touchmove", handleTouchMove, { passive: true });

noBtn.addEventListener("mouseenter", () => {
  if (!state.isTouch && isMouseInPlayArea) {
    teleportNo();
  }
});

noBtn.addEventListener("click", (event) => {
  if (state.isTouch) {
    event.preventDefault();
    teleportNo();
  }
});

yesBtn.addEventListener("click", celebrateYes);

celebrateImages.forEach((img) => {
  img.addEventListener("error", () => {
    img.style.display = "none";
  });
});

window.addEventListener("resize", ensureNoInsideBounds);
