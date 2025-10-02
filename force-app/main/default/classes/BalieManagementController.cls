/**
 * @description     Apex Controller for Woonstad Balie Management
 *                  Handles balie desk assignment and midnight reset logic
 *                  Following AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-28
 * @modified        2025-01-28
 * 
 * @changelog       
 * 2025-01-28       Dennis van Musschenbroek    Initial creation
 *                                              - User balie field updates
 *                                              - Midnight reset check
 *                                              - Scheduled reset capability
 */
public with sharing class BalieManagementController {
    
    /**
     * @description Check if user's balie needs reset and perform reset if needed
     * @param userId The user ID to check
     * @return Boolean indicating if reset was performed
     */
    @AuraEnabled
    public static Boolean checkAndResetBalie(String userId) {
        try {
            // Query user's current balie and last modified date
            User currentUser = [
                SELECT Id, Set_Balie_number__c, LastModifiedDate
                FROM User
                WHERE Id = :userId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // Check if balie is set
            if (String.isBlank(currentUser.Set_Balie_number__c)) {
                return false; // No balie to reset
            }
            
            // Check if last modification was yesterday or earlier
            Date today = Date.today();
            Date lastModified = currentUser.LastModifiedDate.date();
            
            if (lastModified < today) {
                // Reset needed - clear the balie
                currentUser.Set_Balie_number__c = null;
                
                // Update without triggering other automation
                Database.SaveResult result = Database.update(currentUser, false);
                
                if (result.isSuccess()) {
                    System.debug('Balie reset for user: ' + userId);
                    return true;
                } else {
                    System.debug('Failed to reset balie: ' + result.getErrors());
                    return false;
                }
            }
            
            return false; // No reset needed
            
        } catch (Exception e) {
            System.debug('Error checking balie reset: ' + e.getMessage());
            throw new AuraHandledException('Error checking balie reset: ' + e.getMessage());
        }
    }
    
    /**
     * @description Update user's balie number
     * @param userId The user ID to update
     * @param balieNumber The new balie number (1-5) or null to clear
     * @return Success message
     */
    @AuraEnabled
    public static String updateUserBalie(String userId, String balieNumber) {
        try {
            // Validate user ID
            if (String.isBlank(userId)) {
                throw new AuraHandledException('User ID is required');
            }
            
            // Validate balie number (should be 1-5 or null)
            if (String.isNotBlank(balieNumber)) {
                Integer balieInt = Integer.valueOf(balieNumber);
                if (balieInt < 1 || balieInt > 5) {
                    throw new AuraHandledException('Balie number must be between 1 and 5');
                }
            }
            
            // Query and update user
            User userToUpdate = [
                SELECT Id, Set_Balie_number__c
                FROM User
                WHERE Id = :userId
                WITH SECURITY_ENFORCED
                LIMIT 1
            ];
            
            // Check if balie is already taken by another user (optional)
            if (String.isNotBlank(balieNumber)) {
                List<User> usersWithSameBalie = [
                    SELECT Id, Name
                    FROM User
                    WHERE Set_Balie_number__c = :balieNumber
                    AND Id != :userId
                    AND IsActive = true
                    WITH SECURITY_ENFORCED
                ];
                
                if (!usersWithSameBalie.isEmpty()) {
                    // Warning: Balie already taken
                    String occupantName = usersWithSameBalie[0].Name;
                    throw new AuraHandledException(
                        'Balie ' + balieNumber + ' is momenteel in gebruik door ' + occupantName
                    );
                }
            }
            
            // Update the field
            userToUpdate.Set_Balie_number__c = balieNumber;
            
            // Perform update
            Database.SaveResult result = Database.update(userToUpdate, false);
            
            if (result.isSuccess()) {
                if (String.isNotBlank(balieNumber)) {
                    return 'Balie ' + balieNumber + ' succesvol toegewezen';
                } else {
                    return 'Balie selectie verwijderd';
                }
            } else {
                String errors = '';
                for (Database.Error error : result.getErrors()) {
                    errors += error.getMessage() + ' ';
                }
                throw new AuraHandledException('Update failed: ' + errors);
            }
            
        } catch (AuraHandledException e) {
            throw e;
        } catch (Exception e) {
            System.debug('Error updating balie: ' + e.getMessage());
            throw new AuraHandledException('Error updating balie: ' + e.getMessage());
        }
    }
    
    /**
     * @description Get all users and their current balie assignments
     * @return Map of balie numbers to user names
     */
    @AuraEnabled(cacheable=true)
    public static Map<String, String> getBalieOccupancy() {
        try {
            Map<String, String> occupancy = new Map<String, String>();
            
            // Initialize all balies as available
            for (Integer i = 1; i <= 5; i++) {
                occupancy.put(String.valueOf(i), 'Beschikbaar');
            }
            
            // Query active users with balie assignments
            List<User> usersWithBalie = [
                SELECT Id, Name, Set_Balie_number__c
                FROM User
                WHERE Set_Balie_number__c != null
                AND IsActive = true
                WITH SECURITY_ENFORCED
            ];
            
            // Update occupancy map
            for (User u : usersWithBalie) {
                occupancy.put(u.Set_Balie_number__c, u.Name);
            }
            
            return occupancy;
            
        } catch (Exception e) {
            System.debug('Error getting balie occupancy: ' + e.getMessage());
            throw new AuraHandledException('Error getting balie occupancy: ' + e.getMessage());
        }
    }
    
    /**
     * @description Scheduled method to reset all balies at midnight
     *              Call this from BalieResetScheduler
     */
    public static void resetAllBalies() {
        try {
            // Query all users with balie assignments
            List<User> usersToReset = [
                SELECT Id, Set_Balie_number__c
                FROM User
                WHERE Set_Balie_number__c != null
                AND IsActive = true
            ];
            
            // Clear all balie assignments
            for (User u : usersToReset) {
                u.Set_Balie_number__c = null;
            }
            
            // Update all users
            if (!usersToReset.isEmpty()) {
                Database.update(usersToReset, false);
                System.debug('Reset ' + usersToReset.size() + ' balie assignments at midnight');
            }
            
        } catch (Exception e) {
            System.debug('Error in midnight reset: ' + e.getMessage());
        }
    }
}