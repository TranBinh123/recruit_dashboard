// Nhịp chuyển động chung của biểu đồ. Recharts chạy bằng JS nên CSS "giảm chuyển động" không tắt được.
export function chartMotion(ms = 500) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { isAnimationActive: !reduced, animationBegin: 0, animationDuration: ms, animationEasing: 'ease-out' as const };
}
