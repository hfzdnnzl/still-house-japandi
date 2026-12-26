import { build } from 'esbuild';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir=new URL('./',import.meta.url);
const out=new URL('../../deliverables/',dir);
const template=await readFile(new URL('viewer.html',dir),'utf8');
const js=await build({entryPoints:[fileURLToPath(new URL('viewer.mjs',dir))],bundle:true,write:false,minify:true,format:'iife',platform:'browser',target:'es2020'});
// The bundled Three.js shaders retain insignificant trailing horizontal whitespace.
const inline=js.outputFiles[0].text.replace(/[ \t]+$/gm,'').replace(/<\/script/gi,'<\\/script');
await mkdir(out,{recursive:true});
await writeFile(new URL('House_Japandi_3D.html',out),template.replace('/* STANDALONE_VIEWER */',()=>inline));
console.log('Built self-contained deliverables/House_Japandi_3D.html');
