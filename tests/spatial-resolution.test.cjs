const test=require('node:test');
const assert=require('node:assert/strict');
const {bufferSize}=require('../src/spatial-resolution.js');

test('spatial UHD fits the view inside a landscape or portrait 4K raster',()=>{
  const sizes=[
    [640,360,3840,2160],
    [360,640,2160,3840],
    [390,844,1774,3840],
    [1024,768,2880,2160],
    [7680,4320,3840,2160]
  ];
  for(const [w,h,width,height] of sizes){
    assert.deepEqual(bufferSize(w,h,3,false,true),{width,height});
  }
});

test('economy overrides the UHD request and automatic stays capped at 2× device pixels',()=>{
  assert.deepEqual(bufferSize(640,360,3,true,true),{width:640,height:360});
  assert.deepEqual(bufferSize(640,360,3,false,false),{width:1280,height:720});
  assert.deepEqual(bufferSize(640,360,1.25,false,false),{width:800,height:450});
});
