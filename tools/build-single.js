// Build single-file pages (for Claude artifacts): node tools/build-single.js
// out/3d.html loads three.js from cdnjs; out/2d.html has no external script.
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');fs.mkdirSync(path.join(root,'out'),{recursive:true});
function inline(file,base){let t=fs.readFileSync(path.join(root,file),'utf8');
  t=t.replace('<script src="lib/three.min.js"></script>','<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>');
  return t.replace(/<script src="((?:\.\.\/)?js\/[^"]+)"><\/script>/g,(m,src)=>'<script>'+fs.readFileSync(path.join(root,base,src),'utf8')+'</script>');}
fs.writeFileSync(path.join(root,'out/3d.html'),inline('index.html','.'));fs.writeFileSync(path.join(root,'out/2d.html'),inline('2d/index.html','2d'));console.log('built out/3d.html, out/2d.html');
