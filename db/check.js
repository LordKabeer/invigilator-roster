const D = require('better-sqlite3');
const d = new D('./db/app.db', { readonly: true });
console.log(d.prepare("select email, role, substr(password_hash,1,7) as hash_start from users").all());
console.log(d.prepare("select name from sqlite_master where type='table' and name not like 'sqlite_%'").all());