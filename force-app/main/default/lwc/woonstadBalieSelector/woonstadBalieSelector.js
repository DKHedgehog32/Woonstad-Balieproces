/**
 * @description     Woonstad Rotterdam Balie Desk Selector Component
 *                  Allows users to select their desk number (Balie 1-5)
 *                  Saves to User.Set_Balie_number__c field
 *                  Auto-resets at midnight
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-28
 * @modified        2025-01-28
 * 
 * @changelog       
 * 2025-01-28       Dennis van Musschenbroek    Initial creation
 *                                              - Balie desk selection 1-5
 *                                              - User field update
 *                                              - Midnight auto-reset
 *                                              - Persistence across sessions
 */

import { LightningElement, track, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getRecord, updateRecord } from 'lightning/uiRecordApi';
import Id from '@salesforce/user/Id';
import USER_BALIE_FIELD from '@salesforce/schema/User.Set_Balie_number__c';
import checkAndResetBalie from '@salesforce/apex/BalieManagementController.checkAndResetBalie';
import updateUserBalie from '@salesforce/apex/BalieManagementController.updateUserBalie';

export default class WoonstadBalieSelector extends LightningElement {
    
    userId = Id;
    @track selectedBalie = null;
    @track isLoading = false;
    @track lastResetDate = null;
    
    // Balie options with computed properties
    get balieOptions() {
        return [
            { id: '1', label: 'Balie 1', value: '1', isSelected: this.selectedBalie === '1', CardClass: this.getBalieClass('1') },
            { id: '2', label: 'Balie 2', value: '2', isSelected: this.selectedBalie === '2', CardClass: this.getBalieClass('2') },
            { id: '3', label: 'Balie 3', value: '3', isSelected: this.selectedBalie === '3', CardClass: this.getBalieClass('3') },
            { id: '4', label: 'Balie 4', value: '4', isSelected: this.selectedBalie === '4', CardClass: this.getBalieClass('4') },
            { id: '5', label: 'Balie 5', value: '5', isSelected: this.selectedBalie === '5', CardClass: this.getBalieClass('5') }
        ];
    }
    
    // Dutch labels
    labels = {
        title: 'Balie Selectie',
        subtitle: 'Selecteer uw balie werkplek',
        currentBalie: 'Huidige balie',
        selectBalie: 'Selecteer een balie',
        noBalie: 'Geen balie geselecteerd',
        confirm: 'Bevestigen',
        cancel: 'Annuleren',
        reset: 'Reset',
        autoReset: 'Automatische reset om middernacht',
        lastReset: 'Laatste reset',
        changeQuestion: 'Wilt u van balie wisselen?',
        successMessage: 'Balie succesvol ingesteld',
        errorMessage: 'Fout bij instellen balie'
    };
    
    /**
     * Wire adapter to get current user's balie setting
     */
    @wire(getRecord, { 
        recordId: '$userId', 
        fields: [USER_BALIE_FIELD] 
    })
    wiredUser({ error, data }) {
        if (data) {
            const balieNumber = data.fields.Set_Balie_number__c.value;
            if (balieNumber) {
                // Check if needs reset due to midnight passing
                this.checkMidnightReset(balieNumber);
            } else {
                this.selectedBalie = null;
            }
        } else if (error) {
            console.error('Error loading user balie:', error);
            this.selectedBalie = null;
        }
    }
    
    /**
     * Component initialization
     */
    connectedCallback() {
        console.log('Woonstad Balie Selector initialized');
        
        // Set up midnight reset timer
        this.setupMidnightTimer();
        
        // Check if stored balie needs reset
        this.checkStoredBalie();
    }
    
    /**
     * Clean up timer on component destroy
     */
    disconnectedCallback() {
        if (this.midnightTimer) {
            clearTimeout(this.midnightTimer);
        }
    }
    
    /**
     * Check if balie was set yesterday and needs reset
     */
    async checkMidnightReset(balieNumber) {
        try {
            // Call Apex to check if reset is needed
            const needsReset = await checkAndResetBalie({ userId: this.userId });
            
            if (needsReset) {
                this.selectedBalie = null;
                this.showToast(
                    'Balie Reset', 
                    'Uw balie selectie is gereset voor vandaag', 
                    'info'
                );
            } else {
                this.selectedBalie = balieNumber;
            }
        } catch (error) {
            console.error('Error checking midnight reset:', error);
            this.selectedBalie = balieNumber;
        }
    }
    
    /**
     * Check localStorage for previous selection (within same day)
     */
    checkStoredBalie() {
        const storedData = localStorage.getItem('woonstadBalie');
        if (storedData) {
            const parsed = JSON.parse(storedData);
            const today = new Date().toDateString();
            
            if (parsed.date === today) {
                this.selectedBalie = parsed.balie;
            } else {
                // Different day, clear storage
                localStorage.removeItem('woonstadBalie');
                this.selectedBalie = null;
            }
        }
    }
    
