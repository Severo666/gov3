// React Auth Patch - Força a verificação do localStorage ANTES do React renderizar
(function() {
  'use strict';
  
  // Criar um observer para verificar quando o React tenta renderizar
  const originalSetTimeout = window.setTimeout;
  let patchedOnce = false;
  
  window.setTimeout = function(...args) {
    // Sincronizar localStorage ANTES de qualquer callback React
    const userData = localStorage.getItem('userData');
    if (userData && !patchedOnce) {
      localStorage.setItem('usuarioLogado', userData);
      localStorage.setItem('user', userData);
      localStorage.setItem('userBasicData', userData);
      patchedOnce = true;
    }
    return originalSetTimeout.apply(this, args);
  };
  
  // Também fazer isso com requestAnimationFrame
  const originalRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = function(callback) {
    return originalRAF(function(...args) {
      const userData = localStorage.getItem('userData');
      if (userData) {
        localStorage.setItem('usuarioLogado', userData);
        localStorage.setItem('user', userData);
        localStorage.setItem('userBasicData', userData);
      }
      return callback.apply(this, args);
    });
  };
  
  // Sincronizar imediatamente
  const userData = localStorage.getItem('userData');
  if (userData) {
    localStorage.setItem('usuarioLogado', userData);
    localStorage.setItem('user', userData);
    localStorage.setItem('userBasicData', userData);
  }
})();
