// Disable Session Modal - Remove o modal de "Sessão Encerrada"
(function() {
  'use strict';
  
  // Função para remover o modal
  function removeSessionModal() {
    // Remover todos os overlays fixos
    document.querySelectorAll('div[class*="fixed"][class*="inset"]').forEach(el => {
      el.style.display = 'none';
    });
    
    // Remover modais específicos
    document.querySelectorAll('[role="dialog"]').forEach(el => {
      el.remove();
    });
  }
  
  // Remover imediatamente
  removeSessionModal();
  
  // Remover quando o DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', removeSessionModal);
  }
  
  // Remover a cada 500ms para garantir que qualquer modal novo seja removido
  setInterval(removeSessionModal, 500);
  
  // Monitorar mudanças no DOM
  const observer = new MutationObserver(removeSessionModal);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style']
  });
})();
