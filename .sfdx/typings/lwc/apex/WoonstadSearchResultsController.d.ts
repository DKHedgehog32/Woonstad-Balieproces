declare module "@salesforce/apex/WoonstadSearchResultsController.searchAccountAndCases" {
  export default function searchAccountAndCases(param: {birthDate: any, postalCode: any, phoneNumber: any}): Promise<any>;
}
declare module "@salesforce/apex/WoonstadSearchResultsController.getCaseDetails" {
  export default function getCaseDetails(param: {caseId: any}): Promise<any>;
}
declare module "@salesforce/apex/WoonstadSearchResultsController.debugAccountCases" {
  export default function debugAccountCases(param: {accountId: any}): Promise<any>;
}
