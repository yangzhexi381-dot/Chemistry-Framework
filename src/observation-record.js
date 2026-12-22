/* Snapshot adapters call the same kernels used by the scene. Never copy the hidden specimen. */
((root)=>{
  function readings(index,{all,probe,s},frame){
    const e=root.CFEnsemble, o=root.CFObserver;
    const field=()=>e.ligandField(all[4].geometry,all[4].splitting,all[4].pairing);
    switch(index){
      case 0:{
        const sample=root.CFOdyssey.field(frame.psi,probe);
        return {'N':frame.shots.length,'ξ':probe,'Re ψ':sample.real,'Im ψ':sample.imag,'|ψ|²':sample.rho};
      }
      case 1:{
        const c=frame.comparison;
        return {'τ':frame.t,'v(0)':c.v,'Hv / E₁':c.h,['H → '+frame.op]:c.left,[frame.op+' → H']:c.right,'‖[H/E₁,O]v‖':c.difference};
      }
      case 2:return {'σyz(B)':frame.parity,'σyz(V)':frame.odd?-1:1,'Π':frame.gate};
      case 3:{
        const p=frame.pair;
        return {'H/E*':p.matrix,'ε−, ε+':[p.low,p.high],'ψ−':p.lower,'ψ+':p.upper,'n−, n+':p.filling,'nA, nB':p.pop};
      }
      case 4:{
        const v=field();
        return {'Δ, P (kJ/mol)':[s.splitting,s.pairing],'ε (kJ/mol)':v.levels,'E (kJ/mol)':v.states.map(q=>q.energy),'g':v.states.map(q=>q.degeneracy)};
      }
      case 5:{
        const v=e.canonical(field().states,s.temperature);
        return {'T (K)':s.temperature,'Z₀':v.partition,'p':v.probability,'U (kJ/mol)':v.energy,'F (kJ/mol)':v.freeEnergy,'S (kJ/mol/K)':v.entropy};
      }
      case 6:{
        const v=e.nucleus(0,s.gamma,s.driving,all[5].temperature);
        return {'T (K)':all[5].temperature,'γ (mJ/m²)':s.gamma,'Δgᵥ (MJ/m³)':s.driving,'r* (nm)':v.critical,'ΔG*hom / kBT':v.barrier,
          ...(s.cap?{'f':root.CFCap(s.wet).factor}:{})};
      }
      case 7:{
        const v=e.kinetics(s.temperature,s.barrier,s.catalyst);
        return {'T (K)':s.temperature,'k→ (s⁻¹)':v.forward,'k← (s⁻¹)':v.reverse,'x(t)':e.evolve(v,[1,0,0],s.time),'x(eq)':v.equilibrium};
      }
      case 8:return {'t (s)':s.polymer.time,'N':s.stats.count,'DPₙ':s.stats.dpNumber,'DPw':s.stats.dpWeight,'Đ':s.stats.dispersity};
      case 9:return {'cᵥ, cₛ':[s.vacancy,s.impurity],'1/d (μm⁻¹)':s.grain,'D/D₀':s.metrics.diffusion,'σ/σ₀':s.metrics.strength};
      case 10:return Object.fromEntries(s.seen.map(k=>[o.modes[k]+' RMS*',o.residual(k,s.guess,s.target)]));
      case 11:return {'φ':s.fraction,'A (cm²)':s.area,'L (μm)':s.thickness,'I(A) (mA)':s.ref?.dc,'I(B) (mA)':s.result?.dc};
      default:return {};
    }
  }
  root.CFReadings=readings;
  if(typeof module==='object')module.exports=readings;
})(globalThis);
