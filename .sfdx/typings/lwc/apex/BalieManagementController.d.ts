declare module "@salesforce/apex/BalieManagementController.checkAndResetBalie" {
  export default function checkAndResetBalie(param: {userId: any}): Promise<any>;
}
declare module "@salesforce/apex/BalieManagementController.updateUserBalie" {
  export default function updateUserBalie(param: {userId: any, balieNumber: any}): Promise<any>;
}
declare module "@salesforce/apex/BalieManagementController.getBalieOccupancy" {
  export default function getBalieOccupancy(): Promise<any>;
}
