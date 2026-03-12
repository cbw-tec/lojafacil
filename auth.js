// Sistema de Autenticação OTP Compartilhado
// Este arquivo gerencia a persistência de sessão em todas as páginas
// A sessão é permanente até o localStorage ser limpo

class OTPAuth {
    constructor() {
        this.SESSION_KEY = 'otpSession';
    }

    /**
     * Verificar se o usuário possui sessão válida
     * A sessão é permanente até o localStorage ser limpo
     * @returns {boolean}
     */
    isAuthenticated() {
        try {
            const session = this.getSession();
            return session && session.verified === true;
        } catch (error) {
            console.error('Erro ao verificar autenticação:', error);
            return false;
        }
    }

    /**
     * Obter dados da sessão atual
     * @returns {Object|null}
     */
    getSession() {
        try {
            const sessionData = localStorage.getItem(this.SESSION_KEY);
            return sessionData ? JSON.parse(sessionData) : null;
        } catch (error) {
            console.error('Erro ao obter sessão:', error);
            return null;
        }
    }

    /**
     * Criar nova sessão após verificação bem-sucedida
     * @param {string} contact - Email ou telefone do usuário
     * @param {string} method - Método utilizado (email ou phone)
     */
    createSession(contact, method = 'email') {
        const session = {
            verified: true,
            contact: contact,
            method: method,
            timestamp: Date.now()
        };

        try {
            localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
            return true;
        } catch (error) {
            console.error('Erro ao criar sessão:', error);
            return false;
        }
    }

    /**
     * Limpar sessão (logout)
     */
    clearSession() {
        try {
            localStorage.removeItem(this.SESSION_KEY);
            // Não remover o perfil automaticamente para manter o preenchimento futuro, mas pode ser ativado se desejado
            return true;
        } catch (error) {
            console.error('Erro ao limpar sessão:', error);
            return false;
        }
    }

    /**
     * Obter contato do usuário autenticado
     * @returns {string|null}
     */
    getContact() {
        const session = this.getSession();
        return session ? session.contact : null;
    }

    /**
     * Obter método utilizado na autenticação
     * @returns {string|null}
     */
    getMethod() {
        const session = this.getSession();
        return session ? session.method : null;
    }

    /**
     * Definir perfil do usuário
     * @param {Object} profile
     */
    setUserProfile(profile) {
        try {
            localStorage.setItem('userProfile', JSON.stringify(profile));
            return true;
        } catch (error) {
            console.error('Erro ao salvar perfil do usuário:', error);
            return false;
        }
    }

    /**
     * Obter perfil do usuário
     * @returns {Object|null}
     */
    getUserProfile() {
        try {
            const profileData = localStorage.getItem('userProfile');
            return profileData ? JSON.parse(profileData) : null;
        } catch (error) {
            console.error('Erro ao obter perfil do usuário:', error);
            return null;
        }
    }

    /**
     * Limpar perfil do usuário
     */
    clearUserProfile() {
        try {
            localStorage.removeItem('userProfile');
            return true;
        } catch (error) {
            console.error('Erro ao limpar perfil do usuário:', error);
            return false;
        }
    }

    /**
     * Redirecionar para página de login
     * @param {string} redirectTo - Página para redirecionar após login (opcional)
     */
    redirectToLogin(redirectTo = null) {
        if (redirectTo) {
            // Armazenar página de redirecionamento após login
            try {
                sessionStorage.setItem('redirectAfterLogin', redirectTo);
            } catch (error) {
                console.error('Erro ao armazenar redirecionamento:', error);
            }
        }
        window.location.href = 'login-otp.html';
    }

    /**
     * Obter página de redirecionamento após login
     * @returns {string|null}
     */
    getRedirectAfterLogin() {
        try {
            const redirect = sessionStorage.getItem('redirectAfterLogin');
            if (redirect) {
                sessionStorage.removeItem('redirectAfterLogin');
            }
            return redirect;
        } catch (error) {
            console.error('Erro ao obter redirecionamento:', error);
            return null;
        }
    }
}

// Criar instância global
const otpAuth = new OTPAuth();

/**
 * Verificar autenticação e redirecionar se necessário
 * Use esta função nas páginas que requerem autenticação
 * @param {boolean} requireAuth - Se true, redireciona para login se não autenticado
 * @returns {boolean} - true se autenticado, false caso contrário
 */
function checkAuthentication(requireAuth = true) {
    if (!otpAuth.isAuthenticated()) {
        if (requireAuth) {
            otpAuth.redirectToLogin(window.location.href);
        }
        return false;
    }
    return true;
}

/**
 * Função para criar um painel de usuário no header
 * @param {string} elementId - ID do elemento onde adicionar o painel
 */
