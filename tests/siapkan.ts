// jsdom tidak punya matchMedia. Bawaannya: tidak ada preferensi apa pun.
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
