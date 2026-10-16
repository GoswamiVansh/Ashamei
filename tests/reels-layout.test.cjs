const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('../client/node_modules/typescript');
const moduleScope = {exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('client/src/utils/reelsLayout.ts','utf8'), {
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,{exports:moduleScope.exports});
const {getReelsLayout:layout, getReelsHeadingLayout:headingLayout, getReelsVisibility:visibility, getReelsEntranceTarget:entranceTarget} = moduleScope.exports;

test('REELS-LAYOUT-01: the deck starts on the right and ends as a full-width gallery',()=>{
  const start=layout(1130,608,0), end=layout(1130,608,1);
  assert.ok(start.galleryX>350 && start.gap<0);
  assert.equal(end.galleryX,0); assert.equal(end.galleryWidth,1130); assert.equal(end.trackX,0);
  assert.ok(end.gap<0 && end.gap>start.gap,'Final cards retain a subtle overlap for depth');
  assert.equal(end.cardWidth,start.cardWidth,'Portraits keep their size while the gallery expands');
  assert.equal(end.cardHeight,start.cardHeight);
  assert.equal(end.galleryTop,start.galleryTop);
  assert.deepEqual(layout(1130,608,-1),start); assert.deepEqual(layout(1130,608,2),end);
});

test('REELS-LAYOUT-02: the gallery expands smoothly in place without changing card size',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const start=layout(width,height,0);
    let previous=start;
    for(let step=0;step<=1000;step++) {
      const current=layout(width,height,step/1000);
      for(const [key,value] of Object.entries(current)) {
        assert.ok(Number.isFinite(value),key);
        assert.ok(Math.abs(value-previous[key])<6,`${key} cannot jump at a phase boundary`);
      }
      assert.ok(current.cardHeight>200 && current.cardWidth>120);
      assert.ok(current.galleryX>=0 && current.galleryX+current.galleryWidth<=width+0.01);
      assert.ok(current.galleryTop+current.cardHeight<=height-24);
      assert.equal(current.galleryTop,start.galleryTop,'The gallery must never dip or bounce during the transition');
      assert.equal(current.cardHeight,start.cardHeight,'Card height must not pulse during expansion');
      assert.equal(current.cardWidth,start.cardWidth,'Card width must not pulse during expansion');
      assert.ok(current.cardHeight*(1.035-1)/2<=14+0.000001,'The center zoom must fit within the gallery top padding');
      assert.ok(current.galleryX<=previous.galleryX && current.galleryWidth>=previous.galleryWidth,'The reveal only spreads horizontally');
      previous=current;
    }
  }
});

test('REELS-LAYOUT-03: reversing or resuming the transition retraces identical geometry at every viewport size',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const forward=Array.from({length:101},(_,index)=>layout(width,height,index/100));
    for(let index=100;index>=0;index--) assert.deepEqual(layout(width,height,index/100),forward[index]);
    for(const index of [17,82,41,0,100,63]) assert.deepEqual(layout(width,height,index/100),forward[index],'Resuming at an intermediate point cannot retain stale geometry');
  }
});

test('REELS-VISIBILITY-01: equal visible depth triggers the same entrance from either direction',()=>{
  for(const [sectionHeight,viewportHeight] of [[720,720],[980,740],[1200,640],[900,1024],[920,844],[860,568]]) {
    const atTop=top=>visibility((viewportHeight-top)/(sectionHeight+viewportHeight),sectionHeight,viewportHeight);
    const availableHeight=Math.min(sectionHeight,viewportHeight);
    assert.equal(atTop(viewportHeight),0,'The section is hidden below the viewport');
    assert.equal(atTop(-sectionHeight),0,'The section is hidden above the viewport');
    assert.equal(atTop(viewportHeight+100),0,'Overscroll before the section remains hidden');
    assert.equal(atTop(-sectionHeight-100),0,'Overscroll after the section remains hidden');
    assert.equal(atTop(0),1,'Viewport-aligned sections have full available visibility');
    for(let step=0;step<=1000;step++) {
      const fraction=step/1000;
      const depth=availableHeight*fraction;
      const fromAbove=atTop(viewportHeight-depth);
      const fromBelow=atTop(depth-sectionHeight);
      assert.ok(Math.abs(fromAbove-fraction)<1e-12,'Visibility is normalized to available viewport space, including tall mobile sections');
      assert.ok(Math.abs(fromBelow-fromAbove)<1e-12,'Approaching from above and below must expose equal visibility');
    }
    for(const fraction of [0.16,0.5,0.899,0.901,1]) {
      const depth=availableHeight*fraction;
      const expected=fraction>=0.9;
      assert.equal(entranceTarget(atTop(viewportHeight-depth),false),expected,'Slow downward scrolling waits until the visitor is on the section');
      assert.equal(entranceTarget(atTop(depth-sectionHeight),false),expected,'Upward scrolling uses the identical visible-section trigger');
    }
  }
});

