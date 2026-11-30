// Busca «pedazo/trozo» dentro de textos (cadenas, plantillas, JSX) y no en comentarios ni nombres.
import ts from 'typescript'; import fs from 'fs'; import path from 'path';
const RE=/pedazo|trozo/i; const out=[];
function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);
 if(f.isDirectory()){if(!['node_modules','dist','.git'].includes(f.name))walk(p);}
 else if(/\.(tsx?|jsx?|mjs)$/.test(f.name))scan(p);}}
function scan(p){const t=fs.readFileSync(p,'utf8');if(!RE.test(t))return;
 const sf=ts.createSourceFile(p,t,ts.ScriptTarget.Latest,true,/\.(tsx|jsx)$/.test(p)?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 (function v(n){const k=n.kind;
  if(k===ts.SyntaxKind.StringLiteral||k===ts.SyntaxKind.NoSubstitutionTemplateLiteral||k===ts.SyntaxKind.TemplateHead||k===ts.SyntaxKind.TemplateMiddle||k===ts.SyntaxKind.TemplateTail||k===ts.SyntaxKind.JsxText){
   const s=n.getText(sf);if(RE.test(s)){const {line}=sf.getLineAndCharacterOfPosition(n.getStart(sf));out.push(p.split(String.fromCharCode(92)).join('/')+':'+(line+1)+': '+s.split('\n').join(' ').slice(0,200));}}
  ts.forEachChild(n,v);})(sf);}
for(const d of process.argv.slice(2))walk(d);
console.log(out.join('\n'));console.error(out.length+' cadenas');
