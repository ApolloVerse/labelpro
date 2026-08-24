const url = "https://dnmlpmwjvbnpgrxwimvp.supabase.co/rest/v1/products?select=id,name,observations";
const key = "sb_publishable_C32nMmu0OZdzKfSJo384UQ_UFJpfsoN";

fetch(url, {
  headers: {
    "apikey": key,
    "Authorization": `Bearer ${key}`
  }
}).then(res => res.json()).then(data => {
  const wordCount = {};
  
  data.forEach(p => {
    (p.observations || []).forEach(o => {
      const text = o.text || '';
      const words = text.match(/[A-ZÀ-Ÿa-zà-ÿ]+/g) || [];
      words.forEach(w => {
        const word = w.toUpperCase();
        if (word.length > 2) {
          wordCount[word] = (wordCount[word] || 0) + 1;
        }
      });
    });
  });
  
  const sortedWords = Object.entries(wordCount).sort((a,b) => b[1] - a[1]);
  console.log("Most frequent words:");
  console.log(sortedWords.slice(0, 100).map(x => `${x[0]}: ${x[1]}`).join(', '));
});
