// Illustrated backdrops for the six outings. In portrait the play area is
// -200…200 by 0…711. The rest of the landscape continues off both sides.
const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
const place = (x, y, art, scale = 1, flip = 1, rotate = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale * flip} ${scale})">${art}</g>`;
const shape = (d, fill, stroke, w = 2) =>
  `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`;
const line = (d, color, w = 2) => shape(d, 'none', color, w);
const oval = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const fade = (opacity, art) => `<g opacity="${opacity}">${art}</g>`;
const stops = (colors) => colors.map((c, i) => `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('');
const wash = (name, top, bottom, colors) => `<linearGradient id="edLand-${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${bottom}">${stops(colors)}</linearGradient>`;
const glow = (name, c) => `<radialGradient id="edLand-${name}"><stop stop-color="${c}" stop-opacity=".8"/><stop offset=".46" stop-color="${c}" stop-opacity=".26"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const ink = name => `url(#edLand-${name})`;
const strip = (name, y) => rect(-1500, y, 3000, 1750-y, ink(name));
const sky = (name, palette, horizon = 290) => `<defs>${wash(name, -40, horizon, palette)}</defs>` + strip(name,-850);
const cloud = shape('M-60 3Q-76 2 -71 -8Q-66 -18 -49 -17C-50 -33 -33 -43 -18 -36C-5 -68 38 -54 34 -24C52 -33 65 -21 64 -10Q85 -6 77 2Q67 8 -60 3Z','#fff')
  + shape('M-66 0Q-32 -4 -13 -2Q6 -3 9 -14Q15 -5 39 -7Q61 -9 67 1Q21 8 -66 0','#deeff6');
const clouds = specs => fade(.84, [[-618,114,1.5],[-365,191,1.2],...specs,[367,123,1.55],[653,160,1]].map(([x,y,s],i)=>place(x,y,cloud,s,i%2 ? -1:1)).join(''));
const birds = line('M-16 -4Q-5 -5 0 4Q5 -6 16 -5 M18 -15Q25 -15 28 -10Q31 -17 38 -16','#5e8ab4',2.6);
const sun = fade(.25, dot(0,0,48,'#fff8b2')) + repeat(12,i=>place(0,0,line('M0 -34V-43','#fff3a3',4),1,1,30*i))
  + dot(0,0,28,'#ffce47') + dot(-1,-2,25,'#ffe467') + line('M-18 -8Q-14 -18 -6 -19','#fff6aa',4);
const shine = shape('M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10','#fff');
const sprig = color => shape('M-17 1Q-14 -6 -19 -13Q-9 -12 -6 -5Q-8 -16 -1 -22Q5 -16 4 -7Q8 -17 21 -16Q12 -8 14 -1Z',color);
const flower = (color) => repeat(5,i=>place(0,0,oval(0,-6,3.8,5.5,color),1,1,i*72)) + dot(0,0,4.1,'#ffbb35') + dot(-1,-1,1.5,'#ffe895');
const bouquet = place(4,0,sprig('#318f64'),.86) + line('M-6 -3Q-3 -18 -7 -29M-3 -4Q2 -15 13 -20','#377d52',3)
  + place(-7,-28,flower('#fffceb')) + place(14,-22,flower('#ff8a99'),.78);
const meadowFloor = (name,y,top='#c9ec84',bottom='#5dcc83') =>
  `<defs>${wash(name,y,790,[top,'#a4e379',bottom])}</defs>` + strip(name,y)
  + fade(.22, shape(`M-1500 ${y+30}Q-500 ${y-80} -140 ${y+29}T590 ${y+36}T1500 ${y}V${y+63}Q640 ${y+85} 121 ${y+77}T-500 ${y+67}T-1500 ${y+100}Z`,'#fffcca'))
  + fade(.36, repeat(33,i=>{
    const x=(i*247 % 1265)-632, yy=y+40+((i*101+i*i*29)%470);
    return place(x,yy,sprig(i%3 ? '#6cbb61':'#e6f797'),.3+(i%4)*.095);
  }));
const meadowEdges = () => [[-192,533,.81],[-156,668,.91],[186,479,.68],[190,614,1.2],[329,580,1.5],[-412,394,.73],[586,440,.9],[-307,551,1.12],[-233,795,1.6],[158,762,1.3]]
  .map(([x,y,s],i)=>place(x,y,bouquet,s,i%2?-1:1)).join('')
  + [[-186,718,1.6],[-198,623,1.1],[165,699,1.4],[201,678,1.7],[240,430,1.4],[-240,447,.76],[411,521,.96],[-519,520,1]]
  .map(([x,y,s],i)=>place(x,y,sprig(i%2?'#5cb95b':'#459e61'),s)).join('');
const hill = (y,c) => shape(`M-1500 ${y}Q-960 ${y-70} -612 ${y-11}T-256 ${y-29}Q-160 ${y-45} -53 ${y-8}T180 ${y-40}Q274 ${y-80} 399 ${y-30}T707 ${y-30}T1500 ${y-40}V1750H-1500Z`,c);
const crown = 'M-47 -2Q-65 -14 -50 -31Q-55 -50 -31 -53Q-23 -78 1 -68Q22 -80 37 -56Q64 -52 55 -26Q72 4 41 10Q24 27 9 14Q-4 25 -23 13Q-43 18 -47 -2Z';
const tree = (light,mid,dark) => oval(4,0,46,8,dark)
  + place(0,-60,shape(crown,mid,dark,2.4) + shape('M-49 -30Q-50 -52 -29 -50Q-24 -74 1 -65Q29 -75 35 -50Q54 -50 53 -31Q44 -48 25 -34Q13 -17 -2 -29Q-16 -11 -26 -24Q-40 -14 -49 -30Z',light)
   + line('M-21 -46q1 -6 10 -7 M10 -41q1 -6 7 -7 M29 -15q4 -4 9 -1 M-41 -8q3 -4 10 -3',mid,3))
  + shape('M-10 0Q-4 -34 -9 -52L-26 -68Q-28 -74 -22 -72L-5 -60L-5 -81Q-1 -88 2 -82L4 -53L20 -64Q27 -68 24 -61L5 -42L11 0Z','#ae6d43','#764945',2)
  + line('M-3 -7L-1 -25M-3 -37L-2 -43','#d99c64',3);
const orchard = tree('#a2df64','#6bc45a','#449a59');
const farTree = tree('#afea98','#86d899','#62bc92');
const fir = (a,b) => rect(-4,-20,8,20,'#966754',2)
  + shape('M-27 -14Q-12 -32 -13 -36L-22 -34Q-12 -48 -11 -55L-16 -54L-2 -88Q0 -94 3 -88L19 -55L12 -56Q14 -47 24 -34L14 -36L28 -13Q2 -4 -27 -14Z',a)
  + shape('M0 -85L19 -55L12 -56Q14 -47 24 -34L14 -36L28 -13Q7 -7 -4 -11L6 -33L-3 -30L5 -53L-2 -50Z',b);
const ridge = (y,art) => repeat(19,i=>place(-722+83*i,y+(i*17%20),art,.68+(i*127%49)*.01));
const flicker = (x,y,s,d=0) => place(x,y,`<g class="edLandSpark" style="animation-delay:-${d}s">${shine}</g>`,s);

// Water lilies and the letter choices sit in the open water.
function pond() {
  const reed = line('M0 0Q5 -32 -6 -70M5 0Q3 -40 14 -58','#3c8b53',4)
    + line('M-6 -70L-11 -99M14 -58L20 -78','#693e32',11)
    + line('M-7 -76L-11 -98M15 -62L20 -78','#ad6d42',7)
    + line('M-10 -85L-13 -94M17 -68L19 -74','#e1a366',2)
    + shape('M-8 3Q-16 -39 -36 -46Q-19 -48 -8 -33Q-13 -62 -27 -72Q-4 -68 2 -17Q12 -43 37 -48Q21 -36 10 2Z','#6fc745','#357d4d',2)
    + line('M-6 -3Q-11 -30 -23 -35M5 -4Q9 -21 18 -29','#b9ee70',3);
  const dragonfly = oval(-11,-8,13,5,'#f4ffff')+oval(10,-8,12,5,'#e8ffff')+oval(-8,2,10,4,'#ffeccb')+oval(10,2,10,4,'#ffeccb')+line('M0 -8v23','#418fa0',5)+dot(0,-10,5,'#356f95');
  const waterBloom = oval(0,1,30,5,'#319eb1')+shape('M-4 -2Q-24 -2 -27 -18L-13 -14Q-12 -24 -8 -26L0 -18L8 -26Q14 -22 13 -14L27 -18Q21 0 -4 -2Z','#fa88b1','#cb6097',1.8)
    + shape('M-15 -3Q-5 -4 0 -26Q11 -18 12 -3Z','#ffcbda')+oval(1,-4,8,2.4,'#ffd455');
  return sky('pondSky',['#75d7fa','#a5edff','#fff9ce']) + clouds([[-136,129,.88],[99,167,.72],[205,113,.97]])
    + place(134,101,sun,.73) + hill(259,'#a0e7a7') + ridge(275,place(0,0,farTree,.52))
    + place(-207,273,orchard,1.44)+place(196,280,orchard,.85,-1)
    + hill(296,'#79c663') + `<defs>${wash('pond',278,760,['#81eddf','#47cde2','#3694d9'])}</defs>`
    + strip('pond',279)
    + shape('M-1500 273H1500V298Q797 315 448 284T145 284Q75 286 7 280T-121 285T-438 290T-1500 296Z','#b5e464')
    + line('M-258 291Q-175 297 -94 285T84 287T306 282','#e5fac1',4)
    + fade(.23,shape('M-450 288Q-244 306 -128 289L-148 302L-99 310L-160 319L-125 326L-205 333L-300 318Z M95 287Q237 268 353 285L265 341L177 337L212 322L125 319L167 308Z','#24a486'))
    + fade(.42,repeat(48,i=>{
      const x=(i*236%1267)-633,y=305+((i*97+i*i*23)%490),w=12+i*83%35;
      return line(`M${x} ${y}q${w/2} 4 ${w} 0`,i%4?'#cafffd':'#1795b9',1.6+(i%4)*.43);
    }))
    + fade(.31,line('M-123 387q16 3 35 0m-12 6q13 2 23 0 M34 483q23 4 44 0m-9 8q14 2 28 0 M-111 566q20 4 41 -1 M-28 643q21 3 41 -1','#cafffd',3))
    + place(-137,199,dragonfly,.72,1,-27)
    + [[-181,308,.95],[193,323,.87],[242,354,1.16],[-195,585,.92],[191,714,1.63],[-208,724,1.34],[366,591,1.2],[-409,475,1.3],[-606,365,1.5],[566,344,.95]]
     .map(([x,y,s],i)=>place(x,y,oval(0,4,46,7,'#2aaeb2')+reed,s,i%2?-1:1)).join('')
    + place(-134,313,waterBloom,.68) + place(170,609,waterBloom,.9)
    + place(-162,690,waterBloom,1.16) + place(277,362,waterBloom)
    + [[-112,330,.48,1],[138,358,.54,1.8],[-169,470,.57,.3],[158,654,.67,2.4],[105,300,.4,2],[366,426,.8,.5],[-265,381,.6,1.2]]
      .map(args=>flicker(...args)).join('');
}

function beach() {
  const palm = shape('M-17 0Q0 -68 43 -151L58 -151Q23 -65 14 1Z','#c77b49','#915843',2.5)
    + shape('M-13 -1Q-1 -67 45 -149L49 -147Q10 -64 2 -3Z','#f3ac62')
    + line('M-9 -27q12 5 25 2M-1 -59q13 6 26 3M11 -86q8 5 21 4M20 -110q10 4 20 4M33 -135q9 5 17 4','#a7603b',3)
    + place(50,-144,[58,-65,18,-24,-21,19].map((ang,j)=>place(0,0,
      shape('M-3 -3Q46 -47 88 20Q70 9 59 9L51 -4L50 7L37 6L29 -6L30 6L0 9Z',j%2?'#6fc855':'#52b973','#29896b',2.2)
      + line('M5 -1Q32 -15 63 2','#a3e25f',3.8),j>=4?.76:.92,j%2?1:-1,ang)).join('')
      +dot(6,10,10,'#945533')+dot(-9,6,9,'#bc7043')+dot(-4,16,8,'#aa6136'))
    + place(1,1,sprig('#65b852'),1.8);
  const boat = shape('M-23 -6H24L15 1H-15Z','#ca6355') + line('M-2 -6V-48','#977061',2.5) +
    shape('M-5 -44L-22 -10H-5Z M1 -40Q15 -30 23 -10H1Z','#fffcf1') + shape('M-3 -51L11 -48L-3 -43Z','#ff7456');
  const island = oval(0,0,98,9,'#ffe594')+place(-23,-2,palm,.43)+place(20,-3,palm,.32,-1)+place(0,0,sprig('#64bc68'),2);
  const shoreline = 'M-1500 338 Q-780 383 -291 348 C-195 330 -192 367 -116 354 S-31 370 36 357 S104 329 168 350 S284 332 377 351 T1500 352';
  return sky('coast',['#58ceff','#8feaff','#fff4ba'],250) + place(111,126,sun,1.15)
    + clouds([[-91,159,.74],[186,176,.84],[-238,94,.83]]) + place(-40,194,birds,.77)
    + `<defs>${wash('ocean',250,356,['#26a8d7','#44d9e7','#95f3e5'])}${wash('sand',345,790,['#ffe3a4','#ffdd8d','#ffc468'])}</defs>`
    + strip('ocean',248) + place(192,251,island,.87) + place(-485,251,island,1.16)
    + place(-88,269,boat,.82) + place(348,271,boat,.7,-1)
    + fade(.65, repeat(18,i=>line(`M${(i*173%824)-412} ${263+i*23%65}q13 4 35 0`,'#fafff0',2.7)))
    + line(shoreline,'#fffef7',18)
    + shape(shoreline+'V1650H-1500Z',ink('sand')) + line(shoreline,'#ffce82',5)
    + fade(.56,line('M-204 329q18 0 38 6t35 3m110 3q22 6 44 0m77 -20q24 -3 51 7M-107 300h26m-13 10h23','#fff',3.8))
    + fade(.6,repeat(48,i=>place(i*167%960-480,371+i*149%460,
       oval(0,0,3.9,2.1,'#ecad57') + oval(7,-4,1.8,1.3,'#fffbd4') + oval(10,1,2.4,1.4,'#e9ad5e'),.5+(i%5)*.15)))
    + place(-224,332,palm,1.37) + place(335,368,palm,1.22,-1)
    + [[-170,560],[-185,582],[-176,608],[-201,635],[209,432],[191,455],[186,478],[172,499]].map(([x,y],i)=>place(x,y,
       oval(0,0,6,8,'#f4ba69')+dot(0,-12,2.8,'#f4ba69')+dot(-6,-10,2.3,'#f4ba69')+dot(6,-10,2.3,'#f4ba69'),1,1,i%2?-8:31)).join('')
    + place(-232,732,sprig('#64b877'),4.2) + place(211,749,sprig('#389e77'),5,-1)
    + flicker(101,280,.72,1.4) + flicker(86,290,.43,.2) + flicker(-142,302,.55,2);
}

function railway() {
  const peak = shape('M-178 0L-19 -175Q-3 -193 13 -175L168 0Z','#829ed2')
    + shape('M-1 -181L168 0H6L-15 -41L9 -52L-17 -85L6 -93L-13 -135Z','#627fba')
    + shape('M-68 -121L-19 -175Q-3 -193 13 -175L67 -114L31 -126L25 -109L-3 -134L-23 -111L-32 -126Z','#f9ffff')
    + shape('M-7 -181Q4 -186 13 -175L67 -114L31 -126L25 -109L-3 -134L12 -130Z','#d4efff');
  const spruce= fir('#319a82','#267d76');
  const rail = `<defs><pattern id="edLand-sleepers" width="41" height="29" patternUnits="userSpaceOnUse" x="0" y="342">
    <path d="M12 2H30L33 27H7Z" fill="#a36146" stroke="#744439" stroke-width="2"/>
    <path d="M11 20H28M13 24H24" stroke="#d18b52" stroke-width="2"/>
    <circle cx="20" cy="18" r="2" fill="#573c48"/></pattern></defs>`
    + rect(-1500,345,3000,23,'#928085')
    + rect(-1500,342,3000,29,ink('sleepers'))
    + rect(-1500,350,3000,10,'#363352') + rect(-1500,351,3000,5,'#75799d') + rect(-1500,351,3000,2.6,'#ecf5ff');
  const tunnel = shape('M-88 0V-60Q-90 -168 1 -166Q87 -167 90 -60V0Z','#9598b3','#615c88',4)
    + shape('M-63 0V-60Q-65 -138 0 -139Q65 -138 65 -60V0Z','#454461','#676486',4)
    + line('M-88 -41H-64M64 -41H90M-86 -87L-63 -84M64 -84L87 -87M-70 -132L-51 -118M50 -118L71 -132M-28 -160L-20 -136M28 -160L20 -136','#757898',4);
  return sky('alpine',['#65c4f7','#afeaff','#fffbda'])
    + place(-97,113,sun,.73) + clouds([[-182,142,1],[82,110,.62],[236,175,1.12]])
    + place(-302,304,peak,1.24) + place(-54,281,peak,.61)+place(125,301,peak,.96)
    + place(424,316,peak,1.33)+place(-584,313,peak,.74)
    + hill(288,'#93cbe0') + hill(315,'#69c2ad')
    + ridge(325,fir('#56b19b','#4ca598')) + ridge(345,place(1,0,spruce,.76))
    + place(-198,350,spruce,1.58)+place(202,350,spruce,1.31) + place(-159,350,spruce,.88)
    + meadowFloor('railMeadow',330,'#cfeb79','#77cd5c')
    + place(-330,351,tunnel,.96) + place(282,352,spruce,1.88)
    + rail + meadowEdges();
}

function forest() {
  const trunk = shape('M-71 48L-64 -473Q-18 -305 13 -284Q29 -271 61 -320L95 -384L93 -336Q74 -269 23 -240Q-7 -187 12 -82Q19 -6 76 12L51 17L3 1L14 21L-38 11Z','#152446')
    + shape('M-50 -430Q-18 -305 13 -284Q29 -271 61 -320L95 -384L93 -336Q74 -269 23 -240Q-7 -187 12 -82Q19 -6 76 12Q-6 2 -14 -107Q-19 -240 4 -262Z','#293961')
    + line('M-24 -42Q-37 -102 -22 -201M-7 -55Q-1 -26 6 -20M1 -275Q22 -236 75 -328','#30476c',4);
  const leaves = (x,y,s) => place(x,y,shape(crown,'#114466')+place(0,-16,shape(crown,'#123454'),.9)
    + line('M27 -19q2 -5 10 -3 M2 -7q3 -3 6 -1M-11 -21q4 -5 10 -3','#266085',2.5),s);
  const moon = dot(0,0,76,ink('silver'))+shape('M4 -35C-6 -16 -4 14 33 13A36 36 0 1 1 4 -35Z','#fff8bc');
  const bug = dot(0,0,25,ink('lantern')) + oval(-3,-4,3,1.9,'#9de2e7') + oval(3,-4,3,1.9,'#9de2e7')
    + dot(0,0,3.3,'#fffb99') + dot(-.5,-.6,1.8,'#fff');
  const mushroom = rect(-5,-22,11,23,'#b3b9f2',4)
    + shape('M-19 -14C-23 -41 22 -39 20 -14C18 -9 -17 -10 -19 -14Z','#af7fdc','#282857')
    + dot(-6,-23,3.9,'#e8d0ff')+dot(6,-26,2.3,'#e8d0ff')+dot(10,-18,2.3,'#e8d0ff');
  return sky('night',['#141b47','#293d83','#4673af'],597)
    + `<defs>${glow('silver','#a7e8ff')}${glow('lantern','#deff62')}${wash('brook',522,790,['#285d80','#253960','#152849'])}</defs>`
    + repeat(104,i=>{
      const x=(i*163)%1019-510, y=(i*91)%780-360;
      return fade(.2+i%4*.14,dot(x,y,1+i%3*.22,'#b6eaff'));
    })
    + place(-16,111,moon,.87,1,-14)+flicker(27,115,.55,1)+flicker(67,137,.66,1.9)+flicker(85,111,.45,.4)
    + hill(514,'#305392') + hill(556,'#285083')
    + ridge(573,place(0,0,fir('#204370','#204370'),1.17))
    + strip('brook',549)
    + fade(.23,oval(0,574,145,14,'#66d2bd')+oval(0,586,110,9,'#66d2bd')+oval(-10,600,75,6,'#66d2bd'))
    + [-611,-506,-329,-222,227,305,496,622].map((x,i)=>place(x,548,trunk,i%2?.96:1.16,x<0?1:-1)).join('')
    + place(-179,565,trunk,1.26)+place(183,584,trunk,1.35,-1)
    + [[-403,164,2.2],[-289,206,1.6],[-170,206,1.15],[-204,126,1.34],[-181,45,1.3],[-105,83,1.28],[111,80,1.39],[178,228,1.45],[215,174,1.6],[164,112,1.3],[227,56,1.7],[328,192,1.85],[417,152,2.2],[538,179,1.62],[635,198,1.81],[-602,132,1.85],[-511,180,1.9]]
      .map(args=>leaves(...args)).join('')
    + hill(652,'#132949') + hill(705,'#111f40')
    + [[-215,558,1.45],[185,573,1.27],[-177,645,1.25],[221,663,1.3],[-356,604,1.43],[462,588,1.24]].map(([x,y,s])=>leaves(x,y,s)).join('')
    + place(168,599,mushroom,1.17) + place(138,610,mushroom,.77) + place(-163,563,mushroom,.9)
    + repeat(20,i=>place((i*127%650)-325,627+(i*53%132),sprig(i%2?'#1b5774':'#114660'),.6+(i%4)*.32))
    + [[-145,292,.86],[152,331,.78],[-161,466,1.06],[-123,511,.55],[142,497,.95],[128,207,.63],[178,430,.67],[-114,636,.65],[91,607,.83],[-292,347,1.24],[288,388,1.18],[-470,517,.94],[519,324,1.35]]
    .map(([x,y,s],i)=>place(x,y,`<g class="edLandSpark" style="animation-delay:-${i*.39}s">${bug}</g>`,s)).join('');
}

const fence = (x,y,n,s) => place(x,y,
  rect(0,-21,n*21,7,'#da9e63',2)+rect(0,-10,n*21,6,'#c98c55',2)
  + repeat(n,i=>place(10+i*21,0,shape('M-6 2V-25L0 -32L6 -25V2Z','#ffe9c5','#bf8755',1.7)+dot(0,-17,1.4,'#b78351'))),s);

function village() {
  const roof = (shade) => rect(-23,-30,46,30,'#ffefd4',2)+rect(9,-50,8,20,'#cf846e')
    + shape('M-29 -28L-6 -51L21 -47L30 -27Z',shade) + shape('M-27 -28L-7 -50L13 -27Z','#ffe2be')
    + rect(-12,-18,9,18,'#ba8b83',3)+rect(4,-19,10,10,'#8bc8de',2)+dot(-7,-35,4,'#94cddd');
  const balloon=rect(-7,33,14,11,'#ac7552',2)+line('M-6 35L-11 18M6 35L11 18','#986961',1.6)
    + shape('M-9 23C-19 11 -31 0 -31 -14A31 31 0 0 1 31 -14C31 0 19 11 9 23Z','#fa785a','#d95051',2)
    + shape('M-6 22C-22 0 -31 -37 -4 -45C-13 -40 -15 -17 -2 22Z M6 22C22 0 31 -37 4 -45C13 -40 15 -17 2 22Z','#fff1c1')
    + rect(-11,19,22,6,'#ef9944',3);
  return sky('postSky',['#99dbff','#ffe6c2','#fff2bc'],263) + clouds([[-186,152,1.23],[129,114,.71],[99,177,.53]])
    + place(-112,133,balloon,.9,1,8) + place(141,158,birds,.69)
    + hill(269,'#a8d8b6')+hill(294,'#79c198')
    + fade(.78,repeat(18,i=>place(i*68-575,285+9*Math.sin(i*2.7),roof(['#ee9684','#858dc7','#65b2ac'][i%3]),.53+(i%3)*.08,i%2?-1:1)))
    + hill(328,'#94d068') + place(221,310,orchard,1.19) + place(-232,318,orchard,1.73)
    + fence(-359,332,13,.91) + fence(117,329,13,.92)
    + meadowFloor('postLawn',320)
    + shape('M-96 326C-115 437 47 398 61 526C72 612 -125 658 -132 940V1750H98V940C-52 708 164 618 108 500C60 397 -81 421 -82 326Z','#f6da94')
    + line('M-89 348Q-93 379 -61 395 M93 521Q106 549 79 586 M-33 698L-12 664','#ffe7af',6)
    + place(-352,402,orchard,1.46)+place(355,454,orchard,1.75,-1)
    + meadowEdges();
}

function picnic() {
  const shadeTree=tree('#7fd554','#50b777','#228f72');
  const cloth = 'M-170 385Q-181 385 -182 396L-191 600Q-191 614 -177 615H177Q191 615 191 600L182 397Q181 385 169 385Z';
  const pennants = line('M-263 36Q9 145 263 36','#865940',2.6)
    + repeat(15,i=>{
      const x=(i-7)*31;
      return place(x,90.5-(x*x*.00079),shape('M-11 0L0 22L11 0Z',['#ff816e','#ffcd49','#48c6b0','#ae97e4'][i%4])
      + line('M-9 3H9','#fff6df',1.3),1,1,-x*.089);
    });
  return sky('parkSky',['#65d2ff','#a9edf5','#fffed4'])+clouds([[-122,169,.75],[135,176,.83]])
    + hill(293,'#9adc90')+ridge(322,place(0,-15,farTree,.65))
    + hill(348,'#6fbe70')+meadowFloor('parkLawn',314,'#cde979','#60ba6a')
    + place(-230,344,shadeTree,2.32)+place(243,337,shadeTree,2.65,-1)+place(-453,373,orchard,1.54)+place(527,339,orchard,1.35)
    + pennants + meadowEdges()
    + place(-156,359,bouquet,.84)+place(181,361,bouquet,1.23)
    + `<defs><pattern id="edLand-gingham" width="40" height="40" patternUnits="userSpaceOnUse" x="-20" y="380">
        <rect width="40" height="40" fill="#fff1da"/>
        <path d="M0 0H20V40H0Z M20 0H40V20H20Z" fill="#ffac9a"/>
        <path d="M0 0H20V20H0Z" fill="#ee645f"/>
      </pattern></defs>`
    + fade(.34,place(0,8,shape(cloth,'#417e58')))
    + repeat(25,i=>line(`M${i*14.5-174} 610l-1 10m4 -10l1 11`,i%2?'#c7454b':'#fff5d9',2.6))
    + shape(cloth,ink('gingham'),'#ad4047',3)
    + '<path d="M-166 392Q-175 392 -175 401L-184 596Q-184 608 -174 608H174Q184 608 184 596L175 401Q175 392 166 392Z" fill="none" stroke="#fffaf4" stroke-width="2.5" stroke-dasharray="6 6"/>';
}

const outings = [pond, beach, railway, forest, village, picnic];
export function scenery(n) {
  const draw = outings[n-1] ?? pond;
  return `<g aria-hidden="true" pointer-events="none" stroke-linecap="round" stroke-linejoin="round">
    <style>@media (prefers-reduced-motion:no-preference){.edLandSpark{animation:edLandBlink 3.1s ease-in-out infinite alternate}}@keyframes edLandBlink{from{opacity:.42}to{opacity:1}}</style>
    ${draw()}
  </g>`;
}
