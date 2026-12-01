'use strict';
/* A separate, fixed showcase: never calls the draw API or modifies the player's ledger. */
Object.assign(COPY,{
 officialX:['Official X','官方 X','公式 X','공식 X'],
 officialToken:['Token contract','代币合约','トークン契約','토큰 계약'],
 arrivalTitle:['A little wonder awaits.','开启一场金色奇遇。','小さな奇跡を、ひとつ。','작은 경이로움이 기다려요.'],
 arrivalOpen:['Open your first glimpse','撕开封包，先睹为快','最初のパックを開く','첫 팩 열어보기'],
 arrivalSkip:['Enter directly ↗','直接进入 ↗','スキップ ↗','바로 입장 ↗'],
 arrivalHint:['Interactive showcase · no credits spent · no rewards','入场展示 · 不扣券 · 不产生奖励','体験展示・消費なし・報酬なし','입장 체험 · 크레딧 소모 없음 · 보상 없음'],
 arrivalReveal:['Five secrets. Yours to reveal.','五个秘密，等你揭晓。','5つの秘密をめくろう。','다섯 가지 비밀을 열어보세요.'],
 arrivalTap:['Tap a card to reveal · curated showcase, not draw odds','点击卡背揭晓 · 固定展示组合，不代表抽卡概率','カードをタップ・固定展示、抽選確率とは無関係','카드를 눌러 공개 · 고정 전시이며 추첨 확률과 무관'],
 arrivalEnter:['Enter AURIPACT ↗','进入 AURIPACT ↗','AURIPACTへ ↗','AURIPACT 입장 ↗'],
 arrivalReplay:['Replay entrance','重看入场动画','入場体験を再生','입장 체험 다시 보기'],
 rulesLead:['Hold. Accumulate. Reveal. A simple guide to the vault.','持币、攒券、揭卡。所有规则，一次看清。','保有・蓄積・開封。金庫のルールをひと目で。','보유, 적립, 공개. 금고 규칙을 한눈에.'],
 rulesH1:['Earn credits','获得抽卡券','クレジット獲得','크레딧 적립'],
 rulesH2:['Open a pack','开启封包','パック開封','팩 열기'],
 rulesH3:['Lock your reward','锁定奖励','報酬を確保','보상 예약'],
 rulesH4:['Claim & fuse','领取与合成','受領と合成','수령과 합성'],
 rulesB1:['Each confirmed 0.05 BNB vault inflow creates ONE credit in total, split by holdings / total supply at the block before that inflow. Fractions accumulate; it is not one credit per wallet. Tax and voluntary deposits count.','每确认到账 0.05 BNB，全体合计产生 1 券，按该笔入金前一块的持币量 ÷ 总供应量分配；不是每人 1 券，小数可累积。税收和主动充值均计入。','確定入金0.05 BNBにつき全員合計1クレジット。入金直前ブロックの保有量÷総供給量で配分、小数蓄積。各人1回ではありません。税収と任意入金が対象。','확정 입금 0.05 BNB마다 전체 합계 1크레딧. 입금 직전 블록 보유량÷총공급량으로 배분하며 소수 누적. 지갑마다 1회가 아닙니다. 세금·자발적 입금 포함.'],
 rulesB2:['One card costs 1 credit; five cards cost 5. All cards begin with the same sealed back. Reveal all five in a five-pack and keep all five. At most one gold per pack; other grades may repeat. Project tokens stay in your wallet.','单抽消耗 1 券，五连消耗 5 券。选择前均为统一卡背，不提前显示等级；五连五张均归你，可全部揭晓。每包最多一金，其他等级可重复。不扣项目代币。','1枚1クレジット、5枚5クレジット。同じ裏面でランク非公開、5枚全て獲得。金は最大1枚、他ランクは重複可。トークン送金不要。','1장 1크레딧, 5장 5크레딧. 동일한 뒷면으로 등급 비공개, 5장 모두 획득. 금색 최대 1장, 다른 등급 중복 가능. 토큰 결제 없음.'],
 rulesB3:['Available BNB excludes all existing reserved rewards. Each new card takes its grade’s share of the remaining balance after earlier cards. The BNB amount locks when drawn; later deposits or draws never change that card.','可用余额先排除所有已预留奖励。每张卡按本包前面卡片预留后剩余的余额乘等级比例计算。抽出时 BNB 金额锁定，后续入金或他人抽卡不会改变该卡奖励。','既存の確保報酬を除いた残高が対象。各カードは先行カード分を引いた残高×ランク比率。抽選時に額を固定、後の入金・抽選で変更しません。','기존 예약 보상을 제외한 잔액 기준. 각 카드는 앞선 카드 예약 후 잔액×등급 비율로 계산. 추첨 시 금액 고정, 이후 입금·추첨으로 변경되지 않습니다.'],
 rulesB4:['Connect the original wallet to claim reserved BNB; claiming requires BNB gas. After claiming, fuse 5 cards of the same grade: 50% success upgrades to one card of the next grade; failure consumes all 5. Fusion is collectible-only, adds no BNB reward, and gold cannot upgrade.','使用原钱包领取已预留 BNB，领取需支付链上 gas。领取后可消耗 5 张同等级卡合成：50% 成功升一级，失败五张全消耗。合成卡仅供收藏，不增加 BNB 奖励；金卡不能继续升级。','元のウォレットで確保BNBを受領、ガス必要。受領済み同ランク5枚を合成：50%で1枚上位へ、失敗は全消費。合成は収集専用、BNB報酬なし、金は合成不可。','원래 지갑으로 예약 BNB 수령, 가스 필요. 수령 완료 동일 등급 5장 합성: 50% 확률로 상위 1장, 실패 시 전부 소모. 합성은 수집 전용, BNB 추가 없음, 금색 승급 불가.'],
 rulesGrade:['Grade','等级','ランク','등급'],rulesOdds:['Base odds','基础概率','基本確率','기본 확률'],rulesShare:['Remaining-balance share','剩余余额比例','残高比率','잔액 비율'],
 rulesExample:['Example: with 1 BNB available, two white cards lock 0.005 BNB then 0.004975 BNB. This is a calculation example, not a guaranteed return.','计算示例：可用余额 1 BNB，两张白卡依次锁定 0.005 BNB、0.004975 BNB。这是计算示例，不代表固定回报。','例：残高1 BNB、白2枚は0.005、0.004975 BNBを確保。計算例であり固定収益ではありません。','예시: 가용 1 BNB에서 흰색 2장은 0.005, 0.004975 BNB 예약. 계산 예시이며 고정 수익이 아닙니다.'],
 rulesDetail:['Important details & transparency','详细说明与透明披露','詳細と透明性','상세 및 투명성'],
 rulesFine:['Credits are wallet-bound site records, not transferable tokens or fixed-value redemption vouchers. Full total supply includes contract and burn addresses; their unclaimed shares are not redistributed. Pre-token-deployment inflows issue no credits. After one gold, later slots renormalize non-gold odds. Server randomness is trusted, not VRF-verifiable. Orders recover after interruption without a second debit. Existing locked rewards stay unchanged. Administrators may migrate unreserved funds after the vault’s 48-hour delay; existing reward reservations remain claimable.','券为钱包绑定的站内记录，不可转让，不是额外代币或固定价值兑换券。分母为总供应量，包含合约与销毁地址，其无法领取的份额不重新分配；代币部署前入金不发券。出金后剩余位置按非金权重重新归一。随机结果由可信服务器生成，并非 VRF 可验证随机。订单中断可恢复，不重复扣券；旧卡已锁定奖励不变。管理员可在金库 48 小时延迟后迁移未预留资金；已登记奖励继续保留供领取。','クレジットは移転不可のサイト内記録。固定償還価値なし。総供給量にコントラクト・バーン保有を含み、未受領分は再配分なし。トークン展開前入金は配分なし。金の後は非金の比率を再正規化。信頼型サーバー乱数、VRFではありません。中断注文は二重消費せず復旧。既存確保額は維持。管理者は48時間の遅延後に未確保資金を移行可、確保報酬は受領可能なまま。','크레딧은 양도 불가 사이트 기록이며 고정 상환권이 아닙니다. 총공급량에 계약·소각 주소 포함, 미수령분 재분배 없음. 토큰 배포 전 입금은 발급 제외. 금색 이후 비금색 확률 재정규화. 신뢰 서버 난수이며 VRF 아님. 중단 주문은 중복 차감 없이 복구, 기존 예약액 유지. 관리자는 48시간 지연 후 미예약 자금 이전 가능, 예약 보상은 계속 수령 가능.']
});
function premiumRulesHTML(){const colors=['#c2c5cb','#80b77d','#6a9ddd','#a786df','#e2bc4f'];return `<p class="rules-intro">${tr('rulesLead')}</p><div class="rules-grid">${[1,2,3,4].map(i=>`<section class="rules-tile"><small>0${i}</small><h3>${tr('rulesH'+i)}</h3><p>${tr('rulesB'+i)}</p></section>`).join('')}</div><table class="rules-table"><thead><tr><th>${tr('rulesGrade')}</th><th>${tr('rulesOdds')}</th><th>${tr('rulesShare')}</th></tr></thead><tbody>${['common','uncommon','rare','epic','ultra'].map((t,i)=>`<tr><td><i class="rules-dot" style="background:${colors[i]}"></i>${tr(t)}</td><td>${[74,18,6,1.5,.5][i]}%</td><td>${[.5,5,10,30,60][i]}%</td></tr>`).join('')}</tbody></table><p class="rules-example">${tr('rulesExample')}</p><p class="fineprint">${tr('ratesNote')}</p>`;}
roundsHTML=premiumRulesHTML;
const arrivalPanelBefore=renderPanel;
renderPanel=function(){if(panel!=='rules')return arrivalPanelBefore();setText('modal-title',tr('rules'));$id('modal-content').innerHTML=premiumRulesHTML();};
document.addEventListener('DOMContentLoaded',()=>{const nav=document.querySelector('header nav'),rules=document.createElement('button');rules.className='rules-open-top';rules.dataset.copy='rules';rules.textContent=tr('rules');rules.onclick=()=>openPanel('rules');nav.append(rules);document.body.classList.add('arrival-entered');});
