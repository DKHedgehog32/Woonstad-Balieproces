/**
 * @description     Woonstad Rotterdam Case Selection JavaScript Controller
 *                  Handles case type selection (new or existing) with multi-language support
 *                  Maintains language selection from previous screens
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - New/existing case selection
 *                                              - Multi-language support (9 languages)
 *                                              - Language persistence from previous screens
 *                                              - Back navigation functionality
 */

import { LightningElement, api, track, wire } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class WoonstadBewonerBestaandeCase extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl'; // Will be set from parent or URL
    @track isLanguageMenuOpen = false;
    serviceType = null; // Store the service type from URL parameter
    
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
    
    // Translation dictionary for case selection
    translations = {
        nl: {
            language: 'Nederlands',
            question: 'Waar kom je voor?',
            newCase: 'Ik kom voor een nieuwe zaak',
            existingCase: 'Ik kom voor een bestaande zaak',
            back: 'Terug',
            newCaseAria: 'Navigeer naar nieuwe zaak aanmaken',
            existingCaseAria: 'Navigeer naar bestaande zaak opzoeken'
        },
        en: {
            language: 'English',
            question: 'What brings you here?',
            newCase: 'I need to create a new case',
            existingCase: 'I have an existing case',
            back: 'Back',
            newCaseAria: 'Navigate to create new case',
            existingCaseAria: 'Navigate to existing case lookup'
        },
        de: {
            language: 'Deutsch',
            question: 'Wofür kommen Sie?',
            newCase: 'Ich komme für einen neuen Fall',
            existingCase: 'Ich habe einen bestehenden Fall',
            back: 'Zurück',
            newCaseAria: 'Zu neuem Fall navigieren',
            existingCaseAria: 'Zu bestehendem Fall navigieren'
        },
        tr: {
            language: 'Türkçe',
            question: 'Ne için geldiniz?',
            newCase: 'Yeni bir vaka için geldim',
            existingCase: 'Mevcut bir vakam var',
            back: 'Geri',
            newCaseAria: 'Yeni vaka oluşturmaya git',
            existingCaseAria: 'Mevcut vakaya git'
        },
        ar: {
            language: 'العربية',
            question: 'ما الذي أتى بك هنا؟',
            newCase: 'أحتاج إلى إنشاء حالة جديدة',
            existingCase: 'لدي حالة موجودة',
            back: 'رجوع',
            newCaseAria: 'انتقل إلى إنشاء حالة جديدة',
            existingCaseAria: 'انتقل إلى البحث عن حالة موجودة'
        },
        es: {
            language: 'Español',
            question: '¿Para qué vienes?',
            newCase: 'Vengo por un caso nuevo',
            existingCase: 'Tengo un caso existente',
            back: 'Atrás',
            newCaseAria: 'Navegar para crear caso nuevo',
            existingCaseAria: 'Navegar a caso existente'
        },
        it: {
            language: 'Italiano',
            question: 'Per cosa sei qui?',
            newCase: 'Vengo per un nuovo caso',
            existingCase: 'Ho un caso esistente',
            back: 'Indietro',
            newCaseAria: 'Vai a nuovo caso',
            existingCaseAria: 'Vai a caso esistente'
        },
        pl: {
            language: 'Polski',
            question: 'W czym możemy pomóc?',
            newCase: 'Przychodzę w nowej sprawie',
            existingCase: 'Mam istniejącą sprawę',
            back: 'Wstecz',
            newCaseAria: 'Przejdź do nowej sprawy',
            existingCaseAria: 'Przejdź do istniejącej sprawy'
        },
        uk: {
            language: 'Українська',
            question: 'З чим ви прийшли?',
            newCase: 'Я прийшов для нової справи',
            existingCase: 'У мене є існуюча справа',
            back: 'Назад',
            newCaseAria: 'Перейти до нової справи',
            existingCaseAria: 'Перейти до існуючої справи'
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
    
    get newCaseText() {
        return this.translations[this.currentLanguage]?.newCase || this.translations.nl.newCase;
    }
    
    get existingCaseText() {
        return this.translations[this.currentLanguage]?.existingCase || this.translations.nl.existingCase;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    /**
     * @description Get ARIA labels
     */
    get newCaseAriaLabel() {
        return this.translations[this.currentLanguage]?.newCaseAria || this.translations.nl.newCaseAria;
    }
    
    get existingCaseAriaLabel() {
        return this.translations[this.currentLanguage]?.existingCaseAria || this.translations.nl.existingCaseAria;
    }
    
    /**
     * @description Lifecycle hook - Component initialization
     */
    connectedCallback() {
        console.log('WoonstadBewonerBestaandeCase: Initialized with language:', this.currentLanguage);
        
        // Check URL parameters for language
        this.checkUrlParameters();
        
        // Add click outside listener
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    /**
     * @description Check URL parameters for language preference
     */
    checkUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const langParam = urlParams.get('lang') || urlParams.get('c__language');
            const serviceParam = urlParams.get('service');
            
            if (langParam && this.translations[langParam]) {
                this.currentLanguage = langParam;
                console.log('Language set from URL:', langParam);
            }
            
            if (serviceParam) {
                console.log('Service parameter received:', serviceParam);
                // Store the service type for later use
                this.serviceType = serviceParam;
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
     * @description Handle case type selection
     */
    handleCaseSelection(event) {
        try {
            const caseType = event.currentTarget.dataset.caseType;
            
            console.log(`WoonstadBewonerBestaandeCase: Case type selected: ${caseType}`);
            
            // Dispatch case selection event
            const caseEvent = new CustomEvent('caseselected', {
                detail: {
                    caseType: caseType,
                    language: this.currentLanguage,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(caseEvent);
            
            // Navigate to appropriate page
            this.navigateToCaseType(caseType);
            
        } catch (error) {
            console.error('Error in case selection:', error);
            this.showErrorToast('Er is een fout opgetreden. Probeer het opnieuw.');
        }
    }
    
    /**
     * @description Navigate to specific case type page
     */
    navigateToCaseType(caseType) {
        let caseUrl;
        
        switch(caseType) {
            case 'new':
                // Navigate to data input form for new case
                caseUrl = `/BalieRochussestraat/gegevens-invullen`;
                break;
                
            case 'existing':
                // Navigate to search open cases page
                caseUrl = `/BalieRochussestraat/search-open-cases`;
                break;
                
            default:
                console.warn(`Unknown case type: ${caseType}`);
                return;
        }
        
        // Add language and service parameters
        let urlWithParams = `${caseUrl}?lang=${this.currentLanguage}`;
        if (this.serviceType) {
            urlWithParams += `&service=${this.serviceType}`;
        }
        
        // Navigate to case page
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
        // Navigate back to bewoner flow (service selection)
        const backUrl = `/BalieRochussestraat/ik-ben-een-bewoner?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
        
        // Also dispatch event for parent handling if needed
        const backEvent = new CustomEvent('backtobewoner', {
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
        console.log('WoonstadBewonerBestaandeCase: Component destroyed');
    }
}