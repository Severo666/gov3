// Auth Provider Initialization - Prepara os dados para o AuthProvider do React
(function() {
  'use strict';
  
  // Sincronizar userData para usuarioLogado IMEDIATAMENTE
  const userData = localStorage.getItem('userData');
  if (userData) {
    localStorage.setItem('usuarioLogado', userData);
    // Também definir como 'user' para o AuthProvider
    localStorage.setItem('user', userData);
    // Definir userBasicData para compatibilidade
    localStorage.setItem('userBasicData', userData);
  }
  
  // Também sincronizar na direção oposta se necessário
  const usuarioLogado = localStorage.getItem('usuarioLogado');
  if (usuarioLogado && !userData) {
    localStorage.setItem('userData', usuarioLogado);
    localStorage.setItem('user', usuarioLogado);
    localStorage.setItem('userBasicData', usuarioLogado);
  }
})();
