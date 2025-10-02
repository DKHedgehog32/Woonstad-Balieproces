/**
 * @description     Woonstad Rotterdam Search Results JavaScript Controller
 *                  Handles displaying search results and case management
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Account and case search
 *                                              - Multi-language support
 *                                              - Case selection and navigation
 */

import { LightningElement, api, track, wire } from 'lwc';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import searchAccountAndCases from '@salesforce/apex/WoonstadSearchResultsController.searchAccountAndCases';

export default class WoonstadSearchResults extends NavigationMixin(LightningElement) {
    
    // Language state
    @api currentLanguage = 'nl';
    @track isLanguageMenuOpen = false;
    
    // Search parameters
    birthDate = '';
    postalCode = '';
    phoneNumber = '';
    
    // Results state
    @track isLoading = true;
    @track hasError = false;
    @track hasResults = false;
    @track noResults = false;
    @track errorMessage = '';
    @track displayCases = [];
    @track accountId = '';
    @track accountName = '';
    @track totalCases = 0;
    
    // Page reference to get state parameters
    @wire(CurrentPageReference)
    setCurrentPageReference(currentPageReference) {
        if (currentPageReference && currentPageReference.state) {
            // Get language
            const lang = currentPageReference.state.c__language || currentPageReference.state.language || currentPageReference.state.lang;
            if (lang && this.translations[lang]) {
                this.currentLanguage = lang;
            }
            
            // Get search parameters
            this.birthDate = currentPageReference.state.dob || '';
            this.postalCode = currentPageReference.state.pc || '';
            this.phoneNumber = currentPageReference.state.phone || '';
        }
    }
    
