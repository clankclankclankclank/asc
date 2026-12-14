const fs=require("fs"), read=p=>fs.readFileSync(p,'utf8');
const names=['castle-bridge-dawn','autumn-forest','aurora-cabin-snowfall','lava-meets-ocean','imperial-palace-snow','ripple-pond'];
const inputs=names.map((name,i)=>"import d"+i+",{meta as m"+i+"} from 'ascii-magic-art/pieces/"+name+".js';").join('\n');
const src=inputs+"import {restyle,ramp,LOOKS} from 'ascii-magic-art/runtime/glyphs.js';window.MagicArt={restyle,ramp,LOOKS,items:["+names.map((_,i)=>"[d"+i+",m"+i+"]").join(',')+"]};";
const lib=require("esbuild").buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false,charset:'ascii'}).outputFiles[0].text;
let html=read("before-water.html");let code=read('next.js');
fs.writeFileSync('../index.html',html.slice(0,html.indexOf('const screenCanvas='))+"/* ASCII Magic Art\n"+read('node_modules/ascii-magic-art/LICENSE')+"*/\n"+lib+"\n"+code+'\n</script></html>');
