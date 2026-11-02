import { acquirePollLock } from '../../../pipeline/src/core/lock.ts';
const lock=await acquirePollLock(process.argv[2],new Date('2026-11-02T18:00:00Z'));
process.send?.({acquired:!!lock});
if(!lock)process.exit(0);
process.on('message',async()=>{await lock.release();process.exit(0);});
