// Camera-relative cloud field; deterministic, bounded and independent of gameplay.
export const SKY = Object.freeze({radius: 120, fogNear: 48, fogFar: 135, speed: .65, period: 200});
export function cloudLayout() {
 return Array.from({length: 18}, (_,i) => {
  const angle=i*2.39996323;
  const radius=30+(i*17%61);
  return {x:Math.cos(angle)*radius,z:Math.sin(angle)*radius,y:24+(i*7%13),size:3.4+(i*11%7)*.45};
 });
}
export function cloudX(x, elapsed) { return ((x+elapsed*SKY.speed+100)%200+200)%200-100; }
