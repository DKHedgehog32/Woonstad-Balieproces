/**
 * @description     Woonstad Rotterdam Queue Management Component
 *                  Complete queue management workflow with Woonstad branding
 *                  Following Salesforce LWC and AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Woonstad styling applied
 *                                              - Queue display with case counts
 *                                              - Modal workflow for case assignment
 *                                              - Auto-refresh capabilities
 */

import { LightningElement, wire, track, api } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import Id from '@salesforce/user/Id';

// Apex Methods
import getCurrentUserQueues from '@salesforce/apex/CustomerServiceCockpitController.getCurrentUserQueues';
import getQueueCasesByQueueId from '@salesforce/apex/CustomerServiceCockpitController.getQueueCasesByQueueId';
import assignCaseToUser from '@salesforce/apex/CustomerServiceCockpitController.assignCaseToUser';
import debugQueueCaseCount from '@salesforce/apex/CustomerServiceCockpitController.debugQueueCaseCount';
import refreshUserQueues from '@salesforce/apex/CustomerServiceCockpitController.refreshUserQueues';
import getAverageWaitTime from '@salesforce/apex/WoonstadSuccessMessageController.getAverageWaitTime';

export default class WoonstadQueueManagement extends NavigationMixin(LightningElement) {
    
    // User context
    userId = Id;
    
    // State management
    @track isLoading = false;
    @track error = null;
    
    // Queue data
    @track userQueues = [];
    @track queueCasesData = [];
    
    // Modal states
    @track showQueueModal = false;
    @track showAssignmentDialog = false;
    @track selectedQueue = null;
    @track selectedCase = null;
    @track isSubmitting = false;
    
    // Dashboard data
    @track caseHistory = [];
    @track contactMoments = [];
    @track housingData = {};
    @track notifications = [];
    @track stats = {};
    
    // Debug mode
    @track debugMode = false;
    
    // Wired data
    wiredUserQueues;
    
    // Labels for internationalization
    labels = {
        queues: 'Wachtrijen',
        totalCases: 'wachtende totaal',
        cases: 'wachtende',
        noQueues: 'Geen wachtrijen toegewezen',
        noCases: 'Geen wachtende in deze wachtrij',
        loading: 'Laden...',
        close: 'Sluiten',
        caseNumber: 'Casenum.',
        contact: 'Contact',
        subject: 'Onderwerp',
        status: 'Status',
        priority: 'Prioriteit',
        assignToMe: 'Toewijzen aan mij',
        justView: 'Alleen bekijken',
        assignDescription: 'Case wordt aan u toegewezen',
        viewDescription: 'Case openen zonder toewijzing',
        whatToDo: 'Wat wilt u met deze case doen?',
        caseAction: 'Case Actie',
        refresh: 'Vernieuwen',
        account: 'Account',
        age: 'Leeftijd'
    };
    
    /**
     * Wire adapter to get current user's queues
     */
    @wire(getCurrentUserQueues)
    async wiredGetUserQueues(result) {
        this.wiredUserQueues = result;
        if (result.data) {
            this.userQueues = await this.processQueueData(result.data);
            this.error = null;
            console.log('Queue data loaded with wait times:', this.userQueues);
        } else if (result.error) {
            this.error = result.error;
            this.userQueues = [];
            this.handleError('Error loading queues', result.error);
        }
    }
    
    /**
     * Format wait time for display
     */
    formatWaitTime(minutes) {
        if (!minutes && minutes !== 0) return 'Geen data';
        
        const mins = parseInt(minutes);
        if (mins < 60) {
            return `${mins} min`;
        } else if (mins < 120) {
            const hours = Math.floor(mins / 60);
            const remainingMins = mins % 60;
            return remainingMins > 0 ? `${hours}u ${remainingMins}m` : `${hours} uur`;
        } else {
            const hours = Math.floor(mins / 60);
            return `${hours} uur`;
        }
    }
    
    /**
     * Lifecycle hook - component initialization
     */
    connectedCallback() {
        this.debugMode = window.location.hostname.includes('sandbox') || 
                        window.location.hostname.includes('localhost');
        console.log('Woonstad Queue Management initialized');
    }
    
