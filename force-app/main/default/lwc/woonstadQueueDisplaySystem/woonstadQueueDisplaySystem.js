/**
 * @description     Woonstad Rotterdam Queue Display JavaScript Controller - DIAGNOSTIC VERSION
 *                  Enhanced logging to identify refresh issues
 *                  Following Salesforce LWC best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-10-02
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 * 2025-01-28       Dennis van Musschenbroek    Added bell sound and call monitoring
 * 2025-10-02       Dennis van Musschenbroek    DIAGNOSTIC VERSION
 *                                              - Enhanced logging for refresh issues
 *                                              - Error tracking and recovery
 *                                              - Prevents list from disappearing
 */

import { LightningElement, api, track } from 'lwc';
import WOONSTAD_LOGO from '@salesforce/resourceUrl/WSRLOGO';
import BELL_SOUND from '@salesforce/resourceUrl/WSRBell';

// Import your Static Resource images here
import MEDIA_IMAGE_1 from '@salesforce/resourceUrl/media1';
import MEDIA_IMAGE_2 from '@salesforce/resourceUrl/media1';
import MEDIA_IMAGE_3 from '@salesforce/resourceUrl/media1';
import MEDIA_IMAGE_4 from '@salesforce/resourceUrl/media1';
import MEDIA_IMAGE_5 from '@salesforce/resourceUrl/media1';

import getQueueItems from '@salesforce/apex/WoonstadQueueDisplayController.getQueueItems';
import updateQueueCallStatus from '@salesforce/apex/WoonstadQueueDisplayController.updateQueueCallStatus';

export default class WoonstadQueueDisplay extends LightningElement {
    
    // Configuration
    @api refreshInterval = 10000; // Refresh every 10 seconds
    @api maxItemsToShow = 10; // Maximum items to display
    @api queueName = 'Balie Rochussenstraat';
    
    // State
    @track queueItems = [];
    @track currentDate = '';
    @track currentTime = '';
    @track showRefreshIndicator = false;
    @track lastKnownGoodData = []; // Backup of last successful data
    
    // Bell and call monitoring state
    @track callingItems = new Map(); // Track items being called
    @track audioEnabled = false;  // Track if audio is enabled
    @track audioInitialized = false;  // Track if audio is initialized
    bellAudio = null; // Audio element for bell sound
    callTimers = new Map(); // Timers for call sequences
    
    // Media carousel state
    @track mediaItems = [];
    @track currentMediaIndex = 0;
    @track hasMediaContent = false; // Deprecated - use hasMediaItems
    
    // Carousel configuration
    carouselInterval = 10000; // 10 seconds per slide
    carouselTimer = null;
    
    // Diagnostic tracking
    refreshCount = 0;
    errorCount = 0;
    lastSuccessfulRefresh = null;
    
    // Sample media items - using imported Static Resources
    get sampleMediaItems() {
        return [
            {
                id: 'media1',
                imageUrl: MEDIA_IMAGE_1,
                title: 'Welkom bij Woonstad Rotterdam'
            },
            {
                id: 'media2',
                imageUrl: MEDIA_IMAGE_2,
                title: 'Nieuwe woningen in Rotterdam Zuid'
            },
            {
                id: 'media3',
                imageUrl: MEDIA_IMAGE_3,
                title: 'Onderhoudswerkzaamheden deze week'
            },
            {
                id: 'media4',
                imageUrl: MEDIA_IMAGE_4,
                title: 'Tips voor energiebesparing'
            },
            {
                id: 'media5',
                imageUrl: MEDIA_IMAGE_5,
                title: 'Buurtactiviteiten en evenementen'
            }
        ];
    }
    
    // Timers
    refreshTimer = null;
    clockTimer = null;
    
    // Labels (Dutch by default, can be extended for multi-language)
    nameLabel = 'Naam';
    counterLabel = 'Balie';
    emptyMessage = 'Geen bezoekers in de wachtrij';
    footerTitle = 'Woonstad / Stadswonen';
    footerSubtitle = 'Media player';
    
    // Getters
    get logoUrl() {
        return WOONSTAD_LOGO;
    }
    
    get hasQueueItems() {
        return this.queueItems && this.queueItems.length > 0;
    }
    
    get hasMediaItems() {
        return this.mediaItems && this.mediaItems.length > 0;
    }
    
    get currentMediaItem() {
        if (!this.hasMediaItems) return [];
        return [this.mediaItems[this.currentMediaIndex]];
    }
    
