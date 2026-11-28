"use client";

import { useEffect, useRef } from "react";
import { INNER_SPACES, OUTER_SPACES } from "@/lib/game/data";
import type { PlayerState } from "@/lib/game/engine";

interface Props {
  players: PlayerState[];
  activePlayerId: string;
  bankBrand: string;
}

const TOKEN_COLORS = ["#f59e0b", "#38bdf8", "#f43f5e", "#a855f7", "#22c55e", "#fb923c"];

export default function KeyoBoardCanvas({ players, activePlayerId, bankBrand }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const S = Math.max(300, Math.min(rect.width || 560, 620));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(S * dpr);
      canvas.height = Math.round(S * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = S / 2;
      const cy = S / 2;
      ctx.clearRect(0, 0, S, S);

      const bgGrad = ctx.createRadialGradient(cx, cy, S * 0.08, cx, cy, S * 0.55);
      bgGrad.addColorStop(0, "#ecfdf5");
      bgGrad.addColorStop(1, "#d1fae5");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, S, S);

      const outerR = S * 0.42;
      const outerTileR = S * 0.047;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = S * 0.011;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      OUTER_SPACES.forEach((sp, i) => {
        const ang = (i / OUTER_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * outerR;
        const y = cy + Math.sin(ang) * outerR;

        ctx.beginPath();
        ctx.arc(x, y, outerTileR, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#064e3b";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${Math.max(8, Math.round(S * 0.015))}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lbl = sp.label.length > 9 ? sp.label.slice(0, 8) + "." : sp.label;
        ctx.fillText(lbl, x, y);
      });

      const innerR = S * 0.255;
      const innerTileR = S * 0.031;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = "#065f46";
      ctx.lineWidth = S * 0.008;
      ctx.stroke();

      INNER_SPACES.forEach((sp, i) => {
        const ang = (i / INNER_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * innerR;
        const y = cy + Math.sin(ang) * innerR;

        ctx.beginPath();
        ctx.arc(x, y, innerTileR, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.max(8, Math.round(S * 0.014))}px Inter, sans-serif`;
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

      // Draw multiplayer tokens
      players.forEach((p, idx) => {
        const isOuter = p.track === "outer";
        const count = isOuter ? OUTER_SPACES.length : INNER_SPACES.length;
        const r = isOuter ? outerR : innerR;
        const tileR = isOuter ? outerTileR : innerTileR;
        const ang = (p.boardPosition / count) * Math.PI * 2 - Math.PI / 2;
        const offset = (idx - (players.length - 1) / 2) * 7;
        const x = cx + Math.cos(ang) * (r + offset);
        const y = cy + Math.sin(ang) * (r + offset);

        ctx.beginPath();
        ctx.arc(x, y, p.id === activePlayerId ? tileR * 0.55 : tileR * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = TOKEN_COLORS[idx % TOKEN_COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      });

      // Center Hub: KEYO + White-Label Bank Slot
      const hubR = S * 0.145;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fillStyle = "#064e3b";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f59e0b";
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.font = `900 ${Math.max(14, Math.round(S * 0.042))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("KEYO", cx, cy - S * 0.025);

      ctx.fillStyle = "#d1fae5";
      ctx.font = `600 ${Math.max(8, Math.round(S * 0.016))}px Inter, sans-serif`;
      ctx.fillText("AGRI-WEALTH BOARD", cx, cy + S * 0.008);

      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.max(8, Math.round(S * 0.016))}px Inter, sans-serif`;
      ctx.fillText(`Bank: ${bankBrand.slice(0, 18)}`, cx, cy + S * 0.045);
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [players, activePlayerId, bankBrand]);

  return (
    <div className="relative w-full aspect-square max-h-[600px] mx-auto">
      <canvas ref={canvasRef} className="w-full h-full block rounded-2xl" />
    </div>
  );
}
