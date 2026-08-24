const url = "https://dnmlpmwjvbnpgrxwimvp.supabase.co/rest/v1/products?select=id,name,speed,observations";
const key = "sb_publishable_C32nMmu0OZdzKfSJo384UQ_UFJpfsoN";

fetch(url, {
  headers: {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  }
}).then(res => res.json()).then(async data => {
  let updatedCount = 0;
  for (const p of data) {
    const currentSpeedStr = (p.speed || '').replace(',', '.');
    const currentSpeed = parseFloat(currentSpeedStr);
    
    if (!isNaN(currentSpeed)) {
      let meta = {};
      let cleanObs = [];
      if (p.observations) {
        cleanObs = p.observations.filter(o => {
          if (o.id === 'SYS_METADATA') {
            try { meta = JSON.parse(o.text); } catch(e){}
            return false;
          }
          return true;
        });
      }
      
      const metaMaxSpeedStr = (meta.maxSpeed || '').replace(',', '.');
      const metaMaxSpeed = parseFloat(metaMaxSpeedStr);
      
      if (isNaN(metaMaxSpeed) || currentSpeed > metaMaxSpeed) {
        meta.maxSpeed = p.speed; // copy the exact string representation
        const sysObs = { id: 'SYS_METADATA', text: JSON.stringify(meta), timestamp: Date.now(), date: '' };
        const newObservations = [...cleanObs, sysObs];
        
        updatedCount++;
        const patchUrl = `https://dnmlpmwjvbnpgrxwimvp.supabase.co/rest/v1/products?id=eq.${p.id}`;
        await fetch(patchUrl, {
          method: 'PATCH',
          headers: {
            "apikey": key,
            "Authorization": `Bearer ${key}`,
            "Content-Type": "application/json",
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({ observations: newObservations })
        });
        console.log(`Updated ${p.name}: maxSpeed -> ${p.speed}`);
      }
    }
  }
  console.log(`Total products updated: ${updatedCount}`);
});