test('REELS-VISIBILITY-02: visibility remains continuous, bounded and reversible across the whole section',()=>{
  for(const [sectionHeight,viewportHeight] of [[720,720],[980,740],[1200,640],[900,1024]]) {
    const aligned=viewportHeight/(sectionHeight+viewportHeight);
    const samples=Array.from({length:2001},(_,index)=>visibility(index/2000,sectionHeight,viewportHeight));
    for(let index=0;index<samples.length;index++) {
      const value=samples[index];
      assert.ok(Number.isFinite(value) && value>=0 && value<=1);
      if(index>0) {
        assert.ok(Math.abs(value-samples[index-1])<0.01,'A scroll step cannot abruptly change the composition');
        if(index/2000<=aligned) assert.ok(value>=samples[index-1],'Entering from above increases visibility');
        if((index-1)/2000>=aligned) assert.ok(value<=samples[index-1],'Leaving below decreases visibility');
      }
    }
    for(let index=samples.length-1;index>=0;index--) {
      assert.equal(visibility(index/2000,sectionHeight,viewportHeight),samples[index],'Reversing scroll must retrace the same visibility');
    }
  }
});

test('REELS-ENTRANCE-01: the section must fill the view before arrival, with exit hysteresis preventing jitter',()=>{
  assert.equal(entranceTarget(0.16,false),false,'The old early trigger must not spend the animation before the visitor reaches the section');
  assert.equal(entranceTarget(0.5,false),false,'A half-visible section retains its original left-hand heading');
  assert.equal(entranceTarget(0.899,false),false,'Arrival waits while the visitor is still approaching');
  assert.equal(entranceTarget(0.9,false),true,'Arrival starts at ninety percent without a direction-specific gate');
  assert.equal(entranceTarget(0.899,true),true,'Moving back across the arrival threshold does not interrupt the animation');
  assert.equal(entranceTarget(0.11,true),true,'An entered section stays expanded through small scroll reversals');
  assert.equal(entranceTarget(0.10,true),false,'Leaving through either edge restores the original composition');
  assert.equal(entranceTarget(0,false),false);
  assert.equal(entranceTarget(0,true),false,'A fully hidden section resets for its next entry');
  assert.equal(entranceTarget(1,false),true);
  assert.equal(entranceTarget(1,true),true);

  let expanded=false;
  let changes=0;
  for(const fraction of [0,0.08,0.16,0.5,0.899,0.9,0.899,0.901,0.4,0.11,0.101,0.1,0.101,0.12,0.899,0.9]) {
    const next=entranceTarget(fraction,expanded);
    if(next!==expanded) changes++;
    expanded=next;
  }
  assert.equal(changes,3,'Entering, exiting, and reentering each trigger once despite threshold jitter');
  assert.equal(expanded,true);
});

test('REELS-LAYOUT-04: fixed Swiper geometry keeps the center card inside the gallery throughout the morph',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const base=layout(width,height,1);
    const baseStep=base.cardWidth+base.gap;
    for(let index=0;index<=1000;index++) {
      const current=layout(width,height,index/1000);
      const stepOffset=current.cardWidth+current.gap-baseStep;
      // Swiper centers stable slide boxes; each visual card is centered inside
      // its box. The animated track and per-rank offsets must preserve spacing.
      const cardLeft=rank=>width/2+rank*baseStep+current.trackX+rank*stepOffset-current.cardWidth/2;
      const activeLeft=cardLeft(0);
      assert.ok(activeLeft>=-0.000001,'The active card cannot disappear under the left clip');
      assert.ok(activeLeft+current.cardWidth<=current.galleryWidth+0.000001,'The active card cannot disappear under the right clip');
      const scaleOverhang=current.cardWidth*(1.035-1)/2;
      assert.ok(activeLeft-scaleOverhang>=-0.000001,'The center card zoom must fit inside the left gallery clip');
      assert.ok(activeLeft+current.cardWidth+scaleOverhang<=current.galleryWidth+0.000001,'The center card zoom must fit inside the right gallery clip');
      for(const rank of [-2,-1,0,1,2]) {
        const actualGap=cardLeft(rank+1)-cardLeft(rank)-current.cardWidth;
        assert.ok(Math.abs(actualGap-current.gap)<0.000001,'Fixed slide slots preserve the intended card overlap');
      }
      if(index===0) {
        assert.ok(activeLeft>=8 && activeLeft-scaleOverhang>=2-0.000001,'The opening card preserves clearance from the gallery leading edge even when zoomed');
        if(width===1130 && height===608) assert.ok(Math.abs(activeLeft-8)<0.000001,'The standard desktop deck keeps its 8px opening inset');
      }
      if(index===1000) assert.ok(Math.abs(activeLeft-(width-current.cardWidth)/2)<0.000001,'The expanded active card is centered');
    }
  }
});