    // Translation dictionary
    translations = {
        nl: {
            language: 'Nederlands',
            pageTitle: 'Jouw openstaande zaken',
            loading: 'Zoeken naar jouw zaken...',
            errorTitle: 'Er is iets misgegaan',
            noAccountFound: 'Geen account gevonden met deze gegevens',
            noResultsTitle: 'Geen zaken gevonden',
            noResultsMessage: 'Er zijn geen openstaande of recent gesloten zaken voor dit account.',
            resultsCount: '{0} zaken gevonden',
            caseNumber: 'Zaaknummer',
            openBadge: 'Open',
            closedBadge: 'Gesloten',
            back: 'Terug',
            retry: 'Opnieuw proberen',
            newSearch: 'Nieuwe zoekopdracht',
            newCase: 'Nieuwe zaak aanmaken'
        },
        en: {
            language: 'English',
            pageTitle: 'Your open cases',
            loading: 'Searching for your cases...',
            errorTitle: 'Something went wrong',
            noAccountFound: 'No account found with these details',
            noResultsTitle: 'No cases found',
            noResultsMessage: 'There are no open or recently closed cases for this account.',
            resultsCount: '{0} cases found',
            caseNumber: 'Case number',
            openBadge: 'Open',
            closedBadge: 'Closed',
            back: 'Back',
            retry: 'Try again',
            newSearch: 'New search',
            newCase: 'Create new case'
        },
        de: {
            language: 'Deutsch',
            pageTitle: 'Ihre offenen Fälle',
            loading: 'Suche nach Ihren Fällen...',
            errorTitle: 'Etwas ist schief gelaufen',
            noAccountFound: 'Kein Konto mit diesen Daten gefunden',
            noResultsTitle: 'Keine Fälle gefunden',
            noResultsMessage: 'Es gibt keine offenen oder kürzlich geschlossenen Fälle für dieses Konto.',
            resultsCount: '{0} Fälle gefunden',
            caseNumber: 'Fallnummer',
            openBadge: 'Offen',
            closedBadge: 'Geschlossen',
            back: 'Zurück',
            retry: 'Erneut versuchen',
            newSearch: 'Neue Suche',
            newCase: 'Neuen Fall erstellen'
        },
        tr: {
            language: 'Türkçe',
            pageTitle: 'Açık vakalarınız',
            loading: 'Vakalarınız aranıyor...',
            errorTitle: 'Bir şeyler yanlış gitti',
            noAccountFound: 'Bu bilgilerle hesap bulunamadı',
            noResultsTitle: 'Vaka bulunamadı',
            noResultsMessage: 'Bu hesap için açık veya yakın zamanda kapatılmış vaka bulunmamaktadır.',
            resultsCount: '{0} vaka bulundu',
            caseNumber: 'Vaka numarası',
            openBadge: 'Açık',
            closedBadge: 'Kapalı',
            back: 'Geri',
            retry: 'Tekrar dene',
            newSearch: 'Yeni arama',
            newCase: 'Yeni vaka oluştur'
        },
        ar: {
            language: 'العربية',
            pageTitle: 'حالاتك المفتوحة',
            loading: 'البحث عن حالاتك...',
            errorTitle: 'حدث خطأ ما',
            noAccountFound: 'لم يتم العثور على حساب بهذه البيانات',
            noResultsTitle: 'لم يتم العثور على حالات',
            noResultsMessage: 'لا توجد حالات مفتوحة أو مغلقة مؤخراً لهذا الحساب.',
            resultsCount: 'تم العثور على {0} حالات',
            caseNumber: 'رقم الحالة',
            openBadge: 'مفتوح',
            closedBadge: 'مغلق',
            back: 'رجوع',
            retry: 'حاول مرة أخرى',
            newSearch: 'بحث جديد',
            newCase: 'إنشاء حالة جديدة'
        },
        es: {
            language: 'Español',
            pageTitle: 'Tus casos abiertos',
            loading: 'Buscando tus casos...',
            errorTitle: 'Algo salió mal',
            noAccountFound: 'No se encontró cuenta con estos datos',
            noResultsTitle: 'No se encontraron casos',
            noResultsMessage: 'No hay casos abiertos o cerrados recientemente para esta cuenta.',
            resultsCount: '{0} casos encontrados',
            caseNumber: 'Número de caso',
            openBadge: 'Abierto',
            closedBadge: 'Cerrado',
            back: 'Atrás',
            retry: 'Intentar de nuevo',
            newSearch: 'Nueva búsqueda',
            newCase: 'Crear nuevo caso'
        },
        it: {
            language: 'Italiano',
            pageTitle: 'I tuoi casi aperti',
            loading: 'Ricerca dei tuoi casi...',
            errorTitle: 'Qualcosa è andato storto',
            noAccountFound: 'Nessun account trovato con questi dati',
            noResultsTitle: 'Nessun caso trovato',
            noResultsMessage: 'Non ci sono casi aperti o chiusi di recente per questo account.',
            resultsCount: '{0} casi trovati',
            caseNumber: 'Numero caso',
            openBadge: 'Aperto',
            closedBadge: 'Chiuso',
            back: 'Indietro',
            retry: 'Riprova',
            newSearch: 'Nuova ricerca',
            newCase: 'Crea nuovo caso'
        },
        pl: {
            language: 'Polski',
            pageTitle: 'Twoje otwarte sprawy',
            loading: 'Wyszukiwanie twoich spraw...',
            errorTitle: 'Coś poszło nie tak',
            noAccountFound: 'Nie znaleziono konta z tymi danymi',
            noResultsTitle: 'Nie znaleziono spraw',
            noResultsMessage: 'Nie ma otwartych ani niedawno zamkniętych spraw dla tego konta.',
            resultsCount: 'Znaleziono {0} spraw',
            caseNumber: 'Numer sprawy',
            openBadge: 'Otwarta',
            closedBadge: 'Zamknięta',
            back: 'Wstecz',
            retry: 'Spróbuj ponownie',
            newSearch: 'Nowe wyszukiwanie',
            newCase: 'Utwórz nową sprawę'
        },
        uk: {
            language: 'Українська',
            pageTitle: 'Ваші відкриті справи',
            loading: 'Пошук ваших справ...',
            errorTitle: 'Щось пішло не так',
            noAccountFound: 'Не знайдено обліковий запис з цими даними',
            noResultsTitle: 'Справи не знайдено',
            noResultsMessage: 'Немає відкритих або нещодавно закритих справ для цього облікового запису.',
            resultsCount: 'Знайдено {0} справ',
            caseNumber: 'Номер справи',
            openBadge: 'Відкрита',
            closedBadge: 'Закрита',
            back: 'Назад',
            retry: 'Спробувати ще раз',
            newSearch: 'Новий пошук',
            newCase: 'Створити нову справу'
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
    
    get pageTitle() {
        return this.translations[this.currentLanguage]?.pageTitle || this.translations.nl.pageTitle;
    }
    
    get loadingText() {
        return this.translations[this.currentLanguage]?.loading || this.translations.nl.loading;
    }
    
    get errorTitle() {
        return this.translations[this.currentLanguage]?.errorTitle || this.translations.nl.errorTitle;
    }
    
    get noResultsTitle() {
        return this.translations[this.currentLanguage]?.noResultsTitle || this.translations.nl.noResultsTitle;
    }
    
    get noResultsMessage() {
        return this.translations[this.currentLanguage]?.noResultsMessage || this.translations.nl.noResultsMessage;
    }
    
    get resultsCountText() {
        const template = this.translations[this.currentLanguage]?.resultsCount || this.translations.nl.resultsCount;
        return template.replace('{0}', this.totalCases);
    }
    
    get openBadgeText() {
        return this.translations[this.currentLanguage]?.openBadge || this.translations.nl.openBadge;
    }
    
    get closedBadgeText() {
        return this.translations[this.currentLanguage]?.closedBadge || this.translations.nl.closedBadge;
    }
    
    get backText() {
        return this.translations[this.currentLanguage]?.back || this.translations.nl.back;
    }
    
    get retryText() {
        return this.translations[this.currentLanguage]?.retry || this.translations.nl.retry;
    }
    
    get newSearchText() {
        return this.translations[this.currentLanguage]?.newSearch || this.translations.nl.newSearch;
    }
    
    get newCaseText() {
        return this.translations[this.currentLanguage]?.newCase || this.translations.nl.newCase;
    }
    
    connectedCallback() {
        console.log('WoonstadSearchResults: Initialized with language:', this.currentLanguage);
        
        // Extract URL parameters first
        this.extractUrlParameters();
        
        // Then perform the search with the extracted parameters
        if (this.birthDate && this.postalCode) {
            console.log('Performing search with:', {
                birthDate: this.birthDate,
                postalCode: this.postalCode,
                phoneNumber: this.phoneNumber
            });
            this.performSearch();
        } else {
            console.error('Missing required search parameters');
            this.hasError = true;
            this.errorMessage = 'Missing required search parameters';
            this.isLoading = false;
        }
        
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
                console.log('Language set to:', this.currentLanguage);
            }
            
            // Get search parameters
            const dobParam = urlParams.get('dob');
            const pcParam = urlParams.get('pc');
            const phoneParam = urlParams.get('phone');
            
            if (dobParam) {
                this.birthDate = dobParam;
                console.log('Birth date:', this.birthDate);
            }
            if (pcParam) {
                this.postalCode = pcParam;
                console.log('Postal code:', this.postalCode);
            }
            if (phoneParam) {
                this.phoneNumber = phoneParam;
                console.log('Phone number:', this.phoneNumber);
            }
        } catch (error) {
            console.error('Error extracting URL parameters:', error);
        }
    }
    
