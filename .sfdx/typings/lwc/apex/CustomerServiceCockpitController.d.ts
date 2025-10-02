declare module "@salesforce/apex/CustomerServiceCockpitController.getCurrentUserQueues" {
  export default function getCurrentUserQueues(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getQueueCasesByQueueId" {
  export default function getQueueCasesByQueueId(param: {queueId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.debugQueueCaseCount" {
  export default function debugQueueCaseCount(param: {queueId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.refreshUserQueues" {
  export default function refreshUserQueues(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getQueueCases" {
  export default function getQueueCases(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getMyCases" {
  export default function getMyCases(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getRecentMessages" {
  export default function getRecentMessages(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.assignCaseToUser" {
  export default function assignCaseToUser(param: {caseId: any, newOwnerId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.updateQueueCallStatus" {
  export default function updateQueueCallStatus(param: {recordId: any, callType: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.closeQueueByCase" {
  export default function closeQueueByCase(param: {caseId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.updateCaseStatus" {
  export default function updateCaseStatus(param: {caseId: any, newStatus: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.completeQueueItem" {
  export default function completeQueueItem(param: {queueItemId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getUserQueues" {
  export default function getUserQueues(param: {userId: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getQueueStatistics" {
  export default function getQueueStatistics(param: {queueName: any}): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.getQueueDashboardData" {
  export default function getQueueDashboardData(): Promise<any>;
}
declare module "@salesforce/apex/CustomerServiceCockpitController.debugQueueRecord" {
  export default function debugQueueRecord(param: {recordId: any}): Promise<any>;
}
