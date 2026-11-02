import { createServer } from 'node:http';

export async function modelServer(handler: (path: string, payload: any) => { status?: number; body?: any; delay?: number }) {
  const requests: {path:string; payload:any}[]=[];
  const server=createServer(async (req,res)=>{
    let text=''; for await (const part of req) text+=part;
    const payload=JSON.parse(text); requests.push({path:req.url!,payload});
    const result=handler(req.url!,payload);
    if (result.delay) await new Promise(resolve=>setTimeout(resolve,result.delay));
    res.writeHead(result.status ?? 200,{'content-type':'application/json'}); res.end(JSON.stringify(result.body ?? {}));
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address() as any;
  return {baseUrl:`http://127.0.0.1:${address.port}`,requests,close:()=>new Promise<void>(resolve=>{server.close(()=>resolve());server.closeAllConnections();})};
}
