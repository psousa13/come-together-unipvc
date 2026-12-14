import { useLayoutEffect } from 'react';

const NAVY = '#011228';

export function useNavyChrome() {
  useLayoutEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.content;
    const roots = [document.documentElement, document.body];
    roots.forEach((el) => (el.style.backgroundColor = NAVY));
    if (meta) meta.content = NAVY;
    return () => {
      roots.forEach((el) => (el.style.backgroundColor = ''));
      if (meta) meta.content = previous;
    };
  }, []);
}
