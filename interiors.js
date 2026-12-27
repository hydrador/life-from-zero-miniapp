import * as THREE from "three";

// Six illuminated back walls share an atlas. Each cell covers 9 × 4 m behind a glazed shopfront.
export function boulevardWindows(){
  const canvas=document.createElement("canvas");
  canvas.width=1024;canvas.height=768;
  const c=canvas.getContext("2d");
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  function oval(x,y,w,h,fill,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
  }
  function plant(x,y){
    for(let i=-3;i<=3;i++)oval(x+i*3,y-20+Math.abs(i)*2,4,13,i%2?"#486044":"#748055",i*.32);
    rect(x-8,y-7,16,11,"#ab6a45");rect(x-10,y-9,20,3,"#d69f6c");
  }
  function pendant(x,y,color){
    rect(x-1,0,2,y,"#241d17");
    const glow=c.createRadialGradient(x,y,1,x,y,66);
    glow.addColorStop(0,"#ffe3abdf");glow.addColorStop(1,"#ffaa3500");
    rect(x-66,y-66,132,132,glow);
    oval(x,y,6,8,"#fff8cc");
    oval(x,y-5,15,8,color);rect(x-15,y,30,2,"#fbd99d");
  }
  const walls=["#996547","#806044","#93815e","#676458","#9a7850","#846455"];
  const ink="#31281f",wood="#543320",gold="#dea65d";
  for(let i=0;i<6;i++){
    c.save();c.translate(i%2*512,Math.floor(i/2)*256);
    c.beginPath();c.rect(0,0,512,256);c.clip();
    const wall=c.createLinearGradient(0,0,0,256);
    wall.addColorStop(0,"#190f0c");wall.addColorStop(.42,walls[i]);wall.addColorStop(1,"#241813");
    rect(0,0,512,256,wall);rect(0,178,512,78,wood);
    for(let x=0;x<512;x+=20)rect(x,181,2,75,ink);
    for(const x of [104,256,408]){
      if(x===256){
        // Keep the doorway clear and lead the eye into a recessed corridor.
        rect(195,68,122,188,"#513a2a");rect(200,73,112,183,"#231b19");
        rect(218,91,76,151,"#684a33");rect(223,96,66,146,"#372b26");
        rect(231,106,50,123,"#936648");rect(236,111,40,118,"#2b2422");
        c.fillStyle="#7e624e";
        c.beginPath();c.moveTo(179,256);c.lineTo(237,188);c.lineTo(275,188);c.lineTo(333,256);c.fill();
        rect(238,117,36,3,gold);plant(212,199);
      }else if(i===0){
        rect(x-41,99,82,49,gold);rect(x-39,101,78,45,"#253833");
        for(let line=0;line<5;line++){
          rect(x-29,109+line*7,30+line%3*7,1.4,"#ece4c9");
          rect(x+19,109+line*7,9,1.4,"#deaa64");
        }
        rect(x-4,178,8,59,ink);rect(x-53,173,106,7,"#d7995d");
        for(const s of [-1,1]){
          rect(x+s*43-11,186,23,32,"#873d25");rect(x+s*43-13,182,27,5,gold);
          rect(x+s*24-6,165,11,8,"#fff1c8");oval(x+s*24,173,9,1.4,"#eee2cb");
        }
        if(x===104)plant(x,169);
        else{
          rect(x-42,98,84,54,wood);rect(x-38,102,76,46,"#354f58");
          oval(x+16,119,10,10,"#d49056");
          for(let j=0;j<9;j++)rect(x-37+j*8,130+j%4*3,8,18-j%4*3,"#1e322e");
          rect(x-8,157,16,16,"#c28e43");
        }
      }else if(i===1){
        rect(x-55,101,110,57,wood);
        for(let j=0;j<9;j++){
          const u=x-45+j*11;
          rect(u,113,3,18+j%3*5,"#b5b3a5");rect(u-1,109,5,11,j%2?gold:"#b44729");
        }
        rect(x-57,161,114,10,gold);rect(x-53,171,106,56,"#505543");
        for(let j=0;j<3;j++){rect(x-50,174+j*16,100,14,ink);rect(x-11,176+j*16,22,3,"#c49d72");}
      }else if(i===2||i===4){
        rect(x-64,91,128,124,ink);
        for(let row=0;row<4;row++){
          const y=118+row*28;
          for(let j=0;j<16;j++){
            const h=12+((row*5+j*3+x)%11),u=x-58+7.3*j;
            const color=["#b5804d","#b65636","#506363","#d6ae61","#789371"][(row+x+j*3)%5];
            rect(u,y-h,6,h,color);
            rect(u,y-h+3,6,i===4?6:1.5,"#e8cba0");
            if(i===4)rect(u+1,y-h-3,4,3,"#d0ceb1");
          }
          rect(x-63,y,126,4,i===4?"#bfad89":wood);
        }
      }else if(i===3){
        rect(x-52,91,104,57,"#dfd9c3");
        for(let j=0;j<8;j++)rect(x-52,93+j*7,104,4,"#73695b");
        rect(x-3,160,6,14,ink);rect(x-21,139,42,26,ink);rect(x-18,142,36,19,"#80b2bc");
        rect(x-58,175,116,8,"#c39264");rect(x-55,183,110,45,ink);plant(x+35,170);
      }else{
        rect(x-37,95,74,63,gold);rect(x-33,99,66,55,"#344f57");
        oval(x+8,119,10,10,"#edcb79");rect(x-33,132,66,22,"#6e7353");
        rect(x-62,186,124,33,"#9f573d");plant(x+42,181);
        for(let j=0;j<6;j++)rect(x-78+j*5,50,5,170,j%2?"#c8af97":"#a88e72");
      }
      pendant(x===256?x:x+(i%2?29:-25),x===256?96:i===0?91:77,i===0?"#693313":"#333c37");
    }
    const shade=c.createLinearGradient(0,0,512,0);
    shade.addColorStop(0,"#130b07cf");shade.addColorStop(.26,"#120b0711");
    shade.addColorStop(.74,"#120b0711");shade.addColorStop(1,"#130b07cf");
    rect(0,0,512,256,shade);
    c.restore();
  }
  const atlas=new THREE.CanvasTexture(canvas);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.flipY=false;
  return atlas;
}
