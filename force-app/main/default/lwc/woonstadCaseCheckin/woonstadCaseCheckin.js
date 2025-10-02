/**
 * @description     Woonstad Rotterdam Case Check-in JavaScript Controller
 *                  Handles first name entry for existing case check-in
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - First name entry for existing case
 *                                              - Virtual keyboard support
 *                                              - Multi-language support
 *                                              - Case information display
 */

import { LightningElement, api, track } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class WoonstadCaseCheckin extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl';
    @track isLanguageMenuOpen = false;
    
    // Case information
    caseId = '';
    caseNumber = '';
    caseSubject = '';
    accountId = '';
    caseType = 'existing'; // 'existing' or 'new'
    
    // Form field
    @track voornaam = '';
    
    // Keyboard state
    @track showKeyboard = false;
    @track activeField = 'voornaam';
    @track keyboardValue = '';
    @track isShiftActive = false;
    
    // Translation dictionary
    translations = {
        nl: {
            language: 'Nederlands',
            formTitle: 'Vul je gegevens in',
            selectedCase: 'Geselecteerde zaak',
            newCase: 'Nieuwe zaak aanmaken',
            voornaam: 'Voornaam',
            voornaamPlaceholder: 'Vul hier je voornaam in',
            nameHint: 'Je naam tonen we op het wachtscherm',
            back: 'Terug',
            submit: 'Zaak aanmelden',
            submitNew: 'Nieuwe zaak aanmelden',
            space: 'spatie',
            enter: 'Enter'
        },
        en: {
            language: 'English',
            formTitle: 'Enter your details',
            selectedCase: 'Selected case',
            newCase: 'Create new case',
            voornaam: 'First name',
            voornaamPlaceholder: 'Enter your first name',
            nameHint: 'We show your name on the waiting screen',
            back: 'Back',
            submit: 'Check in case',
            submitNew: 'Register new case',
            space: 'space',
            enter: 'Enter'
        },
        de: {
            language: 'Deutsch',
            formTitle: 'Geben Sie Ihre Daten ein',
            selectedCase: 'Ausgewählter Fall',
            voornaam: 'Vorname',
            voornaamPlaceholder: 'Geben Sie Ihren Vornamen ein',
            nameHint: 'Wir zeigen Ihren Namen auf dem Wartebildschirm',
            back: 'Zurück',
            submit: 'Fall anmelden',
            space: 'Leerzeichen',
            enter: 'Enter'
        },
        tr: {
            language: 'Türkçe',
            formTitle: 'Bilgilerinizi girin',
            selectedCase: 'Seçilen vaka',
            voornaam: 'Ad',
            voornaamPlaceholder: 'Adınızı girin',
            nameHint: 'Adınızı bekleme ekranında gösteriyoruz',
            back: 'Geri',
            submit: 'Vaka kaydı',
            space: 'boşluk',
            enter: 'Enter'
        },
        ar: {
            language: 'العربية',
            formTitle: 'أدخل بياناتك',
            selectedCase: 'الحالة المحددة',
            voornaam: 'الاسم الأول',
            voornaamPlaceholder: 'أدخل اسمك الأول',
            nameHint: 'نعرض اسمك على شاشة الانتظار',
            back: 'رجوع',
            submit: 'تسجيل الحالة',
            space: 'مسافة',
            enter: 'إدخال'
        },
        es: {
            language: 'Español',
            formTitle: 'Introduce tus datos',
            selectedCase: 'Caso seleccionado',
            voornaam: 'Nombre',
            voornaamPlaceholder: 'Introduce tu nombre',
            nameHint: 'Mostramos tu nombre en la pantalla de espera',
            back: 'Atrás',
            submit: 'Registrar caso',
            space: 'espacio',
            enter: 'Enter'
        },
        it: {
            language: 'Italiano',
            formTitle: 'Inserisci i tuoi dati',
            selectedCase: 'Caso selezionato',
            voornaam: 'Nome',
            voornaamPlaceholder: 'Inserisci il tuo nome',
            nameHint: 'Mostriamo il tuo nome sullo schermo di attesa',
            back: 'Indietro',
            submit: 'Registra caso',
            space: 'spazio',
            enter: 'Invio'
        },
        pl: {
            language: 'Polski',
            formTitle: 'Wprowadź swoje dane',
            selectedCase: 'Wybrana sprawa',
            voornaam: 'Imię',
            voornaamPlaceholder: 'Wprowadź swoje imię',
            nameHint: 'Twoje imię pokażemy na ekranie oczekiwania',
            back: 'Wstecz',
            submit: 'Zgłoś sprawę',
            space: 'spacja',
            enter: 'Enter'
        },
        uk: {
            language: 'Українська',
            formTitle: 'Введіть ваші дані',
            selectedCase: 'Вибрана справа',
            voornaam: "Ім'я",
            voornaamPlaceholder: "Введіть своє ім'я",
            nameHint: "Ми покажемо ваше ім'я на екрані очікування",
            back: 'Назад',
            submit: 'Зареєструвати справу',
            space: 'пробіл',
            enter: 'Ввід'
        }
    };
    
    // Keyboard layout
    get numberKeys() {
        return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    }
    
    get firstRow() {
        const keys = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
        return this.isShiftActive ? keys.map(k => k.toUpperCase()) : keys;
    }
    
    get secondRow() {
        const keys = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
        return this.isShiftActive ? keys.map(k => k.toUpperCase()) : keys;
    }
    
    get thirdRow() {
        const keys = ['z', 'x', 'c', 'v', 'b', 'n', 'm'];
        return this.isShiftActive ? keys.map(k => k.toUpperCase()) : keys;
    }
    
    // Getters for translations
    get logoUrl() {
        return WOONSTAD_LOGO;
    }
    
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
    
    get languageIconName() {
        return this.isLanguageMenuOpen ? 'utility:chevronup' : 'utility:chevrondown';
    }
    
    get formTitle() {
        return this.translations[this.currentLanguage]?.formTitle || this.translations.nl.formTitle;
    }
    
    get selectedCaseLabel() {
        return this.translations[this.currentLanguage]?.selectedCase || this.translations.nl.selectedCase;
    }
    
    get voornaamLabel() {
        return this.translations[this.currentLanguage]?.voornaam || this.translations.nl.voornaam;
    }
    
    get voornaamPlaceholder() {
        return this.translations[this.currentLanguage]?.voornaamPlaceholder || this.translations.nl.voornaamPlaceholder;
    }
    
    get nameHintText() {
        return this.translations[this.currentLanguage]?.nameHint || this.translations.nl.nameHint;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    get submitText() {
        if (this.caseType === 'new') {
            return this.translations[this.currentLanguage]?.submitNew || this.translations.nl.submitNew;
        }
        return this.translations[this.currentLanguage]?.submit || this.translations.nl.submit;
    }
    
    get spaceText() {
        return this.translations[this.currentLanguage]?.space || this.translations.nl.space;
    }
    
    get enterText() {
        return this.translations[this.currentLanguage]?.enter || this.translations.nl.enter;
    }
    
    get activeFieldLabel() {
        return this.voornaamLabel;
    }
    
    connectedCallback() {
        console.log('WoonstadCaseCheckin: Initialized with language:', this.currentLanguage);
        this.extractUrlParameters();
        
        // Add click outside listener
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    extractUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            
            // Get language
            const langParam = urlParams.get('lang') || urlParams.get('c__language');
            if (langParam && this.translations[langParam]) {
                this.currentLanguage = langParam;
            }
            
            // Get case type (existing or new)
            const typeParam = urlParams.get('type');
            if (typeParam) {
                this.caseType = typeParam;
                console.log('Case Type:', this.caseType);
            }
            
            // Get case information (for existing cases)
            const caseIdParam = urlParams.get('caseId') || urlParams.get('id');
            const caseNumberParam = urlParams.get('caseNumber');
            const caseSubjectParam = urlParams.get('subject');
            const accountIdParam = urlParams.get('accountId');
            
            if (caseIdParam) {
                this.caseId = caseIdParam;
                console.log('Case ID:', this.caseId);
            }
            if (caseNumberParam) {
                this.caseNumber = caseNumberParam;
                console.log('Case Number:', this.caseNumber);
            }
            if (caseSubjectParam) {
                this.caseSubject = decodeURIComponent(caseSubjectParam);
                console.log('Case Subject:', this.caseSubject);
            }
            if (accountIdParam) {
                this.accountId = accountIdParam;
                console.log('Account ID:', this.accountId);
            }
        } catch (error) {
            console.error('Error extracting URL parameters:', error);
        }
    }
    
    // Language menu handlers
    toggleLanguageMenu(event) {
        event.stopPropagation();
        this.isLanguageMenuOpen = !this.isLanguageMenuOpen;
    }
    
    closeLanguageMenu() {
        this.isLanguageMenuOpen = false;
    }
    
    selectLanguage(event) {
        event.stopPropagation();
        const selectedLang = event.currentTarget.dataset.lang;
        
        if (this.translations[selectedLang]) {
            this.currentLanguage = selectedLang;
            this.isLanguageMenuOpen = false;
        }
    }
    
    // Input handlers
    handleInputFocus(event) {
        this.activeField = 'voornaam';
        this.keyboardValue = this.voornaam || '';
        this.showKeyboard = true;
    }
    
    handleInputChange(event) {
        this.voornaam = event.target.value;
    }
    
    // Virtual keyboard handlers
    handleKeyPress(event) {
        const key = event.target.dataset.key;
        this.keyboardValue += key;
        this.voornaam = this.keyboardValue;
        
        // Auto-capitalize first letter
        if (this.keyboardValue.length === 1) {
            this.keyboardValue = this.keyboardValue.toUpperCase();
            this.voornaam = this.keyboardValue;
        }
    }
    
    handleBackspace() {
        if (this.keyboardValue.length > 0) {
            this.keyboardValue = this.keyboardValue.slice(0, -1);
            this.voornaam = this.keyboardValue;
        }
    }
    
    handleSpace() {
        this.keyboardValue += ' ';
        this.voornaam = this.keyboardValue;
    }
    
    handleEnter() {
        this.closeKeyboard();
    }
    
    toggleShift() {
        this.isShiftActive = !this.isShiftActive;
    }
    
    closeKeyboard() {
        this.showKeyboard = false;
        this.keyboardValue = '';
        this.isShiftActive = false;
    }
    
    // Navigation handlers
    handleBack() {
        // Go back to search results
        const backUrl = `/BalieRochussestraat/search-results-open-cases?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
    }
    
    handleSubmit() {
        if (this.validateForm()) {
            // Dispatch event with check-in data
            const checkinEvent = new CustomEvent('casecheckin', {
                detail: {
                    voornaam: this.voornaam,
                    caseId: this.caseId,
                    caseNumber: this.caseNumber,
                    accountId: this.accountId,
                    caseType: this.caseType,
                    language: this.currentLanguage,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(checkinEvent);
            
            // Navigate to confirmation page
            let confirmUrl = `/BalieRochussestraat/bevestiging?lang=${this.currentLanguage}&type=${this.caseType}`;
            if (this.caseId) {
                confirmUrl += `&caseId=${this.caseId}`;
            }
            if (this.accountId) {
                confirmUrl += `&accountId=${this.accountId}`;
            }
            
            this[NavigationMixin.Navigate]({
                type: 'standard__webPage',
                attributes: {
                    url: confirmUrl
                }
            });
        }
    }
    
    validateForm() {
        if (!this.voornaam || this.voornaam.trim() === '') {
            this.showErrorToast('Vul je voornaam in');
            return false;
        }
        return true;
    }
    
    showErrorToast(message) {
        const evt = new ShowToastEvent({
            title: 'Error',
            message: message,
            variant: 'error',
            mode: 'dismissable'
        });
        this.dispatchEvent(evt);
    }
    
    disconnectedCallback() {
        document.removeEventListener('click', this.handleClickOutside);
    }
}