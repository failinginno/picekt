const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => '<style>' + fs.readFileSync(path.join(root, 'dist', file), 'utf8') + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, file) => '<script>\n' + fs.readFileSync(path.join(root, 'dist', file), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
// Inline dynamic creature URLs as a lookup so the standalone stays usable offline.
const creatureData=Object.fromEntries(['common','uncommon','rare','epic','ultra'].map(tier=>[tier,'data:image/png;base64,'+fs.readFileSync(path.join(root,'dist/assets/creatures',tier+'.png')).toString('base64')]));
html=html.replace('<script>\nconst CREATURES=', '<script>window.CREATURE_IMAGE_DATA='+JSON.stringify(creatureData)+';\nconst CREATURES=');
const image = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'dist/assets/bnb-buddies-atlas.png')).toString('base64');
html = html.split('assets/bnb-buddies-atlas.png').join(image);
for(const tier of ['common','uncommon','rare','epic','ultra']){const asset='assets/creatures/'+tier+'.png';const data='data:image/png;base64,'+fs.readFileSync(path.join(root,'dist',asset)).toString('base64');html=html.split(asset).join(data);}
const target = path.resolve(root, '../bnb-buddies-demo.html');
fs.writeFileSync(target, html);
console.log('Built standalone preview: ' + target);
