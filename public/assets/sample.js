(async function(){
await UR.chrome('sample');
const x=await UR.api('/api/sample'); if(!UR.ok(x)) return;
UV.show(x.d.meta,x.d.data);
})();
