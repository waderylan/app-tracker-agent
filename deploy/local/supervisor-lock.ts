import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

export function claimSupervisor(file:string) {
 const owner={pid:process.pid,identity:randomUUID(),started_at:new Date().toISOString()};
 const database=new DatabaseSync(file);
 try {
  database.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS supervisor (id INTEGER PRIMARY KEY CHECK(id=1), pid INTEGER NOT NULL, identity TEXT NOT NULL)');
  database.exec('BEGIN IMMEDIATE');
  const prior=database.prepare('SELECT pid FROM supervisor WHERE id=1').get();
  if(prior) {
   try {process.kill(Number(prior.pid),0);throw Error('A supervisor process is already alive for this placement');}
   catch(error:any){if(error.code!=='ESRCH')throw error;}
  }
  database.prepare('INSERT OR REPLACE INTO supervisor VALUES(1,?,?)').run(owner.pid,owner.identity);
  database.exec('COMMIT');
 }finally{database.close();}
 return {owner,release(){const db=new DatabaseSync(file);try{db.prepare('DELETE FROM supervisor WHERE id=1 AND identity=?').run(owner.identity);}finally{db.close();}}};
}
