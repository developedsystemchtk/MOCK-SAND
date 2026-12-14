const { Runtime } = require('../lib/runtime');
const fs=require('fs');
const src=fs.readFileSync('gas/Code.gs','utf8');
const i=src.indexOf('function doGet(e)'); const seg=src.slice(i,i+9000);
const actions=[...new Set([...seg.matchAll(/case '(\w+)':/g)].map(m=>m[1]))];
const skip=new Set(['setupSheets','fixStaleFuelStatus','fixFuelStationMarkers','authorizeUpload','getDriveFolder','uploadFuelPhoto','getLatestPhotoUrl','getMonthlyReportFile']);
const store={async select(){return []},async insert(){},async update(){},async remove(){},async upsert(){}};
(async()=>{
 for(const a of actions){ if(skip.has(a))continue;
  const rt=new Runtime(store); await rt.load();
  const e={parameter:{action:a,apikey:rt.props.API_KEY,plate:'x',carType:'x',phone:'0800000101',month:'12',year:'2569'},parameters:{}};
  let out; try{ out=JSON.parse(rt.run('GET',e)); }catch(err){ out={status:'THROW',message:String(err.message).slice(0,140)}; }
  console.log((out.status==='ok'||out.success?'OK   ':'FAIL ')+a+(out.status==='ok'?'':' -> '+String(out.message||JSON.stringify(out)).slice(0,140)));
 }
})();