test('REELS-HEADING-01: the same title phrases travel from three left-column rows to one centered top line',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const font=layout(width,height,0).font;
    // Use measured phrase widths as the browser does, plus the pre-measurement fallback.
    for(const measured of [[font*2.62,font*4.74,font*3.08],[]]) {
      const wordWidths=measured.length?measured:[font*2.7,font*5,font*3.1];
      const start=headingLayout(width,height,0,measured);
      const end=headingLayout(width,height,1,measured);
      assert.equal(start.words.length,3); assert.equal(end.words.length,3);
      assert.equal(start.descriptionOpacity,1); assert.equal(end.descriptionOpacity,0);
      assert.ok(end.eyebrowY<start.eyebrowY,'The eyebrow rises with the title');
      assert.ok(Math.abs(end.eyebrowX+width*0.31/2-width/2)<1e-9,'The eyebrow ends above the centered title');
      for(let index=0;index<3;index++) {
        const opening=start.words[index], final=end.words[index];
        assert.equal(opening.scale,1);
        assert.ok(Math.abs(opening.x+wordWidths[index]/2-width*0.31/2)<1e-9,'Every opening phrase is centered in the left column');
        if(index>0) assert.ok(opening.y>=start.words[index-1].y+font,'Opening title phrases occupy distinct rows');
        assert.equal(final.y,44,'Every phrase settles on the same top line');
        assert.ok(final.y<opening.y,'Every phrase visibly travels upward');
        assert.ok(final.y+font*1.02*final.scale<layout(width,height,1).galleryTop,'The final title clears the gallery');
        if(index>0) assert.ok(final.x>end.words[index-1].x+wordWidths[index-1]*end.words[index-1].scale,'The final phrases remain separate and readable');
        assert.equal('opacity' in opening,false,'Title phrases stay visible while moving instead of fading into another heading');
      }
      const right=end.words[2].x+wordWidths[2]*end.words[2].scale;
      assert.ok(Math.abs((end.words[0].x+right)/2-width/2)<1e-9,'The complete final title is centered across the gallery');
      assert.deepEqual(headingLayout(width,height,-1,measured),start);
      assert.deepEqual(headingLayout(width,height,2,measured),end);
    }
  }
});

test('REELS-HEADING-02: title motion is continuous, stays onscreen and never bounces downward',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const font=layout(width,height,0).font;
    const widths=[font*2.62,font*4.74,font*3.08];
    let previous=headingLayout(width,height,0,widths);
    for(let step=0;step<=1000;step++) {
      const current=headingLayout(width,height,step/1000,widths);
      for(const key of ['eyebrowX','eyebrowY','descriptionY','descriptionOpacity']) {
        assert.ok(Number.isFinite(current[key]),key);
        assert.ok(Math.abs(current[key]-previous[key])<6,`${key} must not jump at a phase boundary`);
      }
      assert.ok(current.eyebrowY<=previous.eyebrowY,'The eyebrow follows an upward-only path');
      assert.ok(current.descriptionOpacity>=0 && current.descriptionOpacity<=previous.descriptionOpacity);
      current.words.forEach((word,index)=>{
        for(const key of ['x','y','scale']) {
          assert.ok(Number.isFinite(word[key]),`Phrase ${index}: ${key}`);
          assert.ok(Math.abs(word[key]-previous.words[index][key])<6,`Phrase ${index}: ${key} must not jump between phases`);
        }
        assert.ok(word.y<=previous.words[index].y,'The phrase must not bounce back downward');
        assert.ok(word.scale>0 && word.scale<=previous.words[index].scale,'The phrase shrinks smoothly without pulsing');
        assert.ok(word.x>=0 && word.x+widths[index]*word.scale<=width,'Moving phrases must remain inside the visible frame');
        assert.ok(word.y>=0 && word.y+font*1.02*word.scale<=height,'Moving phrases must remain vertically visible');
      });
      previous=current;
    }
  }
});

test('REELS-HEADING-03: reversing or reentering retraces the same title position without stale state',()=>{
  for(const [width,height] of [[880,528],[1130,608],[1440,828],[911,1254]]) {
    const font=layout(width,height,0).font;
    const widths=[font*2.62,font*4.74,font*3.08];
    const forward=Array.from({length:101},(_,index)=>headingLayout(width,height,index/100,widths));
    for(let index=100;index>=0;index--) assert.deepEqual(headingLayout(width,height,index/100,widths),forward[index]);
    for(const index of [17,82,41,0,100,63]) assert.deepEqual(headingLayout(width,height,index/100,widths),forward[index],'Resuming a title transition must not jump to another phrase layout');
  }
});