    // DIAGNOSTIC: Enhanced fetch with error recovery
    async fetchQueueData() {
        this.refreshCount++;
        const refreshId = this.refreshCount;
        
        console.log('=====================================');
        console.log(`DIAGNOSTIC REFRESH #${refreshId}`);
        console.log('Time:', new Date().toLocaleTimeString());
        console.log('Current queue items count:', this.queueItems.length);
        console.log('Last known good data count:', this.lastKnownGoodData.length);
        console.log('Error count so far:', this.errorCount);
        console.log('=====================================');
        
        this.showRefreshIndicator = true;
        
        // Store current items before refresh attempt
        const itemsBeforeRefresh = [...this.queueItems];
        
        try {
            // Add timestamp to force fresh call
            const timestamp = Date.now();
            console.log(`Making Apex call with timestamp: ${timestamp}`);
            
            // Call the Apex method
            const response = await getQueueItems({ 
                queueName: this.queueName,
                maxRecords: this.maxItemsToShow
            });
            
            console.log(`Refresh #${refreshId} - Raw response:`, response);
            console.log(`Refresh #${refreshId} - Response type:`, typeof response);
            console.log(`Refresh #${refreshId} - Is Array:`, Array.isArray(response));
            console.log(`Refresh #${refreshId} - Response length:`, response ? response.length : 'null/undefined');
            
            // Handle response
            let queueItemsData = null;
            
            // Check if it's the new QueueResponse format
            if (response && typeof response === 'object' && response.items !== undefined) {
                console.log(`Refresh #${refreshId} - NEW FORMAT: QueueResponse detected`);
                if (response.hasError) {
                    console.error(`Refresh #${refreshId} - Server error:`, response.message);
                    // Don't clear the list on server error - keep existing data
                    console.log(`Refresh #${refreshId} - Keeping existing data due to server error`);
                    return;
                }
                queueItemsData = response.items;
            }
            // Check if it's the old List<QueueItem> format  
            else if (Array.isArray(response)) {
                console.log(`Refresh #${refreshId} - OLD FORMAT: List<QueueItem> detected`);
                queueItemsData = response;
            }
            // Unknown or null response
            else {
                console.warn(`Refresh #${refreshId} - UNEXPECTED RESPONSE:`, response);
                // Don't clear the list - keep existing data
                console.log(`Refresh #${refreshId} - Keeping existing data due to unexpected response`);
                return;
            }
            
            console.log(`Refresh #${refreshId} - Queue items data:`, queueItemsData);
            
            // Only update if we have valid data
            if (queueItemsData && Array.isArray(queueItemsData)) {
                // Check if we got empty array when we had data before
                if (queueItemsData.length === 0 && this.queueItems.length > 0) {
                    console.warn(`Refresh #${refreshId} - Got empty array but we had ${this.queueItems.length} items before`);
                    console.warn(`Refresh #${refreshId} - This might be a caching issue or temporary server problem`);
                    // Keep the existing data for now
                    console.log(`Refresh #${refreshId} - Keeping existing data to prevent flicker`);
                    return;
                }
                
                this.processQueueData(queueItemsData);
                this.lastKnownGoodData = [...this.queueItems]; // Backup successful data
                this.lastSuccessfulRefresh = new Date();
                
                console.log(`Refresh #${refreshId} - SUCCESS: Processed ${queueItemsData.length} items`);
                console.log(`Refresh #${refreshId} - Final queue items:`, this.queueItems);
            } else {
                console.warn(`Refresh #${refreshId} - No valid queue data - keeping existing items`);
            }
            
        } catch (error) {
            this.errorCount++;
            console.error(`Refresh #${refreshId} - ERROR:`, error);
            console.error(`Refresh #${refreshId} - Error message:`, error.message);
            console.error(`Refresh #${refreshId} - Error stack:`, error.stack);
            console.error(`Refresh #${refreshId} - Total errors so far:`, this.errorCount);
            
            // Don't clear the list on error - keep existing data
            console.log(`Refresh #${refreshId} - Keeping existing ${this.queueItems.length} items due to error`);
            
            // If we have too many consecutive errors, try to restore last known good data
            if (this.errorCount > 3 && this.lastKnownGoodData.length > 0) {
                console.log(`Refresh #${refreshId} - Too many errors, restoring last known good data`);
                this.queueItems = [...this.lastKnownGoodData];
            }
            
        } finally {
            // Hide indicator after a short delay
            setTimeout(() => {
                this.showRefreshIndicator = false;
            }, 500);
            
            console.log(`Refresh #${refreshId} - COMPLETE`);
            console.log(`Final state - Queue items: ${this.queueItems.length}, Errors: ${this.errorCount}`);
        }
    }
    
