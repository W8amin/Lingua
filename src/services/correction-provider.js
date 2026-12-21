// Extension point only; no network or paid provider is enabled.
import {equivalent46} from '../engines/correction.js';
export function createLocalCorrectionProvider(){return {id:'local',async equivalent(actual,expected,language){return equivalent46(actual,expected,language)}};}
