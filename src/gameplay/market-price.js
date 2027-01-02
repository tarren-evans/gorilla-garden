// Jefe takes at least one coin off each supply, including inexpensive seeds.
export function supplyPrice(price,jefe=false){
 return jefe===true ? Math.max(1,Math.floor(price*.8)) : price;
}