    processQueueData(data) {
        console.log('PROCESSING queue data:', data);
        console.log('Data is array:', Array.isArray(data));
        console.log('Data length:', data.length);
        
        if (!Array.isArray(data)) {
            console.error('ERROR: Data is not an array:', typeof data);
            return;
        }
        
        // Log each item for debugging
        data.forEach((item, index) => {
            console.log(`Processing item ${index}:`, {
                recordId: item.recordId,
                visitorName: item.visitorName,
                isStarted: item.isStarted,
                firstCall: item.firstCall,
                serviceDesk: item.serviceDesk
            });
        });
        
        // Process and format queue items
        const processedItems = data.map((item, index) => {
            // Check if this item just started being called
            if (item.isStarted && !item.firstCall && !this.callingItems.has(item.recordId)) {
                console.log('NEW CALL DETECTED - Starting call sequence for:', item.recordId);
                this.startCallSequence(item.recordId);
            }
            
            // Determine card class based on calling state
            let cardClass = this.getCardClass(index);
            if (item.isStarted && !item.statusClosed) {
                cardClass += ' calling-item';
            }
            
            return {
                id: item.recordId,
                visitorName: item.visitorName || 'Bezoeker',
                counterNumber: item.serviceDesk || '',
                hasCounter: item.serviceDesk ? true : false,
                waitTime: item.waitTimeMinutes || 0,
                cardClass: cardClass,
                position: index + 1,
                isBeingCalled: item.isStarted && !item.statusClosed
            };
        });
        
        console.log('PROCESSED ITEMS:', processedItems);
        
        // Update the reactive property
        this.queueItems = processedItems;
        
        console.log('FINAL queueItems after assignment:', this.queueItems);
        console.log('FINAL queueItems length:', this.queueItems.length);
    }
    
    // START CALL SEQUENCE - KEPT COMPLETELY INTACT
    async startCallSequence(recordId) {
        console.log('=====================================');
        console.log('STARTING CALL SEQUENCE');
        console.log('Record ID:', recordId);
        console.log('Time:', new Date().toLocaleTimeString());
        console.log('=====================================');
        
        this.callingItems.set(recordId, true);
        
        console.log('Playing FIRST bell...');
        this.playBellSound();
        
        try {
            await updateQueueCallStatus({ 
                recordId: recordId, 
                callType: 'first' 
            });
            console.log('First call registered for:', recordId);
        } catch (error) {
            console.error('Error setting first call:', error);
        }
        
        console.log('Scheduling second bell in 5 seconds...');
        const secondCallTimer = setTimeout(async () => {
            console.log('=====================================');
            console.log('SECOND BELL (5 seconds elapsed)');
            console.log('Playing SECOND bell...');
            this.playBellSound();
            
            try {
                await updateQueueCallStatus({ 
                    recordId: recordId, 
                    callType: 'second' 
                });
                console.log('Second call registered for:', recordId);
            } catch (error) {
                console.error('Error setting second call:', error);
            }
        }, 5000);
        
        console.log('Scheduling auto-close in 30 seconds...');
        const closeTimer = setTimeout(async () => {
            console.log('=====================================');
            console.log('AUTO-CLOSING (30 seconds elapsed)');
            console.log('Closing queue item:', recordId);
            
            try {
                await updateQueueCallStatus({ 
                    recordId: recordId, 
                    callType: 'close' 
                });
                console.log('Queue item closed:', recordId);
                
                this.callingItems.delete(recordId);
                this.callTimers.delete(recordId);
                
                await this.refreshQueue();
            } catch (error) {
                console.error('Error closing queue item:', error);
            }
        }, 30000);
        
        this.callTimers.set(recordId, { secondCallTimer, closeTimer });
    }
    
    // AUDIO METHODS - KEPT INTACT
    initializeAudio() {
        console.log('Initializing audio system...');
        
        try {
            this.bellAudio = new Audio(BELL_SOUND);
            this.bellAudio.volume = 0.8;
            this.bellAudio.load();
            
            const playPromise = this.bellAudio.play();
            
            if (playPromise !== undefined) {
                playPromise
                    .then(() => {
                        this.bellAudio.pause();
                        this.bellAudio.currentTime = 0;
                        this.audioEnabled = true;
                        this.audioInitialized = true;
                        console.log('Audio initialized and ready');
                    })
                    .catch(error => {
                        this.setupAudioClickHandler();
                    });
            }
        } catch (error) {
            console.error('Error creating audio element:', error);
            this.setupAudioClickHandler();
        }
    }
    