    /**
     * Set up timer to reset at midnight
     */
    setupMidnightTimer() {
        const now = new Date();
        const midnight = new Date();
        midnight.setHours(24, 0, 0, 0); // Next midnight
        
        const msUntilMidnight = midnight - now;
        
        this.midnightTimer = setTimeout(() => {
            this.handleMidnightReset();
            // Set up next day's timer
            this.setupMidnightTimer();
        }, msUntilMidnight);
        
        console.log('Midnight reset scheduled in', Math.round(msUntilMidnight / 1000 / 60), 'minutes');
    }
    
    /**
     * Handle midnight reset
     */
    async handleMidnightReset() {
        console.log('Midnight reset triggered');
        
        // Clear local selection
        this.selectedBalie = null;
        localStorage.removeItem('woonstadBalie');
        
        // Update user field to null
        try {
            await this.updateUserField(null);
            
            this.showToast(
                'Balie Reset', 
                'Balie selectie is automatisch gereset', 
                'info'
            );
        } catch (error) {
            console.error('Midnight reset failed:', error);
        }
    }
    
    /**
     * Handle balie selection
     */
    handleBalieSelect(event) {
        const balieNumber = event.currentTarget.dataset.balie;
        
        if (this.selectedBalie === balieNumber) {
            // Deselect if clicking same balie
            this.confirmDeselect();
        } else {
            // Select new balie
            this.confirmSelection(balieNumber);
        }
    }
    
    /**
     * Confirm balie selection
     */
    async confirmSelection(balieNumber) {
        const confirmed = confirm(`Wilt u Balie ${balieNumber} selecteren?`);
        
        if (confirmed) {
            this.isLoading = true;
            
            try {
                // Update user field via Apex
                await this.updateUserField(balieNumber);
                
                // Update local state
                this.selectedBalie = balieNumber;
                
                // Store in localStorage with today's date
                localStorage.setItem('woonstadBalie', JSON.stringify({
                    balie: balieNumber,
                    date: new Date().toDateString()
                }));
                
                this.showToast(
                    'Succes', 
                    `Balie ${balieNumber} is nu uw werkplek`, 
                    'success'
                );
                
            } catch (error) {
                this.handleError('Selectie mislukt', error);
            } finally {
                this.isLoading = false;
            }
        }
    }
    
    /**
     * Confirm balie deselection
     */
    async confirmDeselect() {
        const confirmed = confirm('Wilt u uw balie selectie verwijderen?');
        
        if (confirmed) {
            this.isLoading = true;
            
            try {
                // Clear user field
                await this.updateUserField(null);
                
                // Update local state
                this.selectedBalie = null;
                localStorage.removeItem('woonstadBalie');
                
                this.showToast(
                    'Succes', 
                    'Balie selectie verwijderd', 
                    'success'
                );
                
            } catch (error) {
                this.handleError('Verwijderen mislukt', error);
            } finally {
                this.isLoading = false;
            }
        }
    }
    
    /**
     * Update user field with new balie number
     */
    async updateUserField(balieNumber) {
        try {
            // Use Apex for update (more reliable than updateRecord)
            await updateUserBalie({ 
                userId: this.userId, 
                balieNumber: balieNumber 
            });
            
            console.log('User balie updated to:', balieNumber || 'none');
            
        } catch (error) {
            console.error('Failed to update user field:', error);
            throw error;
        }
    }
    
    /**
     * Manual reset button handler
     */
    handleManualReset() {
        this.confirmDeselect();
    }
    
    /**
     * Get CSS class for balie card
     */
    getBalieClass(balieNumber) {
        let classes = 'balie-card';
        
        if (this.selectedBalie === balieNumber) {
            classes += ' selected';
        }
        
        if (this.isLoading) {
            classes += ' disabled';
        }
        
        return classes;
    }
    
    /**
     * Error handling
     */
    handleError(context, error) {
        console.error(context, error);
        
        const message = error?.body?.message || error?.message || 'Onbekende fout';
        this.showToast('Fout', `${context}: ${message}`, 'error');
    }
    
    /**
     * Show toast notification
     */
    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({
            title,
            message,
            variant,
            mode: 'dismissable'
        }));
    }
    
    // Computed properties
    get hasSelectedBalie() {
        return this.selectedBalie !== null && this.selectedBalie !== undefined;
    }
    
    get selectedBalieLabel() {
        if (!this.hasSelectedBalie) return this.labels.noBalie;
        return `Balie ${this.selectedBalie}`;
    }
    
    get currentTime() {
        const now = new Date();
        return now.toLocaleTimeString('nl-NL', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}