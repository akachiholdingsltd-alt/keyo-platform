"use client";

import { useEffect, useRef } from "react";
import { INNER_SPACES, OUTER_SPACES } from "@/lib/game/data";
import type { PlayerState } from "@/lib/game/engine";

interface Props {
  players: PlayerState[];
  activePlayerId: string;
  bankBrand: string;
  pieceIcons?: Record<string, string>;
}

const TOKEN_COLORS = ["#f59e0b", "#38bdf8", "#f43f5e", "#a855f7", "#22c55e", "#fb923c"];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centerAngle: number,
  bottomArc: boolean,
  letterStepRad: number
) {
  ctx.save();
  const totalSpan = (text.length - 1) * letterStepRad;
  const startAngle = bottomArc ? centerAngle + totalSpan / 2 : centerAngle - totalSpan / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const ang = bottomArc ? startAngle - i * letterStepRad : startAngle + i * letterStepRad;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
    ctx.rotate(bottomArc ? ang - Math.PI / 2 : ang + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function formatOuterTileLines(label: string, type: string): [string, string?] {
  if (type === "ft_payday") return ["KEYO", "DAY"];
  if (type === "ft_deal") return ["MEGA", "DEAL"];
  if (type === "ft_charity") return ["FUND", "GIFT"];
  if (type === "ft_audit") return label.includes("Suit") ? ["LAW", "SUIT"] : ["EXPORT", "AUDIT"];
  if (type === "ft_dream") {
    const clean = label.replace(/^Dream:\s*/i, "").trim().toUpperCase();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return [parts[0].slice(0, 6), parts[1].slice(0, 6)];
    return ["DREAM", clean.slice(0, 6)];
  }
  return [label.slice(0, 6).toUpperCase()];
}

export default function KeyoBoardCanvas({ players, activePlayerId, bankBrand, pieceIcons = {} }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/keyo-logo.webp";
    img.onload = () => {
      logoImgRef.current = img;
      window.dispatchEvent(new Event("resize"));
    };
  }, []);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const S = Math.max(320, Math.min(rect.width || 580, rect.height || rect.width || 580, 620));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(S * dpr);
      canvas.height = Math.round(S * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = S / 2;
      const cy = S / 2;
      ctx.clearRect(0, 0, S, S);

      // Deep Obsidian-Emerald African Tabletop Background
      const bgGrad = ctx.createRadialGradient(cx, cy, S * 0.08, cx, cy, S * 0.62);
      bgGrad.addColorStop(0, "#0d3d2e");
      bgGrad.addColorStop(0.6, "#07261c");
      bgGrad.addColorStop(1, "#041610");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, S, S);

      // Subtle African Sunburst Geometric Rays
      ctx.save();
      ctx.strokeStyle = "rgba(212, 162, 58, 0.07)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * S * 0.17, cy + Math.sin(a) * S * 0.17);
        ctx.lineTo(cx + Math.cos(a) * S * 0.48, cy + Math.sin(a) * S * 0.48);
        ctx.stroke();
      }
      ctx.restore();

      // Decorative Gold & Terracotta Outer Frame Ring
      ctx.beginPath();
      ctx.arc(cx, cy, S * 0.488, 0, Math.PI * 2);
      ctx.strokeStyle = "#d4a23a";
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, S * 0.478, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(194, 89, 44, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 7]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer Agri-Tycoon Fast Track Ring (18 well-spaced tiles)
      const outerR = S * 0.428;
      const outerTileR = S * 0.04;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(243, 210, 122, 0.45)";
      ctx.lineWidth = S * 0.009;
      ctx.stroke();

      OUTER_SPACES.forEach((sp, i) => {
        const ang = (i / OUTER_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * outerR;
        const y = cy + Math.sin(ang) * outerR;

        ctx.beginPath();
        ctx.arc(x, y + 2, outerTileR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, outerTileR, 0, Math.PI * 2);
        ctx.fillStyle = sp.type === "ft_dream" ? "#c2592c" : sp.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f3d27a";
        ctx.stroke();

        const [line1, line2] = formatOuterTileLines(sp.label, sp.type);
        const fSize = Math.max(7, Math.round(S * 0.0135));
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${fSize}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (line2) {
          ctx.fillText(line1, x, y - fSize * 0.52, outerTileR * 1.7);
          ctx.fillText(line2, x, y + fSize * 0.56, outerTileR * 1.7);
        } else {
          ctx.fillText(line1, x, y, outerTileR * 1.7);
        }
      });

      // Curved Track Labels in the Open Corridor Between Outer & Inner Rings (Zero Overlap!)
      const midR = S * 0.342;
      ctx.fillStyle = "rgba(243, 210, 122, 0.72)";
      ctx.font = `800 ${Math.max(8, Math.round(S * 0.0145))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      drawCurvedText(ctx, "AGRI-TYCOON FAST TRACK", cx, cy, midR, -Math.PI / 2, false, 0.045);
      drawCurvedText(ctx, "SUBSISTENCE VALUE CHAIN", cx, cy, midR, Math.PI / 2, true, 0.044);

      // Inner Subsistence / Value-Chain Ring (24 crisp tiles)
      const innerR = S * 0.272;
      const innerTileR = S * 0.0265;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(194, 89, 44, 0.7)";
      ctx.lineWidth = S * 0.007;
      ctx.stroke();

      INNER_SPACES.forEach((sp, i) => {
        const ang = (i / INNER_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * innerR;
        const y = cy + Math.sin(ang) * innerR;

        ctx.beginPath();
        ctx.arc(x, y + 1.5, innerTileR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, innerTileR, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#f3d27a";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.max(6.5, Math.round(S * 0.012))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const abbr =
          sp.type === "paycheck" ? "PAY" :
          sp.type === "opportunity" ? "DEAL" :
          sp.type === "market" ? "MKT" :
          sp.type === "doodad" ? "EXP" :
          sp.type === "charity" ? "HRM" :
          sp.type === "baby" ? "KID" :
          sp.type === "audit" ? "LAW" : "SHK";
        ctx.fillText(abbr, x, y, innerTileR * 1.7);
      });

      // Center Hub Medallion with Seamlessly Centered Official KEYO Logo
      const hubR = S * 0.16;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR + 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(212, 162, 58, 0.2)";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "#061b14";
      ctx.fillRect(cx - hubR, cy - hubR, hubR * 2, hubR * 2);

      if (logoImgRef.current && logoImgRef.current.naturalWidth > 0) {
        const iw = logoImgRef.current.naturalWidth;
        const ih = logoImgRef.current.naturalHeight;
        const sx = iw * 0.14;
        const sy = ih * 0.21;
        const sw = iw * 0.72;
        const sh = ih * 0.65;
        const aspect = sw / sh;
        const drawW = hubR * 1.44;
        const drawH = drawW / aspect;
        ctx.drawImage(
          logoImgRef.current,
          sx,
          sy,
          sw,
          sh,
          cx - drawW / 2,
          cy - drawH / 2 - hubR * 0.12,
          drawW,
          drawH
        );
      } else {
        ctx.fillStyle = "#f3d27a";
        ctx.font = `900 ${Math.max(16, Math.round(S * 0.044))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("KEYO", cx, cy - hubR * 0.08);
      }
      ctx.restore();

      // Gold Rim Around Center Medallion
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.strokeStyle = "#d4a23a";
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Centered, Unclipped Bank Sponsor Pill Badge Anchored Cleanly at Bottom of Medallion
      const bankLabel = `BANK · ${bankBrand.toUpperCase()}`;
      const badgeFontSize = Math.max(8, Math.round(S * 0.015));
      ctx.font = `800 ${badgeFontSize}px Inter, sans-serif`;
      const measuredW = ctx.measureText(bankLabel).width;
      const badgeW = Math.min(hubR * 1.9, Math.max(hubR * 1.25, measuredW + S * 0.04));
      const badgeH = Math.max(18, Math.round(S * 0.038));
      const badgeX = cx - badgeW / 2;
      const badgeY = cy + hubR * 0.76;

      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
      const pillGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY);
      pillGrad.addColorStop(0, "#b84f24");
      pillGrad.addColorStop(1, "#d46a34");
      ctx.fillStyle = pillGrad;
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
      ctx.strokeStyle = "#f3d27a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${badgeFontSize}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bankLabel, cx, badgeY + badgeH / 2 + 0.5, badgeW - 14);

      // Multiplayer Tokens Drawn LAST (On Top of Everything) with Clear Separation & Glow
      players.forEach((p, idx) => {
        const isOuter = p.track === "outer";
        const count = isOuter ? OUTER_SPACES.length : INNER_SPACES.length;
        const r = isOuter ? outerR : innerR;
        const tileR = isOuter ? outerTileR : innerTileR;
        const pos = ((p.boardPosition % count) + count) % count;
        const ang = (pos / count) * Math.PI * 2 - Math.PI / 2;

        // Spread multiple players sharing the same tile radially & tangentially
        const sameTilePeers = players.filter((o) => o.track === p.track && (((o.boardPosition % count) + count) % count) === pos);
        const peerIdx = sameTilePeers.findIndex((o) => o.id === p.id);
        const radialOffset = sameTilePeers.length > 1 ? (peerIdx - (sameTilePeers.length - 1) / 2) * (tileR * 0.85) : 0;

        const x = cx + Math.cos(ang) * (r + radialOffset);
        const y = cy + Math.sin(ang) * (r + radialOffset);
        const isActive = p.id === activePlayerId;

        if (isActive) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, tileR * 1.05, 0, Math.PI * 2);
          ctx.strokeStyle = "#f3d27a";
          ctx.lineWidth = 3.5;
          ctx.shadowColor = "#f3d27a";
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.restore();
        }

        const tokR = isActive ? tileR * 0.86 : tileR * 0.72;
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.55)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        ctx.arc(x, y, tokR, 0, Math.PI * 2);
        ctx.fillStyle = TOKEN_COLORS[idx % TOKEN_COLORS.length];
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(x, y, tokR, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        const icon = pieceIcons[p.id];
        if (icon) {
          ctx.font = `${Math.max(12, Math.round(tokR * 1.2))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(icon, x, y + 1);
        }
      });
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [players, activePlayerId, bankBrand, pieceIcons]);

  return (
    <div className="relative w-full max-w-[620px] aspect-square mx-auto rounded-2xl overflow-hidden shadow-xl border-2 border-[#d4a23a]/50">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
