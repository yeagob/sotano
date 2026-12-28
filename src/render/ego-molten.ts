import { palCss } from '../content/palette';

export function paintMolten(ctx:CanvasRenderingContext2D,x:number,y:number):void {
  ctx.fillStyle=palCss('el.lava.molten');ctx.fillRect(x,y,16,16);
  for(const [color,pts] of [
    ['el.lava.crust2',[[0,0,8,2],[0,2,6,2],[10,9,6,4],[12,13,4,3]]],
    ['el.lava.hot',[[0,6,4,2],[3,5,4,2],[6,4,4,2],[9,6,3,2],[11,7,5,2]]],
    ['el.lava.vein',[[5,5,3,1],[9,6,2,1]]],
  ] as const){ctx.fillStyle=palCss(color);for(const [a,b,w,h] of pts)ctx.fillRect(x+a,y+b,w,h);}
}
