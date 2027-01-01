// A round's presentation clock never steps Match. The owner advances it only
// on visible, unpaused animation frames. No queued timeouts can arm a later round.
export const OPENING_MARKS=Object.freeze({one:3.15,two:3.80,three:4.45,start:5.10,off:5.46})
export class OpeningRitual {
 constructor(){this.reset()}
 reset(){this.elapsed=null;this.rematch=false}
 begin(rematch=false){this.rematch=!!rematch;this.elapsed=this.rematch?1.84:0}
 advance(dt){
  if(this.elapsed===null||!Number.isFinite(dt)||dt<=0)return
  // Quantize floating-point roundoff at a mark, not the frame cadence.
  // A retry keeps the actual full bow, but omits walking in and compresses
  // the camera's handover after bow. The very first opening is untouched.
  const factor=this.rematch&&this.elapsed>=3.18&&this.locked?2.65:1
  const time=this.elapsed+dt*factor
  // Never skip START on a slow device: give it a full visible beat before
  // the presentation clock is retired. The simulation starts on that boundary.
  if(this.locked&&time+1e-9>=OPENING_MARKS.start)this.elapsed=OPENING_MARKS.start
  else this.elapsed=time+1e-9>=OPENING_MARKS.off?null:time
 }
 get locked(){return this.elapsed!==null&&this.elapsed+1e-9<OPENING_MARKS.start}
 get cue(){
  if(this.elapsed===null)return null
  const t=this.elapsed+1e-9,m=OPENING_MARKS
  if(this.rematch)return t>=m.start?'START':t>=m.three?1:null
  return t>=m.start?'START':t>=m.three?3:t>=m.two?2:t>=m.one?1:null
 }
}
