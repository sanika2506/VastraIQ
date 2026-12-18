// Set before first paint. The timeout also works if the application bundle never arrives.
export const boot = `try {
 if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('silai.intro')) {
  sessionStorage.setItem('silai.intro','1');
  document.documentElement.dataset.film='play';
  setTimeout(function(){delete document.documentElement.dataset.film},24000)
 }
} catch {}`;
