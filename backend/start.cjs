'use strict';
const {start}=require('./runtime.cjs');
start().then(app=>{for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));}).catch(()=>{console.error('PRISMVIA startup failed. Check port, origin and persistent storage configuration.');process.exitCode=1;});
