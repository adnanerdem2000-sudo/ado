/* '+' zincirlerini (koşullar ve pick dizileri açılarak) kalıp cümlelere çevirir */
const fs=require('fs'),path=require('path');let ts;try{ts=require('typescript')}catch(e){ts=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'typescript'))}
const K=ts.SyntaxKind,M=48;const D=module.exports=function(src,f){const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),O=new Set();
const bir=(A,B)=>{const R=[];for(const a of A)for(const b of B){if(R.length>=M)return R;R.push(a+b);}return R;};
const e=n=>{if(ts.isParenthesizedExpression(n))return e(n.expression);if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))return [n.text];if(ts.isTemplateExpression(n)){let R=[n.head.text];for(const s of n.templateSpans)R=bir(bir(R,e(s.expression)),[s.literal.text]);return R;}
 if(ts.isBinaryExpression(n)){const k=n.operatorToken.kind;if(k===K.PlusToken)return bir(e(n.left),e(n.right));if(k===K.BarBarToken)return e(n.right).concat(e(n.left)).filter((x,i,A)=>A.indexOf(x)===i);if(k===K.AmpersandAmpersandToken)return e(n.right);}
 if(ts.isConditionalExpression(n))return [...new Set([...e(n.whenTrue),...e(n.whenFalse)])].slice(0,M);if(ts.isNumericLiteral(n))return [n.text];return ['{}'];};
const g=n=>{const zin=ts.isBinaryExpression(n)&&n.operatorToken.kind===K.PlusToken||ts.isTemplateExpression(n)||ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isConditionalExpression(n);
 if(zin){for(const x of e(n))O.add(x);if(!ts.isStringLiteral(n)){const h=q=>{if(ts.isArrayLiteralExpression(q)||ts.isCallExpression(q)||ts.isFunctionLike(q))g(q);else ts.forEachChild(q,h);};ts.forEachChild(n,h);return;}return;}ts.forEachChild(n,g);};g(sf);return [...O];};
if(require.main===module){const {execSync}=require('child_process');}
