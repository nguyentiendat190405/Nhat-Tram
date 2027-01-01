// A phrase is a sequence of authored sword-and-body drawings, in the fighter's own
// coordinates. Each row is an indivisible two-hand grip, never an IK guess per weapon.
// x,y,z of tsuba (m); edge yaw/elevation; belt and sternum yaw; spine pitch; pelvis
// height (m); signed forward transfer (m); edge roll. Point +Z is the rival.
// Keep shoulder travel part of the gesture: extending only the arms makes every art read alike.
import {beat,interpolateDrawings} from './choreo-v33.mjs'
const ink={
 fanExit:[-.39,1.05,.25,-1.15,.11,-.34,-1.03,.38,.67,.10,.10],
 riseLine:[.012,1.08,.62,.008,.16,.31,.40,.51,.68,.17,.05],
 rest:[-.09,1.00,.39,-.15,.20,.06,-.19,.21,.80,0,-.14],
 lower:[-.27,.76,.23,-.50,-.19,-.34,-.67,.42,.62,-.09,-.36],
 chamber:[-.30,.78,.04,.03,.02,-.41,-.78,.49,.61,-.15,-.26],
 mask:[-.23,1.32,.25,-.08,.10,-.29,-.55,.13,.76,-.082,-.16],
 thrust:[-.026,.86,.62,.012,.055,.32,.39,.64,.59,.19,-.02],
 spear:[-.013,1.19,.62,.02,-.01,.34,.44,.43,.75,.21,-.02],
 hold:[-.019,.89,.59,.04,.02,.27,.38,.49,.64,.18,.04],
 draw:[-.23,.92,.32,-.13,.09,-.18,-.47,.25,.74,-.015,-.20],
 lead:[.13,1.21,.43,.63,.62,.30,.73,-.09,.82,-.125,.25],
 pull:[.22,1.26,.20,1.83,1.22,.56,1.0,-.18,.80,-.20,.19],
 reverse:[.17,1.12,.43,.55,.41,.35,.59,-.025,.76,-.14,.14],
 backcast:[.02,1.05,.61,.07,.19,-.20,-.36,.25,.72,-.045,-.13],
 check:[-.24,1.23,.24,-1.33,.78,-.44,-.94,.10,.79,.01,-.38],
 scabbard:[.19,.66,.18,1.42,-.33,.41,.90,.55,.57,-.15,.36],
 lowright:[-.31,.66,.17,-1.38,-.40,-.38,-.95,.53,.56,-.14,-.34],
 drawrise:[-.14,.77,.46,-.56,-.27,-.26,-.55,.50,.58,-.04,-.12],
 upper:[-.04,.98,.63,-.05,.27,.24,.30,.44,.68,.10,-.09],
 pierceUp:[.01,1.11,.59,.04,.38,.18,.33,.34,.74,.13,.08],
 skyl:[.16,1.50,.31,1.08,1.30,.47,.86,.03,.82,.11,.15],
 skyr:[-.21,1.51,.26,-.72,1.36,-.34,-.69,-.015,.84,.07,-.21],
 follow:[.33,.91,.29,1.85,-.22,.46,.94,.39,.67,.10,.31],
 left:[-.33,1.02,.24,-1.76,.13,-.49,-.99,.33,.715,-.095,-.32],
 slash:[-.036,1.06,.61,-.04,.035,.19,.40,.43,.67,.10,.07],
 returnSlash:[.045,1.02,.62,.06,.105,-.24,-.38,.39,.64,.10,-.03],
 other:[-.30,.79,.28,-1.54,-.30,-.48,-.88,.48,.63,.09,-.29],
 opened:[.30,1.26,.25,1.46,.58,.42,.92,.15,.78,.018,.24],
 overhead:[-.13,1.62,.11,-.13,2.43,-.12,-.25,-.104,.84,-.15,-.09],
 backhigh:[-.24,1.48,.14,-.61,2.26,-.32,-.55,-.045,.80,-.16,-.16],
 axe:[-.015,1.18,.60,-.01,.23,.22,.31,.46,.69,.095,.02],
 deep:[.045,.73,.52,.08,-.65,.34,.48,.65,.575,.17,.16],
 kneel:[.080,.65,.42,.26,-.67,.29,.53,.61,.54,.125,.20],
 moon:[.31,.80,.19,2.18,-.29,.47,1.06,.40,.63,-.16,.37],
 over:[-.20,1.46,.27,-.72,1.49,-.34,-.63,.00,.83,-.078,-.18],
 vertical:[-.16,1.18,.36,-.28,1.43,-.20,-.32,.12,.78,-.045,-.23],
 seal:[-.34,.91,.20,-.83,1.01,-.24,-.63,.11,.765,-.10,-.28],
 vigil:[-.35,.96,.21,-.98,1.20,-.29,-.72,.08,.79,-.14,-.28],
 talon:[-.24,1.24,.37,-.56,1.15,-.21,-.41,.09,.80,-.082,-.12],
 anchor:[-.06,.85,.52,-.02,-.11,.26,.41,.58,.60,.09,.09],
 strong:[-.12,1.47,.30,-.29,1.81,-.13,-.32,-.055,.82,-.09,-.11],
 close:[-.12,.88,.32,-.30,-.12,.04,-.18,.32,.70,.003,-.12]
}
// Between 0 and .55 (hit) there may be one sustained drawing; after .55 there
// is follow-through and only then a recovery. Opposite cuts use opposite hands' lead.
const make=(name,steps,feet)=>{
 const keys=steps.map(([p,k])=>[p,...ink[k]])
 return {name,keys,feet}
}
const s=(v)=>v.split(' ').map(x=>{const [t,k]=x.split(':');return [+t,k]})
const leg={
 needle:[.135,.15,.505,-.38, .035,.030, .17,.43,.55,.41],
 recoil:[.225,.19,.295,-.485,.13,.075,.48,.38,.05,.45],
 rising:[.20,.185,.485,-.365,.14,.082,.16,.38,.57,.36],
 pair:[.205,.175,.435,-.42,.105,.08,.13,.40,.54,.37],
 fan:[.245,.215,.31,-.32,.068,.065,.24,.40,.64,.32],
 moon:[.23,.23,.32,-.435,.10,.09,.52,.35,.04,.41],
 stone:[.235,.20,.39,-.41,.21,.04,.11,.43,.66,.31],
 scale:[.175,.19,.475,-.36,.14,.09,.17,.40,.57,.39],
 prayer:[.225,.23,.31,-.30,.035,.03,.23,.38,.68,.29]
}
const q=(n,k,l)=>make(n,s(k),leg[l])
const F=[
 q('Xuyên Tâm','0:rest .15:lower .33:chamber .43:chamber .55:thrust .72:hold .86:draw 1:rest','needle'),
 q('Diệp Thoái','0:rest .14:lead .31:pull .41:pull .55:backcast .71:check .88:vertical 1:rest','recoil'),
 q('Yến Kích','0:rest .19:lowright .33:lowright .45:drawrise .55:upper .73:skyl .88:skyl 1:opened','rising'),
 q('Song Liên / xuất','0:rest .20:left .37:left .55:slash .72:follow .86:moon 1:moon','pair'),
 q('Tán Vũ','0:rest .21:opened .37:pull .55:returnSlash .72:other .87:left 1:draw','fan'),
 q('Hồi Nguyệt','0:rest .18:moon .34:moon .44:scabbard .55:returnSlash .74:check .87:skyr 1:vertical','moon'),
 q('Liệt Giáp','0:rest .23:backhigh .37:overhead .44:overhead .55:axe .73:deep .88:kneel 1:close','stone'),
 q('Nghịch Lân / nghịch','0:rest .18:scabbard .35:scabbard .55:returnSlash .75:skyr .87:over 1:over','scale')
]
const R=[
 q('Trực Trảm','0:vertical .18:mask .38:mask .55:spear .71:spear .88:over 1:vertical','needle'),
 q('Hồi Trúc','0:strong .16:skyr .34:pull .55:backcast .75:other .89:check 1:draw','recoil'),
 q('Phi Yến','0:vertical .23:scabbard .38:scabbard .55:pierceUp .74:skyr .89:over 1:vertical','rising'),
 q('Liên Hoàn / xuất','0:vertical .19:overhead .37:backhigh .55:axe .73:deep .87:kneel 1:scabbard','pair'),
 q('Phượng Vũ','0:vertical .19:lowright .34:lowright .55:upper .72:skyl .88:opened 1:rest','fan'),
 q('Khuyết Nguyệt','0:vertical .21:other .36:left .55:slash .72:follow .86:moon 1:close','moon'),
 q('Phá Trận','0:vertical .20:over .31:overhead .44:overhead .55:axe .70:kneel .86:kneel 1:deep','stone'),
 q('Bạch Long Xuất Hải / khai','0:vertical .18:chamber .32:lowright .55:pierceUp .73:skyl .89:opened 1:opened','scale')
]
const G=[
 q('Ngân Long','0:rest .18:vertical .32:mask .43:mask .55:spear .73:hold .89:draw 1:vertical','needle'),
 q('Trúc Long','0:rest .18:vertical .35:pull .44:lead .55:backcast .74:other .89:check 1:vertical','recoil'),
 q('Lam Long','0:rest .18:vertical .37:scabbard .55:pierceUp .72:skyr .87:over 1:vertical','rising'),
 q('Huyết Long','0:rest .18:strong .35:backhigh .46:overhead .55:axe .76:kneel .88:deep 1:close','stone'),
 q('Kim Long','0:rest .18:talon .33:opened .44:pull .55:returnSlash .73:fanExit .88:skyr 1:check','fan'),
 q('Tử Long','0:rest .20:seal .35:moon .44:scabbard .55:returnSlash .75:check .88:skyr 1:vertical','moon'),
 q('Viêm Long','0:rest .16:strong .33:overhead .44:overhead .55:axe .71:kneel .88:kneel 1:anchor','stone'),
 q('Bạch Long','0:rest .16:seal .35:vigil .45:talon .55:pierceUp .74:skyr .88:over 1:vertical','prayer')
]
const second={
 '3f':q('Song Liên / phản','0:follow .25:moon .36:moon .55:returnSlash .72:other .88:check 1:draw','pair'),
 '3r':q('Liên Hoàn / chém trả','0:deep .19:scabbard .38:scabbard .55:riseLine .595:pierceUp .76:skyr .91:over 1:vertical','rising'),
 '7f':q('Nghịch Lân / bổ','0:skyr .25:backhigh .40:overhead .55:axe .74:deep .86:kneel 1:close','stone'),
 '7r':q('Bạch Long Xuất Hải / thu','0:opened .22:pull .39:pull .55:returnSlash .75:other .87:lowright 1:draw','moon')
}
export function bladeDance(a,match){
 if(a.state!=='skill'||!match.radius||a.reiCarry)return null
 const f=a.form||'r',k=a.weapon|0;if(k<0||k>7||!['f','g','r'].includes(f))return null
 return a.chain&&second[k+f]||(f==='f'?F:f==='g'?G:R)[k]
}
export const sampleDance=(seq,a)=>interpolateDrawings(seq.keys,beat(a))
