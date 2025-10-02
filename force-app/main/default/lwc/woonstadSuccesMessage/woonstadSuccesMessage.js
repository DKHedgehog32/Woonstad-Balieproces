/**
 * @description     Woonstad Rotterdam Success Message JavaScript Controller
 *                  Handles success confirmation display after registration
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Success confirmation display
 *                                              - Queue information
 *                                              - Multi-language support
 *                                              - Auto-refresh after timeout
 */

import { LightningElement, api, track } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import getAverageWaitTime from '@salesforce/apex/WoonstadSuccessMessageController.getAverageWaitTime';

export default class WoonstadSuccessMessage extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl';
    @api showLanguageSelector = false; // Hidden by default for cleaner display
    @track isLanguageMenuOpen = false;
    
    // Registration information
    visitorName = '';
    caseId = '';
    caseNumber = '';
    averageWaitTime = 13; // Default 13 minutes
    
    // Auto-refresh timer
    refreshTimer = null;
    refreshTimeout = 30000; // 30 seconds before going back to start
    
    // Translation dictionary
    translations = {
        nl: {
            language: 'Nederlands',
            thankYou: 'Bedankt!',
            yourName: 'Jouw naam: {0}',
            waitTime: 'Gemiddelde wachttijd {0} min.',
            sitComfortably: 'Ga rustig zitten. Wij laten het weten als je aan de beurt bent.',
            tip: 'Tip: Neem een gratis bakje koffie of thee bij de balie.',
            startOver: 'Nieuwe registratie'
        },
        en: {
            language: 'English',
            thankYou: 'Thank you!',
            yourName: 'Your name: {0}',
            waitTime: 'Average waiting time {0} min.',
            sitComfortably: 'Please have a seat. We will let you know when it\'s your turn.',
            tip: 'Tip: Get a free cup of coffee or tea at the counter.',
            startOver: 'New registration'
        },
        de: {
            language: 'Deutsch',
            thankYou: 'Danke!',
            yourName: 'Ihr Name: {0}',
            waitTime: 'Durchschnittliche Wartezeit {0} Min.',
            sitComfortably: 'Setzen Sie sich bitte. Wir informieren Sie, wenn Sie an der Reihe sind.',
            tip: 'Tipp: Holen Sie sich eine kostenlose Tasse Kaffee oder Tee an der Theke.'
        },
        tr: {
            language: 'Türkçe',
            thankYou: 'Teşekkürler!',
            yourName: 'Adınız: {0}',
            waitTime: 'Ortalama bekleme süresi {0} dk.',
            sitComfortably: 'Rahatça oturun. Sıranız geldiğinde sizi haberdar edeceğiz.',
            tip: 'İpucu: Bankoda ücretsiz kahve veya çay alın.'
        },
        ar: {
            language: 'العربية',
            thankYou: 'شكراً لك!',
            yourName: 'اسمك: {0}',
            waitTime: 'متوسط وقت الانتظار {0} دقيقة.',
            sitComfortably: 'يرجى الجلوس. سنخبرك عندما يحين دورك.',
            tip: 'نصيحة: احصل على فنجان قهوة أو شاي مجاني من المكتب.'
        },
        es: {
            language: 'Español',
            thankYou: '¡Gracias!',
            yourName: 'Tu nombre: {0}',
            waitTime: 'Tiempo de espera promedio {0} min.',
            sitComfortably: 'Siéntate cómodamente. Te avisaremos cuando sea tu turno.',
            tip: 'Consejo: Toma una taza gratis de café o té en el mostrador.'
        },
        it: {
            language: 'Italiano',
            thankYou: 'Grazie!',
            yourName: 'Il tuo nome: {0}',
            waitTime: 'Tempo di attesa medio {0} min.',
            sitComfortably: 'Accomodati pure. Ti faremo sapere quando è il tuo turno.',
            tip: 'Suggerimento: Prendi una tazza gratuita di caffè o tè al banco.'
        },
        pl: {
            language: 'Polski',
            thankYou: 'Dziękujemy!',
            yourName: 'Twoje imię: {0}',
            waitTime: 'Średni czas oczekiwania {0} min.',
            sitComfortably: 'Usiądź wygodnie. Damy znać, gdy będzie twoja kolej.',
            tip: 'Wskazówka: Weź darmową kawę lub herbatę przy ladzie.'
        },
        uk: {
            language: 'Українська',
            thankYou: 'Дякуємо!',
            yourName: 'Ваше ім\'я: {0}',
            waitTime: 'Середній час очікування {0} хв.',
            sitComfortably: 'Сідайте зручно. Ми повідомимо, коли буде ваша черга.',
            tip: 'Порада: Візьміть безкоштовну каву або чай на стійці.'
        }
    };
    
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
    
    get thankYouText() {
        return this.translations[this.currentLanguage]?.thankYou || this.translations.nl.thankYou;
    }
    
    get yourNameLabel() {
        const template = this.translations[this.currentLanguage]?.yourName || this.translations.nl.yourName;
        return template.replace('{0}', this.visitorName || 'Bezoeker');
    }
    
    get waitTimeText() {
        const template = this.translations[this.currentLanguage]?.waitTime || this.translations.nl.waitTime;
        return template.replace('{0}', this.averageWaitTime);
    }
    
    get sitComfortablyText() {
        return this.translations[this.currentLanguage]?.sitComfortably || this.translations.nl.sitComfortably;
    }
    
    get tipText() {
        return this.translations[this.currentLanguage]?.tip || this.translations.nl.tip;
    }
    
    get startOverText() {
        return this.translations[this.currentLanguage]?.startOver || this.translations.nl.startOver;
    }
    
    connectedCallback() {
        console.log('WoonstadSuccessMessage: Initialized');
        this.extractUrlParameters();
        this.fetchAverageWaitTime();
        this.startRefreshTimer();
        
        // Add click outside listener for language menu
        this.handleClickOutside = this.closeLanguageMenu.bind(this);
        document.addEventListener('click', this.handleClickOutside);
    }
    
    fetchAverageWaitTime() {
        // Fetch average wait time from Apex
        getAverageWaitTime()
            .then(result => {
                if (result && result > 0) {
                    this.averageWaitTime = Math.round(result);
                    console.log('Average wait time:', this.averageWaitTime);
                }
            })
            .catch(error => {
                console.error('Error fetching wait time:', error);
                // Keep default of 13 minutes
            });
    }
    
    extractUrlParameters() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            
            // Get language
            const langParam = urlParams.get('lang') || urlParams.get('c__language');
            if (langParam && this.translations[langParam]) {
                this.currentLanguage = langParam;
            }
            
            // Get visitor name
            const nameParam = urlParams.get('name');
            if (nameParam) {
                this.visitorName = decodeURIComponent(nameParam);
                console.log('Visitor Name:', this.visitorName);
            }
            
            // Get case information
            const caseIdParam = urlParams.get('caseId');
            const caseNumberParam = urlParams.get('caseNumber');
            
            if (caseIdParam) {
                this.caseId = caseIdParam;
            }
            if (caseNumberParam) {
                this.caseNumber = caseNumberParam;
                console.log('Case Number:', this.caseNumber);
            }
            
            // Get wait time if provided
            const waitTimeParam = urlParams.get('waitTime');
            if (waitTimeParam) {
                this.averageWaitTime = parseInt(waitTimeParam) || 13;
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
    
    // Auto-refresh timer
    startRefreshTimer() {
        // Clear any existing timer
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
        }
        
        // Set timer to go back to start page after timeout
        this.refreshTimer = setTimeout(() => {
            this.navigateToStart();
        }, this.refreshTimeout);
    }
    
    navigateToStart() {
        // Navigate back to the beginning of the flow
        // Use relative URL for Experience Cloud navigation
        const startUrl = `/BalieRochussestraat`;
        
        // Try Navigation Mixin first (preferred method)
        try {
            this[NavigationMixin.Navigate]({
                type: 'comm__namedPage',
                attributes: {
                    name: 'Home'
                }
            });
        } catch (error) {
            // Fallback to standard web page navigation
            this[NavigationMixin.Navigate]({
                type: 'standard__webPage',
                attributes: {
                    url: startUrl
                }
            });
        }
    }
    
    handleStartOver() {
        // Manual navigation triggered by button
        this.navigateToStart();
    }
    
    disconnectedCallback() {
        // Clear timer
        if (this.refreshTimer) {
            clearTimeout(this.refreshTimer);
        }
        
        // Remove event listener
        document.removeEventListener('click', this.handleClickOutside);
    }
}