/**
 * @description     Apex Controller for Woonstad Search Results Component
 *                  Searches for accounts based on birthdate and postal code
 *                  Retrieves open cases and recently closed cases (14 days)
 *                  Following AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-27
 * @modified        2025-01-27
 * 
 * @changelog       
 * 2025-01-27       Dennis van Musschenbroek    Initial creation
 *                                              - Account search functionality
 *                                              - Case retrieval with status filtering
 *                                              - 14-day closed case logic
 *                                              - Security enforced with WITH SECURITY_ENFORCED
 */
public with sharing class WoonstadSearchResultsController {
    
    /**
     * @description Inner class to hold case information
     */
    public class CaseWrapper {
        @AuraEnabled public String caseId { get; set; }
        @AuraEnabled public String caseNumber { get; set; }
        @AuraEnabled public String subject { get; set; }
        @AuraEnabled public Date dateOpened { get; set; }
        @AuraEnabled public String status { get; set; }
        @AuraEnabled public DateTime lastModifiedDate { get; set; }
        @AuraEnabled public String formattedDate { get; set; }
        @AuraEnabled public Boolean isRecentlyClosed { get; set; }
    }
    
    /**
     * @description Inner class to hold search results
     */
    public class SearchResultWrapper {
        @AuraEnabled public Boolean hasResults { get; set; }
        @AuraEnabled public String accountId { get; set; }
        @AuraEnabled public String accountName { get; set; }
        @AuraEnabled public List<CaseWrapper> cases { get; set; }
        @AuraEnabled public Integer totalCases { get; set; }
        @AuraEnabled public String errorMessage { get; set; }
    }
    
    /**
     * @description Search for account and retrieve related cases
     * @param birthDate The birth date in format dd-mm-yyyy
     * @param postalCode The postal code
     * @param phoneNumber Phone number (required)
     * @return SearchResultWrapper containing account and cases
     */
    @AuraEnabled(cacheable=true)
    public static SearchResultWrapper searchAccountAndCases(String birthDate, String postalCode, String phoneNumber) {
        SearchResultWrapper result = new SearchResultWrapper();
        result.hasResults = false;
        result.cases = new List<CaseWrapper>();
        
        try {
            // Validate ALL input parameters are provided
            if (String.isBlank(birthDate) || String.isBlank(postalCode) || String.isBlank(phoneNumber)) {
                result.errorMessage = 'All fields (birth date, postal code, and phone number) are required';
                return result;
            }
            
            // Convert birthdate from dd-mm-yyyy to Date object
            Date searchDate = parseDate(birthDate);
            if (searchDate == null) {
                result.errorMessage = 'Invalid date format. Please use dd-mm-yyyy';
                return result;
            }
            
            // Clean postal code (remove spaces, convert to uppercase)
            String cleanPostalCode = postalCode.replaceAll(' ', '').toUpperCase();
            
            // Clean phone number (remove all non-numeric characters)
            String cleanPhone = phoneNumber.replaceAll('[^0-9]', '');
            
            // Search for matching account - ALL 3 fields must match
            List<Account> accounts = searchAccounts(searchDate, cleanPostalCode, cleanPhone);
            
            if (accounts.isEmpty()) {
                result.errorMessage = 'No matching account found with the provided details';
                return result;
            }
            
            // Get the first matching account
            Account matchedAccount = accounts[0];
            result.accountId = matchedAccount.Id;
            result.accountName = matchedAccount.Name;
            result.hasResults = true;
            
            // Retrieve cases for the account
            result.cases = retrieveCases(matchedAccount.Id);
            result.totalCases = result.cases.size();
            
        } catch (Exception e) {
            result.errorMessage = 'An error occurred: ' + e.getMessage();
            System.debug('Error in searchAccountAndCases: ' + e.getMessage() + ' - ' + e.getStackTraceString());
        }
        
        return result;
    }
    
    /**
     * @description Search for accounts based on ALL three criteria
     * @param birthDate The birth date (maps to PersonBirthdate)
     * @param postalCode The postal code (maps to BillingPostalCode or ShippingPostalCode)
     * @param phoneNumber Phone number (maps to Phone or PersonMobilePhone) - REQUIRED
     * @return List of matching accounts
     */
    private static List<Account> searchAccounts(Date birthDate, String postalCode, String phoneNumber) {
        // Field Mapping:
        // birthDate -> PersonBirthdate (Date field on Person Account)
        // postalCode -> BillingPostalCode OR ShippingPostalCode 
        // phoneNumber -> Phone OR PersonMobilePhone
        
        String query = 'SELECT Id, Name, PersonBirthdate, BillingPostalCode, ShippingPostalCode, Phone, PersonMobilePhone ' +
                      'FROM Account ' +
                      'WHERE IsPersonAccount = true ' +
                      'AND PersonBirthdate = :birthDate ' +
                      'AND (BillingPostalCode = :postalCode OR ShippingPostalCode = :postalCode) ';
        
        // Phone number is REQUIRED - must match either Phone or PersonMobilePhone
        // We check if the phone number contains our search string (to handle formatting differences)
        query += 'AND (Phone LIKE \'%' + String.escapeSingleQuotes(phoneNumber) + '%\' ' +
                'OR PersonMobilePhone LIKE \'%' + String.escapeSingleQuotes(phoneNumber) + '%\') ';
        
        query += 'WITH SECURITY_ENFORCED ' +
                'ORDER BY LastModifiedDate DESC ' +
                'LIMIT 1';
        
        System.debug('Search Query: ' + query);
        System.debug('Search Parameters - BirthDate: ' + birthDate + ', PostalCode: ' + postalCode + ', Phone: ' + phoneNumber);
        
        List<Account> results = Database.query(query);
        System.debug('Found ' + results.size() + ' matching accounts');
        
        return results;
    }
    
    /**
     * @description Retrieve cases for an account
     *              Shows: All non-closed cases + Closed cases modified within last 14 days
     * @param accountId The account ID
     * @return List of case wrappers
     */
    private static List<CaseWrapper> retrieveCases(String accountId) {
        List<CaseWrapper> caseWrappers = new List<CaseWrapper>();
        
        // Calculate date 14 days ago
        DateTime fourteenDaysAgo = DateTime.now().addDays(-14);
        
        System.debug('Current DateTime: ' + DateTime.now());
        System.debug('14 Days Ago DateTime: ' + fourteenDaysAgo);
        System.debug('Looking for cases for AccountId: ' + accountId);
        
        // Query for cases: All open cases OR closed cases modified in last 14 days
        String query = 'SELECT Id, CaseNumber, Subject, CreatedDate, Status, LastModifiedDate ' +
                      'FROM Case ' +
                      'WHERE AccountId = :accountId ' +
                      'AND (Status != \'Closed\' ' +
                      'OR (Status = \'Closed\' AND LastModifiedDate >= :fourteenDaysAgo)) ' +
                      'WITH SECURITY_ENFORCED ' +
                      'ORDER BY Status ASC, CreatedDate DESC';
        
        System.debug('Case Query: ' + query);
        
        List<Case> cases = Database.query(query);
        System.debug('Found ' + cases.size() + ' cases total');
        
        // Convert to wrapper objects
        for (Case c : cases) {
            CaseWrapper wrapper = new CaseWrapper();
            wrapper.caseId = c.Id;
            wrapper.caseNumber = c.CaseNumber;
            wrapper.subject = c.Subject != null ? c.Subject : 'No Subject';
            wrapper.dateOpened = c.CreatedDate.date();
            wrapper.status = c.Status;
            wrapper.lastModifiedDate = c.LastModifiedDate;
            wrapper.formattedDate = formatDate(c.CreatedDate.date());
            wrapper.isRecentlyClosed = (c.Status == 'Closed');
            
            System.debug('Case ' + c.CaseNumber + ': Status=' + c.Status + 
                        ', LastModified=' + c.LastModifiedDate + 
                        ', IsRecentlyClosed=' + wrapper.isRecentlyClosed);
            
            caseWrappers.add(wrapper);
        }
        
        System.debug('Returning ' + caseWrappers.size() + ' case wrappers');
        return caseWrappers;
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
     * @description Format date to dd-mm-yyyy string
     * @param d The date to format
     * @return Formatted date string
     */
    private static String formatDate(Date d) {
        if (d == null) {
            return '';
        }
        
        String day = String.valueOf(d.day()).leftPad(2, '0');
        String month = String.valueOf(d.month()).leftPad(2, '0');
        String year = String.valueOf(d.year());
        
        return day + '-' + month + '-' + year;
    }
    
    /**
     * @description Get a specific case details
     * @param caseId The case ID
     * @return Case record
     */
    @AuraEnabled(cacheable=true)
    public static Case getCaseDetails(String caseId) {
        try {
            return [
                SELECT Id, CaseNumber, Subject, Description, Status, Priority, 
                       CreatedDate, LastModifiedDate, AccountId, Account.Name
                FROM Case
                WHERE Id = :caseId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
        } catch (Exception e) {
            throw new AuraHandledException('Error retrieving case details: ' + e.getMessage());
        }
    }
    
    /**
     * @description Debug method to see ALL cases for an account (for troubleshooting)
     * @param accountId The account ID to check
     * @return Debug string with case information
     */
    @AuraEnabled
    public static String debugAccountCases(String accountId) {
        String result = 'Debug Cases for Account: ' + accountId + '\n';
        
        try {
            // Get ALL cases for this account
            List<Case> allCases = [
                SELECT Id, CaseNumber, Subject, Status, CreatedDate, LastModifiedDate
                FROM Case
                WHERE AccountId = :accountId
                ORDER BY CreatedDate DESC
            ];
            
            result += 'Total Cases Found: ' + allCases.size() + '\n\n';
            
            DateTime fourteenDaysAgo = DateTime.now().addDays(-14);
            result += 'Current DateTime: ' + DateTime.now() + '\n';
            result += '14 Days Ago: ' + fourteenDaysAgo + '\n\n';
            
            for (Case c : allCases) {
                Boolean wouldShow = (c.Status != 'Closed' || c.LastModifiedDate >= fourteenDaysAgo);
                result += 'Case: ' + c.CaseNumber + '\n';
                result += '  Status: ' + c.Status + '\n';
                result += '  Created: ' + c.CreatedDate + '\n';
                result += '  Last Modified: ' + c.LastModifiedDate + '\n';
                result += '  Would Show in Search: ' + wouldShow + '\n\n';
            }
            
        } catch (Exception e) {
            result += 'Error: ' + e.getMessage();
        }
        
        System.debug(result);
        return result;
    }
}