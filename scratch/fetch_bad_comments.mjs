const url = "https://dnmlpmwjvbnpgrxwimvp.supabase.co/rest/v1/products?select=id,name,observations";
const key = "sb_publishable_C32nMmu0OZdzKfSJo384UQ_UFJpfsoN";

fetch(url, {
  headers: {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  }
}).then(res => res.json()).then(async data => {
  let badComments = [];
  const regex = /(cabaço|ruim|burro|raiva|chorando)/i;

  for (const p of data) {
    if (!p.observations || p.observations.length === 0) continue;
    
    for (const o of p.observations) {
      if (o.text && regex.test(o.text)) {
        badComments.push({
            id: p.id,
            productName: p.name,
            text: o.text
        });
      }
    }
  }
  console.log(JSON.stringify(badComments, null, 2));
});
