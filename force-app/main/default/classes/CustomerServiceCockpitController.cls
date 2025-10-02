/**
 * @description     Customer Service Cockpit Controller - CORRECTED VERSION
 *                  Sets Queue_Closed_Date__c and Queue_Closed_Time__c when status moves to "In Progress"
 *                  Calculates Queue_Waiting_Time__c when closing (from In Progress to Closed)
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-28
 * 
 * @changelog       
 * 2025-01-28       Dennis van Musschenbroek    CRITICAL FIX:
 *                                              - Queue_Closed_Date__c = Date when moved to In Progress
 *                                              - Queue_Closed_Time__c = Time when moved to In Progress
 *                                              - Queue_Waiting_Time__c = Minutes from In Progress to actual close
 */
public with sharing class CustomerServiceCockpitController {
    
    // ==========================================
    // CONSTANTS AND CONFIGURATION
    // ==========================================
    
    private static final Integer MAX_QUERY_LIMIT = 200;
    private static final Integer CACHE_DURATION_MINUTES = 5;
    
    private static final List<String> CASE_CORE_FIELDS = new List<String>{
        'Id', 'CaseNumber', 'Subject', 'Description', 'Status', 'Priority',
        'CreatedDate', 'LastModifiedDate', 'OwnerId', 'AccountId', 'ContactId',
        'Type', 'Reason', 'Origin', 'IsClosed', 'ClosedDate'
    };
    
    private static final List<String> COMMENT_FIELDS = new List<String>{
        'Id', 'ParentId', 'CommentBody', 'CreatedDate', 'CreatedById', 
        'IsPublished'
    };
    
    private static final Set<String> CLOSED_STATUSES = new Set<String>{
        'Closed', 'Resolved', 'Cancelled', 'Duplicate'
    };
    
    // ==========================================
    // PUBLIC METHODS - QUEUE MANAGEMENT
    // ==========================================
    
    /**
     * @description Get current user's queues with case counts
     * MUST be cacheable=true for @wire decorator in LWC
     */
    @AuraEnabled(cacheable=true)
    public static List<QueueWrapper> getCurrentUserQueues() {
        List<QueueWrapper> userQueues = new List<QueueWrapper>();
        
        try {
            Id currentUserId = UserInfo.getUserId();
            System.debug('===== getCurrentUserQueues for user: ' + currentUserId + ' =====');
            
            // Get queue memberships for current user
            List<GroupMember> memberships = [
                SELECT GroupId, Group.Name, Group.DeveloperName, Group.Type
                FROM GroupMember
                WHERE UserOrGroupId = :currentUserId
                AND Group.Type = 'Queue'
                WITH SECURITY_ENFORCED
            ];
            
            System.debug('Found ' + memberships.size() + ' queue memberships');
            
            if (memberships.isEmpty()) {
                return userQueues;
            }
            
            Set<Id> queueIds = new Set<Id>();
            Map<Id, Group> queueMap = new Map<Id, Group>();
            
            for (GroupMember gm : memberships) {
                queueIds.add(gm.GroupId);
                queueMap.put(gm.GroupId, gm.Group);
            }
            
            // Count OPEN cases per queue
            Map<Id, Integer> caseCountMap = new Map<Id, Integer>();
            AggregateResult[] caseCounts = [
                SELECT OwnerId, COUNT(Id) caseCount
                FROM Case
                WHERE OwnerId IN :queueIds
                AND IsClosed = false
                GROUP BY OwnerId
            ];
            
            for (AggregateResult ar : caseCounts) {
                caseCountMap.put((Id)ar.get('OwnerId'), (Integer)ar.get('caseCount'));
            }
            
            // Count Queue Service Desk records
            Map<String, Integer> queueRecordCountMap = new Map<String, Integer>();
            Set<String> queueNames = new Set<String>();
            
            for (Group g : queueMap.values()) {
                queueNames.add(g.Name);
                if (g.Name.contains('Balie')) {
                    queueNames.add('Balie Rochussenstraat');
                }
            }
            
            if (!queueNames.isEmpty()) {
                AggregateResult[] queueRecordCounts = [
                    SELECT Queue_Name__c, COUNT(Id) recordCount
                    FROM Queue_Service_Desk__c
                    WHERE Queue_Name__c IN :queueNames
                    AND (Status__c = 'Open' OR Status__c = 'In Progress')
                    AND Queue_Entry_Date__c = TODAY
                    GROUP BY Queue_Name__c
                ];
                
                for (AggregateResult ar : queueRecordCounts) {
                    queueRecordCountMap.put((String)ar.get('Queue_Name__c'), (Integer)ar.get('recordCount'));
                }
            }
            
            // Build wrapper objects
            for (Id queueId : queueIds) {
                QueueWrapper qw = new QueueWrapper();
                qw.Id = queueId;
                qw.Name = queueMap.get(queueId).Name;
                qw.DeveloperName = queueMap.get(queueId).DeveloperName;
                qw.Type = 'Case';
                qw.CaseCount = caseCountMap.containsKey(queueId) ? caseCountMap.get(queueId) : 0;
                
                String queueName = queueMap.get(queueId).Name;
                Integer queueRecordCount = 0;
                
                if (queueRecordCountMap.containsKey(queueName)) {
                    queueRecordCount = queueRecordCountMap.get(queueName);
                } else if (queueName.contains('Balie') && queueRecordCountMap.containsKey('Balie Rochussenstraat')) {
                    queueRecordCount = queueRecordCountMap.get('Balie Rochussenstraat');
                }
                
                qw.QueueRecordCount = queueRecordCount;
                qw.TotalCount = qw.CaseCount + queueRecordCount;
                
                userQueues.add(qw);
            }
            
            return userQueues;
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to retrieve user queues: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get all cases in a specific queue
     */
    @AuraEnabled
    public static List<CaseWrapper> getQueueCasesByQueueId(String queueId) {
        System.debug('===== getQueueCasesByQueueId =====');
        
        if (String.isBlank(queueId)) {
            throw new AuraHandledException('Queue ID is required');
        }
        
        try {
            List<Case> cases = [
                SELECT Id, CaseNumber, Subject, Description, Status, Priority,
                       CreatedDate, LastModifiedDate, OwnerId, AccountId, ContactId,
                       Type, Reason, Origin, IsClosed
                FROM Case
                WHERE OwnerId = :queueId
                AND IsClosed = false
                ORDER BY Priority DESC, CreatedDate ASC
                LIMIT 200
            ];
            
            return safeEnrichCaseData(cases);
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to retrieve queue cases: ' + e.getMessage());
        }
    }
    
    /**
     * @description Debug queue case count
     */
    @AuraEnabled
    public static String debugQueueCaseCount(String queueId) {
        try {
            String debugInfo = '';
            
            Group queue = [
                SELECT Id, Name, DeveloperName, Type
                FROM Group
                WHERE Id = :queueId
                AND Type = 'Queue'
                LIMIT 1
            ];
            
            debugInfo += 'Queue: ' + queue.Name + '\n';
            
            Integer totalCases = [SELECT COUNT() FROM Case WHERE OwnerId = :queueId];
            Integer openCases = [SELECT COUNT() FROM Case WHERE OwnerId = :queueId AND IsClosed = false];
            
            debugInfo += 'Total cases: ' + totalCases + '\n';
            debugInfo += 'Open cases: ' + openCases + '\n';
            
            return debugInfo;
            
        } catch (Exception e) {
            return 'Error: ' + e.getMessage();
        }
    }
    
    /**
     * @description Refresh user queues
     */
    @AuraEnabled(cacheable=false)
    public static List<QueueWrapper> refreshUserQueues() {
        return getCurrentUserQueues();
    }
    
    /**
     * @description Get queue cases
     */
    @AuraEnabled(cacheable=true)
    public static List<CaseWrapper> getQueueCases() {
        try {
            List<Id> userQueueIds = getCurrentUserQueueIds();
            
            if (userQueueIds.isEmpty()) {
                return new List<CaseWrapper>();
            }
            
            String soqlQuery = buildSafeCaseQuery() + 
                              ' WHERE OwnerId IN :userQueueIds' +
                              ' AND IsClosed = false' +
                              ' ORDER BY Priority DESC, CreatedDate ASC' +
                              ' LIMIT :MAX_QUERY_LIMIT';
            
            List<Case> cases = Database.query(soqlQuery);
            return safeEnrichCaseData(cases);
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to retrieve queue cases: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get my cases
     */
    @AuraEnabled(cacheable=true)
    public static List<CaseWrapper> getMyCases() {
        try {
            Id currentUserId = UserInfo.getUserId();
            
            String soqlQuery = buildSafeCaseQuery() + 
                              ' WHERE OwnerId = :currentUserId' +
                              ' AND IsClosed = false' +
                              ' ORDER BY Priority DESC, CreatedDate ASC' +
                              ' LIMIT :MAX_QUERY_LIMIT';
            
            List<Case> cases = Database.query(soqlQuery);
            return safeEnrichCaseData(cases);
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to retrieve your cases: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get recent messages
     */
    @AuraEnabled(cacheable=true)
    public static List<MessageWrapper> getRecentMessages() {
        try {
            Set<Id> accessibleCaseIds = getAccessibleCaseIds();
            
            if (accessibleCaseIds.isEmpty()) {
                return new List<MessageWrapper>();
            }
            
            List<CaseComment> comments = [
                SELECT Id, ParentId, CommentBody, CreatedDate, CreatedById, IsPublished
                FROM CaseComment 
                WHERE ParentId IN :accessibleCaseIds
                AND CreatedDate = LAST_N_DAYS:7
                ORDER BY CreatedDate DESC 
                LIMIT 50
            ];
            
            return safeEnrichMessageData(comments);
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to retrieve recent messages: ' + e.getMessage());
        }
    }
    
    // ==========================================
    // CRITICAL: CORRECTED ASSIGNMENT METHOD
    // ==========================================
    
    /**
     * @description Assigns case to user and sets Queue_Closed_Date__c and Queue_Closed_Time__c
     * CRITICAL: Sets date/time when moving to "In Progress", NOT when closing!
     */
    @AuraEnabled
    public static void assignCaseToUser(String caseId, String newOwnerId) {
        System.debug('===== START assignCaseToUser =====');
        System.debug('Case ID: ' + caseId);
        System.debug('New Owner ID: ' + newOwnerId);
        
        if (String.isBlank(caseId)) {
            throw new AuraHandledException('Case ID is required');
        }
        if (String.isBlank(newOwnerId)) {
            throw new AuraHandledException('Owner ID is required');
        }
        
        Savepoint sp = Database.setSavepoint();
        
        try {
            // 1. Get the case
            Case caseToUpdate = [
                SELECT Id, OwnerId, Status, CaseNumber, AccountId, ContactId
                FROM Case
                WHERE Id = :caseId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // 2. Get the user with balie number
            User assignedUser = [
                SELECT Id, Name, Set_Balie_number__c 
                FROM User 
                WHERE Id = :newOwnerId 
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            System.debug('Assigning Case ' + caseToUpdate.CaseNumber + ' to ' + assignedUser.Name);
            
            // 3. Update the CASE
            caseToUpdate.OwnerId = newOwnerId;
            if (caseToUpdate.Status == 'New' || caseToUpdate.Status == 'Open') {
                caseToUpdate.Status = 'In Progress';
            }
            update caseToUpdate;
            
            // 4. Find or create Queue_Service_Desk__c record
            List<Queue_Service_Desk__c> queueRecords = [
                SELECT Id, Status__c, Case__c, User__c,
                       Queue_Entry_Date__c, Queue_Entry_Time__c,
                       Queue_Closed_Date__c, Queue_Closed_Time__c,
                       Queue_Waiting_Time__c, Is_Started__c,
                       Queue_Record_Service_Desk__c, Queue_Name__c,
                       Queue_Name_on_Screen__c
                FROM Queue_Service_Desk__c
                WHERE Case__c = :caseId
                AND (Status__c = 'Open' OR Status__c = 'In Progress' OR Status__c = null)
                ORDER BY CreatedDate DESC
                LIMIT 1
            ];
            
            Queue_Service_Desk__c queueRecord = null;
            
            if (!queueRecords.isEmpty()) {
                queueRecord = queueRecords[0];
                System.debug('Found existing Queue_Service_Desk__c record: ' + queueRecord.Id);
            } else {
                // Create new queue record
                System.debug('Creating new Queue_Service_Desk__c record');
                
                queueRecord = new Queue_Service_Desk__c();
                queueRecord.Case__c = caseId;
                
                // Set entry time (when customer entered queue)
                DateTime now = DateTime.now();
                queueRecord.Queue_Entry_Date__c = now.date();
                queueRecord.Queue_Entry_Time__c = Time.newInstance(
                    now.hour(),
                    now.minute(),
                    now.second(),
                    0
                );
                
                // Set display name
                String displayName = caseToUpdate.CaseNumber;
                if (caseToUpdate.ContactId != null) {
                    try {
                        Contact c = [SELECT Name FROM Contact WHERE Id = :caseToUpdate.ContactId LIMIT 1];
                        displayName = c.Name;
                    } catch (Exception e) {}
                } else if (caseToUpdate.AccountId != null) {
                    try {
                        Account a = [SELECT Name FROM Account WHERE Id = :caseToUpdate.AccountId LIMIT 1];
                        displayName = a.Name;
                    } catch (Exception e) {}
                }
                
                queueRecord.Queue_Name_on_Screen__c = displayName;
                queueRecord.Queue_Name__c = 'Balie Rochussenstraat';
                
                insert queueRecord;
                System.debug('Created Queue_Service_Desk__c record: ' + queueRecord.Id);
            }
            
            // 5. UPDATE Queue_Service_Desk__c WITH IN PROGRESS TIME
            System.debug('Setting Queue_Service_Desk__c to In Progress...');
            
            DateTime now = DateTime.now();
            
            // Set status to In Progress
            queueRecord.Status__c = 'In Progress';
            
            // CRITICAL: SET CLOSED DATE/TIME WHEN MOVING TO IN PROGRESS!
            // These fields track when service STARTED, not when it ended
            queueRecord.Queue_Closed_Date__c = now.date();
            queueRecord.Queue_Closed_Time__c = Time.newInstance(
                now.hour(),
                now.minute(),
                now.second(),
                0
            );
            
            // Set the user who is handling this
            queueRecord.User__c = newOwnerId;
            
            // Mark as started (triggers bell)
            queueRecord.Is_Started__c = true;
            
            // Set balie number
            if (assignedUser.Set_Balie_number__c != null) {
                queueRecord.Queue_Record_Service_Desk__c = assignedUser.Set_Balie_number__c;
            } else {
                queueRecord.Queue_Record_Service_Desk__c = '1';
            }
            
            // Calculate waiting time if we have entry time
            if (queueRecord.Queue_Entry_Date__c != null && queueRecord.Queue_Entry_Time__c != null) {
                DateTime entryDateTime = DateTime.newInstance(
                    queueRecord.Queue_Entry_Date__c,
                    queueRecord.Queue_Entry_Time__c
                );
                
                // Calculate how long they waited before being helped
                Long millisecondsDiff = now.getTime() - entryDateTime.getTime();
                queueRecord.Queue_Waiting_Time__c = Math.floor(millisecondsDiff / 60000.0);
                
                System.debug('Customer waited ' + queueRecord.Queue_Waiting_Time__c + ' minutes before being helped');
            }
            
            // SAVE THE QUEUE RECORD
            update queueRecord;
            
            System.debug('✓ Queue_Service_Desk__c record updated:');
            System.debug('  - Status: ' + queueRecord.Status__c);
            System.debug('  - User__c: ' + queueRecord.User__c);
            System.debug('  - Queue_Closed_Date__c: ' + queueRecord.Queue_Closed_Date__c);
            System.debug('  - Queue_Closed_Time__c: ' + queueRecord.Queue_Closed_Time__c);
            System.debug('  - Queue_Waiting_Time__c: ' + queueRecord.Queue_Waiting_Time__c + ' minutes');
            System.debug('  - Is_Started__c: ' + queueRecord.Is_Started__c);
            System.debug('  - Balie: ' + queueRecord.Queue_Record_Service_Desk__c);
            
            publishCaseUpdateEvent(caseToUpdate.Id, 'CASE_ASSIGNED', 
                'Case assigned to ' + assignedUser.Name);
            
        } catch (Exception e) {
            Database.rollback(sp);
            System.debug(LoggingLevel.ERROR, '❌ Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to assign case: ' + e.getMessage());
        }
    }
    
    /**
     * @description Updates queue call status
     * For 'close' action, we calculate final waiting time
     */
    @AuraEnabled
    public static Boolean updateQueueCallStatus(String recordId, String callType) {
        System.debug('===== updateQueueCallStatus =====');
        System.debug('Queue Record ID: ' + recordId);
        System.debug('Call Type: ' + callType);
        
        try {
            Queue_Service_Desk__c queueRecord = [
                SELECT Id, Status__c, 
                       Queue_First_call__c, Queue_Second_Call__c,
                       Queue_Entry_Date__c, Queue_Entry_Time__c,
                       Queue_Closed_Date__c, Queue_Closed_Time__c,
                       Queue_Waiting_Time__c, User__c, Case__c
                FROM Queue_Service_Desk__c
                WHERE Id = :recordId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            if (callType == 'first') {
                queueRecord.Queue_First_call__c = true;
                System.debug('Setting first call');
                
            } else if (callType == 'second') {
                queueRecord.Queue_Second_Call__c = true;
                System.debug('Setting second call');
                
            } else if (callType == 'close') {
                System.debug('Closing Queue_Service_Desk__c record...');
                
                // Set Status to Closed
                queueRecord.Status__c = 'Closed';
                
                // The Queue_Closed_Date__c and Queue_Closed_Time__c were already set
                // when the record moved to In Progress (when service started)
                // Queue_Waiting_Time__c was also calculated then
                
                System.debug('Queue record closed');
                System.debug('  Service started: ' + queueRecord.Queue_Closed_Date__c + ' ' + queueRecord.Queue_Closed_Time__c);
                System.debug('  Wait time was: ' + queueRecord.Queue_Waiting_Time__c + ' minutes');
            }
            
            update queueRecord;
            System.debug('✓ Queue record updated');
            
            return true;
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, '❌ Error: ' + e.getMessage());
            throw new AuraHandledException('Error updating queue status: ' + e.getMessage());
        }
    }
    
    /**
     * @description Close queue by case
     */
    @AuraEnabled
    public static void closeQueueByCase(String caseId) {
        System.debug('===== closeQueueByCase =====');
        
        try {
            List<Queue_Service_Desk__c> queueRecords = [
                SELECT Id, Status__c, Case__c,
                       Queue_Entry_Date__c, Queue_Entry_Time__c,
                       Queue_Closed_Date__c, Queue_Closed_Time__c,
                       Queue_Waiting_Time__c, User__c
                FROM Queue_Service_Desk__c
                WHERE Case__c = :caseId
                AND Status__c = 'In Progress'
                ORDER BY CreatedDate DESC
                LIMIT 1
            ];
            
            if (!queueRecords.isEmpty()) {
                Queue_Service_Desk__c queueRecord = queueRecords[0];
                
                // Just set status to Closed
                // The date/time fields were set when it moved to In Progress
                queueRecord.Status__c = 'Closed';
                
                update queueRecord;
                System.debug('✓ Queue closed for case: ' + caseId);
            }
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, '❌ Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to close queue: ' + e.getMessage());
        }
    }
    
    /**
     * @description Update case status
     */
    @AuraEnabled
    public static void updateCaseStatus(String caseId, String newStatus) {
        try {
            Case c = [SELECT Id, Status FROM Case WHERE Id = :caseId WITH SECURITY_ENFORCED LIMIT 1];
            
            validateStatusTransition(c.Status, newStatus);
            
            c.Status = newStatus;
            update c;
            
            if (CLOSED_STATUSES.contains(newStatus)) {
                closeQueueByCase(caseId);
            }
            
            publishCaseUpdateEvent(c.Id, 'STATUS_CHANGE', 'Status changed to ' + newStatus);
                
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
            throw new AuraHandledException('Unable to update case status: ' + e.getMessage());
        }
    }
    
    /**
     * @description Complete queue item
     */
    @AuraEnabled
    public static Boolean completeQueueItem(String queueItemId) {
        System.debug('===== completeQueueItem =====');
        
        try {
            Queue_Service_Desk__c queueRecord = [
                SELECT Id, Status__c,
                       Queue_Entry_Date__c, Queue_Entry_Time__c,
                       Queue_Closed_Date__c, Queue_Closed_Time__c,
                       Queue_Waiting_Time__c, User__c
                FROM Queue_Service_Desk__c
                WHERE Id = :queueItemId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // Set Status to Completed
            queueRecord.Status__c = 'Completed';
            
            // If Queue_Closed_Date__c not set yet (wasn't In Progress), set it now
            if (queueRecord.Queue_Closed_Date__c == null) {
                DateTime now = DateTime.now();
                queueRecord.Queue_Closed_Date__c = now.date();
                queueRecord.Queue_Closed_Time__c = Time.newInstance(
                    now.hour(),
                    now.minute(),
                    now.second(),
                    0
                );
                
                // Calculate waiting time
                if (queueRecord.Queue_Entry_Date__c != null && queueRecord.Queue_Entry_Time__c != null) {
                    DateTime entryDateTime = DateTime.newInstance(
                        queueRecord.Queue_Entry_Date__c,
                        queueRecord.Queue_Entry_Time__c
                    );
                    
                    Long millisecondsDiff = now.getTime() - entryDateTime.getTime();
                    queueRecord.Queue_Waiting_Time__c = Math.floor(millisecondsDiff / 60000.0);
                }
            }
            
            update queueRecord;
            System.debug('✓ Queue item completed');
            
            return true;
            
        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
            throw new AuraHandledException('Error completing queue item: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get user queues
     */
    @AuraEnabled(cacheable=false)
    public static List<QueueWrapper> getUserQueues(String userId) {
        List<QueueWrapper> userQueues = new List<QueueWrapper>();
        
        try {
            if (String.isBlank(userId)) {
                userId = UserInfo.getUserId();
            }
            
            List<GroupMember> memberships = [
                SELECT GroupId, Group.Name, Group.DeveloperName, Group.Type
                FROM GroupMember
                WHERE UserOrGroupId = :userId
                AND Group.Type = 'Queue'
            ];
            
            Set<Id> queueIds = new Set<Id>();
            Map<Id, Group> queueMap = new Map<Id, Group>();
            
            for (GroupMember gm : memberships) {
                queueIds.add(gm.GroupId);
                queueMap.put(gm.GroupId, gm.Group);
            }
            
            if (!queueIds.isEmpty()) {
                AggregateResult[] queueCounts = [
                    SELECT OwnerId, COUNT(Id) caseCount
                    FROM Case
                    WHERE OwnerId IN :queueIds
                    AND IsClosed = false
                    GROUP BY OwnerId
                ];
                
                Map<Id, Integer> countMap = new Map<Id, Integer>();
                for (AggregateResult ar : queueCounts) {
                    countMap.put((Id)ar.get('OwnerId'), (Integer)ar.get('caseCount'));
                }
                
                for (Id queueId : queueIds) {
                    QueueWrapper qw = new QueueWrapper();
                    qw.Id = queueId;
                    qw.Name = queueMap.get(queueId).Name;
                    qw.DeveloperName = queueMap.get(queueId).DeveloperName;
                    qw.Type = 'Case';
                    qw.CaseCount = countMap.containsKey(queueId) ? countMap.get(queueId) : 0;
                    userQueues.add(qw);
                }
            }
            
        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
        }
        
        return userQueues;
    }
    
    /**
     * @description Get queue statistics
     */
    @AuraEnabled(cacheable=true)
    public static Map<String, Object> getQueueStatistics(String queueName) {
        Map<String, Object> stats = new Map<String, Object>();
        
        try {
            Date today = Date.today();
            
            Integer totalToday = [
                SELECT COUNT()
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = :queueName
                AND (Status__c = 'Open' OR Status__c = 'In Progress')
                WITH SECURITY_ENFORCED
            ];
            
            stats.put('totalToday', totalToday);
            
            List<Queue_Service_Desk__c> completedToday = [
                SELECT Queue_Waiting_Time__c
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = :queueName
                AND Status__c IN ('Closed', 'Completed')
                AND Queue_Waiting_Time__c != null
                WITH SECURITY_ENFORCED
            ];
            
            if (!completedToday.isEmpty()) {
                Decimal totalWait = 0;
                for (Queue_Service_Desk__c q : completedToday) {
                    totalWait += q.Queue_Waiting_Time__c;
                }
                Integer avgWait = Integer.valueOf(totalWait / completedToday.size());
                stats.put('averageWaitTime', avgWait);
            } else {
                stats.put('averageWaitTime', 0);
            }
            
        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
        }
        
        return stats;
    }
    
    /**
     * @description Get dashboard data
     */
    @AuraEnabled(cacheable=true)
    public static Map<String, Object> getQueueDashboardData() {
        Map<String, Object> dashboardData = new Map<String, Object>();
        
        try {
            List<QueueWrapper> queues = getCurrentUserQueues();
            dashboardData.put('queues', queues);
            
            Integer totalCases = 0;
            Integer totalQueueVisitors = 0;
            
            for (QueueWrapper q : queues) {
                totalCases += q.CaseCount;
                totalQueueVisitors += q.QueueRecordCount != null ? q.QueueRecordCount : 0;
            }
            
            dashboardData.put('totalOpenCases', totalCases);
            dashboardData.put('totalQueueVisitors', totalQueueVisitors);
            dashboardData.put('queueCount', queues.size());
            
            Date today = Date.today();
            
            Integer casesToday = [
                SELECT COUNT()
                FROM Case
                WHERE CreatedDate = TODAY
                WITH SECURITY_ENFORCED
            ];
            dashboardData.put('casesCreatedToday', casesToday);
            
            Integer servedToday = [
                SELECT COUNT()
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Status__c IN ('Closed', 'Completed')
                WITH SECURITY_ENFORCED
            ];
            dashboardData.put('visitorsServedToday', servedToday);
            
            List<Queue_Service_Desk__c> completedToday = [
                SELECT Queue_Waiting_Time__c
                FROM Queue_Service_Desk__c
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Waiting_Time__c != null
                WITH SECURITY_ENFORCED
            ];
            
            if (!completedToday.isEmpty()) {
                Decimal totalWait = 0;
                for (Queue_Service_Desk__c q : completedToday) {
                    totalWait += q.Queue_Waiting_Time__c;
                }
                Integer avgWait = Integer.valueOf(totalWait / completedToday.size());
                dashboardData.put('averageWaitTimeToday', avgWait);
            } else {
                dashboardData.put('averageWaitTimeToday', 0);
            }
            
        } catch (Exception e) {
            System.debug(LoggingLevel.ERROR, 'Error: ' + e.getMessage());
        }
        
        return dashboardData;
    }
    
    /**
     * @description Debug queue record
     */
    @AuraEnabled
    public static String debugQueueRecord(String recordId) {
        try {
            String result = '\n===== QUEUE_SERVICE_DESK__C DEBUG =====\n';
            
            List<Queue_Service_Desk__c> records = [
                SELECT Id, Status__c, Case__c, Case__r.CaseNumber,
                       User__c, User__r.Name,
                       Queue_Entry_Date__c, Queue_Entry_Time__c,
                       Queue_Closed_Date__c, Queue_Closed_Time__c,
                       Queue_Waiting_Time__c,
                       Is_Started__c, Queue_First_call__c, Queue_Second_Call__c,
                       Queue_Record_Service_Desk__c, Queue_Name__c,
                       CreatedDate, LastModifiedDate
                FROM Queue_Service_Desk__c
                WHERE Id = :recordId OR Case__c = :recordId
                ORDER BY CreatedDate DESC
            ];
            
            if (records.isEmpty()) {
                return 'No Queue_Service_Desk__c records found';
            }
            
            for (Queue_Service_Desk__c q : records) {
                result += '\nQueue Record: ' + q.Id + '\n';
                result += '  Case: ' + (q.Case__r != null ? q.Case__r.CaseNumber : q.Case__c) + '\n';
                result += '  Status: ' + q.Status__c + '\n';
                result += '  User__c: ' + (q.User__c != null ? q.User__c + ' (' + q.User__r.Name + ')' : 'NOT SET') + '\n';
                result += '  Queue Entry: ' + q.Queue_Entry_Date__c + ' ' + q.Queue_Entry_Time__c + '\n';
                result += '  Service Started: ' + q.Queue_Closed_Date__c + ' ' + q.Queue_Closed_Time__c + '\n';
                result += '  Waiting Time: ' + (q.Queue_Waiting_Time__c != null ? q.Queue_Waiting_Time__c + ' minutes' : 'NOT SET') + '\n';
                
                result += '\n  Field Check:\n';
                if (q.User__c == null) result += '    ❌ User__c is missing\n';
                else result += '    ✅ User__c is set\n';
                
                if (q.Status__c == 'In Progress' || q.Status__c == 'Closed' || q.Status__c == 'Completed') {
                    if (q.Queue_Closed_Date__c == null) result += '    ❌ Queue_Closed_Date__c is missing\n';
                    else result += '    ✅ Queue_Closed_Date__c is set (service started)\n';
                    
                    if (q.Queue_Closed_Time__c == null) result += '    ❌ Queue_Closed_Time__c is missing\n';
                    else result += '    ✅ Queue_Closed_Time__c is set (service started)\n';
                    
                    if (q.Queue_Waiting_Time__c == null) result += '    ❌ Queue_Waiting_Time__c is missing\n';
                    else result += '    ✅ Queue_Waiting_Time__c is set (' + q.Queue_Waiting_Time__c + ' minutes)\n';
                }
            }
            
            System.debug(result);
            return result;
            
        } catch (Exception e) {
            return 'Error: ' + e.getMessage();
        }
    }
    
    // ==========================================
    // PRIVATE HELPER METHODS
    // ==========================================
    
    private static List<Id> getCurrentUserQueueIds() {
        Id currentUserId = UserInfo.getUserId();
        
        List<GroupMember> memberships = [
            SELECT GroupId
            FROM GroupMember
            WHERE UserOrGroupId = :currentUserId
            AND Group.Type = 'Queue'
        ];
        
        List<Id> queueIds = new List<Id>();
        for (GroupMember gm : memberships) {
            queueIds.add(gm.GroupId);
        }
        
        return queueIds;
    }
    
    private static String buildSafeCaseQuery() {
        List<String> safeFields = new List<String>();
        
        Map<String, Schema.SObjectField> caseFields = Schema.SObjectType.Case.fields.getMap();
        
        for (String fieldName : CASE_CORE_FIELDS) {
            if (caseFields.containsKey(fieldName.toLowerCase())) {
                Schema.DescribeFieldResult fieldDescribe = caseFields.get(fieldName.toLowerCase()).getDescribe();
                if (fieldDescribe.isAccessible()) {
                    safeFields.add(fieldName);
                }
            }
        }
        
        return 'SELECT ' + String.join(safeFields, ', ') + ' FROM Case';
    }
    
    private static List<CaseWrapper> safeEnrichCaseData(List<Case> cases) {
        List<CaseWrapper> enrichedCases = new List<CaseWrapper>();
        
        Set<Id> ownerIds = new Set<Id>();
        Set<Id> accountIds = new Set<Id>();
        Set<Id> contactIds = new Set<Id>();
        
        for (Case c : cases) {
            if (c.OwnerId != null) ownerIds.add(c.OwnerId);
            if (c.AccountId != null) accountIds.add(c.AccountId);
            if (c.ContactId != null) contactIds.add(c.ContactId);
        }
        
        Map<Id, String> ownerNames = getOwnerNames(ownerIds);
        Map<Id, String> accountNames = getAccountNames(accountIds);
        Map<Id, String> contactNames = getContactNames(contactIds);
        
        for (Case c : cases) {
            CaseWrapper cw = new CaseWrapper();
            cw.Id = c.Id;
            cw.CaseNumber = c.CaseNumber;
            cw.Subject = c.Subject;
            cw.Description = c.Description;
            cw.Status = c.Status;
            cw.Priority = c.Priority;
            cw.CreatedDate = c.CreatedDate;
            cw.LastModifiedDate = c.LastModifiedDate;
            cw.OwnerId = c.OwnerId;
            cw.OwnerName = ownerNames.get(c.OwnerId);
            cw.AccountId = c.AccountId;
            cw.AccountName = accountNames.get(c.AccountId);
            cw.ContactId = c.ContactId;
            cw.ContactName = contactNames.get(c.ContactId);
            cw.Type = c.Type;
            cw.Reason = c.Reason;
            cw.Origin = c.Origin;
            cw.FormattedAge = calculateFormattedAge(c.CreatedDate);
            cw.PriorityClass = getPriorityClass(c.Priority);
            
            enrichedCases.add(cw);
        }
        
        return enrichedCases;
    }
    
    private static Set<Id> getAccessibleCaseIds() {
        Set<Id> caseIds = new Set<Id>();
        
        for (Case c : [SELECT Id FROM Case WHERE OwnerId = :UserInfo.getUserId() LIMIT 500]) {
            caseIds.add(c.Id);
        }
        
        List<Id> queueIds = getCurrentUserQueueIds();
        if (!queueIds.isEmpty()) {
            for (Case c : [SELECT Id FROM Case WHERE OwnerId IN :queueIds LIMIT 500]) {
                caseIds.add(c.Id);
            }
        }
        
        return caseIds;
    }
    
    private static List<MessageWrapper> safeEnrichMessageData(List<CaseComment> comments) {
        List<MessageWrapper> enrichedMessages = new List<MessageWrapper>();
        
        Map<Id, String> creatorNames = getCreatorNames(comments);
        Map<Id, String> caseNumbers = getCaseNumbers(comments);
        
        for (CaseComment cc : comments) {
            MessageWrapper mw = new MessageWrapper();
            mw.Id = cc.Id;
            mw.ParentId = cc.ParentId;
            mw.Subject = 'Case Comment - ' + caseNumbers.get(cc.ParentId);
            mw.Body = cc.CommentBody;
            mw.Preview = createPreview(cc.CommentBody, 100);
            mw.CreatedDate = cc.CreatedDate;
            mw.CreatedById = cc.CreatedById;
            mw.CreatedByName = creatorNames.get(cc.CreatedById);
            mw.IsPublished = cc.IsPublished;
            mw.IsRead = false;
            mw.FormattedTime = formatRelativeTime(cc.CreatedDate);
            
            enrichedMessages.add(mw);
        }
        
        return enrichedMessages;
    }
    
    private static Map<Id, String> getOwnerNames(Set<Id> ownerIds) {
        Map<Id, String> ownerNames = new Map<Id, String>();
        if (ownerIds.isEmpty()) return ownerNames;
        
        for (User u : [SELECT Id, Name FROM User WHERE Id IN :ownerIds]) {
            ownerNames.put(u.Id, u.Name);
        }
        
        for (Group g : [SELECT Id, Name FROM Group WHERE Id IN :ownerIds]) {
            ownerNames.put(g.Id, g.Name);
        }
        
        return ownerNames;
    }
    
    private static Map<Id, String> getAccountNames(Set<Id> accountIds) {
        Map<Id, String> accountNames = new Map<Id, String>();
        if (accountIds.isEmpty()) return accountNames;
        
        for (Account a : [SELECT Id, Name FROM Account WHERE Id IN :accountIds]) {
            accountNames.put(a.Id, a.Name);
        }
        
        return accountNames;
    }
    
    private static Map<Id, String> getContactNames(Set<Id> contactIds) {
        Map<Id, String> contactNames = new Map<Id, String>();
        if (contactIds.isEmpty()) return contactNames;
        
        for (Contact c : [SELECT Id, Name FROM Contact WHERE Id IN :contactIds]) {
            contactNames.put(c.Id, c.Name);
        }
        
        return contactNames;
    }
    
    private static String getPriorityClass(String priority) {
        if (priority == 'High') return 'priority-high';
        if (priority == 'Medium') return 'priority-medium';
        if (priority == 'Low') return 'priority-low';
        return 'priority-normal';
    }
    
    private static Map<Id, String> getCreatorNames(List<CaseComment> comments) {
        Map<Id, String> creatorNames = new Map<Id, String>();
        Set<Id> creatorIds = new Set<Id>();
        
        for (CaseComment cc : comments) {
            if (cc.CreatedById != null) {
                creatorIds.add(cc.CreatedById);
            }
        }
        
        if (creatorIds.isEmpty()) return creatorNames;
        
        try {
            for (User u : [SELECT Id, Name FROM User WHERE Id IN :creatorIds]) {
                creatorNames.put(u.Id, u.Name);
            }
        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
        }
        
        return creatorNames;
    }
    
    private static Map<Id, String> getCaseNumbers(List<CaseComment> comments) {
        Map<Id, String> caseNumbers = new Map<Id, String>();
        Set<Id> caseIds = new Set<Id>();
        
        for (CaseComment comment : comments) {
            if (comment.ParentId != null) {
                caseIds.add(comment.ParentId);
            }
        }
        
        if (caseIds.isEmpty()) return caseNumbers;
        
        try {
            for (Case c : [SELECT Id, CaseNumber FROM Case WHERE Id IN :caseIds]) {
                caseNumbers.put(c.Id, c.CaseNumber);
            }
        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
        }
        
        return caseNumbers;
    }
    
    private static String calculateFormattedAge(DateTime createdDate) {
        if (createdDate == null) return 'Unknown';
        
        Long diffMillis = System.now().getTime() - createdDate.getTime();
        Long diffDays = diffMillis / (1000 * 60 * 60 * 24);
        Long diffHours = (diffMillis - (diffDays * 1000 * 60 * 60 * 24)) / (1000 * 60 * 60);
        
        if (diffDays > 0) {
            return diffDays + ' day' + (diffDays == 1 ? '' : 's') + ' ago';
        } else if (diffHours > 0) {
            return diffHours + ' hour' + (diffHours == 1 ? '' : 's') + ' ago';
        } else {
            return 'Less than 1 hour ago';
        }
    }
    
    private static String createPreview(String content, Integer maxLength) {
        if (String.isBlank(content)) return '';
        
        String preview = content.trim();
        if (preview.length() > maxLength) {
            preview = preview.substring(0, maxLength) + '...';
        }
        
        return preview;
    }
    
    private static String formatRelativeTime(DateTime inputDateTime) {
        if (inputDateTime == null) return '';
        
        Long diffMinutes = (System.now().getTime() - inputDateTime.getTime()) / (1000 * 60);
        
        if (diffMinutes < 1) {
            return 'Just now';
        } else if (diffMinutes < 60) {
            return diffMinutes + 'm ago';
        } else if (diffMinutes < 1440) {
            return (diffMinutes / 60) + 'h ago';
        } else {
            return (diffMinutes / 1440) + 'd ago';
        }
    }
    
    private static void validateStatusTransition(String currentStatus, String newStatus) {
        Map<String, Set<String>> validTransitions = new Map<String, Set<String>>{
            'New' => new Set<String>{'In Progress', 'Escalated', 'Closed'},
            'Open' => new Set<String>{'In Progress', 'Escalated', 'Closed'},
            'In Progress' => new Set<String>{'Escalated', 'Pending', 'Closed'},
            'Escalated' => new Set<String>{'In Progress', 'Closed'},
            'Pending' => new Set<String>{'In Progress', 'Closed'},
            'Closed' => new Set<String>{'In Progress'}
        };
        
        if (!validTransitions.containsKey(currentStatus) || 
            !validTransitions.get(currentStatus).contains(newStatus)) {
            throw new IllegalArgumentException(
                'Invalid status transition from ' + currentStatus + ' to ' + newStatus
            );
        }
    }
    
    private static void publishCaseUpdateEvent(Id caseId, String eventType, String details) {
        try {
            System.debug(LoggingLevel.INFO, 'Case update event: ' + eventType + ' for case: ' + caseId + ' - ' + details);
        } catch (Exception e) {
            System.debug(LoggingLevel.WARN, 'Error logging case update event: ' + e.getMessage());
        }
    }
    
    // ==========================================
    // WRAPPER CLASSES
    // ==========================================
    
    public class CaseWrapper {
        @AuraEnabled public Id Id;
        @AuraEnabled public String CaseNumber;
        @AuraEnabled public String Subject;
        @AuraEnabled public String Description;
        @AuraEnabled public String Status;
        @AuraEnabled public String Priority;
        @AuraEnabled public DateTime CreatedDate;
        @AuraEnabled public DateTime LastModifiedDate;
        @AuraEnabled public Id OwnerId;
        @AuraEnabled public String OwnerName;
        @AuraEnabled public Id AccountId;
        @AuraEnabled public String AccountName;
        @AuraEnabled public Id ContactId;
        @AuraEnabled public String ContactName;
        @AuraEnabled public String Type;
        @AuraEnabled public String Reason;
        @AuraEnabled public String Origin;
        @AuraEnabled public String FormattedAge;
        @AuraEnabled public String PriorityClass;
    }
    
    public class MessageWrapper {
        @AuraEnabled public Id Id;
        @AuraEnabled public Id ParentId;
        @AuraEnabled public String Subject;
        @AuraEnabled public String Body;
        @AuraEnabled public String Preview;
        @AuraEnabled public DateTime CreatedDate;
        @AuraEnabled public Id CreatedById;
        @AuraEnabled public String CreatedByName;
        @AuraEnabled public Boolean IsPublished;
        @AuraEnabled public Boolean IsRead;
        @AuraEnabled public String FormattedTime;
    }
    
    public class QueueWrapper {
        @AuraEnabled public Id Id;
        @AuraEnabled public String Name;
        @AuraEnabled public String DeveloperName;
        @AuraEnabled public String Type;
        @AuraEnabled public Integer CaseCount;
        @AuraEnabled public Integer QueueRecordCount;
        @AuraEnabled public Integer TotalCount;
        
        public QueueWrapper() {
            this.CaseCount = 0;
            this.QueueRecordCount = 0;
            this.TotalCount = 0;
        }
    }
    
    // ==========================================
    // EXCEPTION CLASSES
    // ==========================================
    
    public class SecurityException extends Exception {}
    public class NotFoundException extends Exception {}
}