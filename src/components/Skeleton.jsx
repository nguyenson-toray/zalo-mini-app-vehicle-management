import { Box } from 'zmp-ui';

const shimmerStyle = {
  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
  backgroundSize: '200% 100%',
  animation: 'shimmer 1.5s infinite',
  borderRadius: 8,
};

const Shimmer = () => (
  <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
);

export function SkeletonCard({ lines = 3 }) {
  return (
    <Box style={{ background: 'white', borderRadius: 14, padding: 14, marginBottom: 10, boxShadow: '0 1px 6px rgba(0,0,0,0.07)' }}>
      <Shimmer />
      <Box style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Box style={{ ...shimmerStyle, width: '60%', height: 16 }} />
        <Box style={{ ...shimmerStyle, width: 60, height: 22, borderRadius: 11 }} />
      </Box>
      {Array.from({ length: lines }).map((_, i) => (
        <Box key={i} style={{ ...shimmerStyle, width: `${85 - i * 15}%`, height: 12, marginBottom: 8 }} />
      ))}
    </Box>
  );
}

export function SkeletonList({ count = 3, lines = 3 }) {
  return (
    <Box>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </Box>
  );
}

export function SkeletonKPI({ count = 4 }) {
  return (
    <Box style={{ display: 'grid', gridTemplateColumns: `repeat(${count}, 1fr)`, gap: 8, marginBottom: 14 }}>
      <Shimmer />
      {Array.from({ length: count }).map((_, i) => (
        <Box key={i} style={{ ...shimmerStyle, height: 70, borderRadius: 12 }} />
      ))}
    </Box>
  );
}
