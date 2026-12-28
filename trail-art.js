// Drawings for Ed's Trail. The same objects appear on the map and in play.
import { INK } from './ed.js';
import { STAR } from './dig.js';
import { print } from './stage.js';
import { picture } from './pictures.js';
export const edge = 'stroke="'+INK+'" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"';
export const at = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
export const label = (str,x,y,size=24,fill=INK) => `<text x="${x}" y="${y}" fill="${fill}" font-family="Lilita One" font-size="${size}" text-anchor="middle">${str}</text>`;
export const disk = (r,color) => `<circle r="${r}" fill="${color}" ${edge}/>`;
export const card = (x,y,w,h,fill='#FFF8D9',r=18) => `<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${edge}/>`;
export const sparkle = '<path d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12" fill="#FFFBD4"/>';
export const apple = `<path d="M0 -11C-20 -28 -30 -2 -14 16Q-9 22 0 19Q9 22 14 16C30 -2 20 -28 0 -11" fill="#FF5553" ${edge}/><path d="M-1 -11Q-2 -20 3 -26" ${edge} fill="none"/><path d="M0 -17Q10 -30 18 -24Q15 -12 0 -17Z" fill="#A5DF4F" ${edge}/><path d="M-13 2 Q-16 -4 -10 -7" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>`;
export const pad = `<ellipse cy="13" rx="79" ry="61" fill="#087D9B" opacity=".48"/><path d="M-39 2 L-72 25 A76 57 0 1 0 -70 -25 Z" fill="#47AB62" ${edge}/><path d="M-42 -4 L-72 17 A76 56 0 1 0 -69 -30 Z" fill="#ACED69" ${edge}/><path d="M35 -45Q49 -41 58 -30" stroke="#E9FFAC" stroke-width="8" fill="none" stroke-linecap="round"/>`;
const frog = `<g ${edge} fill="#68D769"><ellipse cy="4" rx="37" ry="29"/><circle cx="-19" cy="-18" r="15"/><circle cx="19" cy="-18" r="15"/><path d="M-36 -5 Q-34 30 0 28 Q34 30 36 -5" stroke="none"/><path d="M-13 5Q0 19 13 5" fill="none"/></g><g fill="${INK}"><circle cx="-18" cy="-18" r="5"/><circle cx="18" cy="-18" r="5"/></g><g fill="#FC968A"><circle cx="-24" cy="4" r="5"/><circle cx="24" cy="4" r="5"/></g>`;
export const shell = `<path d="M-29 38L-61 3Q-78 -24 -57 -30Q-58 -54 -35 -53Q-24 -74 -1 -61Q21 -76 36 -54Q58 -55 57 -32Q81 -20 59 5L29 38Z" fill="#FF89A0" ${edge}/><path d="M-45 -25L-9 27M-22 -46L-5 21M4 -49V19M26 -46L7 20M48 -24L14 28" fill="none" stroke="#C54B76" stroke-width="5"/><path d="M-67 20 Q-61 61 0 60Q61 61 67 20Q0 -8 -67 20Z" fill="#F97DA1" ${edge}/><ellipse cy="23" rx="58" ry="16" fill="#963B67"/>`;
export const pearl = `<circle r="29" fill="#B1DDFB" ${edge}/><circle cx="-3" cy="-5" r="21" fill="#FFF2FF"/><circle cx="-9" cy="-13" r="7" fill="white"/>`;
export const envelope = `${card(0,0,142,90,'#FFE6A0',9)}<path d="M-68 41L-13 -2H13L68 41" fill="#FFFAE4" ${edge}/><path d="M-69 -39L-8 4Q0 9 8 4L69 -39" fill="#FFF9DE" ${edge}/><path d="M0 19C-36 -4 -6 -18 0 -6C6 -18 36 -4 0 19" fill="#FF6373" ${edge}/>`;
export const house = (color,id) => `${card(0,8,148,148,'#FFE7A6',12)}${card(41,-75,23,48,color,4)}
 <path d="M-85 -49 L-5 -110Q0 -114 5 -110L85 -49L75 -35L0 -86L-75 -35Z" fill="${color}" ${edge}/>
 ${card(0,12,124,114,'#FFFCED',15)}${at(0,10,.85,picture(id))}${card(0,-62,51,9,INK,4)}`;
const wheel = `${disk(12,'#6B6291')}${disk(4,'#FFD56D')}`;
export const engine = `${card(23,-49,56,75,'#FF5751',8)}${card(22,-95,73,16,'#FFD247',6)}${card(21,-62,34,31,'#A4F4FF',6)}
 ${card(-37,-62,19,44,'#674F94',3)}${card(-37,-84,28,12,'#FFB342',4)}${card(-24,-31,71,44,'#48C9E4',13)}${card(-1,-13,126,17,'#FFDA57',5)}
 ${[-40,-6,31].map(x=>at(x,0,1,wheel)).join('')}`;
