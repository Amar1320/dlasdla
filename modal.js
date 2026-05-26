/**
 * Modal System - Custom Dialog Replacement
 * Provides showModal, showAlert, showConfirm, and showPrompt functions
 * with dark glassmorphism design and RTL support
 */

class ModalSystem {
    constructor() {
        this.modalQueue = [];
        this.currentModal = null;
        this.isRTL = document.documentElement.dir === 'rtl' || 
                    document.body.dir === 'rtl' ||
                    (window.currentLang && window.currentLang === 'ar');
        
        // Prevent body scroll when modal is open
        this.originalBodyOverflow = document.body.style.overflow;
        
        // Bind keyboard handlers
        this.handleKeydown = this.handleKeydown.bind(this);
    }

    /**
     * Get current language translations
     */
    getTranslations() {
        const isArabic = this.isRTL;
        return {
            confirm: isArabic ? 'تأكيد' : 'Confirm',
            cancel: isArabic ? 'إلغاء' : 'Cancel',
            ok: isArabic ? 'حسناً' : 'OK',
            close: isArabic ? 'إغلاق' : 'Close',
            delete_title: isArabic ? 'تأكيد الحذف' : 'Confirm Delete',
            warning_title: isArabic ? 'تحذير' : 'Warning',
            error_title: isArabic ? 'خطأ' : 'Error',
            success_title: isArabic ? 'نجاح' : 'Success',
            info_title: isArabic ? 'معلومات' : 'Information'
        };
    }

    /**
     * Create modal DOM elements
     */
    createModal(options) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        const container = document.createElement('div');
        container.className = 'modal-container';
        
        const header = document.createElement('div');
        header.className = 'modal-header';
        
        const icon = document.createElement('div');
        icon.className = `modal-icon ${options.type}`;
        
        // Set icon based on type
        const iconSvg = this.getIconSvg(options.type);
        icon.innerHTML = iconSvg;
        
        const title = document.createElement('h3');
        title.className = 'modal-title';
        title.textContent = options.title;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'modal-close-btn';
        closeBtn.setAttribute('aria-label', options.closeText || this.getTranslations().close);
        closeBtn.innerHTML = '&times;';
        closeBtn.onclick = () => {
            this.closeModal(this.getDismissResult(options.type));
        };
        
        header.appendChild(icon);
        header.appendChild(title);
        header.appendChild(closeBtn);
        
        const body = document.createElement('div');
        body.className = 'modal-body';
        
        if (options.type === 'prompt') {
            if (options.message) {
                const msg = document.createElement('p');
                msg.className = 'modal-message';
                msg.textContent = options.message;
                body.appendChild(msg);
            }
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'modal-input';
            input.value = options.defaultValue || '';
            input.placeholder = options.placeholder || '';
            body.appendChild(input);
            options.inputElement = input;
        } else {
            body.textContent = options.message;
        }
        
        const footer = document.createElement('div');
        footer.className = 'modal-footer';
        
        // Add buttons based on modal type
        if (options.type === 'alert') {
            const okBtn = this.createButton('modal-btn-primary', options.okText || this.getTranslations().ok, () => {
                this.closeModal(true);
            });
            footer.appendChild(okBtn);
        } else if (options.type === 'confirm') {
            const cancelBtn = this.createButton('modal-btn-secondary', options.cancelText || this.getTranslations().cancel, () => {
                this.closeModal(false);
            });
            const confirmBtn = this.createButton(options.danger ? 'modal-btn-danger' : 'modal-btn-primary', options.confirmText || this.getTranslations().confirm, () => {
                this.closeModal(true);
            });
            footer.appendChild(cancelBtn);
            footer.appendChild(confirmBtn);
        } else if (options.type === 'prompt') {
            const cancelBtn = this.createButton('modal-btn-secondary', options.cancelText || this.getTranslations().cancel, () => {
                this.closeModal(null);
            });
            const confirmBtn = this.createButton('modal-btn-primary', options.confirmText || this.getTranslations().confirm, () => {
                this.closeModal(options.inputElement.value);
            });
            footer.appendChild(cancelBtn);
            footer.appendChild(confirmBtn);
        }
        
        container.appendChild(header);
        container.appendChild(body);
        container.appendChild(footer);
        overlay.appendChild(container);
        
        // Store reference
        overlay.container = container;
        overlay.options = options;
        
