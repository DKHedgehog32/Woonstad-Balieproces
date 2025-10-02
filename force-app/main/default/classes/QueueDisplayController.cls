/**
 * =============================================
 * Queue Display Controller - Apex Backend
 * =============================================
 * 
 * Description:
 * This Apex controller provides data access for the Queue Display System LWC.
 * It retrieves Queue_Service_Desk__c records with status 'open' and specific
 * queue name, applying proper sorting and data transformation for the frontend.
 * 
 * Key Features:
 * - Secure SOQL queries with proper field-level security
 * - Data transformation for frontend consumption
 * - Error handling and logging
 * - Performance optimization with selective field queries
 * - Cacheable results for better performance
 * 
 * Security Implementation:
 * - Follows AWAF.dev security best practices
 * - WITH SECURITY_ENFORCED for field-level security
 * - Input validation and sanitization
 * - Proper exception handling
 * 
 * Performance Features:
 * - @AuraEnabled(cacheable=true) for client-side caching
 * - Selective field queries to minimize data transfer
 * - Optimized sorting using ORDER BY clause
 * 
 * Created by: Dennis van Musschenbroek
 * Start Date: 2025-01-13
 * 
 * Changelog:
 * 2025-01-13 - Initial controller creation with queue data retrieval
 * =============================================
 */

