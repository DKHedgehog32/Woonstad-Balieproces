/**
 * @description     Woonstad Rotterdam Customer Data Form JavaScript Controller
 *                  Handles customer data collection with virtual keyboard support
 *                  Maintains language selection from previous screens
 *                  Updated to use house number instead of phone number for account matching
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Customer data form fields
 *                                              - Virtual keyboard implementation
 *                                              - Multi-language support (9 languages)
 *                                              - Form validation and submission
 * 2025-01-27       Dennis van Musschenbroek    Updated to use house number instead of phone number
 *                                              - Replaced telefoonnummer with huisnummer
 *                                              - Updated translations for all languages
 *                                              - Updated Apex method call parameters
 *                                              - Enhanced form validation
 */

import { LightningElement, api, track, wire } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import processVisitorRegistration from '@salesforce/apex/WoonstadKlantGegevensController.processVisitorRegistration';

export default class WoonstadKlantGegevens extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl';
    @track isLanguageMenuOpen = false;
    
    // Form fields (updated to use house number instead of phone)
    @track voornaam = '';
    @track geboortedatum = '';
    @track postcode = '';
    @track huisnummer = '';
    @track isLoading = false;
    
    // Keyboard state
    @track showKeyboard = false;
    @track activeField = '';
    @track keyboardValue = '';
    @track isShiftActive = false;
    showNameOnScreen = true;
    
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
    
    // Translation dictionary (updated with house number translations)
    translations = {
        nl: {
            language: 'Nederlands',
            formTitle: 'Vul je gegevens in',
            voornaam: 'Voornaam',
            geboortedatum: 'Geboortedatum',
            postcode: 'Postcode',
            huisnummer: 'Huisnummer',
            nameHint: 'Je naam tonen we op het wachtscherm',
            postcodePlaceholder: 'Bv. 3034 XP',
            houseNumberPlaceholder: 'Bv. 42, 123a',
            back: 'Terug',
            submit: 'Bezoek aanmelden',
            space: 'spatie',
            enter: 'Enter'
        },
        en: {
            language: 'English',
            formTitle: 'Enter your details',
            voornaam: 'First name',
            geboortedatum: 'Date of birth',
            postcode: 'Postal code',
            huisnummer: 'House number',
            nameHint: 'We show your name on the waiting screen',
            postcodePlaceholder: 'E.g. 3034 XP',
            houseNumberPlaceholder: 'E.g. 42, 123a',
            back: 'Back',
            submit: 'Register visit',
            space: 'space',
            enter: 'Enter'
        },
        de: {
            language: 'Deutsch',
            formTitle: 'Geben Sie Ihre Daten ein',
            voornaam: 'Vorname',
            geboortedatum: 'Geburtsdatum',
            postcode: 'Postleitzahl',
            huisnummer: 'Hausnummer',
            nameHint: 'Wir zeigen Ihren Namen auf dem Wartebildschirm',
            postcodePlaceholder: 'Z.B. 3034 XP',
            houseNumberPlaceholder: 'Z.B. 42, 123a',
            back: 'Zurück',
            submit: 'Besuch anmelden',
            space: 'Leerzeichen',
            enter: 'Enter'
        },
        tr: {
            language: 'Türkçe',
            formTitle: 'Bilgilerinizi girin',
            voornaam: 'Ad',
            geboortedatum: 'Doğum tarihi',
            postcode: 'Posta kodu',
            huisnummer: 'Ev numarası',
            nameHint: 'Adınızı bekleme ekranında gösteriyoruz',
            postcodePlaceholder: 'Örn. 3034 XP',
            houseNumberPlaceholder: 'Örn. 42, 123a',
            back: 'Geri',
            submit: 'Ziyareti kaydet',
            space: 'boşluk',
            enter: 'Enter'
        },
        ar: {
            language: 'العربية',
            formTitle: 'أدخل بياناتك',
            voornaam: 'الاسم الأول',
            geboortedatum: 'تاريخ الميلاد',
            postcode: 'الرمز البريدي',
            huisnummer: 'رقم المنزل',
            nameHint: 'نعرض اسمك على شاشة الانتظار',
            postcodePlaceholder: 'مثال 3034 XP',
            houseNumberPlaceholder: 'مثال 42، 123a',
            back: 'رجوع',
            submit: 'تسجيل الزيارة',
            space: 'مسافة',
            enter: 'إدخال'
        },
        es: {
            language: 'Español',
            formTitle: 'Introduce tus datos',
            voornaam: 'Nombre',
            geboortedatum: 'Fecha de nacimiento',
            postcode: 'Código postal',
            huisnummer: 'Número de casa',
            nameHint: 'Mostramos tu nombre en la pantalla de espera',
            postcodePlaceholder: 'Ej. 3034 XP',
            houseNumberPlaceholder: 'Ej. 42, 123a',
            back: 'Atrás',
            submit: 'Registrar visita',
            space: 'espacio',
            enter: 'Enter'
        },
        it: {
            language: 'Italiano',
            formTitle: 'Inserisci i tuoi dati',
            voornaam: 'Nome',
            geboortedatum: 'Data di nascita',
            postcode: 'Codice postale',
            huisnummer: 'Numero civico',
            nameHint: 'Mostriamo il tuo nome sullo schermo di attesa',
            postcodePlaceholder: 'Es. 3034 XP',
            houseNumberPlaceholder: 'Es. 42, 123a',
            back: 'Indietro',
            submit: 'Registra visita',
            space: 'spazio',
            enter: 'Invio'
        },
        pl: {
            language: 'Polski',
            formTitle: 'Wprowadź swoje dane',
            voornaam: 'Imię',
            geboortedatum: 'Data urodzenia',
            postcode: 'Kod pocztowy',
            huisnummer: 'Numer domu',
            nameHint: 'Twoje imię pokażemy na ekranie oczekiwania',
            postcodePlaceholder: 'Np. 3034 XP',
            houseNumberPlaceholder: 'Np. 42, 123a',
            back: 'Wstecz',
            submit: 'Zarejestruj wizytę',
            space: 'spacja',
            enter: 'Enter'
        },
        uk: {
            language: 'Українська',
            formTitle: 'Введіть ваші дані',
            voornaam: "Ім'я",
            geboortedatum: 'Дата народження',
            postcode: 'Поштовий індекс',
            huisnummer: 'Номер будинку',
            nameHint: "Ми покажемо ваше ім'я на екрані очікування",
            postcodePlaceholder: 'Напр. 3034 XP',
            houseNumberPlaceholder: 'Напр. 42, 123a',
            back: 'Назад',
            submit: 'Зареєструвати візит',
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
    
    get showHouseNumberKeys() {
        return this.activeField === 'huisnummer';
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
    
    get languageOptions() {
        return [
            { value: 'nl', label: 'Nederlands' },
            { value: 'en', label: 'English' },
            { value: 'de', label: 'Deutsch' },
            { value: 'tr', label: 'Türkçe' },
            { value: 'ar', label: 'العربية' },
            { value: 'es', label: 'Español' },
            { value: 'it', label: 'Italiano' },
            { value: 'pl', label: 'Polski' },
            { value: 'uk', label: 'Українська' }
        ];
    }
    
    get languageIconName() {
        return this.isLanguageMenuOpen ? 'utility:chevronup' : 'utility:chevrondown';
    }
    
    get formTitle() {
        return this.translations[this.currentLanguage]?.formTitle || this.translations.nl.formTitle;
    }
    
    get voornaamLabel() {
        return this.translations[this.currentLanguage]?.voornaam || this.translations.nl.voornaam;
    }
    
    get geboortedatumLabel() {
        return this.translations[this.currentLanguage]?.geboortedatum || this.translations.nl.geboortedatum;
    }
    
    get postcodeLabel() {
        return this.translations[this.currentLanguage]?.postcode || this.translations.nl.postcode;
    }
    
    get huisnummerLabel() {
        return this.translations[this.currentLanguage]?.huisnummer || this.translations.nl.huisnummer;
    }
    
    get nameHintText() {
        return this.translations[this.currentLanguage]?.nameHint || this.translations.nl.nameHint;
    }
    
    get postcodePlaceholder() {
        return this.translations[this.currentLanguage]?.postcodePlaceholder || this.translations.nl.postcodePlaceholder;
    }
    
    get houseNumberPlaceholder() {
        return this.translations[this.currentLanguage]?.houseNumberPlaceholder || this.translations.nl.houseNumberPlaceholder;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    get submitText() {
        return this.translations[this.currentLanguage]?.submit || this.translations.nl.submit;
    }
    
    get spaceText() {
        return this.translations[this.currentLanguage]?.space || this.translations.nl.space;
    }
    
    get enterText() {
        return this.translations[this.currentLanguage]?.enter || this.translations.nl.enter;
    }
    
    connectedCallback() {
        console.log('WoonstadKlantGegevens: Initialized with language:', this.currentLanguage);
        this.checkUrlParameters();
        
        // Add click outside listener for language menu
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    /**
     * @description Handle logo image load errors
     */
    handleLogoError(event) {
        // Hide the logo if it fails to load
        event.target.style.display = 'none';
        console.warn('Woonstad logo failed to load');
    }
    
    /**
     * @description Check URL parameters for language selection
     */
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
    
    /**
     * @description Format date input as dd-mm-yyyy
     */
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
    
    /**
     * @description Format postcode input with space after 4 characters
     */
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
        const backUrl = `/BalieRochussestraat/bestaande-case?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
    }
    
    /**
     * @description Handle form submission with house number instead of phone number
     */
    handleSubmit() {
        console.log('Form submission started');
        console.log('Form values:', {
            voornaam: this.voornaam,
            geboortedatum: this.geboortedatum,
            postcode: this.postcode,
            huisnummer: this.huisnummer
        });
        
        if (this.validateForm()) {
            // Show loading state
            this.isLoading = true;
            
            // Get service type from URL if available
            const urlParams = new URLSearchParams(window.location.search);
            const serviceType = urlParams.get('service') || '';
            
            console.log('Calling Apex method with:', {
                voornaam: this.voornaam,
                geboortedatum: this.geboortedatum,
                postcode: this.postcode,
                houseNumber: this.huisnummer,
                serviceType: serviceType
            });
            
            // Call Apex to process registration (updated to use house number)
            processVisitorRegistration({
                voornaam: this.voornaam,
                geboortedatum: this.geboortedatum,
                postcode: this.postcode,
                houseNumber: this.huisnummer,  // Updated parameter name
                serviceType: serviceType
            })
            .then(result => {
                this.isLoading = false;
                console.log('Apex response:', result);
                
                if (result.success) {
                    console.log('Registration successful, navigating to success page');
                    
                    // Dispatch success event
                    const successEvent = new CustomEvent('registrationsuccess', {
                        detail: {
                            accountId: result.accountId,
                            caseId: result.caseId,
                            caseNumber: result.caseNumber,
                            queueRecordId: result.queueRecordId,
                            voornaam: this.voornaam,
                            language: this.currentLanguage
                        },
                        bubbles: true,
                        composed: true
                    });
                    this.dispatchEvent(successEvent);
                    
                    // Show success message
                    this.showSuccessToast('Registration successful!');
                    
                    // Navigate to success message page
                    let successUrl = `/BalieRochussestraat/succes-message?lang=${this.currentLanguage}`;
                    successUrl += `&caseId=${result.caseId}`;
                    successUrl += `&caseNumber=${result.caseNumber}`;
                    successUrl += `&name=${encodeURIComponent(this.voornaam)}`;
                    
                    console.log('Navigating to:', successUrl);
                    
                    // Try different navigation approaches
                    try {
                        this[NavigationMixin.Navigate]({
                            type: 'standard__webPage',
                            attributes: {
                                url: successUrl
                            }
                        });
                    } catch (navError) {
                        console.error('Navigation failed, trying window.location:', navError);
                        // Fallback to window.location
                        window.location.href = successUrl;
                    }
                } else {
                    console.error('Registration failed:', result.errorMessage);
                    // Show error message
                    this.showErrorToast(result.errorMessage || 'Registration failed. Please try again.');
                }
            })
            .catch(error => {
                this.isLoading = false;
                console.error('Error processing registration:', error);
                console.error('Error details:', {
                    name: error.name,
                    message: error.message,
                    stack: error.stack
                });
                this.showErrorToast('An error occurred. Please try again.');
            });
        } else {
            console.log('Form validation failed');
        }
    }
    
    /**
     * @description Validate form fields (updated for house number)
     * @returns {Boolean} True if all required fields are filled
     */
    validateForm() {
        // Check all required fields
        if (!this.voornaam || !this.geboortedatum || !this.postcode || !this.huisnummer) {
            this.showErrorToast('Vul alle verplichte velden in (Fill in all required fields)');
            return false;
        }
        
        // Validate date format
        const datePattern = /^\d{2}-\d{2}-\d{4}$/;
        if (!datePattern.test(this.geboortedatum)) {
            this.showErrorToast('Voer een geldige geboortedatum in (dd-mm-yyyy)');
            return false;
        }
        
        // Validate postcode format (Dutch format)
        const postcodePattern = /^\d{4}\s?[A-Z]{2}$/i;
        if (!postcodePattern.test(this.postcode)) {
            this.showErrorToast('Voer een geldige postcode in (bijv. 3034 XP)');
            return false;
        }
        
        // Basic house number validation
        if (this.huisnummer.trim().length < 1) {
            this.showErrorToast('Voer een geldig huisnummer in');
            return false;
        }
        
        return true;
    }
    
    /**
     * @description Show success toast message
     * @param {String} message Message to display
     */
    showSuccessToast(message) {
        const evt = new ShowToastEvent({
            title: 'Success',
            message: message,
            variant: 'success',
            mode: 'dismissable'
        });
        this.dispatchEvent(evt);
    }
    
    /**
     * @description Show error toast message
     * @param {String} message Error message to display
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
    
    disconnectedCallback() {
        document.removeEventListener('click', this.handleClickOutside);
    }
}