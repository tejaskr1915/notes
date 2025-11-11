
// Basic service worker registration for PWA offline caching (improve as needed)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      console.log('ServiceWorker registered:', reg.scope);
    }).catch(err => console.error('ServiceWorker registration failed:', err));
  });
}
