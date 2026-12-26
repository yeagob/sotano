import {build} from 'vite';
import fs from 'node:fs';
const result=await build({configFile:false,publicDir:false,build:{write:false,minify:true,lib:{entry:'lab/studio.js',name:'PrismViewer',formats:['iife']},rolldownOptions:{output:{codeSplitting:false}}},define:{APP_VERSION:JSON.stringify('Prism lab'),DEVLOG_BRANCH:'""',EGO_TEST_PREVIEW:'false'}});
const js=[result].flat().flatMap(o=>o.output).find(o=>o.type==='chunk'&&o.isEntry);
const read=f=>fs.readFileSync(f,'utf8');
const notice='The Roots · yeagob/sotano @ 3d49443 · GPL-3.0\n'+read('node_modules/three/LICENSE')+'\n'+read('LICENSE');
const html=read('lab/index.html').replace('<script type="module" src="./studio.js"></script>',()=>'<script>'+js.code.replace(/<\/script/gi,'<\\/script')+'</script><template>'+notice.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>');
fs.mkdirSync('../out',{recursive:true});
fs.writeFileSync('../out/05-Visor-3D.html',html);
