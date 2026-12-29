// Mobil ilova (Capacitor) uchun yordamchilar. Brauzerda hammasi jimgina o'tkazib yuboriladi.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, NotificationType } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'web' | 'android' | 'ios'
export const isStandalone = isNative || window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export const buzz = (ok = true) => {
  if (isNative) Haptics.notification({ type: ok ? NotificationType.Success : NotificationType.Error }).catch(() => {});
};

export const hideSplash = () => { if (isNative) SplashScreen.hide().catch(() => {}); };

if (isNative) {
  document.documentElement.classList.add('native', platform);
  SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => {});
  // iPhone klaviaturasida (raqamlida ayniqsa) yopish tugmasi yo'q: katakdan tashqariga bosilsa — yopiladi
  if (platform === 'ios') {
    let y = 0;
    document.addEventListener('touchstart', (e) => { y = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', (e) => {
      const a = document.activeElement;
      if (!a?.matches?.('input, textarea') || Math.abs(e.changedTouches[0].clientY - y) > 10) return;
      if (e.target.closest?.('input, textarea, select, label')) return;
      setTimeout(() => { if (document.activeElement === a) a.blur(); }, 150); // avval bosilgan tugma ishlab olsin
    }, { passive: true });
  }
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
