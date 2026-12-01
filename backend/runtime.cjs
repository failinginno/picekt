'use strict';
const path=require('node:path'),fs=require('node:fs'),{ethers}=require('ethers');const {DrawService}=require('./service.cjs'),{apiServer}=require('./http.cjs');
const MAINNET={chainId:56,token:'0x663185fe44506A15A78e790379740b77F6017777',vault:'0x5315714F8a8B2A9e163A533ebAB028f7397C40F9',recipient:'0x6262F9C73C2d0D1Fcb88AD284dA2E08D24F69b5D',issuer:'0xAA4657a026d3d7c1347E53777FB70E09eA28d3f2',runtimeHash:'0x6051ec40cf785811b75ab9433f5b7047de9649db88ac5c286f49e2298b0a968c'};
async function start(env=process.env){const port=Number(env.PORT||4175),origin=env.DRAW_ORIGIN||`http://127.0.0.1:${port}`;if(new URL(origin).origin!==origin)throw Error('DRAW_ORIGIN must be an origin without a trailing slash');
 const settings={chainId:Number(env.DRAW_CHAIN_ID||56),token:env.DRAW_TOKEN_ADDRESS||MAINNET.token,vault:env.DRAW_VAULT_ADDRESS||MAINNET.vault,recipient:env.DRAW_PAYMENT_RECIPIENT||MAINNET.recipient,origin,confirmations:Number(env.DRAW_CONFIRMATIONS||12),maxTaxBps:Number(env.DRAW_MAX_PAYMENT_TAX_BPS||0),startBlock:Number(env.DRAW_START_BLOCK||136605627)};
 let service=null,lastError=null,initializing=false,stopping=false;const provider=new ethers.JsonRpcProvider(env.DRAW_RPC_URL||'https://bsc-rpc.publicnode.com',undefined,{cacheTimeout:-1,pollingInterval:2000});
 const publicConfig=async()=>({enabled:false,reason:lastError||(!env.DRAW_ISSUER_KEY?'issuerNotConfigured':'serviceStarting'),...settings,minimumHoldingTokens:10000,paymentMode:'coupon',unitCost:'1',couponFundingWei:'50000000000000000',rewardCalculation:'sequential-remaining',rewardPolicyApproved:env.DRAW_REWARD_POLICY_APPROVED==='true',weights:[740000,180000,60000,15000,5000],rates:require('../dist/reward-policy.js').rates,randomness:'trusted-server',version:1});
 const proxy=new Proxy({},{get(_,key){if(key==='config')return()=>service?service.config():publicConfig();if(!service)return()=>{const e=Error('Draw service is not ready');e.status=503;throw e;};return typeof service[key]==='function'?service[key].bind(service):service[key];}});
 async function initialize(){if(initializing||service||stopping||!env.DRAW_ISSUER_KEY)return;initializing=true;let candidate;
  try{const network=await provider.getNetwork();if(network.chainId!==BigInt(settings.chainId)){lastError='networkMismatch';return;}if((await provider.getCode(settings.token))==='0x'){lastError='tokenPending';return;}
   const code=await provider.getCode(settings.vault);if(code==='0x'){lastError='vaultMissing';return;}if(settings.vault.toLowerCase()===MAINNET.vault.toLowerCase()&&ethers.keccak256(code)!==MAINNET.runtimeHash){lastError='vaultMismatch';return;}
   const signer=new ethers.Wallet(env.DRAW_ISSUER_KEY,provider);if(settings.chainId===56&&settings.vault.toLowerCase()===MAINNET.vault.toLowerCase()&&signer.address!==MAINNET.issuer){lastError='issuerMismatch';return;}
   const directory=env.DRAW_DATA_DIR||path.join(__dirname,'data');fs.mkdirSync(directory,{recursive:true});candidate=new DrawService({...settings,dbPath:path.join(directory,'draws.sqlite'),provider,signer});await candidate.initialize();candidate.allowNewOrders=env.DRAW_LIVE_ENABLED==='true';candidate.rewardPolicyApproved=env.DRAW_REWARD_POLICY_APPROVED==='true';service=candidate;lastError=null;console.log('Draw settlement service initialized; paid launch '+(candidate.allowNewOrders?'enabled':'disabled'));
  }catch{candidate?.close();lastError='configurationUnavailable';}finally{initializing=false;}
 }
 const server=await apiServer(proxy,{origin,port,host:env.HOST||'127.0.0.1',staticRoot:path.join(__dirname,'../dist'),health:()=>({status:'ok',settlement:!!service,paidLaunchRequested:env.DRAW_LIVE_ENABLED==='true'})});
 const tick=async()=>{await initialize();if(service)await service.recover();};const timer=setInterval(()=>tick().catch(()=>{}),15000);timer.unref();tick().catch(()=>{});
 console.log('PRISMVIA website + API listening on port '+server.address().port+'. Secrets are server-only.');
 async function close(){stopping=true;clearInterval(timer);await new Promise(resolve=>server.close(resolve));if(service){await service.queue;service.close();}provider.destroy();}
 return{server,close};
}
module.exports={start,MAINNET};
