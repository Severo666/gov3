/**
 * Session Sync Manager
 * Sincroniza dados do usuário em todas as chaves de localStorage
 * Mantém a sessão ativa e remove flags de interrupção
 */

(function() {
    'use strict';

    // Configuração de sincronização
    const SESSION_CONFIG = {
        storageKeys: ['user', 'userData', 'usuarioLogado', 'userBasicData'],
        syncInterval: 5000, // 5 segundos
        sessionActiveKey: 'sessionActive',
        sessionInterruptedKey: 'sessionInterrupted',
        progressKey: 'userProgress',
        progressCompleteValue: 'complete'
    };

    /**
     * Sincroniza dados do usuário para todas as chaves necessárias
     */
    function syncUserData() {
        try {
            // Tenta obter dados de qualquer uma das chaves
            let userData = null;
            
            for (const key of SESSION_CONFIG.storageKeys) {
                const stored = localStorage.getItem(key);
                if (stored) {
                    try {
                        userData = JSON.parse(stored);
                        if (userData && userData.cpf) {
                            break;
                        }
                    } catch (e) {
                        console.warn(`Erro ao parsear ${key}:`, e);
                    }
                }
            }

            // Se encontrou dados, sincroniza para todas as chaves
            if (userData && userData.cpf) {
                // Garante que dataNascimento está presente
                if (!userData.dataNascimento) {
                    const birthDateStorage = localStorage.getItem('birthDate') || 
                                            localStorage.getItem('data_nascimento') ||
                                            localStorage.getItem('dataNascimento') || '';
                    if (birthDateStorage) {
                        userData.dataNascimento = birthDateStorage;
                    }
                }
                
                const dataToSync = JSON.stringify(userData);
                SESSION_CONFIG.storageKeys.forEach(key => {
                    localStorage.setItem(key, dataToSync);
                });
                console.log('✓ Dados do usuário sincronizados em todas as chaves');
                return true;
            }

            return false;
        } catch (error) {
            console.error('Erro ao sincronizar dados:', error);
            return false;
        }
    }

    /**
     * Marca o progresso do usuário como completo
     */
    function markProgressComplete() {
        try {
            localStorage.setItem(SESSION_CONFIG.progressKey, SESSION_CONFIG.progressCompleteValue);
            console.log('✓ Progresso marcado como completo');
        } catch (error) {
            console.error('Erro ao marcar progresso:', error);
        }
    }

    /**
     * Remove flags de sessão interrompida
     */
    function removeInterruptedFlags() {
        try {
            localStorage.removeItem(SESSION_CONFIG.sessionInterruptedKey);
            sessionStorage.removeItem(SESSION_CONFIG.sessionInterruptedKey);
            
            // Remove variações da flag
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.includes('interrupt') || key.includes('session_ended') || key.includes('sessionEnded'))) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
            
            console.log('✓ Flags de sessão interrompida removidas');
        } catch (error) {
            console.error('Erro ao remover flags de interrupção:', error);
        }
    }

    /**
     * Força a sessão como ativa
     */
    function forceSessionActive() {
        try {
            const activeSessionData = {
                isActive: true,
                timestamp: new Date().toISOString(),
                lastSync: new Date().getTime()
            };
            
            localStorage.setItem(SESSION_CONFIG.sessionActiveKey, JSON.stringify(activeSessionData));
            sessionStorage.setItem(SESSION_CONFIG.sessionActiveKey, JSON.stringify(activeSessionData));
            
            // Define flags de sessão válida
            localStorage.setItem('sessionValid', 'true');
            localStorage.setItem('authToken', 'active');
            localStorage.setItem('isAuthenticated', 'true');
            
            console.log('✓ Sessão forçada como ativa');
        } catch (error) {
            console.error('Erro ao forçar sessão ativa:', error);
        }
    }

    /**
     * Executa sincronização completa
     */
    function performFullSync() {
        console.log('🔄 Iniciando sincronização de sessão...');
        
        syncUserData();
        markProgressComplete();
        removeInterruptedFlags();
        forceSessionActive();
        
        console.log('✓ Sincronização completa realizada');
    }

    /**
     * Intercepta tentativas de mostrar modal de sessão encerrada
     */
    function interceptSessionModals() {
        // Intercepta alerts
        const originalAlert = window.alert;
        window.alert = function(message) {
            if (message && (message.includes('sessão') || message.includes('session') || message.includes('encerrada') || message.includes('ended'))) {
                console.warn('Modal de sessão encerrada interceptado:', message);
                performFullSync();
                return;
            }
            originalAlert.call(window, message);
        };

        // Observa mudanças no DOM para detectar modais
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.addedNodes.length) {
                    mutation.addedNodes.forEach(function(node) {
                        if (node.nodeType === 1) { // Element node
                            const text = node.textContent || '';
                            if (text.includes('sessão') || text.includes('session') || text.includes('encerrada') || text.includes('ended')) {
                                if (node.className && (node.className.includes('modal') || node.className.includes('dialog') || node.className.includes('alert'))) {
                                    console.warn('Modal de sessão detectado no DOM');
                                    performFullSync();
                                    node.style.display = 'none';
                                }
                            }
                        }
                    });
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: false
        });
    }

    /**
     * Inicializa o gerenciador de sessão
     */
    function initialize() {
        console.log('🚀 Session Sync Manager inicializado');
        
        // Executa sincronização inicial
        performFullSync();
        
        // Intercepta modais de sessão
        interceptSessionModals();
        
        // Sincroniza periodicamente
        setInterval(performFullSync, SESSION_CONFIG.syncInterval);
        
        // Sincroniza quando a página ganha foco
        window.addEventListener('focus', performFullSync);
        
        // Sincroniza antes de descarregar a página
        window.addEventListener('beforeunload', performFullSync);
        
        // Sincroniza quando há mudanças no storage
        window.addEventListener('storage', function(e) {
            if (SESSION_CONFIG.storageKeys.includes(e.key)) {
                console.log('Mudança detectada no storage:', e.key);
                performFullSync();
            }
        });

        console.log('✓ Session Sync Manager pronto');
    }

    // Aguarda o DOM estar pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    // Expõe funções globalmente para debug
    window.SessionSyncManager = {
        sync: performFullSync,
        syncData: syncUserData,
        markComplete: markProgressComplete,
        removeFlags: removeInterruptedFlags,
        forceActive: forceSessionActive
    };

})();