    setupAudioClickHandler() {
        const enableAudioHandler = () => {
            try {
                if (!this.bellAudio) {
                    this.bellAudio = new Audio(BELL_SOUND);
                    this.bellAudio.volume = 0.8;
                }
                
                this.bellAudio.play().then(() => {
                    this.bellAudio.pause();
                    this.bellAudio.currentTime = 0;
                    this.audioEnabled = true;
                    this.audioInitialized = true;
                    
                    this.template.removeEventListener('click', enableAudioHandler);
                }).catch(error => {
                    console.error('Audio still failed after user interaction:', error);
                });
                
            } catch (error) {
                console.error('Error enabling audio:', error);
            }
        };
        
        setTimeout(() => {
            this.template.addEventListener('click', enableAudioHandler, { once: true });
        }, 1000);
    }
    
    playBellSound() {
        if (!this.audioInitialized) {
            this.initializeAudio();
            return;
        }
        
        if (!this.audioEnabled) {
            return;
        }
        
        try {
            this.bellAudio.currentTime = 0;
            
            const playPromise = this.bellAudio.play();
            
            if (playPromise !== undefined) {
                playPromise
                    .then(() => {
                        console.log('BELL SOUND PLAYING!');
                    })
                    .catch(error => {
                        console.error('Error playing bell sound:', error);
                    });
            }
        } catch (error) {
            console.error('Exception playing bell sound:', error);
        }
    }
    
    handleAudioEnable() {
        this.initializeAudio();
    }
    
    getCounterNumber(index) {
        return '';
    }
    
    getCardClass(index) {
        if (index === 0) {
            return 'queue-item current-visitor';
        } else if (index === 1) {
            return 'queue-item next-visitor';
        }
        return 'queue-item waiting-visitor';
    }
    
    connectedCallback() {
        console.log('WoonstadQueueDisplay: Initialized with diagnostic mode');
        
        this.initializeMediaCarousel();
        this.updateDateTime();
        this.startClock();
        this.loadInitialData();
        this.startAutoRefresh();
        this.startCarousel();
        this.initializeAudio();
    }
    
    disconnectedCallback() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
        }
        if (this.clockTimer) {
            clearInterval(this.clockTimer);
        }
        if (this.carouselTimer) {
            clearInterval(this.carouselTimer);
        }
        
        this.callTimers.forEach(timers => {
            clearTimeout(timers.secondCallTimer);
            clearTimeout(timers.closeTimer);
        });
        this.callTimers.clear();
    }
    
    async loadInitialData() {
        console.log('Loading initial queue data...');
        await this.fetchQueueData();
    }
    
    // Media carousel methods - ALL KEPT INTACT
    initializeMediaCarousel() {
        this.mediaItems = this.sampleMediaItems.map((item, index) => ({
            ...item,
            index: index,
            indicatorClass: index === 0 ? 'indicator active' : 'indicator'
        }));
    }
    
    startCarousel() {
        if (this.carouselTimer) {
            clearInterval(this.carouselTimer);
        }
        
        this.carouselTimer = setInterval(() => {
            this.nextSlide();
        }, this.carouselInterval);
    }
    
    nextSlide() {
        if (!this.hasMediaItems) return;
        
        this.currentMediaIndex = (this.currentMediaIndex + 1) % this.mediaItems.length;
        this.updateIndicators();
    }
    
    previousSlide() {
        if (!this.hasMediaItems) return;
        
        this.currentMediaIndex = this.currentMediaIndex === 0 
            ? this.mediaItems.length - 1 
            : this.currentMediaIndex - 1;
        
        this.updateIndicators();
    }
    
    updateIndicators() {
        this.mediaItems = this.mediaItems.map((item, index) => ({
            ...item,
            indicatorClass: index === this.currentMediaIndex ? 'indicator active' : 'indicator'
        }));
    }
    
    handleIndicatorClick(event) {
        const index = parseInt(event.target.dataset.index);
        if (!isNaN(index) && index >= 0 && index < this.mediaItems.length) {
            this.currentMediaIndex = index;
            this.updateIndicators();
            this.startCarousel();
        }
    }
    
    // Clock management - KEPT INTACT
    startClock() {
        this.clockTimer = setInterval(() => {
            this.updateDateTime();
        }, 1000);
    }
    
    updateDateTime() {
        const now = new Date();
        
        const options = { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long' 
        };
        this.currentDate = now.toLocaleDateString('nl-NL', options);
        this.currentDate = this.currentDate.charAt(0).toUpperCase() + this.currentDate.slice(1);
        
        this.currentTime = now.toLocaleTimeString('nl-NL', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    startAutoRefresh() {
        this.refreshTimer = setInterval(() => {
            this.refreshQueue();
        }, this.refreshInterval);
        
        console.log(`Auto-refresh started with ${this.refreshInterval / 1000}s interval (diagnostic mode)`);
    }
    
    async refreshQueue() {
        console.log('Manual refresh triggered...');
        await this.fetchQueueData();
    }
    
    @api
    refresh() {
        return this.refreshQueue();
    }
}