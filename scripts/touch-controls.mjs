import assert from 'node:assert/strict';

// Chromium CDP sends real multitouch events so pointer ownership/capture is covered.
export async function checkTouchControls(page){
 const client=await page.context().newCDPSession(page);
 const gesture=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=(id,x,y)=>({id,x,y});
 const snap=()=>page.evaluate(()=>({yaw,pitch,move:[...move],px,pz,drag:lookDrag!==null}));
 const {width,height}=page.viewportSize();
 await page.locator('[data-id="A01"]').click();
 assert.equal(await page.locator('#look').count(),0,'right joystick must not exist');
 const stick=await page.locator('#move').boundingBox();
 assert.ok(stick.width>=104,'movement joystick should be enlarged');
 // Look from left, right, and upper areas. No rotation persists after releasing.
 for(const [i,x,y] of [[1,width*.18,height*.32],[2,width*.77,height*.46],[3,width*.55,height*.18]]){
  const before=await snap();
  await gesture('touchStart',[point(i,x,y)]);
  await gesture('touchMove',[point(i,x+40,y-20)]);
  await gesture('touchEnd',[]);
  const after=await snap();
  assert.ok(after.yaw>before.yaw+.15,'horizontal drag should turn from any free area');
  assert.ok(after.pitch>before.pitch+.05,'vertical drag should look up');
  assert.equal(after.drag,false,'look drag must end on release');
  await page.waitForTimeout(50);
  assert.equal((await snap()).yaw,after.yaw,'released drag must not continue turning');
 }
 // A movement touch and a view touch are active simultaneously.
 const cx=stick.x+stick.width/2,cy=stick.y+stick.height/2;
 const mover=point(4,cx,cy-stick.width*.26);
 const looker=point(5,width*.76,height*.55);
 await gesture('touchStart',[mover]);
 assert.ok((await snap()).move[1]<-.4,'left joystick must move forward');
 await gesture('touchStart',[mover,looker]);
 const before=await snap();
 await gesture('touchMove',[mover,point(5,looker.x-60,looker.y)]);
 const after=await snap();
 assert.ok(after.yaw<before.yaw-.2,'second finger should turn independently');
 assert.ok(after.move[1]<-.4,'movement remains active during view drag');
 await gesture('touchEnd',[]);
 assert.equal((await snap()).drag,false,'releasing touches must stop looking');
 assert.deepEqual((await snap()).move,[0,0],'released movement should stop');
 await gesture('touchStart',[point(6,width*.65,height*.45)]);
 // CDP can acknowledge cancellation before Chromium delivers pointercancel.
 await page.waitForFunction(()=>lookDrag!==null,null,{timeout:3000});
 await gesture('touchCancel',[]);
 await page.waitForFunction(()=>lookDrag===null,null,{timeout:3000});
 assert.equal((await snap()).drag,false,'cancelled view touch must clear pointer state');
 // The pause button is an actual HUD control, not a camera-drag hotspot.
 await page.locator('#pause').tap();
 assert.equal(await page.locator('#resume').count(),1);
 assert.equal((await snap()).drag,false);
 await page.locator('#resume').tap();
 // Mouse drag continues to work on desktop.
 const old=await snap();
 await page.mouse.move(width*.6,height*.45);
 await page.mouse.down();await page.mouse.move(width*.7,height*.45);await page.mouse.up();
 assert.ok((await snap()).yaw>old.yaw+.2,'mouse drag must remain functional');
 await page.locator('#pause').click();await page.locator('#quit').click();
 await client.detach();
 console.log('Full-screen touch/mouse look, enlarged movement stick, simultaneous touches, release/cancel and pause passed.');
}
