import { describe, expect, it, vi } from 'vitest';
import { panelCardSize, sharePanelFile } from '../src/game/panel-share';

describe('framed wall panels', () => {
  it.each([[896,512], [1600,450], [600,1900]])('contains every edge at %i by %i', (width,height) => {
    const {w,h,pw,ph,py,pad,hh} = panelCardSize(width,height);
    expect(pw).toBeLessThanOrEqual(w-pad*2); expect(ph+py).toBeLessThan(h-pad);
    expect(py).toBeGreaterThan(hh+pad); expect(Math.abs(ph - pw*height/width)).toBeLessThan(3);
  });
  const file = { name:'the-roots-panel.png', type:'image/png' } as File;
  it('passes the PNG and canonical link to the native chooser', async () => {
    const share=vi.fn().mockResolvedValue(undefined),save=vi.fn();
    await sharePanelFile(file,{share,canShare:()=>true} as unknown as Navigator,save);
    expect(share).toHaveBeenCalledWith({files:[file],title:'The Roots',text:'https://theroots.localplayer.dev'});
    expect(save).not.toHaveBeenCalled();
  });
  it('does not download after cancelling', async () => {
    const save=vi.fn();
    await sharePanelFile(file,{share:()=>Promise.reject({name:'AbortError'}),canShare:()=>true} as unknown as Navigator,save);
    expect(save).not.toHaveBeenCalled();
  });
  it('downloads the identical PNG when native file sharing is unavailable', async () => {
    const save=vi.fn(); await sharePanelFile(file,{} as Navigator,save); expect(save).toHaveBeenCalledWith(file,file.name);
  });
});
