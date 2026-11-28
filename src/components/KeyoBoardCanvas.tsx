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
      const S = Math.max(300, Math.min(rect.width || 580, 640));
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
      ctx.strokeStyle = "rgba(212, 162, 58, 0.08)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * S * 0.16, cy + Math.sin(a) * S * 0.16);
        ctx.lineTo(cx + Math.cos(a) * S * 0.48, cy + Math.sin(a) * S * 0.48);
        ctx.stroke();
      }
      ctx.restore();

      // Decorative Gold & Terracotta Outer Frame Ring
      ctx.beginPath();
      ctx.arc(cx, cy, S * 0.48, 0, Math.PI * 2);
      ctx.strokeStyle = "#d4a23a";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, S * 0.468, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(194, 89, 44, 0.7)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Outer Agri-Tycoon Fast Track Ring
      const outerR = S * 0.415;
      const outerTileR = S * 0.045;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(243, 210, 122, 0.55)";
      ctx.lineWidth = S * 0.011;
      ctx.stroke();

      OUTER_SPACES.forEach((sp, i) => {
        const ang = (i / OUTER_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * outerR;
        const y = cy + Math.sin(ang) * outerR;

        // Tile shadow
        ctx.beginPath();
        ctx.arc(x, y + 2, outerTileR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fill();

        // Tile body
        ctx.beginPath();
        ctx.arc(x, y, outerTileR, 0, Math.PI * 2);
        ctx.fillStyle = sp.type === "ft_dream" ? "#c2592c" : sp.color;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "#f3d27a";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.max(7, Math.round(S * 0.014))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lbl = sp.label.length > 9 ? sp.label.slice(0, 8) + "." : sp.label;
        ctx.fillText(lbl, x, y);
      });

      // Track Divider Label Arc
      ctx.fillStyle = "rgba(243, 210, 122, 0.55)";
      ctx.font = `700 ${Math.max(8, Math.round(S * 0.014))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("AGRI-TYCOON FAST TRACK", cx, cy - S * 0.335);
      ctx.fillText("SUBSISTENCE VALUE CHAIN", cx, cy + S * 0.345);

      // Inner Subsistence / Rat Race Ring
      const innerR = S * 0.265;
      const innerTileR = S * 0.03;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(194, 89, 44, 0.75)";
      ctx.lineWidth = S * 0.008;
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
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#f3d27a";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.max(7, Math.round(S * 0.0135))}px Inter, sans-serif`;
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
        ctx.fillText(abbr, x, y);
      });

      // Multiplayer Tokens with Gold Halo
      players.forEach((p, idx) => {
        const isOuter = p.track === "outer";
        const count = isOuter ? OUTER_SPACES.length : INNER_SPACES.length;
        const r = isOuter ? outerR : innerR;
        const tileR = isOuter ? outerTileR : innerTileR;
        const ang = (p.boardPosition / count) * Math.PI * 2 - Math.PI / 2;
        const offset = (idx - (players.length - 1) / 2) * 8;
        const x = cx + Math.cos(ang) * (r + offset);
        const y = cy + Math.sin(ang) * (r + offset);
        const isActive = p.id === activePlayerId;

        if (isActive) {
          ctx.beginPath();
          ctx.arc(x, y, tileR * 0.78, 0, Math.PI * 2);
          ctx.strokeStyle = "#f3d27a";
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        const tokR = isActive ? tileR * 0.68 : tileR * 0.54;
        ctx.beginPath();
        ctx.arc(x, y, tokR, 0, Math.PI * 2);
        ctx.fillStyle = TOKEN_COLORS[idx % TOKEN_COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        const icon = pieceIcons[p.id];
        if (icon) {
          ctx.font = `${Math.max(11, Math.round(tokR * 1.15))}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(icon, x, y + 1);
        }
      });

      // Center Hub Medallion with Official KEYO Logo
      const hubR = S * 0.165;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR + 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(212, 162, 58, 0.22)";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#052017";
      ctx.fillRect(cx - hubR, cy - hubR, hubR * 2, hubR * 2);

      if (logoImgRef.current) {
        const logoSize = hubR * 1.85;
        ctx.drawImage(logoImgRef.current, cx - logoSize / 2, cy - logoSize / 2 - S * 0.015, logoSize, logoSize);
      } else {
        ctx.fillStyle = "#f3d27a";
        ctx.font = `900 ${Math.max(16, Math.round(S * 0.045))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("KEYO", cx, cy - 4);
      }

      // Dynamic Bank Sponsor Ribbon at Bottom of Center Medallion
      ctx.fillStyle = "rgba(194, 89, 44, 0.92)";
      ctx.fillRect(cx - hubR, cy + hubR * 0.48, hubR * 2, hubR * 0.52);
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.max(8, Math.round(S * 0.0155))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`BANK: ${bankBrand.toUpperCase().slice(0, 16)}`, cx, cy + hubR * 0.72);
      ctx.restore();

      // Gold rim around center medallion
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.strokeStyle = "#d4a23a";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [players, activePlayerId, bankBrand, pieceIcons]);

  return (
    <div className="relative w-full aspect-square max-h-[620px] mx-auto rounded-2xl overflow-hidden shadow-xl border-2 border-[#d4a23a]/50">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
