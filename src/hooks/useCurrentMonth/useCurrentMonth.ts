import { useEffect, useState } from 'react';

function getFormattedMonth(): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function useCurrentMonth(): string {
  const [currentMonth, setCurrentMonth] = useState(getFormattedMonth);

  useEffect(() => {
    const interval = setInterval(() => {
      const nextMonth = getFormattedMonth();
      setCurrentMonth((previousMonth) =>
        previousMonth !== nextMonth ? nextMonth : previousMonth
      );
    }, 60_000);

    return () => clearInterval(interval);
  }, []);

  return currentMonth;
}
