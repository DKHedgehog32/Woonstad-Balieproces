/**
 * @description     Woonstad Rotterdam Welcome Screen JavaScript Controller
 *                  Handles navigation logic, multi-language support (9 languages),
 *                  and user role selection with full translation capability
 *                  Following Salesforce LWC best practices for event handling and data management
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Implemented role-based navigation
 *                                              - Added multi-language support (NL, EN, DE, TR, AR, ES, IT, PL, UK)
 *                                              - Created event dispatchers for parent components
 *                                              - Added proper error handling
 *                                              - Added time-based greeting with translations
 * 2025-01-27       Dennis van Musschenbroek    Updated navigation
 *                                              - Removed contractor role option
 *                                              - Updated homeseeker and visitor to navigate to /gegevens-invullen
 *                                              - Simplified role handling for remaining options
 */

import { LightningElement, api, track } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class WoonstadWelcomeScreen extends NavigationMixin(LightningElement) {
    
    // Private properties
    @track _currentLanguage = 'nl'; // Default to Dutch
    @track isLanguageMenuOpen = false;
    
    // Translation dictionary - removed contractor translations
    translations = {
        nl: {
            language: 'Taal',
            welcomeText: 'Welkom bij Woonstad Rotterdam',
            resident: 'Ik ben een bewoner',
            homeseeker: 'Ik ben een woningzoekende',
            visitor: 'Ik ben een bezoeker',
            morning: 'Goedemorgen',
            afternoon: 'Goedemiddag',
            evening: 'Goedeavond',
            residentAria: 'Navigeer als bewoner',
            homeseekerAria: 'Navigeer als woningzoekende',
            visitorAria: 'Navigeer als bezoeker'
        },
        en: {
            language: 'Language',
            welcomeText: 'Welcome to Woonstad Rotterdam',
            resident: 'I am a resident',
            homeseeker: 'I am looking for housing',
            visitor: 'I am a visitor',
            morning: 'Good morning',
            afternoon: 'Good afternoon',
            evening: 'Good evening',
            residentAria: 'Navigate as resident',
            homeseekerAria: 'Navigate as home seeker',
            visitorAria: 'Navigate as visitor'
        },
        de: {
            language: 'Sprache',
            welcomeText: 'Willkommen bei Woonstad Rotterdam',
            resident: 'Ich bin ein Bewohner',
            homeseeker: 'Ich suche eine Wohnung',
            visitor: 'Ich bin ein Besucher',
            morning: 'Guten Morgen',
            afternoon: 'Guten Tag',
            evening: 'Guten Abend',
            residentAria: 'Als Bewohner navigieren',
            homeseekerAria: 'Als Wohnungssuchender navigieren',
            visitorAria: 'Als Besucher navigieren'
        },
        tr: {
            language: 'Dil',
            welcomeText: 'Woonstad Rotterdam\'a hoş geldiniz',
            resident: 'Ben bir sakinim',
            homeseeker: 'Ev arıyorum',
            visitor: 'Ben bir ziyaretçiyim',
            morning: 'Günaydın',
            afternoon: 'İyi günler',
            evening: 'İyi akşamlar',
            residentAria: 'Sakin olarak devam et',
            homeseekerAria: 'Ev arayan olarak devam et',
            visitorAria: 'Ziyaretçi olarak devam et'
        },
        ar: {
            language: 'اللغة',
            welcomeText: 'مرحباً بك في Woonstad Rotterdam',
            resident: 'أنا مقيم',
            homeseeker: 'أبحث عن سكن',
            visitor: 'أنا زائر',
            morning: 'صباح الخير',
            afternoon: 'مساء الخير',
            evening: 'مساء الخير',
            residentAria: 'التنقل كمقيم',
            homeseekerAria: 'التنقل كباحث عن سكن',
            visitorAria: 'التنقل كزائر'
        },
        es: {
            language: 'Idioma',
            welcomeText: 'Bienvenido a Woonstad Rotterdam',
            resident: 'Soy residente',
            homeseeker: 'Busco vivienda',
            visitor: 'Soy visitante',
            morning: 'Buenos días',
            afternoon: 'Buenas tardes',
            evening: 'Buenas noches',
            residentAria: 'Navegar como residente',
            homeseekerAria: 'Navegar como buscador de vivienda',
            visitorAria: 'Navegar como visitante'
        },
        it: {
            language: 'Lingua',
            welcomeText: 'Benvenuto a Woonstad Rotterdam',
            resident: 'Sono un residente',
            homeseeker: 'Cerco casa',
            visitor: 'Sono un visitatore',
            morning: 'Buongiorno',
            afternoon: 'Buon pomeriggio',
            evening: 'Buonasera',
            residentAria: 'Naviga come residente',
            homeseekerAria: 'Naviga come cercatore di casa',
            visitorAria: 'Naviga come visitatore'
        },
        pl: {
            language: 'Język',
            welcomeText: 'Witamy w Woonstad Rotterdam',
            resident: 'Jestem mieszkańcem',
            homeseeker: 'Szukam mieszkania',
            visitor: 'Jestem gościem',
            morning: 'Dzień dobry',
            afternoon: 'Dzień dobry',
            evening: 'Dobry wieczór',
            residentAria: 'Nawiguj jako mieszkaniec',
            homeseekerAria: 'Nawiguj jako poszukujący mieszkania',
            visitorAria: 'Nawiguj jako gość'
        },
        uk: {
            language: 'Мова',
            welcomeText: 'Ласкаво просимо до Woonstad Rotterdam',
            resident: 'Я мешканець',
            homeseeker: 'Я шукаю житло',
            visitor: 'Я відвідувач',
            morning: 'Доброго ранку',
            afternoon: 'Доброго дня',
            evening: 'Доброго вечора',
            residentAria: 'Навігація як мешканець',
            homeseekerAria: 'Навігація як шукач житла',
            visitorAria: 'Навігація як відвідувач'
        }
    };
    
    /**
     * @description Computed property for logo URL from static resource
     * @return {String} URL pointing to the WSRLOGO static resource (Woonstad Rotterdam logo)
     */
    get logoUrl() {
        return WOONSTAD_LOGO;
    }
    
    /**
     * @description Get the language label for the button
     */
    get languageLabel() {
        return this.translations[this._currentLanguage].language;
    }
    
    /**
     * @description Get icon name based on menu state
     */
    get languageIconName() {
        return this.isLanguageMenuOpen ? 'utility:chevronup' : 'utility:chevrondown';
    }
    
    /**
     * @description Get translated welcome text
     */
    get welcomeText() {
        return this.translations[this._currentLanguage].welcomeText;
    }
    
    /**
     * @description Get translated button texts - removed contractor text
     */
    get residentText() {
        return this.translations[this._currentLanguage].resident;
    }
    
    get homeseekerText() {
        return this.translations[this._currentLanguage].homeseeker;
    }
    
    get visitorText() {
        return this.translations[this._currentLanguage].visitor;
    }
    
    /**
     * @description Get translated ARIA labels - removed contractor ARIA
     */
    get residentAriaLabel() {
        return this.translations[this._currentLanguage].residentAria;
    }
    
    get homeseekerAriaLabel() {
        return this.translations[this._currentLanguage].homeseekerAria;
    }
    
    get visitorAriaLabel() {
        return this.translations[this._currentLanguage].visitorAria;
    }
    
    /**
     * @description Computed property for time-based greeting
     * @return {String} Greeting based on current time in selected language
     */
    get timeBasedGreeting() {
        const hour = new Date().getHours();
        const translations = this.translations[this._currentLanguage];
        
        if (hour < 12) {
            return translations.morning;
        } else if (hour < 18) {
            return translations.afternoon;
        } else {
            return translations.evening;
        }
    }
    
    /**
     * @description Public property to set initial language
     * @param {String} value - Language code (nl, en, de, tr, ar, es, it, pl, uk)
     */
    @api
    get currentLanguage() {
        return this._currentLanguage;
    }
    
    set currentLanguage(value) {
        if (this.translations[value]) {
            this._currentLanguage = value;
        }
    }
    
    /**
     * @description Lifecycle hook - Component initialization
     *              Sets up any required initial state
     */
    connectedCallback() {
        // Log component initialization for debugging
        console.log('WoonstadWelcomeScreen: Component initialized with multi-language support (contractor removed)');
        
        // Check for URL parameters that might indicate language preference
        this.checkUrlParameters();
        
        // Add click outside listener for language menu
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    /**
     * @description Checks URL parameters for language preference
     */
    checkUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const langParam = urlParams.get('lang');
            
            if (langParam && this.translations[langParam]) {
                this._currentLanguage = langParam;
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
            this._currentLanguage = selectedLang;
            this.isLanguageMenuOpen = false;
            
            console.log(`WoonstadWelcomeScreen: Language changed to: ${selectedLang}`);
            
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
     * @description Handles navigation based on user role selection
     *              Updated to handle only resident, homeseeker, and visitor roles
     * @param {Event} event - Click event from navigation card
     */
    handleNavigation(event) {
        try {
            const selectedRole = event.currentTarget.dataset.role;
            
            console.log(`WoonstadWelcomeScreen: Navigation initiated for role: ${selectedRole}`);
            
            // Dispatch custom event for parent components
            const navigationEvent = new CustomEvent('roleselected', {
                detail: {
                    role: selectedRole,
                    language: this._currentLanguage,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(navigationEvent);
            
            // Navigate based on the selected role
            this.navigateToRolePage(selectedRole);
            
        } catch (error) {
            console.error('Error in navigation handler:', error);
            this.showErrorToast('Er is een fout opgetreden bij het navigeren. Probeer het opnieuw.');
        }
    }
    
    /**
     * @description Navigates to the appropriate page based on user role
     *              Updated navigation logic:
     *              - Resident: /BalieRochussestraat/ik-ben-een-bewoner
     *              - Homeseeker & Visitor: /gegevens-invullen
     * @param {String} role - The selected user role (resident, homeseeker, visitor)
     */
    navigateToRolePage(role) {
        let targetUrl;
        let navigationEventType;
        
        switch(role) {
            case 'resident':
                // Navigate to the specific bewoner page with language parameter
                targetUrl = `/BalieRochussestraat/ik-ben-een-bewoner?lang=${this._currentLanguage}`;
                navigationEventType = 'navigatetobewoner';
                console.log('Navigating to Bewoner page with language:', this._currentLanguage);
                break;
                
            case 'homeseeker':
                // Navigate to gegevens-invullen page for home seekers
                targetUrl = `/gegevens-invullen?lang=${this._currentLanguage}&role=homeseeker`;
                navigationEventType = 'navigatetohomeseeker';
                console.log('Navigating to Gegevens Invullen page for homeseeker with language:', this._currentLanguage);
                break;
                
            case 'visitor':
                // Navigate to gegevens-invullen page for visitors
                targetUrl = `/gegevens-invullen?lang=${this._currentLanguage}&role=visitor`;
                navigationEventType = 'navigatetovisitor';
                console.log('Navigating to Gegevens Invullen page for visitor with language:', this._currentLanguage);
                break;
                
            default:
                console.warn(`Unknown role: ${role}`);
                this.showErrorToast('Onbekende rol geselecteerd. Probeer het opnieuw.');
                return;
        }
        
        try {
            // Use NavigationMixin for navigation to external URLs
            this[NavigationMixin.Navigate]({
                type: 'standard__webPage',
                attributes: {
                    url: targetUrl
                }
            });
            
            // Also dispatch specific navigation event for parent components to handle
            const specificNavEvent = new CustomEvent(navigationEventType, {
                detail: {
                    language: this._currentLanguage,
                    role: role,
                    url: targetUrl,
                    timestamp: new Date().toISOString()
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(specificNavEvent);
            
        } catch (navigationError) {
            console.error('Navigation error:', navigationError);
            this.showErrorToast('Er is een fout opgetreden bij het navigeren. Probeer het opnieuw.');
        }
    }
    
    /**
     * @description Displays error toast message to user
     * @param {String} message - Error message to display
     */
    showErrorToast(message) {
        const evt = new ShowToastEvent({
            title: 'Fout',
            message: message,
            variant: 'error',
            mode: 'dismissable'
        });
        this.dispatchEvent(evt);
    }
    
    /**
     * @description Lifecycle hook - Component removal cleanup
     */
    disconnectedCallback() {
        if (this.handleClickOutside) {
            document.removeEventListener('click', this.handleClickOutside);
        }
        console.log('WoonstadWelcomeScreen: Component destroyed');
    }
}