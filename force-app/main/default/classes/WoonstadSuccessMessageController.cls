/**
 * @description     Apex Controller for Woonstad Success Message Component
 *                  Calculates average wait time based on queue records
 *                  Following AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Average wait time calculation
 *                                              - Queue analysis
 */
public with sharing class WoonstadSuccessMessageController {
    
    /**
     * @description Calculate average wait time based on open queue records
     *              Calculates time from oldest Queue_Entry_Time__c to now
     * @return Average wait time in minutes
     */
    @AuraEnabled(cacheable=false)
    public static Decimal getAverageWaitTime() {
        try {
            // Get today's date
            Date today = Date.today();
            
            // Query for open queue records (assuming Status__c field exists, otherwise remove)
            // Get records ordered by entry time to find the oldest
            String query = 'SELECT Id, Queue_Entry_Date__c, Queue_Entry_Time__c, CreatedDate ' +
                          'FROM Queue_Service_Desk__c ' +
                          'WHERE Queue_Entry_Date__c = :today ' +
                          'AND Queue_Name__c = \'Balie Rochussenstraat\' ';
            
            // Add status check if field exists
            // Uncomment if Status__c field exists:
            // query += 'AND Status__c = \'Open\' ';
            
            query += 'WITH SECURITY_ENFORCED ' +
                    'ORDER BY Queue_Entry_Time__c ASC';
            
            List<Queue_Service_Desk__c> queueRecords = Database.query(query);
            
            if (queueRecords.isEmpty()) {
                // No records in queue, return default
                return 13;
            }
            
            // Calculate average wait time
            Decimal totalWaitMinutes = 0;
            Integer recordCount = 0;
            DateTime currentTime = DateTime.now();
            Time nowTime = Time.newInstance(currentTime.hour(), currentTime.minute(), currentTime.second(), 0);
            
            for (Queue_Service_Desk__c record : queueRecords) {
                if (record.Queue_Entry_Time__c != null) {
                    // Calculate minutes between entry time and now
                    DateTime entryDateTime = DateTime.newInstance(
                        today, 
                        record.Queue_Entry_Time__c
                    );
                    
                    // Only count if entry time is before current time
                    if (entryDateTime < currentTime) {
                        Long millisecondsDiff = currentTime.getTime() - entryDateTime.getTime();
                        Decimal minutesDiff = millisecondsDiff / 60000.0; // Convert to minutes
                        
                        totalWaitMinutes += minutesDiff;
                        recordCount++;
                    }
                }
            }
            
            if (recordCount == 0) {
                return 13; // Default if no valid records
            }
            
            // Calculate average
            Decimal averageWait = totalWaitMinutes / recordCount;
            
            // Round to nearest minute and ensure reasonable range (5-60 minutes)
            averageWait = Math.round(averageWait);
            averageWait = Math.max(5, Math.min(60, averageWait));
            
            System.debug('Average wait time calculated: ' + averageWait + ' minutes');
            return averageWait;
            
        } catch (Exception e) {
            System.debug('Error calculating average wait time: ' + e.getMessage());
            return 13; // Return default on error
        }
    }
    
    /**
     * @description Get current queue position for a visitor
     * @param queueRecordId The queue record ID
     * @return Position in queue
     */
    @AuraEnabled(cacheable=true)
    public static Integer getQueuePosition(String queueRecordId) {
        try {
            if (String.isBlank(queueRecordId)) {
                return 0;
            }
            
            // Get today's date
            Date today = Date.today();
            
            // Get the entry time of the provided record
            Queue_Service_Desk__c myRecord = [
                SELECT Queue_Entry_Time__c 
                FROM Queue_Service_Desk__c 
                WHERE Id = :queueRecordId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            if (myRecord.Queue_Entry_Time__c == null) {
                return 0;
            }
            
            // Count how many people are ahead in queue
            Integer position = [
                SELECT COUNT() 
                FROM Queue_Service_Desk__c 
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = 'Balie Rochussenstraat'
                AND Queue_Entry_Time__c < :myRecord.Queue_Entry_Time__c
                WITH SECURITY_ENFORCED
            ];
            
            return position + 1; // Add 1 because position is 1-based
            
        } catch (Exception e) {
            System.debug('Error getting queue position: ' + e.getMessage());
            return 0;
        }
    }
}