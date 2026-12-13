import { useEffect, useState } from 'react';
import { todayNumber } from '../domain/recall';

// iOS can suspend a home-screen app overnight, delaying the midnight timer.
export function useRecallDay() {
  const [today, setToday] = useState(todayNumber);
  useEffect(() => {
    let timer: number;
    function refresh() {
      setToday(todayNumber());
      window.clearTimeout(timer);
      const midnight = new Date().setHours(24, 0, 0, 50);
      timer = window.setTimeout(refresh, Math.max(100, midnight - Date.now()));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearTimeout(timer);
    };
  }, []);
  return today;
}