    async performSearch() {
        this.isLoading = true;
        this.hasError = false;
        this.hasResults = false;
        this.noResults = false;
        
        // Log the search parameters
        console.log('Performing search with parameters:', {
            birthDate: this.birthDate,
            postalCode: this.postalCode,
            phoneNumber: this.phoneNumber
        });
        
        try {
            // Call Apex method
            const result = await searchAccountAndCases({
                birthDate: this.birthDate,
                postalCode: this.postalCode,
                phoneNumber: this.phoneNumber || ''
            });
            
            console.log('Search result:', result);
            
            if (result.hasResults && result.cases && result.cases.length > 0) {
                this.hasResults = true;
                this.accountId = result.accountId;
                this.accountName = result.accountName;
                this.totalCases = result.totalCases;
                
                // Process cases for display
                this.displayCases = result.cases.map(caseItem => ({
                    ...caseItem,
                    cssClass: caseItem.isRecentlyClosed ? 'case-card recently-closed' : 'case-card'
                }));
                
                console.log('Found cases:', this.displayCases);
            } else if (result.errorMessage) {
                // Account not found or other error from Apex
                this.noResults = true;
                this.errorMessage = result.errorMessage;
                console.log('No results:', this.errorMessage);
            } else {
                // No cases found for the account
                this.noResults = true;
                this.errorMessage = this.translations[this.currentLanguage].noResultsMessage;
                console.log('No cases found for account');
            }
        } catch (error) {
            this.hasError = true;
            this.errorMessage = error.body?.message || error.message || 'Unknown error occurred';
            console.error('Search error:', error);
            console.error('Error details:', JSON.stringify(error));
        } finally {
            this.isLoading = false;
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
    
    // Navigation handlers
    handleCaseSelection(event) {
        const caseId = event.currentTarget.dataset.caseId;
        
        // Find the selected case details
        const selectedCase = this.displayCases.find(c => c.caseId === caseId);
        
        if (selectedCase) {
            // Dispatch event
            const caseEvent = new CustomEvent('caseselected', {
                detail: {
                    caseId: caseId,
                    caseNumber: selectedCase.caseNumber,
                    caseSubject: selectedCase.subject,
                    accountId: this.accountId
                }
            });
            this.dispatchEvent(caseEvent);
            
            // Navigate to voornaam page with case details
            let voornaamUrl = `/BalieRochussestraat/search-results-case-voornaam?lang=${this.currentLanguage}`;
            voornaamUrl += `&caseId=${caseId}`;
            voornaamUrl += `&caseNumber=${selectedCase.caseNumber}`;
            voornaamUrl += `&accountId=${this.accountId}`;
            voornaamUrl += `&type=existing`;
            if (selectedCase.subject) {
                voornaamUrl += `&subject=${encodeURIComponent(selectedCase.subject)}`;
            }
            
            this[NavigationMixin.Navigate]({
                type: 'standard__webPage',
                attributes: {
                    url: voornaamUrl
                }
            });
        }
    }
    
    handleBack() {
        const backUrl = `/BalieRochussestraat/search-open-cases?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: backUrl
            }
        });
    }
    
    handleRetry() {
        this.performSearch();
    }
    
    handleNewSearch() {
        const searchUrl = `/BalieRochussestraat/search-open-cases?lang=${this.currentLanguage}`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: searchUrl
            }
        });
    }
    
    handleNewCase() {
        // Navigate to voornaam page for new case
        const voornaamUrl = `/BalieRochussestraat/search-results-case-voornaam?lang=${this.currentLanguage}&accountId=${this.accountId}&type=new`;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__webPage',
            attributes: {
                url: voornaamUrl
            }
        });
    }
    
    disconnectedCallback() {
        document.removeEventListener('click', this.handleClickOutside);
    }
}