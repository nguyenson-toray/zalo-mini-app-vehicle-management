import { useState, useRef, useCallback } from 'react';
import { Box, Text } from 'zmp-ui';
import { COLORS } from '../constants/color';

const THRESHOLD = 60;
const MAX_PULL = 80;

export default function PullToRefresh({ onRefresh, children }) {
  const [pulling, setPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const containerRef = useRef(null);

  const handleTouchStart = useCallback((e) => {
    const el = containerRef.current;
    if (!el || el.scrollTop > 0) return;
    startY.current = e.touches[0].clientY;
    setPulling(true);
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!pulling || refreshing) return;
    const el = containerRef.current;
    if (!el || el.scrollTop > 0) { setPullDistance(0); return; }
    const diff = e.touches[0].clientY - startY.current;
    if (diff > 0) {
      setPullDistance(Math.min(diff * 0.5, MAX_PULL));
    }
  }, [pulling, refreshing]);

  const handleTouchEnd = useCallback(async () => {
    if (!pulling) return;
    setPulling(false);
    if (pullDistance >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullDistance(THRESHOLD);
      try { await onRefresh?.(); } catch (_) {}
      setRefreshing(false);
    }
    setPullDistance(0);
  }, [pulling, pullDistance, refreshing, onRefresh]);

  const progress = Math.min(pullDistance / THRESHOLD, 1);
  const showIndicator = pullDistance > 10;

  return (
    <Box
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ position: 'relative', overflow: 'auto', flex: 1 }}
    >
      {showIndicator && (
        <Box style={{
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          height: pullDistance, overflow: 'hidden',
          transition: pulling ? 'none' : 'height 0.2s ease',
        }}>
          <Box style={{
            width: 28, height: 28, borderRadius: '50%',
            border: `2.5px solid ${COLORS.BORDER}`,
            borderTopColor: COLORS.PRIMARY,
            transform: `rotate(${progress * 360}deg)`,
            animation: refreshing ? 'ptr-spin 0.8s linear infinite' : 'none',
          }} />
          {refreshing && (
            <Text style={{ fontSize: 11, color: COLORS.TEXT_MUTED, marginLeft: 8 }}>
              Đang tải...
            </Text>
          )}
        </Box>
      )}
      <style>{`@keyframes ptr-spin { to { transform: rotate(360deg); } }`}</style>
      <Box style={{
        transform: `translateY(${showIndicator && !pulling ? 0 : 0}px)`,
        transition: pulling ? 'none' : 'transform 0.2s ease',
      }}>
        {children}
      </Box>
    </Box>
  );
}