    /**
     * Process queue data for display with average waiting times
     */
    async processQueueData(rawData) {
        if (!rawData || rawData.length === 0) {
            return this.getDemoData();
        }
        
        // Get the average wait time once (since Apex method doesn't take parameters)
        let globalAvgWaitTime = null;
        try {
            // The Apex method doesn't take parameters, it calculates for 'Balie Rochussenstraat'
            globalAvgWaitTime = await getAverageWaitTime();
        } catch (error) {
            console.log('Could not get average wait time:', error);
            globalAvgWaitTime = null;
        }
        
        // Process queue data with average waiting time
        const processedQueues = rawData.map(queue => {
            // Only show wait time for 'Balie Rochussenstraat' queue
            const isBalieQueue = queue.Name && queue.Name.includes('Balie Rochussenstraat');
            const avgWaitTime = isBalieQueue ? globalAvgWaitTime : null;
            
            return {
                ...queue,
                CaseCount: queue.CaseCount || 0,
                CaseCountText: queue.CaseCount === 1 ? '1 wachtende' : `${queue.CaseCount || 0} wachtende`,
                DisplayName: queue.Name || 'Onbekende wachtrij',
                AverageWaitTime: avgWaitTime,
                AverageWaitDisplay: this.formatWaitTime(avgWaitTime),
                // Style based on case count
                CardClass: this.getQueueCardClass(queue.CaseCount || 0)
            };
        });
        
        return processedQueues;
    }
    
    /**
     * Get styling class based on queue case count
     */
    getQueueCardClass(count) {
        if (count >= 10) return 'queue-card queue-high';
        if (count >= 5) return 'queue-card queue-medium';
        return 'queue-card queue-low';
    }
    
    /**
     * Demo data for development
     */
    getDemoData() {
        return [
            {
                Id: 'demo1',
                Name: 'Woonstad Onderhoud',
                CaseCount: 7,
                CaseCountText: '7 wachtende',
                DisplayName: 'Woonstad Onderhoud',
                AverageWaitTime: 45,
                AverageWaitDisplay: '45 min',
                CardClass: 'queue-card queue-medium'
            },
            {
                Id: 'demo2',
                Name: 'Klantservice Rotterdam',
                CaseCount: 12,
                CaseCountText: '12 wachtende',
                DisplayName: 'Klantservice Rotterdam',
                AverageWaitTime: 120,
                AverageWaitDisplay: '2 uur',
                CardClass: 'queue-card queue-high'
            }
        ];
    }
    
    /**
     * Process case data from queue
     */
    processCaseData(rawData) {
        return rawData.map(caseItem => ({
            ...caseItem,
            PriorityClass: this.getPriorityClass(caseItem.Priority),
            StatusClass: this.getStatusClass(caseItem.Status),
            Age: this.formatAge(caseItem.CreatedDate),
            ContactDisplay: caseItem.Contact?.Name || caseItem.ContactName || 'Onbekend',
            AccountDisplay: caseItem.Account?.Name || caseItem.AccountName || 'Onbekend'
        }));
    }
    
    /**
     * Handle queue card click
     */
    async handleQueueClick(event) {
        const queueId = event.currentTarget.dataset.queueId;
        const queueName = event.currentTarget.dataset.queueName;
        
        if (!queueId) {
            this.showToast('Fout', 'Geen wachtrij geselecteerd', 'error');
            return;
        }
        
        this.selectedQueue = { Id: queueId, Name: queueName };
        this.showQueueModal = true;
        this.isLoading = true;
        
        try {
            await this.loadQueueCases(queueId);
        } catch (error) {
            this.handleError('Fout bij laden cases', error);
            this.showQueueModal = false;
        } finally {
            this.isLoading = false;
        }
    }
    
    /**
     * Load cases for selected queue
     */
    async loadQueueCases(queueId) {
        try {
            const result = await getQueueCasesByQueueId({ queueId });
            
            if (result && result.length > 0) {
                this.queueCasesData = this.processCaseData(result);
                console.log('Loaded', this.queueCasesData.length, 'cases');
            } else {
                this.queueCasesData = [];
            }
        } catch (error) {
            console.error('Error loading cases:', error);
            throw error;
        }
    }
    
