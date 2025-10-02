/**
 * @description     Woonstad Rotterdam Search Open Cases JavaScript Controller
 *                  Handles search form for finding open cases with virtual keyboard support
 *                  Based on klantGegevens component without voornaam field
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Open cases search form
 *                                              - Virtual keyboard implementation
 *                                              - Multi-language support (9 languages)
 *                                              - Search validation and submission
 */

import { LightningElement, api, track, wire } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class WoonstadSearchOpenCases extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl';
    @track isLanguageMenuOpen = false;
    
    // Form fields (no voornaam)
    @track geboortedatum = '';
    @track postcode = '';
    @track telefoonnummer = '';
    
    // Keyboard state
    @track showKeyboard = false;
    @track activeField = '';
    @track keyboardValue = '';
    @track isShiftActive = false;
    
    // Page reference to get state parameters
    @wire(CurrentPageReference)
    setCurrentPageReference(currentPageReference) {
        if (currentPageReference && currentPageReference.state) {
            const lang = currentPageReference.state.c__language || currentPageReference.state.language;
            if (lang && this.translations[lang]) {
                this.currentLanguage = lang;
            }
        }
    }
    
    // Translation dictionary
    translations = {
        nl: {
            language: 'Nederlands',
            formTitle: 'Zoek je openstaande zaken',
            geboortedatum: 'Geboortedatum',
            postcode: 'Postcode',
            telefoonnummer: 'Telefoonnummer',
            postcodePlaceholder: 'Bv. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Terug',
            searchButton: 'Openstaande zaken zoeken',
            space: 'spatie',
            enter: 'Enter'
        },
        en: {
            language: 'English',
            formTitle: 'Search your open cases',
            geboortedatum: 'Date of birth',
            postcode: 'Postal code',
            telefoonnummer: 'Phone number',
            postcodePlaceholder: 'E.g. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Back',
            searchButton: 'Search open cases',
            space: 'space',
            enter: 'Enter'
        },
        de: {
            language: 'Deutsch',
            formTitle: 'Suchen Sie Ihre offenen Fälle',
            geboortedatum: 'Geburtsdatum',
            postcode: 'Postleitzahl',
            telefoonnummer: 'Telefonnummer',
            postcodePlaceholder: 'Z.B. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Zurück',
            searchButton: 'Offene Fälle suchen',
            space: 'Leerzeichen',
            enter: 'Enter'
        },
        tr: {
            language: 'Türkçe',
            formTitle: 'Açık vakalarınızı arayın',
            geboortedatum: 'Doğum tarihi',
            postcode: 'Posta kodu',
            telefoonnummer: 'Telefon numarası',
            postcodePlaceholder: 'Örn. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Geri',
            searchButton: 'Açık vakaları ara',
            space: 'boşluk',
            enter: 'Enter'
        },
        ar: {
            language: 'العربية',
            formTitle: 'ابحث عن الحالات المفتوحة',
            geboortedatum: 'تاريخ الميلاد',
            postcode: 'الرمز البريدي',
            telefoonnummer: 'رقم الهاتف',
            postcodePlaceholder: 'مثال 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'رجوع',
            searchButton: 'البحث عن الحالات المفتوحة',
            space: 'مسافة',
            enter: 'إدخال'
        },
        es: {
            language: 'Español',
            formTitle: 'Busca tus casos abiertos',
            geboortedatum: 'Fecha de nacimiento',
            postcode: 'Código postal',
            telefoonnummer: 'Número de teléfono',
            postcodePlaceholder: 'Ej. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Atrás',
            searchButton: 'Buscar casos abiertos',
            space: 'espacio',
            enter: 'Enter'
        },
        it: {
            language: 'Italiano',
            formTitle: 'Cerca i tuoi casi aperti',
            geboortedatum: 'Data di nascita',
            postcode: 'Codice postale',
            telefoonnummer: 'Numero di telefono',
            postcodePlaceholder: 'Es. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Indietro',
            searchButton: 'Cerca casi aperti',
            space: 'spazio',
            enter: 'Invio'
        },
        pl: {
            language: 'Polski',
            formTitle: 'Wyszukaj otwarte sprawy',
            geboortedatum: 'Data urodzenia',
            postcode: 'Kod pocztowy',
            telefoonnummer: 'Numer telefonu',
            postcodePlaceholder: 'Np. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Wstecz',
            searchButton: 'Szukaj otwartych spraw',
            space: 'spacja',
            enter: 'Enter'
        },
        uk: {
            language: 'Українська',
            formTitle: 'Знайдіть відкриті справи',
            geboortedatum: 'Дата народження',
            postcode: 'Поштовий індекс',
            telefoonnummer: 'Номер телефону',
            postcodePlaceholder: 'Напр. 3034 XP',
            phonePlaceholder: '06-12345678',
            back: 'Назад',
            searchButton: 'Шукати відкриті справи',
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
    
    get showDateKeys() {
        return this.activeField === 'geboortedatum';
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
    
    get geboortedatumLabel() {
        return this.translations[this.currentLanguage]?.geboortedatum || this.translations.nl.geboortedatum;
    }
    
    get postcodeLabel() {
        return this.translations[this.currentLanguage]?.postcode || this.translations.nl.postcode;
    }
    
    get telefoonnummerLabel() {
        return this.translations[this.currentLanguage]?.telefoonnummer || this.translations.nl.telefoonnummer;
    }
    
    get postcodePlaceholder() {
        return this.translations[this.currentLanguage]?.postcodePlaceholder || this.translations.nl.postcodePlaceholder;
    }
    
    get phonePlaceholder() {
        return this.translations[this.currentLanguage]?.phonePlaceholder || this.translations.nl.phonePlaceholder;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    get searchButtonText() {
        return this.translations[this.currentLanguage]?.searchButton || this.translations.nl.searchButton;
    }
    
    get spaceText() {
        return this.translations[this.currentLanguage]?.space || this.translations.nl.space;
    }
    
    get enterText() {
        return this.translations[this.currentLanguage]?.enter || this.translations.nl.enter;
    }
    
    connectedCallback() {
        console.log('WoonstadSearchOpenCases: Initialized with language:', this.currentLanguage);
        this.checkUrlParameters();
        
        // Add click outside listener
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    checkUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const langParam = urlParams.get('lang') || urlParams.get('c__language');
            
            if (langParam && this.translations[langParam]) {
                this.currentLanguage = langParam;
            }
        } catch (error) {
            console.error('Error checking URL parameters:', error);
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
        const field = event.target.dataset.field;
        this.activeField = field;
        this.keyboardValue = this[field] || '';
        this.showKeyboard = true;
    }
    
    handleInputChange(event) {
        const field = event.target.dataset.field;
        this[field] = event.target.value;
    }
    
    // Virtual keyboard handlers
    handleKeyPress(event) {
        const key = event.target.dataset.key;
        this.keyboardValue += key;
        this[this.activeField] = this.keyboardValue;
        
        // Auto-format date
        if (this.activeField === 'geboortedatum') {
            this.formatDate();
        }
        
        // Auto-format postcode
        if (this.activeField === 'postcode') {
            this.formatPostcode();
        }
    }
    
    handleBackspace() {
        if (this.keyboardValue.length > 0) {
            this.keyboardValue = this.keyboardValue.slice(0, -1);
            this[this.activeField] = this.keyboardValue;
        }
    }
    
    handleSpace() {
        this.keyboardValue += ' ';
        this[this.activeField] = this.keyboardValue;
    }
    
    handleEnter() {
        this.closeKeyboard();
    }
    
    toggleShift() {
        this.isShiftActive = !this.isShiftActive;
    }
    
    closeKeyboard() {
        this.showKeyboard = false;
        this.activeField = '';
        this.keyboardValue = '';
        this.isShiftActive = false;
    }
    
    formatDate() {
        let value = this.keyboardValue.replace(/[^\d]/g, '');
        if (value.length >= 2) {
            value = value.slice(0, 2) + '-' + value.slice(2);
        }
        if (value.length >= 5) {
            value = value.slice(0, 5) + '-' + value.slice(5, 9);
        }
        this.keyboardValue = value;
        this.geboortedatum = value;
    }
    
    formatPostcode() {
        let value = this.keyboardValue.toUpperCase();
        if (value.length > 4 && value.indexOf(' ') === -1) {
            value = value.slice(0, 4) + ' ' + value.slice(4);
        }
        this.keyboardValue = value;
        this.postcode = value;
    }
    
    // Navigation handlers
    handleBack() {
        // Navigate back to case selection page
        const backUrl = `/BalieRochussestraat/bestaande-case?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
    }
    
    handleSearch() {
        if (this.validateForm()) {
            // Dispatch event with search criteria
            const searchEvent = new CustomEvent('searchcases', {
                detail: {
                    geboortedatum: this.geboortedatum,
                    postcode: this.postcode,
                    telefoonnummer: this.telefoonnummer,
                    language: this.currentLanguage,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(searchEvent);
            
            // Navigate to search results page with updated URL
            let searchUrl = `/BalieRochussestraat/search-results-open-cases?lang=${this.currentLanguage}&dob=${this.geboortedatum}&pc=${this.postcode}`;
            if (this.telefoonnummer) {
                searchUrl += `&phone=${this.telefoonnummer}`;
            }
            
            this[NavigationMixin.Navigate]({
                type: 'standard__webPage',
                attributes: {
                    url: searchUrl
                }
            });
        }
    }
    
    validateForm() {
        // ALL three fields are required
        if (!this.geboortedatum || !this.postcode || !this.telefoonnummer) {
            this.showErrorToast('Vul alle velden in (geboortedatum, postcode en telefoonnummer)');
            return false;
        }
        
        // Validate date format
        const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
        if (!dateRegex.test(this.geboortedatum)) {
            this.showErrorToast('Vul een geldige datum in (dd-mm-jjjj)');
            return false;
        }
        
        // Validate postcode format
        const postcodeRegex = /^\d{4}\s?[A-Z]{2}$/;
        if (!postcodeRegex.test(this.postcode)) {
            this.showErrorToast('Vul een geldige postcode in');
            return false;
        }
        
        // Validate phone number (at least 10 digits)
        const phoneDigits = this.telefoonnummer.replace(/[^0-9]/g, '');
        if (phoneDigits.length < 10) {
            this.showErrorToast('Vul een geldig telefoonnummer in');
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
        console.log('WoonstadSearchOpenCases: Component destroyed');
    }
}