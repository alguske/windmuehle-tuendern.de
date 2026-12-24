/**
 * Seasonal snow - soft flakes over the page between two yearly dates.
 * Toggle and dates come from [extra.snow] in config.toml. Skipped when the
 * visitor has asked for reduced motion.
 */

class Snow {
  constructor() {
    this.canvas = document.querySelector('.snow');
    this.areaPerFlake = 22000;
    this.maxFlakes = 70;
    this.flakes = [];
    this.lastTime = 0;

    if (this.canvas && this.isInSeason(new Date()) && this.allowsMotion()) {
      this.start();
    }
  }

  isInSeason(date) {
    const { from, until } = this.canvas.dataset;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const today = `${month}-${day}`;

    // A season such as 12-23 to 01-06 wraps around New Year.
    return from <= until
      ? today >= from && today <= until
      : today >= from || today <= until;
  }

  allowsMotion() {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  start() {
    this.canvas.hidden = false;
    this.context = this.canvas.getContext('2d');
    this.sprite = this.createSprite();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.requestAnimationFrame((time) => this.draw(time));
  }

  // Pure white vanishes on the light page background, so flakes are pale blue.
  createSprite() {
    const size = 32;
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const context = sprite.getContext('2d');
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(196, 216, 228, 1)');
    gradient.addColorStop(0.4, 'rgba(200, 219, 230, 0.9)');
    gradient.addColorStop(1, 'rgba(208, 224, 234, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return sprite;
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === this.width && height === this.height) return;

    this.flakes.forEach((flake) => {
      flake.x *= width / this.width;
      flake.y *= height / this.height;
    });
    this.width = width;
    this.height = height;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.min(this.maxFlakes, Math.round((this.width * this.height) / this.areaPerFlake));
    this.flakes.length = Math.min(this.flakes.length, count);
    while (this.flakes.length < count) {
      this.flakes.push(this.createFlake());
    }
  }

  createFlake() {
    const depth = Math.random();
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: 5 + depth * 8,
      speed: 18 + depth * 27,
      opacity: 0.45 + depth * 0.4,
      sway: 8 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2
    };
  }

  draw(time) {
    // Background tabs pause the loop; the cap stops flakes jumping on return.
    const elapsed = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    this.context.clearRect(0, 0, this.width, this.height);

    this.flakes.forEach((flake) => {
      flake.y += flake.speed * elapsed;
      if (flake.y > this.height + flake.size) {
        flake.y = -flake.size;
        flake.x = Math.random() * this.width;
      }
      const x = flake.x + Math.sin(time / 2000 + flake.phase) * flake.sway;
      this.context.globalAlpha = flake.opacity;
      this.context.drawImage(this.sprite, x - flake.size / 2, flake.y - flake.size / 2, flake.size, flake.size);
    });

    window.requestAnimationFrame((next) => this.draw(next));
  }
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new Snow());
} else {
  new Snow();
}