function createUserPanel(elementId = 'userPanel') {
    if (!otpAuth.isAuthenticated()) return;

    const userPanel = document.getElementById(elementId);
    if (!userPanel) return;

    const session = otpAuth.getSession();
    const contact = maskContact(session.contact);
    const methodIcon = session.method === 'email' ? '📧' : '📱';

    userPanel.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; color: white; font-size: 13px;">
            <span>${methodIcon} ${contact}</span>
        </div>
    `;
}

/**
 * Máscara de contato para exibição
 * @param {string} contact - Email ou telefone
 * @returns {string} - Contato mascarado
 */
function maskContact(contact) {
    if (contact.includes('@')) {
        // Email
        const [name, domain] = contact.split('@');
        const maskedName = name.substring(0, 2) + '*'.repeat(Math.max(0, name.length - 2));
        return maskedName + '@' + domain;
    } else {
        // Telefone
        const cleaned = contact.replace(/\D/g, '');
        return cleaned.slice(0, -3).replace(/\d/g, '*') + cleaned.slice(-3);
    }
}

/**
 * Sistema de Notificações Modal
 * Substitui alert() por modais customizados
 */
class NotificationModal {
    constructor() {
        this.init();
    }

    init() {
        // Verificar se o CSS já foi adicionado
        if (!document.getElementById('notificationModalStyles')) {
            const style = document.createElement('style');
            style.id = 'notificationModalStyles';
            style.textContent = `
                .notification-modal {
                    display: none;
                    position: fixed;
                    z-index: 9999;
                    left: 0;
                    top: 0;
                    width: 100%;
                    height: 100%;
                    background-color: rgba(0, 0, 0, 0.5);
                    animation: fadeIn 0.3s ease-in-out;
                    justify-content: center;
                    align-items: center;
                }

                .notification-modal.active {
                    display: flex;
                }

                .notification-content {
                    background-color: white;
                    padding: 30px;
                    border-radius: 10px;
                    max-width: 450px;
                    width: 90%;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
                    animation: slideDown 0.3s ease-in-out;
                }

                @keyframes slideDown {
                    from {
                        transform: translateY(-50px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                .notification-header {
                    display: flex;
                    align-items: center;
                    margin-bottom: 15px;
                    font-size: 20px;
                }

                .notification-icon {
                    margin-right: 10px;
                    font-size: 24px;
                }

                .notification-title {
                    font-size: 20px;
                    font-weight: bold;
                    margin: 0;
                    color: #333;
                }

                .notification-message {
                    color: #666;
                    font-size: 16px;
                    margin: 15px 0;
                    line-height: 1.5;
                }

                .notification-footer {
                    display: flex;
                    gap: 10px;
                    margin-top: 20px;
                }

                .notification-btn {
                    flex: 1;
                    padding: 10px 20px;
                    border: none;
                    border-radius: 5px;
                    font-size: 16px;
                    font-weight: bold;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }

                .notification-btn-primary {
                    background-color: #007bff;
                    color: white;
                }

                .notification-btn-primary:hover {
                    background-color: #0056b3;
                    transform: translateY(-2px);
                }

                .notification-btn-success {
                    background-color: #28a745;
                    color: white;
                }

                .notification-btn-success:hover {
                    background-color: #218838;
                    transform: translateY(-2px);
                }

                .notification-btn-danger {
                    background-color: #dc3545;
                    color: white;
                }

                .notification-btn-danger:hover {
                    background-color: #c82333;
                    transform: translateY(-2px);
                }

                .notification-btn-secondary {
                    background-color: #6c757d;
                    color: white;
                }

                .notification-btn-secondary:hover {
                    background-color: #5a6268;
                    transform: translateY(-2px);
                }

                .notification-success .notification-icon {
                    color: #28a745;
                }

                .notification-error .notification-icon {
                    color: #dc3545;
                }

                .notification-info .notification-icon {
                    color: #17a2b8;
                }

                .notification-warning .notification-icon {
                    color: #ffc107;
                }
            `;
            document.head.appendChild(style);
        }

        // Criar container para modais
        if (!document.getElementById('notificationContainer')) {
            const container = document.createElement('div');
            container.id = 'notificationContainer';
            document.body.appendChild(container);
        }
    }

    show(message, type = 'info', title = '', buttons = ['OK']) {
        return new Promise((resolve) => {
            const container = document.getElementById('notificationContainer');
            const modal = document.createElement('div');
            modal.className = `notification-modal notification-${type} active`;
            const id = 'modal-' + Date.now();
            modal.id = id;

            const icons = {
                success: '✓',
                error: '✕',
                warning: '⚠',
                info: 'ℹ'
            };

            const titles = {
                success: title || 'Sucesso',
                error: title || 'Erro',
                warning: title || 'Aviso',
                info: title || 'Informação'
            };

            let buttonsHtml = '';
            buttons.forEach((btn, index) => {
                const btnType = index === 0 && type === 'error' ? 'danger' : 'primary';
                const btnClass = `notification-btn notification-btn-${btnType}`;
                buttonsHtml += `<button class="${btnClass}" onclick="document.getElementById('${id}').remove(); window.notificationCallback && window.notificationCallback('${btn}')">${btn}</button>`;
            });

            modal.innerHTML = `
                <div class="notification-content">
                    <div class="notification-header">
                        <span class="notification-icon">${icons[type]}</span>
                        <h2 class="notification-title">${titles[type]}</h2>
                    </div>
                    <p class="notification-message">${message}</p>
                    <div class="notification-footer">
                        ${buttonsHtml}
                    </div>
                </div>
            `;

            container.appendChild(modal);

            window.notificationCallback = (btn) => {
                resolve(btn);
                window.notificationCallback = null;
            };

            // Fechar ao clicar fora (apenas para tipos info/success)
            if (type === 'info' || type === 'success') {
                modal.addEventListener('click', function(e) {
                    if (e.target === modal) {
                        modal.remove();
                        resolve(buttons[0]);
                    }
                });
            }
        });
    }

    success(message, title = '') {
        return this.show(message, 'success', title);
    }

    error(message, title = '') {
        return this.show(message, 'error', title);
    }

    warning(message, title = '') {
        return this.show(message, 'warning', title);
    }

    info(message, title = '') {
        return this.show(message, 'info', title);
    }
}
var notificationModal = null;
setTimeout(() => {
    // Verificar autenticação e criar painel de usuário se autenticado
    notificationModal = new NotificationModal();
}, 1000);
// Criar instância global


/**
 * Tornar global para acesso fácil
 */
window.otpAuth = otpAuth;
window.checkAuthentication = checkAuthentication;
window.createUserPanel = createUserPanel;
window.notificationModal = notificationModal;