    /**
     * Handle case row click in modal - load dashboard data
     */
    handleCaseClick(event) {
        const caseId = event.currentTarget.dataset.caseId;
        const selectedCase = this.queueCasesData.find(c => c.Id === caseId);
        
        if (selectedCase) {
            this.selectedCase = selectedCase;
            // Load dashboard data for this case/account
            this.loadDashboardData(selectedCase);
            this.showAssignmentDialog = true;
        }
    }
    
    /**
     * Load dashboard data including history, contact moments, housing info
     */
    loadDashboardData(caseRecord) {
        // Mock case history for last 6 months
        this.caseHistory = [
            {
                id: 'hist1',
                date: '15-01-2025',
                caseNumber: '00001298',
                subject: 'Lekkage badkamer',
                status: 'Gesloten',
                statusClass: 'status-closed'
            },
            {
                id: 'hist2',
                date: '02-12-2024',
                caseNumber: '00001145',
                subject: 'Verwarming defect',
                status: 'Gesloten',
                statusClass: 'status-closed'
            },
            {
                id: 'hist3',
                date: '18-10-2024',
                caseNumber: '00000987',
                subject: 'Sleutels kwijt',
                status: 'Gesloten',
                statusClass: 'status-closed'
            },
            {
                id: 'hist4',
                date: '05-09-2024',
                caseNumber: '00000823',
                subject: 'Overlast melding',
                status: 'Gesloten',
                statusClass: 'status-closed'
            },
            {
                id: 'hist5',
                date: '22-08-2024',
                caseNumber: '00000765',
                subject: 'Vraag over huurverhoging',
                status: 'Gesloten',
                statusClass: 'status-closed'
            }
        ];
        
        // Mock contact moments
        this.contactMoments = [
            {
                id: 'cm1',
                date: '26-01-2025',
                type: 'Telefoon',
                description: 'Klant gebeld over aankomende inspectie. Afspraak gemaakt voor volgende week.'
            },
            {
                id: 'cm2',
                date: '15-01-2025',
                type: 'Balie',
                description: 'Klant aan balie geholpen met vraag over servicekosten.'
            },
            {
                id: 'cm3',
                date: '03-01-2025',
                type: 'Email',
                description: 'Bevestiging reparatie afspraak verstuurd.'
            },
            {
                id: 'cm4',
                date: '18-12-2024',
                type: 'Huisbezoek',
                description: 'Jaarlijkse inspectie uitgevoerd. Geen bijzonderheden.'
            }
        ];
        
        // Mock housing data based on account
        this.housingData = {
            address: 'Rochussenstraat 123, 3015 EK Rotterdam',
            type: 'Appartement (3 kamers)',
            rent: '875,50',
            since: '01-03-2019',
            paymentStatus: 'Goed',
            paymentClass: 'payment-good'
        };
        
        // Check for notifications/warnings
        this.notifications = this.getNotifications(caseRecord);
        
        // Statistics
        this.stats = {
            totalCases: '12',
            openCases: '2',
            avgResolution: '3.5 dagen',
            satisfaction: '8.2/10'
        };
    }
    
    /**
     * Get relevant notifications for the case/account
     */
    getNotifications(caseRecord) {
        const notifs = [];
        
        // Check for aggression flag
        if (caseRecord.ContactDisplay && caseRecord.ContactDisplay.toLowerCase().includes('dennis')) {
            // Example: check if there's an aggression flag (normally from database)
            // For demo purposes, randomly add notifications
            if (Math.random() > 0.7) {
                notifs.push({
                    id: 'notif1',
                    type: 'Agressie melding',
                    message: 'Er is een eerdere melding van verbale agressie geregistreerd (12-11-2024)'
                });
            }
        }
        
        // Check for payment arrears
        if (Math.random() > 0.8) {
            notifs.push({
                id: 'notif2',
                type: 'Betalingsachterstand',
                message: 'Huurachterstand van 2 maanden (€1.751,00)'
            });
        }
        
        // Check for special circumstances
        if (Math.random() > 0.85) {
            notifs.push({
                id: 'notif3',
                type: 'Bijzondere situatie',
                message: 'Kwetsbare bewoner - extra zorgvuldigheid vereist'
            });
        }
        
        return notifs;
    }
    
