import type {ContractCommand,ContractHistory,ContractLedger,FinancialRecord,planContract} from '../src/data/contractModel.js';
type Planned=ReturnType<typeof planContract>;
interface Storage {read():Promise<{state:ContractLedger|null;token:string|null}>;compareAndSwap(expected:string|null,next:ContractLedger):Promise<string>}
export function createContractLedger(options:{file?:string;records:Map<string,FinancialRecord>;planContract:typeof planContract;today:()=>string;persistOverride?:(next:ContractLedger)=>Promise<void>;storage?:Storage}):Promise<{
 snapshot():ContractLedger;
 read():Promise<ContractLedger>;
 preview(command:ContractCommand):Promise<{revision:number;history:ContractHistory|null;contract:ContractLedger['contracts'][number]|undefined;summary:Planned['summary'];beforeSummary?:Planned['beforeSummary'];duplicate:boolean}>;
 commit(command:ContractCommand,revision:number):Promise<{revision:number;duplicate?:boolean;history?:ContractHistory|null}>;
 dispatch(req:Request,handler:(req:Request)=>Promise<Response>):Promise<Response>;
}>;
