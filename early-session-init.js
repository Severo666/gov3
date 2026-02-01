// Early Session Initialization - Executa ANTES de qualquer outro script
(function() {
  'use strict';
  
  // Sincronizar userData para usuarioLogado IMEDIATAMENTE
  const userData = localStorage.getItem('userData');
  if (userData) {
    localStorage.setItem('usuarioLogado', userData);
  }
})();
