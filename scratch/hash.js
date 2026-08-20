import crypto from 'crypto';
const pass = 'LINO BOTELHO DE SOUZA';
const hash = crypto.createHash('sha256').update(pass).digest('hex');
console.log(hash);
