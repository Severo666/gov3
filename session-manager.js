// Session Manager - Mantém a sessão do usuário em todas as páginas
(function() {
  'use strict';
  
  // Função para sincronizar a sessão
  function syncSession() {
    const userData = localStorage.getItem('userData');
    const usuarioLogado = localStorage.getItem('usuarioLogado');
    
    // Sempre sincronizar userData para usuarioLogado
    if (userData) {
      localStorage.setItem('usuarioLogado', userData);
    }
    
    // Se há usuarioLogado mas não userData, sincronizar
    if (usuarioLogado && !userData) {
      localStorage.setItem('userData', usuarioLogado);
    }
  }
  
  // Sincronizar imediatamente
  syncSession();
  
  // Sincronizar quando o DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncSession);
  }
  
  // Sincronizar a cada 100ms para garantir que está sempre sincronizado
  setInterval(syncSession, 100);
  
  // Monitorar mudanças no localStorage
  window.addEventListener('storage', syncSession);
})();
