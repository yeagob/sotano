import * as T from 'three';
import { TX } from '../enemies/types';

type Uniform = {value:number};
const vary = 'varying vec4 vCell; varying vec2 vFacetUV; varying vec3 vFacetNormal, vFacetEye;\n';
const peak = 'max(max(c.r,c.g),c.b)';

export function finishPrisma(mesh: T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>, modelPart: number, charge: Uniform, enabled: Uniform, door: boolean) {
  const p = mesh.geometry.getAttribute('position');
  const a = new T.Vector3(), b = new T.Vector3();
  const cells: number[] = [];
  for (let i=0; i<p.count; i+=4) {
    a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1);
    const w=a.distanceTo(b)/TX;
    b.fromBufferAttribute(p,i+2);
    const h=a.distanceTo(b)/TX;
    const seed=((Math.floor(i/24)+modelPart*13)*.61803398875 + (i%24)*.037)%1;
    for(let j=0;j<4;j++) cells.push(Math.max(1,w),Math.max(1,h),seed,door ? 1 : 0);
  }
  mesh.geometry.setAttribute('prismCell', new T.Float32BufferAttribute(cells,4));
  const mat = mesh.material;
  const before=mat.onBeforeCompile.bind(mat), key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'/sol62-prisma-3';
  mat.onBeforeCompile=(sh,r)=>{
    before(sh,r);
    sh.uniforms.uPrismaCharge=charge;
    sh.uniforms.uPrismaOn=enabled;
    sh.vertexShader=vary+'attribute vec4 prismCell;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCell=prismCell; vFacetUV=uv;
      vFacetNormal=normalize(mat3(modelMatrix)*normal);
      vFacetEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    `);
    sh.fragmentShader=vary+'uniform float uPrismaCharge, uPrismaOn;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(uPrismaOn>.5){
        vec3 n=normalize(vFacetNormal), eye=normalize(vFacetEye);
        vec2 s=vCell.xy, p=vFacetUV*s, q=(floor(p)+.5)/s;
        float dp=max(fwidth(p.x),fwidth(p.y));
        float nearCells=1.-smoothstep(.58,1.7,dp);
        float side=mix(q.x,1.-q.x,step(.49,vCell.z));
        float lean=mix(.92,.56,vCell.w);
        float seam=side*lean+q.y-(.62+.25*vCell.z);
        vec3 dye=diffuseColor.rgb;
        float cut=smoothstep(-.032,.032,seam);
        float key=.35+.65*max(dot(n,normalize(vec3(-.41,.84,.39))),0.);
        float mural=clamp(.24+key*.43+cut*.29+smoothstep(.38,.96,q.y)*.13,.14,1.);
        vec3 inner=dye*mural;
        float vein=(1.-smoothstep(.025,.075,abs(seam+.17)))*nearCells;
        float reflected=side*.51+q.y+dot(eye,vec3(-.19,.22,.24));
        float film=(1.-smoothstep(.035,.12,abs(reflected-(.72+vCell.z*.31))))*nearCells;
        vec2 border=min(vFacetUV,1.-vFacetUV)*s;
        float d=min(border.x,border.y);
        float bevel=min(.56,.115*min(s.x,s.y));
        float edge=(1.-smoothstep(bevel-max(.02,fwidth(d)*.53),bevel+max(.02,fwidth(d)*.53),d));
        float upper=max((1.-step(.5,vFacetUV.x))*step(border.x,border.y),step(.5,vFacetUV.y)*step(border.y,border.x));
        float spec=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.36,.55,.75)))),22.);
        float fleck=fract(sin(dot(floor(p)+vCell.z*79.17,vec2(23.769,17.383)))*3415.143);
        vec3 clear=mix(dye,sqrt(max(dye,vec3(0.))),.66);
        inner*=1.+(fleck-.5)*nearCells*.14;
        vec3 whiteGlint=vec3(.90,.94,1.);
        vec3 c=inner+clear*(key*.20*vein)+whiteGlint*(film*.24+spec*.26*nearCells);
        c=mix(c,clear,edge*(.11+upper*.52)*key);
        c+=whiteGlint*edge*upper*(.035+uPrismaCharge*.10)*key;
        diffuseColor.rgb=c/(1.+max(0.,${peak}-.80));
      }
    `).replace('#include <tonemapping_fragment>',`
      if(uPrismaOn>.5) {
        vec3 lit=max(vec3(0.),gl_FragColor.rgb);
        float hot=max(max(lit.r,lit.g),lit.b);
        vec3 c=mix(lit/(1.+max(0.,hot-.51)*1.7),diffuseColor.rgb,.47);
        gl_FragColor.rgb=c/(1.+max(0.,${peak}-.72));
      }
      #include <tonemapping_fragment>
    `);
  };
}

