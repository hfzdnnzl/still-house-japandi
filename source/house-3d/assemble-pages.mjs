import { copyFile, mkdir } from 'node:fs/promises';

const from=new URL('../../deliverables/',import.meta.url);
const to=new URL('../../_site/',import.meta.url);
const files=[
  ['House_Japandi_3D.html','index.html'],
  ['House_Japandi_Overview.jpg'], ['House_Japandi_Rooms.jpg'], ['House_Japandi_Evening.jpg'],
  ['House_Japandi_Bath_S.jpg'],
  ['House_Plan_HD.pdf'], ['House_Plan_HD.png'], ['House_Plan_HD.svg'],
];
await mkdir(to,{recursive:true});
await Promise.all(files.map(([name,page=name])=>copyFile(new URL(name,from),new URL(page,to))));
console.log('Assembled the Still House GitHub Pages site in _site/');
