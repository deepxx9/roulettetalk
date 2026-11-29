import { useEffect, useRef } from 'react';
import { DIFFICULTIES, PREP_TIMES, SPEAK_TIMES, TWISTS, type ReelId } from '../game/reels';
import { chromeClassic } from '../themes/chrome-classic';
import { paintCell } from '../machine/reelTexture';

/** Dev-only: every symbol at full size, for visual review. Open with ?sheet */
export default function SymbolSheet() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    document.fonts.load('40px "Bagel Fat One"').then(() => {
      const rows: (readonly (string | number)[])[] = [DIFFICULTIES, SPEAK_TIMES, PREP_TIMES, TWISTS];
      const c = ref.current!;
      const s = 220;
      c.width = s * 4 + 50;
      c.height = s * 4 + 50;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#6f645c';
      ctx.fillRect(0, 0, c.width, c.height);
      rows.forEach((row, r) =>
        row.forEach((v, i) => {
          ctx.save();
          ctx.translate(10 + i * (s + 10), 10 + r * (s + 10));
          paintCell(ctx, chromeClassic, r as ReelId, v, s);
          ctx.restore();
        }),
      );
    });
  }, []);
  return <canvas ref={ref} style={{ display: 'block' }} />;
}
