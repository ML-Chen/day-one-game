// One switch for the look of every person in the Manhattan scenes. ?who=cast|anime|real
const who=new URLSearchParams(location.search).get('who')||'anime';
const m=await import(`/lib/${who}.js`);
export const CAST=m.CAST,pose=m.pose,randomPerson=m.randomPerson,lookAtPoint=m.lookAtPoint,makePerson=m.makePerson,ready=m.ready||(async()=>{}),WHO=who;