    // Computed property for notifications
    get hasNotifications() {
        return this.notifications && this.notifications.length > 0;
    }
    
    /**
     * Assign case to current user
     */
    async handleAssignToMe() {
        if (!this.selectedCase) return;
        
        this.isSubmitting = true;
        
        try {
            await assignCaseToUser({
                caseId: this.selectedCase.Id,
                newOwnerId: this.userId
            });
            
            this.showToast(
                'Succes', 
                `Case ${this.selectedCase.CaseNumber} toegewezen`, 
                'success'
            );
            
            this.closeAllModals();
            await this.refreshData();
            
        } catch (error) {
            this.handleError('Toewijzing mislukt', error);
        } finally {
            this.isSubmitting = false;
        }
    }
    
    /**
     * Navigate to case without assignment
     */
    handleJustOpen() {
        if (this.selectedCase?.Id) {
            this.navigateToCase(this.selectedCase.Id);
            this.closeAllModals();
        }
    }
    
    /**
     * Navigate to case record
     */
    navigateToCase(caseId) {
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: caseId,
                objectApiName: 'Case',
                actionName: 'view'
            }
        });
    }
    
    /**
     * Modal control methods
     */
    closeQueueModal() {
        this.showQueueModal = false;
        this.selectedQueue = null;
        this.queueCasesData = [];
    }
    
    closeAssignmentDialog() {
        this.showAssignmentDialog = false;
        this.selectedCase = null;
    }
    
    closeAllModals() {
        this.closeAssignmentDialog();
        this.closeQueueModal();
    }
    
    handleModalClick(event) {
        event.stopPropagation();
    }
    
    /**
     * Public refresh method
     */
    @api
    async refreshData() {
        this.isLoading = true;
        try {
            if (this.wiredUserQueues) {
                await refreshApex(this.wiredUserQueues);
            }
        } catch (error) {
            this.handleError('Vernieuwen mislukt', error);
        } finally {
            this.isLoading = false;
        }
    }
    
    /**
     * Utility methods
     */
    getPriorityClass(priority) {
        const map = {
            'High': 'priority-high',
            'Medium': 'priority-medium',
            'Low': 'priority-low'
        };
        return map[priority] || 'priority-medium';
    }
    
    getStatusClass(status) {
        const map = {
            'New': 'status-new',
            'Open': 'status-open',
            'In Progress': 'status-progress',
            'Closed': 'status-closed'
        };
        return map[status] || 'status-default';
    }
    
    formatAge(createdDate) {
        const created = new Date(createdDate);
        const now = new Date();
        const diffMs = now - created;
        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (days > 0) {
            return `${days}d ${hours}u`;
        }
        return `${hours}u`;
    }
    
    /**
     * Error handling
     */
    handleError(context, error) {
        console.error(context, error);
        
        const message = error?.body?.message || error?.message || 'Onbekende fout';
        this.showToast('Fout', `${context}: ${message}`, 'error');
    }
    
    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({
            title,
            message,
            variant,
            mode: 'dismissable'
        }));
    }
    
    // Computed properties
    get totalQueueCases() {
        return this.userQueues.reduce((sum, q) => sum + (q.CaseCount || 0), 0);
    }
    
    get totalQueueText() {
        const total = this.totalQueueCases;
        return total === 1 ? '1 wachtende totaal' : `${total} wachtende totaal`;
    }
    
    get hasQueues() {
        return this.userQueues && this.userQueues.length > 0;
    }
    
    get hasCases() {
        return this.queueCasesData && this.queueCasesData.length > 0;
    }
    
    get caseCount() {
        return this.queueCasesData?.length || 0;
    }
    
    get caseCountText() {
        const count = this.caseCount;
        return count === 1 ? '1 wachtende' : `${count} wachtende`;
    }
}