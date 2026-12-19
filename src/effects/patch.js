// The only supported patch contract for the r187 shader library.
export function patch(source,token,code){
 const i=source.indexOf(token)
 if(i<0||source.lastIndexOf(token)!==i)throw Error('EV Engine r187 expected exactly one '+token)
 return source.slice(0,i)+code+source.slice(i+token.length)
}
