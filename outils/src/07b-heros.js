// ============================================================
// HÉROS : modèle détaillé, fabriqué par outils/atelier/heros (Blender) et rangé dans donnees/heros.bin
// ============================================================
// points : position sur 16 bits, puis 16 octets (normale et occlusion, place dans l'image, os et matière, poids) ; deux niveaux de détail
function lisHeros(buf){const h=new Uint32Array(buf,0,2),hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,h[0]))),base=8+h[0];
  return hd.map(m=>{const n=m.n,p=new Int16Array(buf,base+m.o,n*3),po=n*6+(n&1?2:0),q=new Uint8Array(buf,base+m.o+po,n*16),out=new ArrayBuffer(n*VSIZE),f=new Float32Array(out),u=new Uint8Array(out);for(let i=0;i<n;i++){f[i*7]=p[i*3]/16000;f[i*7+1]=p[i*3+1]/16000;f[i*7+2]=p[i*3+2]/16000;u.set(q.subarray(i*16,i*16+16),i*28+12)}
    const idx=new Uint32Array(buf,base+m.o+po+n*16,m.ni),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,out,gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,VSIZE,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,VSIZE,12);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,VSIZE,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,VSIZE,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,VSIZE,24);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
    const petit=n<65536;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,petit?new Uint16Array(idx):idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,n:idx.length,it:petit?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,is:petit?2:4,verts:n}})}
// remplace le héros sculpté par le téléphone ; si un fichier manque, l'ancien reste
async function chargeHeros(){try{const[b,c,d]=await Promise.all([fetch('donnees/heros.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}),GP.image('donnees/mat/heros-c.webp',R.Q.heros),GP.image('donnees/mat/heros-d.webp',R.Q.heros)]);
  const M=lisHeros(b);gl.activeTexture(gl.TEXTURE0);R.hc=GP.tex(c);R.hd=GP.tex(d);if(GP.aniso)for(const t of[R.hc,R.hd]){gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameterf(gl.TEXTURE_2D,GP.aniso[0],min(R.Q.aniso,GP.aniso[1]))}
  const D=R.Q.low?M[1]:M[0];R.war[0]=[D,M[1],M[1]];R.heros=true}catch(e){R.heros=false}}
