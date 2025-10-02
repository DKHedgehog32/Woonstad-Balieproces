declare module "@salesforce/apex/WoonstadQueueDisplayController.getQueueItems" {
  export default function getQueueItems(param: {queueName: any, maxRecords: any}): Promise<any>;
}
declare module "@salesforce/apex/WoonstadQueueDisplayController.updateQueueCallStatus" {
  export default function updateQueueCallStatus(param: {recordId: any, callType: any}): Promise<any>;
}
declare module "@salesforce/apex/WoonstadQueueDisplayController.completeQueueItem" {
  export default function completeQueueItem(param: {queueItemId: any}): Promise<any>;
}
declare module "@salesforce/apex/WoonstadQueueDisplayController.getQueueStatistics" {
  export default function getQueueStatistics(param: {queueName: any}): Promise<any>;
}
