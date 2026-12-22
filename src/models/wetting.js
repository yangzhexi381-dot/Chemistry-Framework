((root)=>{
  // Spherical cap at fixed volume 4π/3 in reference-radius units.
  function cap(cosine){
    if(!Number.isFinite(cosine)||Math.abs(cosine)>.94)throw new RangeError('Partial wetting only');
    const factor=(2+cosine)*(1-cosine)**2/4;
    const radius=Math.cbrt(1/factor);
    return {factor,radius,theta:Math.acos(cosine),height:radius*(1-cosine),base:radius*Math.sqrt(1-cosine*cosine)};
  }
  if(typeof module==='object')module.exports=cap;else root.CFCap=cap;
})(globalThis);
