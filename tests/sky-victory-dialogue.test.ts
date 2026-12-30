import { describe, expect, it, vi } from 'vitest';
vi.hoisted(()=>{vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}));});
import { Game } from '../src/game/game';

function rig() {
  const actor={id:1};
  const cards: (()=>void)[]=[];
  const game=Object.assign(Object.create(Game.prototype),{
    realm:'sky',deityVictoryQueue:[{actor,name:'sky.panda.name',lines:['sky.panda.words.1']}],deityVictory:null,
    player:{eye:{x:1,y:2,z:3},body:{x:1,y:0,z:3},dead:false,yaw:0,pitch:0},gate:{busy:false},
    input:{modal:false,unlockFor:vi.fn(),swallowPresses:vi.fn()},touch:{clear:vi.fn()},
    sky:{creatures:{beginVictory:vi.fn(()=>({x:1,y:2,z:-4})),presentVictory:vi.fn(),finishVictory:vi.fn()}},
    hud:{bannerOpen:false,screenOpen:false,newsOpen:false,deityBar:vi.fn(),dismissBanner:vi.fn(),presenceCard:vi.fn((...args: any[])=>{
      cards.push(args[4]);
      game.hud.bannerOpen=true;
    })},rite:{active:false},particles:{update:vi.fn()},camera:{position:{},fov:60,aspect:1.6},
  });
  const frame=(dt=.1,playing=true)=>game.deityVictoryFrame(dt,playing);
  return {game,actor,cards,frame};
}

describe('one owned deity victory card and departure',()=>{
  it('queues behind another modal and waits for departure before releasing input',()=>{
    const {game,actor,cards,frame}=rig();
    game.hud.bannerOpen=true;
    frame();
    expect(game.input.modal).toBe(false);
    expect(cards).toHaveLength(0);
    game.hud.bannerOpen=false;
    frame();
    expect(game.input.modal).toBe(true);
    expect(game.sky.creatures.beginVictory).toHaveBeenCalledOnce();
    expect(cards).toHaveLength(1);
    expect(game.player.yaw).toBeGreaterThan(0);
    expect(game.player.body).toEqual({x:1,y:0,z:3});
    frame(1);
    expect(game.input.modal).toBe(true);
    expect(game.sky.creatures.finishVictory).not.toHaveBeenCalled();
    game.hud.bannerOpen=false;
    cards[0]!();
    frame(.3);
    expect(game.input.modal).toBe(true);
    frame(1,false);
    expect(game.input.modal).toBe(true);
    frame(.4);
    expect(game.input.modal).toBe(false);
    expect(game.sky.creatures.finishVictory).toHaveBeenCalledExactlyOnceWith(actor);
    frame(.1);
    expect(cards).toHaveLength(1);
  });

  it('releases ownership once when a realm transition interrupts a victory',()=>{
    const {game,actor,frame}=rig();
    frame();
    expect(game.input.modal).toBe(true);
    game.gate.busy=true;
    frame();
    frame();
    expect(game.input.modal).toBe(false);
    expect(game.deityVictory).toBeNull();
    expect(game.sky.creatures.finishVictory).toHaveBeenCalledExactlyOnceWith(actor);
    expect(game.hud.dismissBanner).toHaveBeenCalledOnce();
  });

  it('allows the card to close even if there is no safe frontal location',()=>{
    const {game,cards,frame}=rig();
    game.sky.creatures.beginVictory.mockReturnValue(null);
    frame();
    expect(cards).toHaveLength(1);
    game.hud.bannerOpen=false;
    frame(.7);
    expect(game.input.modal).toBe(false);
  });
});
