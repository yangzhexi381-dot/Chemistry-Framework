/* A single raster budget for the universe and the symmetry viewport. */
((root) => {
  function bufferSize(width, height, dpr, economy, uhd) {
    if (!(width > 0 && height > 0)) return {width:1,height:1};
    const scale = economy ? 1 : uhd
      ? Math.min(3840 / Math.max(width, height), 2160 / Math.min(width, height))
      : Math.min(2, dpr || 1);
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale))
    };
  }

  function isUhd() {
    const query=new URLSearchParams(root.location.search);
    if(query.has('quality'))return query.get('quality')==='4k';
    const key='fe.cinema.uhd';
    try{
      const preference=root.sessionStorage.getItem(key)??root.localStorage.getItem(key);
      return preference==='on';
    }catch{return false}
  }

  const api = {bufferSize,isUhd};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CFSpatialResolution = api;
})(globalThis);