public with sharing class QueueDisplayController {
    
    /**
     * Retrieves queue records for the display system
     * 
     * This method fetches Queue_Service_Desk__c records that are:
     * - Status = 'open' 
     * - Queue_Name__c = 'Balie Rochussenstraat'
     * - Ordered by Queue_Entry_Time__c (oldest first)
     * 
     * The method transforms the data to include calculated fields like
     * position numbers and formatted times for frontend consumption.
     * 
     * @return List<QueueDisplayWrapper> Wrapped queue data for LWC consumption
     * @throws AuraHandledException When query fails or data access issues occur
     */
    @AuraEnabled(cacheable=true)
    public static List<QueueDisplayWrapper> getQueueRecords() {
        
        List<QueueDisplayWrapper> queueDisplayData = new List<QueueDisplayWrapper>();
        
        try {
            // Log method entry for debugging
            System.debug(LoggingLevel.INFO, 'QueueDisplayController.getQueueRecords() - Starting queue data retrieval');
            
            // Define query parameters for security and maintainability
            String targetQueueName = 'Balie Rochussenstraat';
            String targetStatus = 'open';
            
            // Validate required custom fields exist (defensive programming)
            if (!hasRequiredFields()) {
                throw new AuraHandledException('Required custom fields are not accessible or do not exist.');
            }
            
            // SOQL Query with security enforcement
            // Following AWAF.dev best practices:
            // 1. WITH SECURITY_ENFORCED for field-level security
            // 2. Parameterized query to prevent SOQL injection
            // 3. Selective field query for performance
            // 4. Proper ORDER BY for business logic
            List<Queue_Service_Desk__c> queueRecords = [
                SELECT Id, 
                       Name,
                       Queue_Name_on_Screen__c,
                       Queue_Entry_Time__c,
                       Queue_Name__c,
                       Status__c,
                       CreatedDate,
                       LastModifiedDate
                FROM Queue_Service_Desk__c 
                WHERE Status__c = :targetStatus
                  AND Queue_Name__c = :targetQueueName
                WITH SECURITY_ENFORCED
                ORDER BY Queue_Entry_Time__c ASC
                LIMIT 100
            ];
            
            System.debug(LoggingLevel.INFO, 
                'QueueDisplayController.getQueueRecords() - Retrieved ' + queueRecords.size() + ' queue records');
            
            // Transform data for frontend consumption
            Integer position = 1;
            for (Queue_Service_Desk__c record : queueRecords) {
                
                // Create wrapper with calculated fields
                QueueDisplayWrapper wrapper = new QueueDisplayWrapper();
                wrapper.Id = record.Id;
                wrapper.Name = record.Name;
                wrapper.QueueNameOnScreen = record.Queue_Name_on_Screen__c;
                wrapper.QueueEntryTime = record.Queue_Entry_Time__c;
                wrapper.QueueName = record.Queue_Name__c;
                wrapper.Status = record.Status__c;
                wrapper.Position = position;
                
                // Format entry time for display (defensive null check)
                if (record.Queue_Entry_Time__c != null) {
                    wrapper.FormattedEntryTime = formatTimeForDisplay(record.Queue_Entry_Time__c);
                    wrapper.WaitingTime = calculateWaitingTime(record.Queue_Entry_Time__c);
                } else {
                    wrapper.FormattedEntryTime = 'Onbekend';
                    wrapper.WaitingTime = 'Onbekend';
                }
                
                queueDisplayData.add(wrapper);
                position++;
            }
            
            System.debug(LoggingLevel.INFO, 
                'QueueDisplayController.getQueueRecords() - Successfully processed ' + queueDisplayData.size() + ' records');
                
            return queueDisplayData;
            
        } catch (System.QueryException qe) {
            // Handle SOQL-specific errors
            System.debug(LoggingLevel.ERROR, 
                'QueueDisplayController.getQueueRecords() - QueryException: ' + qe.getMessage());
            throw new AuraHandledException('Er is een fout opgetreden bij het ophalen van de wachtrij gegevens: ' + qe.getMessage());
            
        } catch (System.SecurityException se) {
            // Handle field-level security errors
            System.debug(LoggingLevel.ERROR, 
                'QueueDisplayController.getQueueRecords() - SecurityException: ' + se.getMessage());
            throw new AuraHandledException('Onvoldoende rechten om wachtrij gegevens op te halen.');
            
        } catch (Exception e) {
            // Handle any other unexpected errors
            System.debug(LoggingLevel.ERROR, 
                'QueueDisplayController.getQueueRecords() - Unexpected Exception: ' + e.getMessage() + 
                ' Stack Trace: ' + e.getStackTraceString());
            throw new AuraHandledException('Een onverwachte fout is opgetreden. Neem contact op met de systeembeheerder.');
        }
    }
    
    /**
     * Validates that required custom fields are accessible
     * 
     * This method performs a defensive check to ensure all required
     * custom fields exist and are accessible to the current user.
     * Prevents runtime errors and provides better error messages.
     * 
     * @return Boolean True if all required fields are accessible
     */
    private static Boolean hasRequiredFields() {
        try {
            // Get object describe for field validation
            Schema.SObjectType objectType = Schema.getGlobalDescribe().get('Queue_Service_Desk__c');
            if (objectType == null) {
                System.debug(LoggingLevel.ERROR, 'Queue_Service_Desk__c object not found');
                return false;
            }
            
            Schema.DescribeSObjectResult objectDescribe = objectType.getDescribe();
            Map<String, Schema.SObjectField> fieldsMap = objectDescribe.fields.getMap();
            
            // Check required fields exist and are accessible
            List<String> requiredFields = new List<String>{
                'Queue_Name_on_Screen__c',
                'Queue_Entry_Time__c', 
                'Queue_Name__c',
                'Status__c'
            };
            
            for (String fieldName : requiredFields) {
                if (!fieldsMap.containsKey(fieldName)) {
                    System.debug(LoggingLevel.ERROR, 'Required field not found: ' + fieldName);
                    return false;
                }
                
                Schema.DescribeFieldResult fieldDescribe = fieldsMap.get(fieldName).getDescribe();
                if (!fieldDescribe.isAccessible()) {
                    System.debug(LoggingLevel.ERROR, 'Required field not accessible: ' + fieldName);
                    return false;
                }
            }
            
            return true;
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 
                'hasRequiredFields() - Exception during field validation: ' + e.getMessage());
            return false;
        }
    }
    
    /**
     * Formats time for display in Dutch locale
     * 
     * Converts a time to a user-friendly time format (HH:MM)
     * suitable for display in the queue interface.
     * 
     * @param entryTime Time to format
     * @return String Formatted time string (HH:MM format)
     */
    private static String formatTimeForDisplay(Time entryTime) {
        if (entryTime == null) {
            return 'Onbekend';
        }
        
        try {
            // Convert Time to formatted string
            Datetime tempDateTime = Datetime.newInstance(Date.today(), entryTime);
            return tempDateTime.format('HH:mm');
        } catch (Exception e) {
            System.debug(LoggingLevel.WARN, 
                'formatTimeForDisplay() - Error formatting time: ' + e.getMessage());
            return 'Onbekend';
        }
    }
    
    /**
     * Calculates human-readable waiting time
     * 
     * Computes the duration between entry time and current time,
     * returning a localized Dutch string representation.
     * Note: Since Queue_Entry_Time__c is a Time field, we assume it's for today
     * and calculate waiting time from that time until now.
     * 
     * @param entryTime When the customer entered the queue (Time field)
     * @return String Human-readable waiting duration in Dutch
     */
    private static String calculateWaitingTime(Time entryTime) {
        if (entryTime == null) {
            return 'Onbekend';
        }
        
        try {
            // Create datetime for today with the entry time
            Datetime entryDateTime = Datetime.newInstance(Date.today(), entryTime);
            Datetime now = Datetime.now();
            
            // If entry time is in the future (next day scenario), assume it was yesterday
            if (entryDateTime > now) {
                entryDateTime = entryDateTime.addDays(-1);
            }
            
            // Calculate difference in minutes
            Long diffMilliseconds = now.getTime() - entryDateTime.getTime();
            Integer diffMinutes = Integer.valueOf(diffMilliseconds / (1000 * 60));
            
            // Handle different time ranges with Dutch localization
            if (diffMinutes < 1) {
                return 'Zojuist';
            } else if (diffMinutes == 1) {
                return '1 minuut';
            } else if (diffMinutes < 60) {
                return diffMinutes + ' minuten';
            } else {
                Integer hours = diffMinutes / 60;
                Integer remainingMinutes = Math.mod(diffMinutes, 60);
                
                if (hours == 1 && remainingMinutes == 0) {
                    return '1 uur';
                } else if (hours == 1) {
                    return '1 uur ' + remainingMinutes + ' minuten';
                } else if (remainingMinutes == 0) {
                    return hours + ' uur';
                } else {
                    return hours + ' uur ' + remainingMinutes + ' minuten';
                }
            }
            
        } catch (Exception e) {
            System.debug(LoggingLevel.WARN, 
                'calculateWaitingTime() - Error calculating waiting time: ' + e.getMessage());
            return 'Onbekend';
        }
    }
    
    /**
     * Wrapper class for queue display data
     * 
     * This wrapper class provides a structured way to pass queue data
     * to the Lightning Web Component, including calculated fields like
     * position numbers and formatted timestamps.
     * 
     * The wrapper follows Salesforce best practices by:
     * - Using @AuraEnabled for LWC compatibility
     * - Providing clear property names
     * - Including both raw and formatted data
     */
    public class QueueDisplayWrapper {
        @AuraEnabled public String Id { get; set; }
        @AuraEnabled public String Name { get; set; }
        @AuraEnabled public String QueueNameOnScreen { get; set; }
        @AuraEnabled public Time QueueEntryTime { get; set; }
        @AuraEnabled public String QueueName { get; set; }
        @AuraEnabled public String Status { get; set; }
        @AuraEnabled public Integer Position { get; set; }
        @AuraEnabled public String FormattedEntryTime { get; set; }
        @AuraEnabled public String WaitingTime { get; set; }
        
        /**
         * Default constructor for wrapper initialization
         */
        public QueueDisplayWrapper() {
            // Initialize with default values to prevent null pointer exceptions
            this.Position = 0;
            this.FormattedEntryTime = '';
            this.WaitingTime = '';
        }
    }
}