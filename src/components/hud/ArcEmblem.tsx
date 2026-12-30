import { motion } from 'framer-motion';

interface ArcEmblemProps {
  size?: number;
  active?: boolean;
  tone?: 'cyan' | 'amber';
  reduced?: boolean;
}

export function ArcEmblem({
  size = 28,
  active = false,
  tone = 'cyan',
  reduced = false,
}: ArcEmblemProps) {
  const stroke = tone === 'amber' ? '#F09D58' : '#4BD6FF';
  const secondary = tone === 'amber' ? '#4BD6FF' : '#F09D58';

  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center"
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        className="overflow-visible"
        animate={reduced ? undefined : { rotate: active ? 360 : 360 }}
        transition={
          reduced
            ? undefined
            : {
                repeat: Infinity,
                ease: 'linear',
                duration: active ? 6 : 22,
              }
        }
        style={{ willChange: 'transform' }}
      >
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke={stroke}
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeDasharray="24 18 10 16"
          strokeLinecap="round"
        />
        <circle
          cx="24"
          cy="24"
          r="13.5"
          fill="none"
          stroke={secondary}
          strokeOpacity="0.72"
          strokeWidth="1.5"
          strokeDasharray="8 10"
        />
      </motion.svg>
      <div
        className="absolute rounded-full"
        style={{
          width: Math.max(6, Math.round(size * 0.28)),
          height: Math.max(6, Math.round(size * 0.28)),
          background: '#E8F7FF',
          boxShadow: `0 0 ${active ? 14 : 9}px ${stroke}`,
        }}
      />
    </div>
  );
}
