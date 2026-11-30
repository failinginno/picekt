const CREATURES=[
 {tier:'common',name:['Crystail','晶尾兽','クリステイル','크리스테일'],element:['LIGHT','光系','光','빛'],move:['Prism Spark','棱光闪耀','プリズムスパーク','프리즘 스파크'],icon:'✧'},
 {tier:'uncommon',name:['Verdantler','森冠兽','ヴァーダントラー','버던틀러'],element:['FOREST','森系','森','숲'],move:['Emerald Ward','翡翠守护','エメラルドガード','에메랄드 수호'],icon:'❧'},
 {tier:'rare',name:['Aquaray','沧澜翼','アクアレイ','아쿠아레이'],element:['TIDE','潮系','潮','파도'],move:['Sapphire Surge','蓝晶涌潮','サファイアサージ','사파이어 파도'],icon:'≈'},
 {tier:'epic',name:['Noctyra','幽晶狮鹫','ノクティラ','녹티라'],element:['ASTRAL','星幽系','星霊','성령'],move:['Nebula Rift','星云裂隙','ネビュラリフト','성운 균열'],icon:'☽'},
 {tier:'ultra',name:['Aureonix','曜金龙皇','オーレオニクス','아우레오닉스'],element:['SOLAR','曜阳系','太陽','태양'],move:['Solar Ascension','日冕升华','ソーラーアセンション','태양의 승천'],icon:'☀'}
];
const CREATURE_BY_ART=[0,0,0,1,2,2,3,3,4];
const ART_VARIANTS=new Map(PrismArtCatalog.entries.map(entry=>[entry.id,entry]));
const NAMES=[...CREATURE_BY_ART.map(i=>CREATURES[i].name),...PrismArtCatalog.entries.map(entry=>entry.name)];
function creatureMeta(card){const variant=ART_VARIANTS.get(card.artIndex);return variant?{...CREATURES[variant.tierIndex],...variant}:Number.isInteger(card.artIndex)?CREATURES[CREATURE_BY_ART[card.artIndex]]:null;}
