'use strict';
const path=require('node:path'),fs=require('node:fs'),{ethers}=require('ethers');const {DrawService}=require('./service.cjs'),{apiServer}=require('./http.cjs');
const MAINNET={chainId:56,token:'0x663185fe44506A15A78e790379740b77F6017777',vault:'0x5315714F8a8B2A9e163A533ebAB028f7397C40F9',recipient:'0x6262F9C73C2d0D1Fcb88AD284dA2E08D24F69b5D',issuer:'0xAA4657a026d3d7c1347E53777FB70E09eA28d3f2',runtimeHash:'0x6051ec40cf785811b75ab9433f5b7047de9649db88ac5c286f49e2298b0a968c'};
async function start(env=process.env){const port=Number(env.PORT||4175),origin=env.DRAW_ORIGIN||`http://127.0.0.1:${port}`;if(new URL(origin).origin!==origin)throw Error('DRAW_ORIGIN must be an origin without a trailing slash');
 const allowedOrigins=(env.DRAW_ALLOWED_ORIGINS||'').split(',').filter(Boolean);for(const o of allowedOrigins)if(new URL(o).origin!==o)throw Error('Invalid allowed origin');
 const minIssuerGasWei=ethers.parseEther(env.DRAW_MIN_ISSUER_BALANCE_BNB||'0.001');if(minIssuerGasWei<0n)throw Error('Invalid gas reserve');
 const settings={chainId:Number(env.DRAW_CHAIN_ID||56),token:env.DRAW_TOKEN_ADDRESS||MAINNET.token,vault:env.DRAW_VAULT_ADDRESS||MAINNET.vault,recipient:env.DRAW_PAYMENT_RECIPIENT||MAINNET.recipient,origin,confirmations:Number(env.DRAW_CONFIRMATIONS||12),maxTaxBps:Number(env.DRAW_MAX_PAYMENT_TAX_BPS||0),startBlock:Number(env.DRAW_START_BLOCK||136605627)};
 let service=null,lastError=null,initializing=false,stopping=false,running=false;
 const readiness={issuerConfigured:!!env.DRAW_ISSUER_KEY,issuerMatches:false,vaultVerified:false,tokenDeployed:false,issuerGasWei:'0',minimumIssuerGasWei:minIssuerGasWei.toString(),vaultAvailableWei:'0'};
 const provider=new ethers.JsonRpcProvider(env.DRAW_RPC_URL||'https://bsc-rpc.publicnode.com',undefined,{cacheTimeout:-1,pollingInterval:1000});
 const publicConfig=async()=>({enabled:false,reason:lastError||(!env.DRAW_ISSUER_KEY?'issuerNotConfigured':'serviceStarting'),...settings,minimumHoldingTokens:10000,paymentMode:'coupon',unitCost:'1',couponFundingWei:'50000000000000000',creditsPerFunding:20,guaranteedTopHolders:10,allocationPolicy:'top10-plus-eligible-proportional-v2',rewardCalculation:'sequential-remaining',rewardPolicyApproved:env.DRAW_REWARD_POLICY_APPROVED==='true',weights:[740000,180000,60000,15000,5000],rates:require('../dist/reward-policy.js').rates,readiness:{...readiness},randomness:'trusted-server',version:1});
 const proxy=new Proxy({},{get(_,key){if(key==='config')return async()=>service?{...await service.config(),readiness:{...readiness}}:publicConfig();if(!service)return()=>{const e=Error('Draw service is not ready');e.status=503;throw e;};return typeof service[key]==='function'?service[key].bind(service):service[key];}});
 async function initialize(){if(initializing||service||stopping||!env.DRAW_ISSUER_KEY)return;initializing=true;let candidate,stage='configurationUnavailable';
  try{
   let signer;try{signer=new ethers.Wallet(env.DRAW_ISSUER_KEY,provider);}catch{lastError='issuerKeyInvalid';return;}
   if(settings.chainId===56&&settings.vault.toLowerCase()===MAINNET.vault.toLowerCase()&&signer.address!==MAINNET.issuer){lastError='issuerMismatch';return;}
   const network=await provider.getNetwork();if(network.chainId!==BigInt(settings.chainId)){lastError='networkMismatch';return;}
   const code=await provider.getCode(settings.vault);if(code==='0x'){lastError='vaultMissing';return;}if(settings.vault.toLowerCase()===MAINNET.vault.toLowerCase()&&ethers.keccak256(code)!==MAINNET.runtimeHash){lastError='vaultMismatch';return;}
   const vault=new ethers.Contract(settings.vault,['function issuer() view returns(address)','function availableBalance() view returns(uint256)'],provider);
   const [issuer,gas,free,tokenCode,head]=await Promise.all([vault.issuer(),provider.getBalance(signer.address),vault.availableBalance(),provider.getCode(settings.token),provider.getBlockNumber()]);
   readiness.issuerMatches=ethers.getAddress(issuer)===signer.address;readiness.vaultVerified=true;readiness.issuerGasWei=gas.toString();readiness.vaultAvailableWei=free.toString();readiness.tokenDeployed=tokenCode!=='0x';
   if(!readiness.issuerMatches){lastError='issuerMismatch';return;}if(!readiness.tokenDeployed){lastError='tokenPending';return;}
   if(await provider.getCode(settings.token,Math.max(0,head-settings.confirmations+1))==='0x'){lastError='tokenConfirming';return;}
   const directory=env.DRAW_DATA_DIR||path.join(__dirname,'data');fs.mkdirSync(directory,{recursive:true});candidate=new DrawService({...settings,minIssuerGasWei,dbPath:path.join(directory,'draws.sqlite'),provider,signer});await candidate.initialize();
   stage='historicalRpcUnavailable';await candidate.coupons.prepare();await candidate.coupons.sync();candidate.allowNewOrders=env.DRAW_LIVE_ENABLED==='true';candidate.rewardPolicyApproved=env.DRAW_REWARD_POLICY_APPROVED==='true';service=candidate;lastError=null;console.log('AURIPACT draw service initialized. Launch requested: '+candidate.allowNewOrders);
  }catch{candidate?.close();lastError=stage;}finally{initializing=false;}
 }
 const server=await apiServer(proxy,{origin,allowedOrigins,port,host:env.HOST||'127.0.0.1',staticRoot:path.join(__dirname,'../dist'),health:()=>({status:'ok',settlement:!!service,paidLaunchRequested:env.DRAW_LIVE_ENABLED==='true',rewardPolicyApproved:env.DRAW_REWARD_POLICY_APPROVED==='true',reason:lastError,readiness:{...readiness},...(service?{couponSync:service.coupons.scanStatus()}:{})})});
 const tick=async()=>{if(running||stopping)return;running=true;try{await initialize();if(service){await service.recover();await service.coupons.sync();const [gas,free]=await Promise.all([provider.getBalance(await service.signer.getAddress()),service.vault.availableBalance()]);readiness.issuerGasWei=gas.toString();readiness.vaultAvailableWei=free.toString();}}finally{running=false;}};
 const timer=setInterval(()=>tick().catch(()=>{}),5000);timer.unref();tick().catch(()=>{});
 console.log('AURIPACT website + API listening on port '+server.address().port+'. Secrets are server-only.');
 async function close(){stopping=true;clearInterval(timer);await new Promise(resolve=>server.close(resolve));if(service){await service.queue;service.close();}provider.destroy();}
 return{server,close};
}
module.exports={start,MAINNET};
