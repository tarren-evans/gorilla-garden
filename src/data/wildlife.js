// Source recordings and their individual licenses. Keep credit with each clip.
const london=['Secretlondon','CC BY-SA 3.0'];
export const recordings=[
 [0,'dog','Broadbeer','Public domain'],
 [6,'hen','Edo.pt2','CC0'],
 [7,'mallard','Jonathon Jongsma (XC62258)','CC BY-SA 3.0'],
 [8,'rabbit','kessir','CC0'],
 [9,'sheep',...london],
 [10,'pig',...london],
 [11,'cow',...london],
 [12,'horse','Zagzav12','CC0'],
 ['geese','geese','National Park Service','Public domain']
].map(([id,key,author,license])=>{
 const url={
  "mallard": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Anas_platyrhynchos_-_Mallard_-_XC62258.ogg",
  "hen": "https://upload.wikimedia.org/wikipedia/commons/5/57/Hen_cluck.ogg",
  "cow": "https://upload.wikimedia.org/wikipedia/commons/4/48/Mudchute_cow_1.ogg",
  "pig": "https://upload.wikimedia.org/wikipedia/commons/7/73/Mudchute_pig_1.ogg",
  "rabbit": "https://upload.wikimedia.org/wikipedia/commons/4/49/Rabbit_oinks_and_squeaks.wav",
  "sheep": "https://upload.wikimedia.org/wikipedia/commons/2/2a/Mudchute_sheep_1.ogg",
  "horse": "https://upload.wikimedia.org/wikipedia/commons/c/c2/Horse_sound_effect.wav",
  "dog": "https://upload.wikimedia.org/wikipedia/commons/4/4c/George_vuf_1996.ogg",
  "geese": "https://upload.wikimedia.org/wikipedia/commons/7/77/Branta_canadensis.ogg"
}[key];
 const name=decodeURIComponent(url.split('/').pop());
 return {id,key,url,name,author,license,source:'https://commons.wikimedia.org/wiki/File:'+name};
});
export function credits(){
 const license='https://creativecommons.org/licenses/by-sa/3.0/';
 return '<details><summary>Animal recording credits</summary>'+
 recordings.map(r=>'<p><a style="color:inherit" rel="noopener noreferrer" target="_blank" href="'+r.source+'">'+r.name.replaceAll('_',' ')+'</a> · '+r.author+' · '+
 (r.license.startsWith('CC BY')?'<a style="color:inherit" target="_blank" rel="noopener noreferrer" href="'+license+'">'+r.license+'</a>':r.license)+'</p>').join('')+
 '<small>Wikimedia Commons. Mono excerpts trimmed, filtered and level balanced. Playback speed varies slightly. Adapted CC BY-SA calls retain the same license.</small></details>';
}
