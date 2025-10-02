/**
 * @description     Apex Controller for Woonstad Queue Display Component
 *                  Fetches and manages queue items for display
 *                  Following AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-28
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Fetch open queue items
 *                                              - Sort by entry time
 *                                              - Calculate wait times
 * 2025-01-28       Dennis van Musschenbroek    Updated to show In Progress records
 *                                              - Changed Status__c = 'Open' to include 'In Progress'
 *                                              - Added bell fields for call monitoring
 *                                              - Fixed to EXCLUDE Closed status records
 */
public with sharing class WoonstadQueueDisplayController {
    
    /**
     * @description Inner class for queue item data
     * Includes fields for call monitoring
     */
    public class QueueItem {
        @AuraEnabled public String recordId { get; set; }
        @AuraEnabled public String visitorName { get; set; }
        @AuraEnabled public Date entryDate { get; set; }
        @AuraEnabled public Time entryTime { get; set; }
        @AuraEnabled public Integer waitTimeMinutes { get; set; }
        @AuraEnabled public String status { get; set; }
        @AuraEnabled public String serviceDesk { get; set; }  // Counter number from field
       // Fields for bell functionality
        @AuraEnabled public Boolean isStarted { get; set; }
        @AuraEnabled public Boolean firstCall { get; set; }
        @AuraEnabled public Boolean secondCall { get; set; }
        @AuraEnabled public Boolean statusClosed { get; set; }
    }
    
    /**
     * @description Get queue items for display
     * @param queueName The name of the queue to display
     * @param maxRecords Maximum number of records to return
     * @return List of queue items sorted by entry time
     */
    @AuraEnabled
    public static List<QueueItem> getQueueItems(String queueName, Integer maxRecords) {
        List<QueueItem> queueItems = new List<QueueItem>();
        
        try {
            // Debug the input parameters
            System.debug('getQueueItems called with queueName: ' + queueName);
            System.debug('getQueueItems called with maxRecords: ' + maxRecords);
            
            // Default max records if not provided
            if (maxRecords == null || maxRecords <= 0) {
                maxRecords = 10;
            }
            
            // Get today's date
            Date today = Date.today();
            System.debug('Today\'s date: ' + today);
            
            // First, let's see what records exist without date filter
            List<Queue_Service_Desk__c> allRecords = [
                SELECT Queue_Name__c, Queue_Entry_Date__c, Status__c
                FROM Queue_Service_Desk__c 
                WHERE Queue_Name__c != null
                WITH SECURITY_ENFORCED
                ORDER BY CreatedDate DESC
                LIMIT 20
            ];
            
            System.debug('Recent records in Queue_Service_Desk__c:');
            for (Queue_Service_Desk__c q : allRecords) {
                System.debug('  - Queue_Name__c: "' + q.Queue_Name__c + 
                           '", Date: ' + q.Queue_Entry_Date__c + 
                           ', Status: "' + q.Status__c + '"');
            }
            
            // Query for open queue records - UPDATED to include In Progress BUT EXCLUDE Closed
            String query = 'SELECT Id, Queue_Name_on_Screen__c, Queue_Entry_Date__c, ' +
                          'Queue_Entry_Time__c, CreatedDate, Status__c, Queue_Record_Service_Desk__c, ' +
                          'Is_Started__c, Queue_First_call__c, Queue_Second_Call__c ' +
                          'FROM Queue_Service_Desk__c ' +
                          'WHERE Queue_Name__c = :queueName ' +
                          'AND (Status__c = \'Open\' OR Status__c = \'In Progress\') ' +  // Only Open or In Progress
                          'AND Status__c != \'Closed\' ';  // Explicitly exclude Closed
            
            // Order by entry time (oldest first)
            query += 'WITH SECURITY_ENFORCED ' +
                    'ORDER BY Queue_Entry_Time__c ASC NULLS LAST, CreatedDate ASC ' +
                    'LIMIT :maxRecords';
            
            System.debug('Executing query with Open and In Progress (excluding Closed): ' + query);
            List<Queue_Service_Desk__c> records = Database.query(query);
            System.debug('Found ' + records.size() + ' records with Open or In Progress status');
            
            // If no records found, try without Status filter BUT still exclude Closed
            if (records.isEmpty()) {
                System.debug('No records with Status = Open or In Progress, trying broader search...');
                
                query = 'SELECT Id, Queue_Name_on_Screen__c, Queue_Entry_Date__c, ' +
                       'Queue_Entry_Time__c, CreatedDate, Status__c, Queue_Record_Service_Desk__c, ' +
                       'Is_Started__c, Queue_First_call__c, Queue_Second_Call__c ' +
                       'FROM Queue_Service_Desk__c ' +
                       'WHERE Queue_Name__c = :queueName ' +
                       'AND Status__c != \'Closed\' ' +  // Still exclude Closed
                       'WITH SECURITY_ENFORCED ' +
                       'ORDER BY Queue_Entry_Time__c ASC NULLS LAST, CreatedDate ASC ' +
                       'LIMIT :maxRecords';
                
                records = Database.query(query);
                System.debug('Found ' + records.size() + ' records excluding Closed status');
                
                // Log the status values found
                for (Queue_Service_Desk__c rec : records) {
                    System.debug('Record Status__c: "' + rec.Status__c + '", Date: ' + rec.Queue_Entry_Date__c);
                }
            }
            
            // If still no records, try with LIKE operator for queue name
            if (records.isEmpty()) {
                System.debug('No records found, trying with LIKE operator...');
                String queueNamePattern = '%' + queueName + '%';
                
                records = [
                    SELECT Id, Queue_Name_on_Screen__c, Queue_Entry_Date__c,
                           Queue_Entry_Time__c, CreatedDate, Status__c, Queue_Name__c,
                           Queue_Record_Service_Desk__c,
                           Is_Started__c, Queue_First_call__c, Queue_Second_Call__c
                    FROM Queue_Service_Desk__c
                    WHERE Queue_Name__c LIKE :queueNamePattern
                    AND (Status__c = 'Open' OR Status__c = 'In Progress')  // Only Open or In Progress
                    AND Status__c != 'Closed'  // Explicitly exclude Closed
                    WITH SECURITY_ENFORCED
                    ORDER BY Queue_Entry_Time__c ASC NULLS LAST, CreatedDate ASC
                    LIMIT :maxRecords
                ];
                
                System.debug('Found ' + records.size() + ' records with LIKE match (excluding Closed)');
                for (Queue_Service_Desk__c rec : records) {
                    System.debug('Record Queue_Name__c: "' + rec.Queue_Name__c + '", Status: "' + rec.Status__c + '"');
                }
            }
            
            // Current time for wait time calculation
            DateTime now = DateTime.now();
            Time currentTime = Time.newInstance(now.hour(), now.minute(), now.second(), 0);
            
            // Convert to wrapper objects
            for (Queue_Service_Desk__c record : records) {
                // SKIP if somehow a Closed record got through
                if (record.Status__c == 'Closed') {
                    System.debug('Skipping Closed record: ' + record.Id);
                    continue;
                }
                
                QueueItem item = new QueueItem();
                item.recordId = record.Id;
                item.visitorName = record.Queue_Name_on_Screen__c;
                item.entryDate = record.Queue_Entry_Date__c;
                item.entryTime = record.Queue_Entry_Time__c;
                item.serviceDesk = record.Queue_Record_Service_Desk__c; // Get actual counter number
                
                // Bell functionality fields
                item.isStarted = record.Is_Started__c == true;
                item.firstCall = record.Queue_First_call__c == true;
                item.secondCall = record.Queue_Second_Call__c == true;
                
                // Calculate wait time in minutes
                if (record.Queue_Entry_Time__c != null && record.Queue_Entry_Date__c != null) {
                    DateTime entryDateTime = DateTime.newInstance(
                        record.Queue_Entry_Date__c, 
                        record.Queue_Entry_Time__c
                    );
                    
                    Long millisecondsDiff = now.getTime() - entryDateTime.getTime();
                    item.waitTimeMinutes = Integer.valueOf(millisecondsDiff / 60000);
                } else if (record.CreatedDate != null) {
                    // Fallback to CreatedDate if no entry time
                    Long millisecondsDiff = now.getTime() - record.CreatedDate.getTime();
                    item.waitTimeMinutes = Integer.valueOf(millisecondsDiff / 60000);
                } else {
                    item.waitTimeMinutes = 0;
                }
                
                item.status = 'waiting';
                queueItems.add(item);
            }
            
            // Mark first item as current if exists
            if (!queueItems.isEmpty()) {
                queueItems[0].status = 'current';
                if (queueItems.size() > 1) {
                    queueItems[1].status = 'next';
                }
            }
            
            System.debug('Returning ' + queueItems.size() + ' queue items (Closed records excluded)');
            
        } catch (Exception e) {
            System.debug('Error in getQueueItems: ' + e.getMessage());
            throw new AuraHandledException('Error fetching queue items: ' + e.getMessage());
        }
        
        return queueItems;
    }
    
    /**
     * @description Update queue call status (first call, second call, or close)
     * Method for bell functionality
     * @param recordId The ID of the queue record
     * @param callType The type of call update ('first', 'second', or 'close')
     * @return Success status
     */
    @AuraEnabled
    public static Boolean updateQueueCallStatus(String recordId, String callType) {
        try {
            System.debug('updateQueueCallStatus called with recordId: ' + recordId + ', callType: ' + callType);
            
            Queue_Service_Desk__c queueRecord = [
                SELECT Id, Queue_First_call__c, Queue_Second_Call__c, Status__c
                FROM Queue_Service_Desk__c
                WHERE Id = :recordId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // Update based on call type
            if (callType == 'first') {
                queueRecord.Queue_First_call__c = true;
                System.debug('Setting first call for record: ' + recordId);
            } else if (callType == 'second') {
                queueRecord.Queue_Second_Call__c = true;
                System.debug('Setting second call for record: ' + recordId);
            } else if (callType == 'close') {
                queueRecord.Status__c = 'Closed';
                System.debug('Closing record: ' + recordId);
            }
            
            update queueRecord;
            
            return true;
        } catch (Exception e) {
            System.debug('Error updating queue call status: ' + e.getMessage());
            throw new AuraHandledException('Error updating call status: ' + e.getMessage());
        }
    }
    
    /**
     * @description Mark a queue item as completed
     * @param queueItemId The ID of the queue item to complete
     * @return Success status
     */
    @AuraEnabled
    public static Boolean completeQueueItem(String queueItemId) {
        try {
            Queue_Service_Desk__c item = [
                SELECT Id, Status__c
                FROM Queue_Service_Desk__c
                WHERE Id = :queueItemId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // Update Status to Completed
            item.Status__c = 'Completed';
            update item;
            
            System.debug('Queue item ' + queueItemId + ' marked as completed');
            
            return true;
        } catch (Exception e) {
            System.debug('Error completing queue item: ' + e.getMessage());
            throw new AuraHandledException('Error completing queue item: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get current queue statistics
     * @param queueName The name of the queue
     * @return Map of statistics
     */
    @AuraEnabled(cacheable=true)
    public static Map<String, Object> getQueueStatistics(String queueName) {
        Map<String, Object> stats = new Map<String, Object>();
        
        try {
            Date today = Date.today();
            
            // Total OPEN and IN PROGRESS in queue today (excluding Closed)
            Integer totalToday = [
                SELECT COUNT()
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = :queueName
                AND (Status__c = 'Open' OR Status__c = 'In Progress')
                AND Status__c != 'Closed'  // Explicitly exclude Closed
                WITH SECURITY_ENFORCED
            ];
            
            stats.put('totalToday', totalToday);
            
            // Calculate average wait time for open and in progress records
            List<Queue_Service_Desk__c> activeRecords = [
                SELECT Queue_Entry_Time__c
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = :queueName
                AND (Status__c = 'Open' OR Status__c = 'In Progress')
                AND Status__c != 'Closed'  // Explicitly exclude Closed
                AND Queue_Entry_Time__c != null
                WITH SECURITY_ENFORCED
            ];
            
            if (!activeRecords.isEmpty()) {
                DateTime now = DateTime.now();
                Decimal totalWaitMinutes = 0;
                
                for (Queue_Service_Desk__c record : activeRecords) {
                    DateTime entryDateTime = DateTime.newInstance(today, record.Queue_Entry_Time__c);
                    Long millisecondsDiff = now.getTime() - entryDateTime.getTime();
                    totalWaitMinutes += millisecondsDiff / 60000.0;
                }
                
                Integer avgWait = Integer.valueOf(totalWaitMinutes / activeRecords.size());
                stats.put('averageWaitTime', avgWait);
            } else {
                stats.put('averageWaitTime', 0);
            }
            
            // Current serving number (counter assignment)
            stats.put('currentServing', 1);
            
        } catch (Exception e) {
            System.debug('Error getting queue statistics: ' + e.getMessage());
        }
        
        return stats;
    }
}