export const wagon = `${card(0,-41,73,68,'#FFBE55',8)}${card(0,-44,64,60,'#FFF5DB',6)}${at(-21,0,.83,wheel)}${at(21,0,.83,wheel)}`;
const bug = `<path d="M-6 2 Q-71 -15 -41 -34Q-16 -50 0 -7Q15 -54 42 -34Q67 -13 6 1" fill="#98F6FF" ${edge}/><path d="M-11 -24l-9 -16m31 16l9 -16" ${edge}/>${at(0,14,1,disk(23,'#FFF253'))}${at(0,-9,1,disk(22,'#5D5095'))}<path d="M-8 -14v4m16 -4v4M-5 -3Q0 2 5 -3" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/>`;
const basket = `<path d="M-34 0Q-25 -76 0 -60Q25 -76 34 0" fill="none" stroke="#814A34" stroke-width="10"/>${at(-21,-14,1.1,apple)}${at(17,-16,1.1,apple)}<path d="M-55 -6H55L44 36H-44Z" fill="#E49A43" ${edge}/><path d="M-40 13H40M-25 0L-22 33M0 0V33M25 0L22 33" stroke="#AA5B31" stroke-width="4"/>${card(0,-8,114,16,'#FFE380',6)}`;
export const icons = [
 at(0,19,.67,pad)+at(1,-6,1,frog),
 at(0,1,.72,shell+at(0,0,1,pearl)),
 at(0,26,.8,engine),
 at(0,0,.98,bug)+at(36,16,1,sparkle)+at(-35,27,.7,sparkle),
 at(0,0,.72,envelope),at(0,8,.86,basket)];
export const mapIcon = `<svg aria-hidden="true" viewBox="0 0 48 48"><g ${edge}><path d="M3 10L17 4L31 10L45 4V38L31 44L17 38L3 44Z" fill="#8DDF79"/><path d="M17 4V38L31 44V10Z" fill="#FFE478"/><path d="M10 35Q11 20 27 27" fill="none" stroke-dasharray="3 6" stroke-width="3"/><path d="M33 31C30 26 22 20 22 14A11 11 0 0 1 44 14Q44 20 33 31Z" fill="#FF5A69"/><circle cx="33" cy="14" r="4" stroke="none" fill="#fff"/></g></svg>`;

export function mapGround() {
 const land = 'M-120 98C-12 77 71 54 182 109 Q246 162 182 235 Q156 275 225 327 C259 382 213 435 177 472 Q153 502 193 545 C272 678 126 725 16 700 Q-91 732 -180 667 C-224 617 -199 561 -184 527 Q-156 481 -213 433 Q-270 367 -186 315 Q-138 265 -192 210 Q-222 138 -120 98Z';
 const trail = 'M-94 185 Q0 110 94 185 C166 221 163 320 94 376 Q-2 315 -94 376 C-162 420 -152 504 -94 563 Q0 503 94 563';
 const trees = [[0,210],[-164,385],[174,513],[11,608],[-15,590],[142,325],[-153,288],[155,645],[-64,660]];
 return `<rect x="-1800" y="-1200" width="3600" height="3000" fill="#69D3EF"/>
 ${Array.from({length:41},(_,i)=>`<path d="M${i*167%852-426} ${i*113%934-110} q12 7 25 0q11 7 22 0" stroke="#A0ECF8" fill="none" stroke-width="4" stroke-linecap="round"/>`).join('')}
 <path d="${land}" fill="#92D970" stroke="#BBF0E4" stroke-width="45"/><path d="${land}" fill="#93D96F" stroke="#FFE9A3" stroke-width="26"/>
 <path d="M-198 413C-116 526 -57 440 4 475Q128 515 198 418Q144 482 194 551Q277 745 0 680Q-264 733 -171 514Z" fill="#ACDF68"/>
 <path d="${trail}" fill="none" stroke="#BD8846" stroke-width="33"/><path d="${trail}" fill="none" stroke="#FFE6A3" stroke-width="27"/><path d="${trail}" fill="none" stroke="#D09B4C" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="5 11"/>
 ${trees.map(([x,y],i)=>at(x,y,.8+i%3*.19,'<ellipse cy="28" rx="17" ry="6" fill="#358B54" opacity=".45"/><path d="M0 14V26" stroke="#8F5030" stroke-width="7"/><path d="M0 -20L-14 4H-8L-18 19H18L8 4H14Z" fill="#2D9965" stroke="#287355" stroke-width="2.8"/><path d="M0 -19L-13 3H-6L-15 16H0Z" fill="#6BC75D"/>')).join('')}
 ${Array.from({length:25},(_,i)=>at(i*87%328-164,121+i*101%535,.55+i%4*.12,'<path d="M-6 -4L-3 1M4 1L7 -5" stroke="#489A55" stroke-width="3" fill="none" stroke-linecap="round"/>')).join('')}`;
}
export const stops = [[-94,185],[94,185],[94,376],[-94,376],[-94,563],[94,563]];
export function stopIcon(i,name,done) {
 const color=['#68DEEC','#FFE393','#99DAFC','#294282','#FFDC89','#9AE3BC'][i];
 return `<ellipse cy="8" rx="69" ry="66" fill="#385B47" opacity=".7"/>${disk(66,'#FFFCE3')}${disk(57,color)}
 ${icons[i]}${card(0,62,163,37,'#FFF7D8',15)}${label(name,0,69,20)}
 ${at(-49,-45,1,disk(20,'#FF8554')+label(i+1,0,8,23))}
 ${at(49,-45,1,done?at(0,0,1.19,STAR):disk(16,'#fff6cd')+at(0,0,.56,STAR.replace('#FFD93B','#DDCBAE')))}`;
}
