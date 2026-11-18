// THROWAWAY fixture, never production. No credentials; loopback-published container only.
const S3rver = require('s3rver');
new S3rver({address:'0.0.0.0', port:4568, silent:true, directory:'/data', configureBuckets:[{name:'l5fixture'}]}).run().catch(()=>process.exit(1));
