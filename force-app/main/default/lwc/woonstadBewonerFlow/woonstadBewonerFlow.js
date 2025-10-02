/**
 * @description     Woonstad Rotterdam Bewoner Flow JavaScript Controller
 *                  Handles service category selection with multi-language support
 *                  Maintains language selection from the welcome screen
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Service category navigation
 *                                              - Multi-language support (9 languages)
 *                                              - Language persistence from welcome screen
 *                                              - Back navigation functionality
 *                                              - Renamed to WoonstadBewonerFlow
 */

import { LightningElement, api, track, wire } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class WoonstadBewonerFlow extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl'; // Will be set from parent or URL
    @track isLanguageMenuOpen = false;
    
    // Page reference to get state parameters
    @wire(CurrentPageReference)
    setCurrentPageReference(currentPageReference) {
        if (currentPageReference && currentPageReference.state) {
            const lang = currentPageReference.state.c__language || currentPageReference.state.language;
            if (lang && this.translations[lang]) {
                this.currentLanguage = lang;
                console.log('Language set from page reference:', lang);
            }
        }
    }
    
    // Translation dictionary for resident services
    translations = {
        nl: {
            language: 'Nederlands',
            question: 'Waar kom je voor?',
            repairs: 'Reparatie & Onderhoud',
            payments: 'Betalen & Geldzaken',
            complaints: 'Klacht of overlast',
            information: 'Informatie & Regelen',
            back: 'Terug',
            repairsAria: 'Navigeer naar reparatie en onderhoud',
            paymentsAria: 'Navigeer naar betalen en geldzaken',
            complaintsAria: 'Navigeer naar klachten en overlast',
            informationAria: 'Navigeer naar informatie en regelen'
        },
        en: {
            language: 'English',
            question: 'What can we help you with?',
            repairs: 'Repairs & Maintenance',
            payments: 'Payments & Finances',
            complaints: 'Complaint or Nuisance',
            information: 'Information & Services',
            back: 'Back',
            repairsAria: 'Navigate to repairs and maintenance',
            paymentsAria: 'Navigate to payments and finances',
            complaintsAria: 'Navigate to complaints and nuisance',
            informationAria: 'Navigate to information and services'
        },
        de: {
            language: 'Deutsch',
            question: 'Womit können wir Ihnen helfen?',
            repairs: 'Reparatur & Wartung',
            payments: 'Zahlungen & Finanzen',
            complaints: 'Beschwerde oder Belästigung',
            information: 'Information & Services',
            back: 'Zurück',
            repairsAria: 'Zu Reparatur und Wartung navigieren',
            paymentsAria: 'Zu Zahlungen und Finanzen navigieren',
            complaintsAria: 'Zu Beschwerden navigieren',
            informationAria: 'Zu Information und Services navigieren'
        },
        tr: {
            language: 'Türkçe',
            question: 'Ne için geldiniz?',
            repairs: 'Tamirat & Bakım',
            payments: 'Ödemeler & Para İşleri',
            complaints: 'Şikayet veya Rahatsızlık',
            information: 'Bilgi & Hizmetler',
            back: 'Geri',
            repairsAria: 'Tamirat ve bakıma git',
            paymentsAria: 'Ödemeler ve para işlerine git',
            complaintsAria: 'Şikayetlere git',
            informationAria: 'Bilgi ve hizmetlere git'
        },
        ar: {
            language: 'العربية',
            question: 'بماذا يمكننا مساعدتك؟',
            repairs: 'الإصلاحات والصيانة',
            payments: 'المدفوعات والشؤون المالية',
            complaints: 'شكوى أو إزعاج',
            information: 'المعلومات والخدمات',
            back: 'رجوع',
            repairsAria: 'انتقل إلى الإصلاحات والصيانة',
            paymentsAria: 'انتقل إلى المدفوعات',
            complaintsAria: 'انتقل إلى الشكاوى',
            informationAria: 'انتقل إلى المعلومات والخدمات'
        },
        es: {
            language: 'Español',
            question: '¿En qué podemos ayudarte?',
            repairs: 'Reparación y Mantenimiento',
            payments: 'Pagos y Finanzas',
            complaints: 'Queja o Molestia',
            information: 'Información y Servicios',
            back: 'Atrás',
            repairsAria: 'Navegar a reparación y mantenimiento',
            paymentsAria: 'Navegar a pagos y finanzas',
            complaintsAria: 'Navegar a quejas',
            informationAria: 'Navegar a información y servicios'
        },
        it: {
            language: 'Italiano',
            question: 'Come possiamo aiutarti?',
            repairs: 'Riparazioni e Manutenzione',
            payments: 'Pagamenti e Finanze',
            complaints: 'Reclamo o Disturbo',
            information: 'Informazioni e Servizi',
            back: 'Indietro',
            repairsAria: 'Vai a riparazioni e manutenzione',
            paymentsAria: 'Vai a pagamenti e finanze',
            complaintsAria: 'Vai a reclami',
            informationAria: 'Vai a informazioni e servizi'
        },
        pl: {
            language: 'Polski',
            question: 'W czym możemy pomóc?',
            repairs: 'Naprawy i Konserwacja',
            payments: 'Płatności i Finanse',
            complaints: 'Skarga lub Uciążliwość',
            information: 'Informacje i Usługi',
            back: 'Wstecz',
            repairsAria: 'Przejdź do napraw i konserwacji',
            paymentsAria: 'Przejdź do płatności i finansów',
            complaintsAria: 'Przejdź do skarg',
            informationAria: 'Przejdź do informacji i usług'
        },
        uk: {
            language: 'Українська',
            question: 'Чим ми можемо допомогти?',
            repairs: 'Ремонт та Обслуговування',
            payments: 'Платежі та Фінанси',
            complaints: 'Скарга або Порушення',
            information: 'Інформація та Послуги',
            back: 'Назад',
            repairsAria: 'Перейти до ремонту та обслуговування',
            paymentsAria: 'Перейти до платежів та фінансів',
            complaintsAria: 'Перейти до скарг',
            informationAria: 'Перейти до інформації та послуг'
        }
    };
    
    /**
     * @description Get logo URL from static resource
     */
    get logoUrl() {
        return WOONSTAD_LOGO;
    }
    
    /**
     * @description Get current language label
     */
    get currentLanguageLabel() {
        const languageNames = {
            nl: 'Nederlands',
            en: 'English',
            de: 'Deutsch',
            tr: 'Türkçe',
            ar: 'العربية',
            es: 'Español',
            it: 'Italiano',
            pl: 'Polski',
            uk: 'Українська'
        };
        return languageNames[this.currentLanguage] || 'Nederlands';
    }
    
    /**
     * @description Get icon name based on menu state
     */
    get languageIconName() {
        return this.isLanguageMenuOpen ? 'utility:chevronup' : 'utility:chevrondown';
    }
    
    /**
     * @description Get translated texts
     */
    get questionText() {
        return this.translations[this.currentLanguage]?.question || this.translations.nl.question;
    }
    
    get repairsText() {
        return this.translations[this.currentLanguage]?.repairs || this.translations.nl.repairs;
    }
    
    get paymentsText() {
        return this.translations[this.currentLanguage]?.payments || this.translations.nl.payments;
    }
    
    get complaintsText() {
        return this.translations[this.currentLanguage]?.complaints || this.translations.nl.complaints;
    }
    
    get informationText() {
        return this.translations[this.currentLanguage]?.information || this.translations.nl.information;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    /**
     * @description Get ARIA labels
     */
    get repairsAriaLabel() {
        return this.translations[this.currentLanguage]?.repairsAria || this.translations.nl.repairsAria;
    }
    
    get paymentsAriaLabel() {
        return this.translations[this.currentLanguage]?.paymentsAria || this.translations.nl.paymentsAria;
    }
    
    get complaintsAriaLabel() {
        return this.translations[this.currentLanguage]?.complaintsAria || this.translations.nl.complaintsAria;
    }
    
    get informationAriaLabel() {
        return this.translations[this.currentLanguage]?.informationAria || this.translations.nl.informationAria;
    }
    
    /**
     * @description Lifecycle hook - Component initialization
     */
    connectedCallback() {
        console.log('WoonstadBewonerFlow: Initialized with language:', this.currentLanguage);
        
        // Check URL parameters for language
        this.checkUrlParameters();
        
        // Check page reference state for language
        this.checkPageReference();
        
        // Add click outside listener
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    /**
     * @description Check page reference state for language
     */
    checkPageReference() {
        try {
            // Check if we have page reference with state
            const pageRef = this.pageRef;
            if (pageRef && pageRef.state) {
                const lang = pageRef.state.c__language || pageRef.state.language;
                if (lang && this.translations[lang]) {
                    this.currentLanguage = lang;
                    console.log('Language set from page state:', lang);
                }
            }
        } catch (error) {
            console.log('No page reference state available');
        }
    }
    
    /**
     * @description Check URL parameters for language preference
     */
    checkUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const langParam = urlParams.get('lang') || urlParams.get('c__language');
            
            if (langParam && this.translations[langParam]) {
                this.currentLanguage = langParam;
                console.log('Language set from URL:', langParam);
            }
            
            // Also check state from navigation
            if (history.state && history.state.language) {
                this.currentLanguage = history.state.language;
                console.log('Language set from history state:', history.state.language);
            }
        } catch (error) {
            console.error('Error checking URL parameters:', error);
        }
    }
    
    /**
     * @description Toggle language dropdown menu
     */
    toggleLanguageMenu(event) {
        event.stopPropagation();
        this.isLanguageMenuOpen = !this.isLanguageMenuOpen;
    }
    
    /**
     * @description Close language menu when clicking outside
     */
    closeLanguageMenu() {
        this.isLanguageMenuOpen = false;
    }
    
    /**
     * @description Handle language selection
     */
    selectLanguage(event) {
        event.stopPropagation();
        const selectedLang = event.currentTarget.dataset.lang;
        
        if (this.translations[selectedLang]) {
            this.currentLanguage = selectedLang;
            this.isLanguageMenuOpen = false;
            
            // Dispatch language change event
            const languageEvent = new CustomEvent('languagechange', {
                detail: {
                    language: selectedLang,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(languageEvent);
        }
    }
    
    /**
     * @description Handle service category selection
     */
    handleServiceSelection(event) {
        try {
            const selectedService = event.currentTarget.dataset.service;
            
            console.log(`WoonstadBewonerFlow: Service selected: ${selectedService}`);
            
            // Dispatch service selection event
            const serviceEvent = new CustomEvent('serviceselected', {
                detail: {
                    service: selectedService,
                    language: this.currentLanguage,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(serviceEvent);
            
            // Navigate to service-specific page
            this.navigateToService(selectedService);
            
        } catch (error) {
            console.error('Error in service selection:', error);
            this.showErrorToast('Er is een fout opgetreden. Probeer het opnieuw.');
        }
    }
    
    /**
     * @description Navigate to specific service page
     */
    navigateToService(service) {
        // All services navigate to bestaande-case page
        const caseUrl = `/BalieRochussestraat/bestaande-case`;
        const urlWithParams = `${caseUrl}?lang=${this.currentLanguage}&service=${service}`;
        
        console.log(`Navigating to bestaande-case for service: ${service}`);
        
        // Navigate to bestaande-case page
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: urlWithParams
            }
        });
    }
    
    /**
     * @description Handle back navigation
     */
    handleBack() {
        // Navigate back to welcome screen in BalieRochussestraat
        const backUrl = `/BalieRochussestraat?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
        
        // Also dispatch event for parent handling if needed
        const backEvent = new CustomEvent('backtoWelcome', {
            detail: {
                language: this.currentLanguage
            },
            bubbles: true,
            composed: true
        });
        this.dispatchEvent(backEvent);
    }
    
    /**
     * @description Show error toast
     */
    showErrorToast(message) {
        const evt = new ShowToastEvent({
            title: 'Error',
            message: message,
            variant: 'error',
            mode: 'dismissable'
        });
        this.dispatchEvent(evt);
    }
    
    /**
     * @description Cleanup on component removal
     */
    disconnectedCallback() {
        document.removeEventListener('click', this.handleClickOutside);
        console.log('WoonstadBewonerFlow: Component destroyed');
    }
}