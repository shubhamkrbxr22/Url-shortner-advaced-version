const dns = require('dns');

const srvName = '_mongodb._tcp.cluster0.gpimmkn.mongodb.net';
const txtName = 'cluster0.gpimmkn.mongodb.net';

dns.setServers(['8.8.8.8', '1.1.1.1']); // Try to force Google DNS

dns.resolveSrv(srvName, (err, addresses) => {
  if (err) {
    console.error('SRV Error:', err);
    return;
  }
  
  dns.resolveTxt(txtName, (err, txtRecords) => {
    let authSource = 'admin';
    let replicaSet = '';
    if (!err && txtRecords) {
      const txt = txtRecords.flat().join('');
      const matchAuth = txt.match(/authSource=([^&]+)/);
      if (matchAuth) authSource = matchAuth[1];
      const matchRs = txt.match(/replicaSet=([^&]+)/);
      if (matchRs) replicaSet = matchRs[1];
    }
    
    addresses.sort((a,b) => a.name.localeCompare(b.name));
    const hosts = addresses.map(a => `${a.name}:${a.port}`).join(',');
    
    const uri = `mongodb://shubhamkrbxr22_db_user:shubham%402005@${hosts}/urlshortener?ssl=true&replicaSet=${replicaSet}&authSource=${authSource}&retryWrites=true&w=majority&appName=Cluster0`;
    console.log('\n--- DIRECT CONNECTION STRING ---');
    console.log(uri);
    console.log('--------------------------------\n');
  });
});