        return overlay;
    }

    /**
     * Get SVG icon for modal type
     */
    getIconSvg(type) {
        const icons = {
            success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>',
            error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };
        return icons[type] || icons.info;
    }

    /**
     * Create a button element
     */
    createButton(className, text, onClick) {
        const button = document.createElement('button');
        button.className = `modal-btn ${className}`;
        button.textContent = text;
        button.onclick = onClick;
        return button;
    }

    /**
     * Show modal with options
     */
    showModal(options) {
        return new Promise((resolve) => {
            // Set default options
            const modalOptions = {
                type: 'info',
                title: '',
                message: '',
                confirmText: null,
                cancelText: null,
                okText: null,
                closeText: null,
                defaultValue: '',
                placeholder: '',
                danger: false,
                onConfirm: null,
                onCancel: null,
                ...options
            };

            // Set default title based on type if not provided
            if (!modalOptions.title) {
                const translations = this.getTranslations();
                modalOptions.title = translations[`${modalOptions.type}_title`] || '';
            }

            modalOptions.resolve = resolve;

            // Add to queue
            this.modalQueue.push(modalOptions);
            
            // Process queue
            this.processQueue();
        });
    }

    /**
     * Process modal queue
     */
    processQueue() {
        if (this.currentModal || this.modalQueue.length === 0) {
            return;
        }

        const options = this.modalQueue.shift();
        this.showModalElement(options);
    }

    /**
     * Force clear any stuck modals (debugging function)
     */
    forceClearModals() {
        console.log('[Modal] Force clearing all modals');
        
        // Remove any modal overlays from DOM
        const existingModals = document.querySelectorAll('.modal-overlay');
        existingModals.forEach(modal => {
            console.log('[Modal] Removing existing modal:', modal);
            modal.remove();
        });
        
        // Clear internal state
        this.currentModal = null;
        this.modalQueue = [];
        
        // Restore body scroll
        document.body.style.overflow = this.originalBodyOverflow || '';
        
        // Remove keyboard listeners
        document.removeEventListener('keydown', this.handleKeydown);
        
        console.log('[Modal] All modals cleared');
    }

    /**
     * Show modal element
     */
    showModalElement(options) {
        this.currentModal = this.createModal(options);
        
        // Add to DOM
        document.body.appendChild(this.currentModal);
        
        // Force a reflow to ensure the animation triggers
        this.currentModal.offsetHeight;
        
        // Add active class to make it visible
        this.currentModal.classList.add('active');
        
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
        
        // Add keyboard listeners
        document.addEventListener('keydown', this.handleKeydown);
        
        // Focus management
        requestAnimationFrame(() => {
            if (options.inputElement) {
                options.inputElement.focus();
                options.inputElement.select();
            } else {
                const firstButton = this.currentModal.querySelector('.modal-btn');
                if (firstButton) {
                    firstButton.focus();
                }
            }
        });

        // Handle click outside
        this.currentModal.addEventListener('click', (e) => {
            if (e.target === this.currentModal) {
                this.closeModal(this.getDismissResult(options.type));
            }
        });
    }

    getDismissResult(type) {
        if (type === 'alert') return true;
        if (type === 'prompt') return null;
        return false;
    }

    /**
     * Handle keyboard events
     */
    handleKeydown(e) {
        if (!this.currentModal) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            this.closeModal(this.getDismissResult(this.currentModal.options.type));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const primaryBtn = this.currentModal.querySelector('.modal-btn-primary, .modal-btn-danger');
            if (primaryBtn) {
                primaryBtn.click();
            }
        }
    }

    /**
     * Close modal
     */
    closeModal(result) {
        if (!this.currentModal) return;

        const options = this.currentModal.options;
        
        // Add closing animation
        this.currentModal.classList.add('closing');
        this.currentModal.container.classList.add('closing');
        
        // Remove after animation
        setTimeout(() => {
            if (this.currentModal && this.currentModal.parentNode) {
                document.body.removeChild(this.currentModal);
            }
            
            // Restore body scroll
            document.body.style.overflow = this.originalBodyOverflow;
            
            // Remove keyboard listeners
            document.removeEventListener('keydown', this.handleKeydown);
            
            // Resolve promise
            if (options.resolve) {
                options.resolve(result);
            }
            
            // Call callbacks
            if (result && options.onConfirm) {
                options.onConfirm();
            } else if (!result && options.onCancel) {
                options.onCancel();
            }
            
            this.currentModal = null;
            
            // Process next modal in queue
            this.processQueue();
        }, 300);
    }

    /**
     * Show alert dialog
     */
    showAlert(message, type = 'info') {
        return this.showModal({
            type: type,
            message: message
        });
    }

    /**
     * Show confirm dialog
     */
    showConfirm(message, options = {}) {
        return this.showModal({
            type: 'confirm',
            message: message,
            danger: options.danger || false,
            confirmText: options.confirmText,
            cancelText: options.cancelText,
            onConfirm: options.onConfirm,
            onCancel: options.onCancel
        });
    }

    /**
     * Show prompt dialog
     */
    showPrompt(message, defaultValue = '', options = {}) {
        return this.showModal({
            type: 'prompt',
            message: message,
            defaultValue: defaultValue,
            placeholder: options.placeholder || '',
            confirmText: options.confirmText,
            cancelText: options.cancelText
        });
    }
}

// Create global instance
window.modalSystem = new ModalSystem();

// Global functions for backward compatibility
window.showModal = (options) => window.modalSystem.showModal(options);
window.showAlert = (message, type) => window.modalSystem.showAlert(message, type);
window.showConfirm = (message, options) => window.modalSystem.showConfirm(message, options);
window.showPrompt = (message, defaultValue, options) => window.modalSystem.showPrompt(message, defaultValue, options);

// Debug function to clear stuck modals
window.clearStuckModals = () => window.modalSystem.forceClearModals();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Modal system is ready
    });
} else {
    // DOM is already ready
}
