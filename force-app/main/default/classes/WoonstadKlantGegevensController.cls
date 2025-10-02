/**
 * @description     Apex Controller for Woonstad Klant Gegevens Component
 *                  Handles account search with birthdate, postcode, and house number matching,
 *                  case creation with "Question" record type, and queue record creation
 *                  Following AWAF.dev best practices for Salesforce development
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Account search with 3-field matching
 *                                              - Case creation with queue assignment
 *                                              - Queue_Service_Desk__c record creation
 * 2025-01-27       Dennis van Musschenbroek    Added Record Type "Question" selection for Case creation
 *                                              - Added getQuestionRecordTypeId() method
 *                                              - Updated createCase() to set RecordTypeId
 * 2025-01-27       Dennis van Musschenbroek    Updated to use house number instead of phone number
 *                                              - Modified searchAccount() to match on Housenumber__c field
 *                                              - Updated method signature to accept houseNumber
 *                                              - Enhanced account matching logic for house number
 */
public with sharing class WoonstadKlantGegevensController {
    
    // Queue name for Balie Rochussestraat
    private static final String QUEUE_NAME = 'Balie_Rochussestraat';
    private static final String QUEUE_DISPLAY_NAME = 'Balie Rochussenstraat';
    
    // Record Type constants
    private static final String QUESTION_RECORD_TYPE_LABEL = 'Question';
    
    /**
     * @description Inner class to hold the result of the registration process
     */
    public class RegistrationResult {
        @AuraEnabled public Boolean success { get; set; }
        @AuraEnabled public String accountId { get; set; }
        @AuraEnabled public String caseId { get; set; }
        @AuraEnabled public String caseNumber { get; set; }
        @AuraEnabled public String queueRecordId { get; set; }
        @AuraEnabled public String errorMessage { get; set; }
        
        public RegistrationResult() {
            this.success = false;
        }
    }
    
    /**
     * @description Process visitor registration - search account by birthdate, postcode and house number, create case, create queue record
     * @param voornaam First name entered by visitor
     * @param geboortedatum Birth date in format dd-mm-yyyy
     * @param postcode Postal code
     * @param houseNumber House number for account matching
     * @param serviceType Optional service type (e.g., 'repairs', 'payments', etc.)
     * @return RegistrationResult with created records or error message
     */
    @AuraEnabled
    public static RegistrationResult processVisitorRegistration(
        String voornaam, 
        String geboortedatum, 
        String postcode, 
        String houseNumber,
        String serviceType
    ) {
        RegistrationResult result = new RegistrationResult();
        
        // Savepoint for rollback in case of error
        Savepoint sp = Database.setSavepoint();
        
        try {
            // Validate all required fields
            if (String.isBlank(voornaam) || String.isBlank(geboortedatum) || 
                String.isBlank(postcode) || String.isBlank(houseNumber)) {
                result.errorMessage = 'All fields are required';
                return result;
            }
            
            // Step 1: Search for matching account using birthdate, postcode, and house number
            Account matchedAccount = searchAccount(geboortedatum, postcode, houseNumber);
            
            if (matchedAccount == null) {
                result.errorMessage = 'No matching account found. Please verify your details: birthdate, postal code, and house number.';
                return result;
            }
            
            result.accountId = matchedAccount.Id;
            System.debug('Found Account: ' + matchedAccount.Id + ' - ' + matchedAccount.Name);
            
            // Step 2: Create Case
            Case newCase = createCase(matchedAccount.Id, serviceType);
            result.caseId = newCase.Id;
            result.caseNumber = newCase.CaseNumber;
            System.debug('Created Case: ' + newCase.Id + ' - ' + newCase.CaseNumber);
            
            // Step 3: Create Queue Service Desk record
            Queue_Service_Desk__c queueRecord = createQueueRecord(
                matchedAccount.Id, 
                newCase.Id, 
                voornaam
            );
            result.queueRecordId = queueRecord.Id;
            System.debug('Created Queue Record: ' + queueRecord.Id);
            
            result.success = true;
            
        } catch (Exception e) {
            // Rollback all changes if any error occurs
            Database.rollback(sp);
            
            result.success = false;
            result.errorMessage = 'An error occurred: ' + e.getMessage();
            
            System.debug('Error in processVisitorRegistration: ' + e.getMessage());
            System.debug('Stack Trace: ' + e.getStackTraceString());
        }
        
        return result;
    }
    
    /**
     * @description Search for account matching all three criteria: birthdate, postal code, and house number
     * @param birthDateStr Birth date in dd-mm-yyyy format
     * @param postalCode Postal code
     * @param houseNumber House number to match against Housenumber__c field
     * @return Matched Account or null
     */
    private static Account searchAccount(String birthDateStr, String postalCode, String houseNumber) {
        // Parse birth date
        Date birthDate = parseDate(birthDateStr);
        if (birthDate == null) {
            throw new AuraHandledException('Invalid date format. Please use dd-mm-yyyy');
        }
        
        // Clean inputs
        String cleanPostalCode = postalCode.replaceAll(' ', '').toUpperCase();
        String cleanHouseNumber = houseNumber.trim();
        
        System.debug('Searching account with:');
        System.debug('Birth Date: ' + birthDate);
        System.debug('Postal Code: ' + cleanPostalCode);
        System.debug('House Number: ' + cleanHouseNumber);
        
        // Query for matching account - all 3 fields must match
        // Note: Assuming Housenumber__c is a custom field on Account
        List<Account> accounts = [
            SELECT Id, Name, PersonBirthdate, BillingPostalCode, ShippingPostalCode, 
                   Housenumber__c
            FROM Account
            WHERE IsPersonAccount = true
            AND PersonBirthdate = :birthDate
            AND (BillingPostalCode = :cleanPostalCode OR ShippingPostalCode = :cleanPostalCode)
            AND Housenumber__c = :cleanHouseNumber
            WITH SECURITY_ENFORCED
            LIMIT 1
        ];
        
        if (!accounts.isEmpty()) {
            Account foundAccount = accounts[0];
            System.debug('Found matching account: ' + foundAccount.Name + ' (ID: ' + foundAccount.Id + ')');
            System.debug('Account details - Birthdate: ' + foundAccount.PersonBirthdate + 
                        ', Postal Code: ' + foundAccount.BillingPostalCode + 
                        ', House Number: ' + foundAccount.Housenumber__c);
            return foundAccount;
        } else {
            System.debug('No account found matching all criteria');
            return null;
        }
    }
    
    /**
     * @description Get the Record Type ID for "Question" record type on Case object
     * @return Id of the Question record type, or null if not found
     * @throws AuraHandledException if Question record type is not found
     */
    private static Id getQuestionRecordTypeId() {
        try {
            // Query for the Question record type on Case object
            List<RecordType> recordTypes = [
                SELECT Id, Name, DeveloperName, SobjectType
                FROM RecordType
                WHERE SobjectType = 'Case'
                AND Name = :QUESTION_RECORD_TYPE_LABEL
                AND IsActive = true
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            if (recordTypes.isEmpty()) {
                throw new AuraHandledException(
                    'Record Type "' + QUESTION_RECORD_TYPE_LABEL + '" not found for Case object. ' +
                    'Please ensure the record type exists and is active.'
                );
            }
            
            Id recordTypeId = recordTypes[0].Id;
            System.debug('Found Question Record Type: ' + recordTypes[0].Name + ' (ID: ' + recordTypeId + ')');
            
            return recordTypeId;
            
        } catch (QueryException e) {
            System.debug('Error querying Record Types: ' + e.getMessage());
            throw new AuraHandledException(
                'Unable to access Record Type information. Please check user permissions.'
            );
        }
    }
    
    /**
     * @description Create a new Case for the visitor with "Question" record type
     * @param accountId The account ID
     * @param serviceType Optional service type
     * @return Created Case with populated fields
     */
    private static Case createCase(Id accountId, String serviceType) {
        // Determine subject and description based on service type
        String subject = 'Reparatie verzoek of Onderhoud';
        String description = 'Reparatie verzoek of Onderhoud';
        
        if (String.isNotBlank(serviceType)) {
            switch on serviceType {
                when 'repairs' {
                    subject = 'Reparatie verzoek';
                    description = 'Bezoeker komt voor een reparatie verzoek';
                }
                when 'payments' {
                    subject = 'Betalen & Geldzaken';
                    description = 'Bezoeker komt voor betalen en geldzaken';
                }
                when 'complaints' {
                    subject = 'Klacht of overlast';
                    description = 'Bezoeker komt voor een klacht of overlast melding';
                }
                when 'information' {
                    subject = 'Informatie & Regelen';
                    description = 'Bezoeker komt voor informatie en regelen';
                }
            }
        }
        
        // Get Record Type ID for "Question"
        Id questionRecordTypeId = getQuestionRecordTypeId();
        
        // Step 1: Create the case without owner assignment but with Question record type
        Case newCase = new Case(
            AccountId = accountId,
            RecordTypeId = questionRecordTypeId,  // Set Record Type to "Question"
            Subject = subject,
            Description = description,
            Status = 'New',
            Origin = 'Walk-In',
            Priority = 'Medium'
            // Don't set OwnerId here - will update after creation
        );
        
        insert newCase;
        System.debug('Case created with Id: ' + newCase.Id + ' and Question Record Type');
        
        // Step 2: Find the queue and update the case
        try {
            // Query for the queue by name
            List<Group> queues = [
                SELECT Id, Name, DeveloperName
                FROM Group 
                WHERE Type = 'Queue'
                AND DeveloperName = :QUEUE_NAME
                LIMIT 1
            ];
            
            if (!queues.isEmpty()) {
                Id queueId = queues[0].Id;
                System.debug('Found queue: ' + queues[0].Name + ' with Id: ' + queueId);
                
                // Verify queue is set up for Case object
                List<QueueSobject> queueSobjects = [
                    SELECT Id 
                    FROM QueueSobject 
                    WHERE QueueId = :queueId 
                    AND SobjectType = 'Case'
                    LIMIT 1
                ];
                
                if (!queueSobjects.isEmpty()) {
                    // Update the case with the queue as owner
                    newCase.OwnerId = queueId;
                    update newCase;
                    System.debug('Case updated - assigned to queue: ' + queues[0].Name);
                } else {
                    System.debug('ERROR: Queue ' + QUEUE_NAME + ' is not configured for Case object');
                    System.debug('Please go to Setup > Queues > ' + QUEUE_NAME + ' and add Case to Supported Objects');
                    // Don't throw error - let case continue with default owner
                }
            } else {
                System.debug('ERROR: Queue with DeveloperName ' + QUEUE_NAME + ' not found');
                System.debug('Please create a queue with DeveloperName: Balie_Rochussestraat');
                // Don't throw error - let case continue with default owner
            }
        } catch (Exception e) {
            System.debug('Warning: Could not assign case to queue: ' + e.getMessage());
            // Don't throw error - case is already created, continue with default owner
        }
        
        // Step 3: Query to get the case number and final owner
        newCase = [
            SELECT Id, CaseNumber, OwnerId, Owner.Name, RecordType.Name 
            FROM Case 
            WHERE Id = :newCase.Id 
            LIMIT 1
        ];
        
        System.debug('Final Case: ' + newCase.CaseNumber + ', Owner: ' + newCase.Owner.Name + ', Record Type: ' + newCase.RecordType.Name);
        
        return newCase;
    }
    
    /**
     * @description Create Queue Service Desk record
     * @param accountId The account ID
     * @param caseId The case ID
     * @param visitorName The visitor's first name
     * @return Created Queue_Service_Desk__c record
     */
    private static Queue_Service_Desk__c createQueueRecord(Id accountId, Id caseId, String visitorName) {
        DateTime now = DateTime.now();
        
        // Create Time value from current DateTime
        Time currentTime = Time.newInstance(
            now.hour(), 
            now.minute(), 
            now.second(), 
            0
        );
        
        Queue_Service_Desk__c queueRecord = new Queue_Service_Desk__c(
            Account__c = accountId,
            Case__c = caseId,
            // OwnerId will use running user or default
            Queue_Entry_Date__c = now.date(),
            Queue_Entry_Time__c = currentTime,
            Queue_Name__c = QUEUE_DISPLAY_NAME,  // Use display name for this field
            Queue_Name_on_Screen__c = visitorName
        );
        
        insert queueRecord;
        
        return queueRecord;
    }
    
    /**
     * @description Parse date string from dd-mm-yyyy format
     * @param dateString The date string to parse
     * @return Date object or null if invalid
     */
    private static Date parseDate(String dateString) {
        try {
            List<String> parts = dateString.split('-');
            if (parts.size() != 3) {
                return null;
            }
            
            Integer day = Integer.valueOf(parts[0]);
            Integer month = Integer.valueOf(parts[1]);
            Integer year = Integer.valueOf(parts[2]);
            
            return Date.newInstance(year, month, day);
        } catch (Exception e) {
            return null;
        }
    }
    
    /**
     * @description Get queue status for display
     * @return Number of people waiting in queue
     */
    @AuraEnabled(cacheable=true)
    public static Integer getQueueStatus() {
        try {
            // Count active queue records for today
            // Note: Assuming there's no Status__c field, counting all records for today
            Date today = Date.today();
            
            Integer count = [
                SELECT COUNT() 
                FROM Queue_Service_Desk__c 
                WHERE Queue_Entry_Date__c = :today
                AND Queue_Name__c = :QUEUE_DISPLAY_NAME
                WITH SECURITY_ENFORCED
            ];
            
            return count;
        } catch (Exception e) {
            System.debug('Error getting queue status: ' + e.getMessage());
            return 0;
        }
    }
}