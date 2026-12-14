const assert=require('node:assert/strict'),path=require('node:path');
// Use screen clicks: locator.click() would scroll the canvas into view first
// and hide the focus-induced scrolling that broke real pointer input.
// Give the engine a frame to process hover and button-down separately.
async function pointerClick(page,x,y){
  await page.mouse.move(x,y);
  await page.waitForTimeout(300);
  await page.mouse.click(x,y,{delay:150});
  await page.waitForTimeout(500);
}
exports.openImport=async(page,compiler,out)=>{
  const canvas=page.frameLocator('#game-frame').locator('#canvas'),box=await canvas.boundingBox();
  const region={x:box.x+box.width*.3,y:box.y+box.height*.2,width:box.width*.4,height:box.height*.4};
  const before=await page.screenshot({clip:region});
  await pointerClick(page,box.x+box.width*640/1280,box.y+box.height*425/800);
  await page.waitForTimeout(400);
  const opened=await page.screenshot({clip:region});
  assert(!before.equals(opened),'Import Existing Project did not open its dialog');
  await canvas.screenshot({path:path.join(out,'godot-'+compiler+'-import.png')});
  await pointerClick(page,box.x+box.width*495/1280,box.y+box.height*644/800);
  await page.waitForTimeout(200);
  assert(await page.locator('#game-modal').isVisible(),'Import dismissed the player modal');
};
exports.openCreate=async(page,{center=false}={})=>{
  const canvas=page.frameLocator('#game-frame').locator('#canvas'),box=await canvas.boundingBox();
  const before=await page.evaluate(()=>window.openLaraGame.drawCalls);
  await pointerClick(page,box.x+box.width*(center?507:35)/1280,box.y+box.height*(center?425:50)/800);
  await page.waitForFunction(previous=>window.openLaraGame.drawCalls>previous,before);
  return{canvas,box};
};
exports.createProject=async(page,compiler,out,options)=>{
  const {canvas,box}=await exports.openCreate(page,options),old=await canvas.elementHandle();
  await canvas.screenshot({path:path.join(out,'godot-'+compiler+'-create.png')});
  await page.waitForTimeout(600);
  await page.keyboard.press('ControlOrMeta+a');await page.keyboard.type('Browser '+compiler);
  await pointerClick(page,box.x+box.width*720/1280,box.y+box.height*588/800);
  await old.waitForElementState('hidden');await old.dispose();
  const afterExit=await page.evaluate(()=>window.openLaraGame.drawCalls);
  // The new editor can become idle before the counter is sampled.
  // Move the pointer over the toolbar to request a real redraw.
  for(let i=0;i<10;i++){
    await page.mouse.move(box.x+box.width*(0.1+i*0.04),box.y+20,{steps:8});
    await page.waitForTimeout(450);
    if(await page.evaluate(previous=>window.openLaraGame.drawCalls>previous+3,afterExit))break;
  }
  await page.waitForFunction(previous=>window.openLaraGame.drawCalls>previous+3,afterExit);
  assert(!await page.locator('#log').textContent().then(text=>text.includes('Invalid project path')),'created project was lost during editor restart');
  await canvas.screenshot({path:path.join(out,'godot-'+compiler+'-editor.png')});
};
