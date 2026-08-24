const url = "https://dnmlpmwjvbnpgrxwimvp.supabase.co/rest/v1/products?select=id,name,observations";
const key = "sb_publishable_C32nMmu0OZdzKfSJo384UQ_UFJpfsoN";

const namesToReplace = ["LUCIANO", "LINO", "JOAO", "JOÃO", "PEDRO", "CARLOS", "JOSE", "JOSÉ", "MARIA", "LUIZ", "PAULO", "MARCOS", "GABRIEL", "RODRIGO", "BRUNO", "EDER", "RAFAEL", "DANIEL", "DIEGO", "FELIPE", "THIAGO", "JULIO", "LEANDRO", "MARCELO", "GUILHERME", "GUSTAVO", "FERNANDO", "RICARDO", "EDUARDO", "ROBERTO", "FABIO", "ALEXANDRE", "ANDERSON", "WAGNER", "JEFFERSON", "WESLEY", "ALEX"];

const regex = new RegExp(`\\b(${namesToReplace.join('|')})\\b`, 'gi');

fetch(url, {
  headers: {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  }
}).then(res => res.json()).then(async data => {
  let updatedCount = 0;
  for (const p of data) {
    if (!p.observations || p.observations.length === 0) continue;
    let modified = false;
    const newObs = p.observations.map(o => {
      if (o.text) {
        const newText = o.text.replace(regex, "OPERADOR");
        if (newText !== o.text) {
          modified = true;
          return { ...o, text: newText };
        }
      }
      return o;
    });

    if (modified) {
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
        body: JSON.stringify({ observations: newObs })
      });
      console.log(`Updated product: ${p.name}`);
    }
  }
  console.log(`Total products updated: ${updatedCount}`);
});
