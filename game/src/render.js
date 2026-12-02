// render.js — everything the player sees. The room is drawn lit, then a
// darkness layer is laid over it with the flame's light cut out of it:
// that cut-out is the health bar. HUD and popups draw above the darkness
// so they stay readable while the room drowns.

import { VIEW_W, VIEW_H, FLOOR_Y, COLORS } from './config.js';

const FONT = (px, weight = 700) => `${weight} ${px}px "Trebuchet MS", Verdana, system-ui, sans-serif`;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dark = document.createElement('canvas');
    this.dark.width = VIEW_W;
    this.dark.height = VIEW_H;
    this.darkCtx = this.dark.getContext('2d');
    this.t = 0;
  }

  draw(world, ui) {
    this.t = world.time;
    const ctx = this.ctx;
    this.drawRoom(ctx);
    for (const pool of world.pools) this.drawPool(ctx, pool);
    for (const e of world.embers) this.drawEmber(ctx, e);
    for (const drop of world.rain) this.drawRain(ctx, drop, world);
    for (const leaf of world.leaves) this.drawLeaf(ctx, leaf);
    for (const m of world.moths) this.drawMoth(ctx, m);
    if (!world.over) {
      this.drawFloorShadow(ctx, world);
      this.drawCandle(ctx, world);
    }
    for (const s of world.smoke) this.drawSmoke(ctx, s);
    this.drawDarkness(ctx, world);
    this.drawHud(ctx, world, ui);
    for (const pop of world.popups) this.drawPopup(ctx, pop);
    if (ui.screen === 'title') this.drawTitle(ctx, world);
    if (ui.screen === 'over') this.drawGameOver(ctx, world, ui);
  }

  // ---- the room -----------------------------------------------------------

  drawRoom(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, COLORS.roomTop);
    grad.addColorStop(1, COLORS.roomBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Window, left: a moon and a few stars behind the panes.
    ctx.save();
    ctx.strokeStyle = COLORS.furnitureEdge;
    ctx.fillStyle = COLORS.furniture;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(56, 62, 208, 264, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D8DEEF';
    ctx.beginPath();
    ctx.arc(196, 128, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.furniture;
    ctx.beginPath();
    ctx.arc(182, 118, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#AAB4D4';
    for (const [sx, sy] of [[92, 96], [128, 176], [88, 258], [150, 292], [228, 236]]) {
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.strokeStyle = COLORS.furnitureEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(160, 64);
    ctx.lineTo(160, 324);
    ctx.moveTo(58, 194);
    ctx.lineTo(262, 194);
    ctx.stroke();
    ctx.restore();

    // Picture frame, right: something used to hang here.
    ctx.save();
    ctx.strokeStyle = COLORS.furnitureEdge;
    ctx.fillStyle = COLORS.furniture;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(1010, 62, 214, 300, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Floorboards and their front edge.
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.fillStyle = COLORS.floorLine;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, 3);
    ctx.strokeStyle = 'rgba(42,50,96,0.5)';
    ctx.lineWidth = 2;
    for (let x = 90; x < VIEW_W; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y + 8);
      ctx.lineTo(x - 22, VIEW_H);
      ctx.stroke();
    }
  }

  drawPool(ctx, pool) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pool.ttl);
    ctx.fillStyle = 'rgba(255,233,168,0.30)';
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, pool.r, pool.r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.75)';
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(14, 600);
    ctx.textAlign = 'center';
    ctx.fillText('WAX POOL — REST HERE', pool.x, pool.y - pool.r * 0.32 - 10);
    ctx.restore();
  }

  drawEmber(ctx, e) {
    const pulse = 1 + Math.sin(e.sway * 1.7) * 0.16;
    const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 24 * pulse);
    glow.addColorStop(0, 'rgba(255,209,102,0.5)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(e.x - 26, e.y - 26, 52, 52);
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.emberHot;
    ctx.beginPath();
    ctx.arc(e.x - 1.5, e.y - 1.5, e.r * 0.42 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRain(ctx, drop, world) {
    const slant = world.gust.phase === 'blow' ? world.gust.dir * 7 : 2;
    ctx.strokeStyle = COLORS.rainSoft;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(drop.x - slant, drop.y - 23);
    ctx.lineTo(drop.x, drop.y);
    ctx.stroke();
    ctx.strokeStyle = COLORS.rain;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(drop.x - slant * 0.6, drop.y - 16);
    ctx.lineTo(drop.x, drop.y);
    ctx.stroke();
  }

  drawLeaf(ctx, leaf) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.fillStyle = COLORS.leaf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMoth(ctx, m) {
    const flap = Math.sin(m.t * 26) * 0.75;
    ctx.save();
    ctx.translate(m.x, m.y);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap * 0.55));
      ctx.fillStyle = 'rgba(237,230,214,0.9)';
      ctx.beginPath();
      ctx.ellipse(side * 11, -3, 12, 5.4, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#B9AE94';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFloorShadow(ctx, world) {
    const p = world.player;
    const height = Math.max(0, FLOOR_Y - p.y);
    const scale = Math.max(0.35, 1 - height / 900);
    ctx.fillStyle = `rgba(0,0,0,${0.34 * scale})`;
    ctx.beginPath();
    ctx.ellipse(p.x, FLOOR_Y + 16, world.flameR * 1.5 * scale + 12, 7 * scale + 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- the candle ---------------------------------------------------------

  drawCandle(ctx, world) {
    const p = world.player;
    const r = world.flameR;
    // Warm halo first, so the flame reads as a light source, not a sticker.
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, world.lightR);
    halo.addColorStop(0, 'rgba(255,179,71,0.20)');
    halo.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(p.x - world.lightR, p.y - world.lightR, world.lightR * 2, world.lightR * 2);

    // The wick: a short charred nub under the flame.
    ctx.strokeStyle = '#3A2A1A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + r * 0.72);
    ctx.lineTo(p.x, p.y + r * 1.12);
    ctx.stroke();

    const blink = p.invuln > 0 ? 0.55 + 0.35 * Math.sin(this.t * 34) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    const sway = Math.sin(this.t * 11 + p.x * 0.02) * r * 0.09;
    const stretch = 1 + Math.sin(this.t * 15.7) * 0.05;
    this.flameLayer(ctx, p.x, p.y, r, sway, stretch, COLORS.flameOuter);
    this.flameLayer(ctx, p.x, p.y, r * 0.66, sway * 0.7, stretch, COLORS.flameMid);
    this.flameLayer(ctx, p.x, p.y, r * 0.36, sway * 0.4, stretch, COLORS.flameCore);
    ctx.restore();
  }

  /** One teardrop of flame: base at y + r*0.8, tip at y - r*1.6. */
  flameLayer(ctx, x, y, r, sway, stretch, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.6 * stretch);
    ctx.bezierCurveTo(x + r * 0.95, y - r * 0.5, x + r * 0.82, y + r * 0.42, x, y + r * 0.8);
    ctx.bezierCurveTo(x - r * 0.82, y + r * 0.42, x - r * 0.95, y - r * 0.5, x + sway, y - r * 1.6 * stretch);
    ctx.fill();
  }

  drawSmoke(ctx, s) {
    ctx.fillStyle = COLORS.smoke;
    ctx.globalAlpha = Math.max(0, s.ttl) * 0.7;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7 + (0.95 - s.ttl) * 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ---- darkness: the health bar -------------------------------------------

  drawDarkness(ctx, world) {
    const d = this.darkCtx;
    d.clearRect(0, 0, VIEW_W, VIEW_H);
    d.fillStyle = 'rgba(3,5,15,0.93)';
    d.fillRect(0, 0, VIEW_W, VIEW_H);
    d.globalCompositeOperation = 'destination-out';
    const cut = (x, y, radius, strength) => {
      const g = d.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.62, `rgba(0,0,0,${strength * 0.82})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g;
      d.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    cut(world.player.x, world.player.y, world.lightR, 1);
    for (const e of world.embers) cut(e.x, e.y, 30, 0.45);
    for (const drop of world.rain) cut(drop.x, drop.y, 17, 0.38); // rain glints as it falls
    for (const pool of world.pools) cut(pool.x, pool.y, pool.r * 1.25, 0.3);
    d.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.dark, 0, 0);
  }

  // ---- HUD + screens --------------------------------------------------------

  drawHud(ctx, world, ui) {
    if (ui.screen === 'title') return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.cream;
    ctx.font = FONT(46);
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 58);
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(14, 600);
    ctx.fillText('S C O R E', VIEW_W / 2, 82);
    if (world.combo > 1.02) {
      ctx.fillStyle = COLORS.ember;
      ctx.font = FONT(21);
      ctx.fillText(`COMBO x${world.combo.toFixed(1)}  ·  ${world.embersCaught} embers`, VIEW_W / 2, 114);
    }
    // Gust warning / blast, under the combo line.
    if (world.gust.phase !== 'calm') {
      const arrows = world.gust.dir > 0 ? '>>>' : '<<<';
      ctx.fillStyle = world.gust.phase === 'blow' ? '#FFB347' : COLORS.slate;
      ctx.font = FONT(24);
      ctx.fillText(`GUST! ${arrows}`, VIEW_W / 2, 148);
    }
    // Wicks, top left, as little candles.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(14, 600);
    ctx.fillText('WICKS', 26, 34);
    for (let i = 0; i < 3; i++) {
      const x = 34 + i * 26;
      const lit = i < world.player.wicks;
      ctx.fillStyle = lit ? '#E8E0CC' : '#3A4066';
      ctx.fillRect(x - 5, 52, 10, 20);
      if (lit) {
        ctx.fillStyle = COLORS.flameMid;
        ctx.beginPath();
        ctx.ellipse(x, 45, 4.6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(14, 600);
    ctx.fillText('WAVE', VIEW_W - 26, 34);
    ctx.fillStyle = COLORS.cream;
    ctx.font = FONT(34);
    ctx.fillText(String(world.wave), VIEW_W - 26, 68);
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(15, 600);
    ctx.fillText(`BEST ${String(ui.best).padStart(6, '0')}`, VIEW_W - 26, VIEW_H - 18);
    ctx.textAlign = 'left';
    ctx.fillText('M mute · R relight', 26, VIEW_H - 18);
    ctx.restore();
  }

  drawPopup(ctx, pop) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.ttl * 1.6);
    ctx.fillStyle = pop.color;
    ctx.font = FONT(pop.size);
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  drawTitle(ctx, world) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.flameMid;
    ctx.font = FONT(17, 600);
    ctx.fillText('A   O N E - F L A M E   A R C A D E   G A M E', VIEW_W / 2, 168);
    ctx.fillStyle = COLORS.cream;
    ctx.font = FONT(96);
    ctx.fillText('WICK & WIND', VIEW_W / 2, 258);
    ctx.fillStyle = COLORS.ember;
    ctx.font = FONT(27);
    ctx.fillText('keep the last candle alive', VIEW_W / 2, 302);
    ctx.fillStyle = '#C6CBDE';
    ctx.font = FONT(20, 500);
    ctx.fillText('Catch the gold embers to feed your light. Dodge the blue rain.', VIEW_W / 2, 356);
    ctx.fillText('Your light IS your life — when the room goes dark, a wick is spent.', VIEW_W / 2, 384);
    ctx.fillStyle = COLORS.cream;
    ctx.font = FONT(19);
    ctx.fillText('MOUSE or ARROWS to move  ·  3 wicks  ·  wax pools regrow your flame', VIEW_W / 2, 428);
    const pulse = 0.72 + 0.28 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.flameMid;
    ctx.font = FONT(25);
    ctx.fillText('CLICK or press SPACE to light the wick', VIEW_W / 2, 486);
    ctx.restore();
  }

  drawGameOver(ctx, world, ui) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,5,15,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FF7A6B';
    ctx.font = FONT(24);
    ctx.fillText('THE ROOM WENT DARK', VIEW_W / 2, 208);
    ctx.fillStyle = COLORS.cream;
    ctx.font = FONT(84);
    ctx.fillText('THE FLAME', VIEW_W / 2, 292);
    ctx.fillText('WENT OUT', VIEW_W / 2, 376);
    ctx.fillStyle = '#C6CBDE';
    ctx.font = FONT(21, 500);
    const seconds = Math.round(ui.timeAlive);
    ctx.fillText(`You kept it burning for ${seconds} seconds through ${world.wave} ${world.wave === 1 ? 'wave' : 'waves'}.`, VIEW_W / 2, 424);
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(16, 600);
    ctx.fillText('F I N A L   S C O R E', VIEW_W / 2, 470);
    ctx.fillStyle = COLORS.ember;
    ctx.font = FONT(64);
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 534);
    ctx.fillStyle = COLORS.slate;
    ctx.font = FONT(18, 600);
    ctx.fillText(`BEST  ${world.score}`, VIEW_W / 2, 566);
    ctx.fillStyle = COLORS.flameMid;
    ctx.font = FONT(24);
    ctx.fillText('Press R or CLICK to relight the wick', VIEW_W / 2, 622);
    ctx.restore();
  }
}
