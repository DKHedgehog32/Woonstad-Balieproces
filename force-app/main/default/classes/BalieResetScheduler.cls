/**
 * @description     Schedulable class for Balie Midnight Reset
 *                  Resets all user balie assignments at midnight
 *                  Following AWAF.dev best practices
 * 
 * @author          Dennis van Musschenbroek
 * @created         2025-01-28
 * @modified        2025-01-28
 * 
 * @changelog       
 * 2025-01-28       Dennis van Musschenbroek    Initial creation
 *                                              - Midnight reset scheduler
 *                                              - Calls BalieManagementController
 */
global with sharing class BalieResetScheduler implements Schedulable {
    
    /**
     * @description Execute method called by Salesforce scheduler
     * @param ctx Schedulable context
     */
    global void execute(SchedulableContext ctx) {
        // Call the controller method to reset all balies
        BalieManagementController.resetAllBalies();
        
        // Log the execution
        System.debug('Balie Reset Scheduler executed at: ' + DateTime.now());
    }
    
    /**
     * @description Schedule the reset to run daily at midnight
     *              Run this method once to schedule the job
     */
    public static void scheduleReset() {
        // Check if job is already scheduled
        List<CronTrigger> existingJobs = [
            SELECT Id, CronJobDetail.Name 
            FROM CronTrigger 
            WHERE CronJobDetail.Name = 'Balie Midnight Reset'
        ];
        
        if (!existingJobs.isEmpty()) {
            System.debug('Balie reset job already scheduled with ID: ' + existingJobs[0].Id);
            return;
        }
        
        // Schedule for midnight every day (00:00:00)
        String cronExp = '0 0 0 * * ?';
        String jobId = System.schedule('Balie Midnight Reset', cronExp, new BalieResetScheduler());
        System.debug('Balie reset scheduled with job ID: ' + jobId);
    }
    
    /**
     * @description Unschedule the reset job if needed
     */
    public static void unscheduleReset() {
        List<CronTrigger> jobsToDelete = [
            SELECT Id 
            FROM CronTrigger 
            WHERE CronJobDetail.Name = 'Balie Midnight Reset'
        ];
        
        for (CronTrigger job : jobsToDelete) {
            System.abortJob(job.Id);
            System.debug('Balie reset job unscheduled: ' + job.Id);
        }
    }
    
    /**
     * @description Method to manually trigger reset (for testing)
     */
    public static void manualReset() {
        BalieManagementController.resetAllBalies();
        System.debug('Manual balie reset executed at: ' + DateTime.now());
    }
}