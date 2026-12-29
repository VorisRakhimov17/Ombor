// Mobil ilova (Capacitor) uchun yordamchilar. Brauzerda hammasi jimgina o'tkazib yuboriladi.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { Haptics, NotificationType } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'web' | 'android' | 'ios'
export const isStandalone = isNative || window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export const buzz = (ok = true) => {
  if (isNative) Haptics.notification({ type: ok ? NotificationType.Success : NotificationType.Error }).catch(() => {});
};

export const hideSplash = () => { if (isNative) SplashScreen.hide().catch(() => {}); };

// iPhone klaviaturasi sahifa ustiga chiqadi, sahifa o'zi kichraymaydi: balandligini --kb ga yozamiz,
// styles.css «Saqlash» tugmasi va oynalarni shuncha ko'taradi. Yozilayotgan katak ham ko'rinib turadi.
function iosKeyboard() {
  const root = document.documentElement;
  let kb = 0, y = 0;
  const field = () => (document.activeElement?.matches?.('input, textarea') ? document.activeElement : null);
  const reveal = () => requestAnimationFrame(() => {
    const el = field();
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 130 || r.bottom > innerHeight - kb - 110) el.scrollIntoView({ block: 'center' });
  });
  const set = (h) => { kb = h; root.style.setProperty('--kb', h + 'px'); root.classList.toggle('kb-open', h > 0); if (h) reveal(); };
  Keyboard.addListener('keyboardWillShow', (i) => set(i.keyboardHeight));
  Keyboard.addListener('keyboardWillHide', () => set(0));
  document.addEventListener('focusin', () => { if (kb) reveal(); });
  // Klaviaturada yopish tugmasi yo'q: katakdan tashqariga bosilsa — yopiladi
  document.addEventListener('touchstart', (e) => { y = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const a = field();
    if (!a || Math.abs(e.changedTouches[0].clientY - y) > 10 || e.target.closest?.('input, textarea, select, label')) return;
    setTimeout(() => { if (document.activeElement === a) a.blur(); }, 150); // avval bosilgan tugma ishlab olsin
  }, { passive: true });
}

if (isNative) {
  document.documentElement.classList.add('native', platform);
  SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => {});
  if (platform === 'ios') iosKeyboard();
  // Ilova fonda turib qaytganda ma'lumotlar yangilansin (lib.jsx: useApi live)
  App.addListener('resume', () => window.dispatchEvent(new Event('app-resume')));
  // Android «orqaga»: avval ochiq oyna, keyin oldingi sahifa, bosh sahifada — ilovadan chiqish
  App.addListener('backButton', () => {
    if (document.querySelector('.modal-bg')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    else if (['/seller', '/login'].includes(location.pathname)) App.minimizeApp();
    else if (history.state?.idx > 0) history.back(); // idx — React Router tarixidagi o'rin
    else { history.replaceState(null, '', '/seller'); dispatchEvent(new PopStateEvent('popstate')); }
  });
}
