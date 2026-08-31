import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { useStore } from '../lib/store';
import { MOVIES, GENRE_COLORS, FEEL_COLORS } from '../data/mockData';

/* ═══ Particle Burst ═══ */
function Particle({ x, y, onDone }) {
  const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 130, s = 3 + Math.random() * 5;
  const c = ['#D4AF37','#fff','#bbb','#ffe066','#c0c0c0'][Math.floor(Math.random() * 5)];
  return (
    <motion.div
      style={{ position:'fixed', left:x, top:y, width:s, height:s, borderRadius: Math.random()>0.5?'50%':2, background:c, zIndex:9999, pointerEvents:'none' }}
      initial={{ x:0, y:0, opacity:1, scale:1 }}
      animate={{ x: Math.cos(a)*d, y: Math.sin(a)*d+60, opacity:0, scale:0 }}
      transition={{ duration: 0.55+Math.random()*0.35, ease:'easeOut' }}
      onAnimationComplete={onDone}
    />
  );
}

/* ═══ Sealed Foil Pack ═══ */
function SealedPack({ onTear, packNumber }) {
  const W=260, H=370, TH=W*0.75;
  const dragX = useMotionValue(0);
  const fillW = useTransform(dragX, [0,W], ['0%','100%']);
  const stripBg = useTransform(dragX, [0,W], ['rgba(255,255,255,0.07)','rgba(212,175,55,0.35)']);

  return (
    <motion.div key="sealed" initial={{opacity:0,scale:0.88,y:20}} animate={{opacity:1,scale:1,y:0}} exit={{scale:1.06,opacity:0,filter:'blur(10px)',y:-24}} transition={{type:'spring',stiffness:320,damping:28}}>
      <div style={{ width:W, height:H, position:'relative', borderRadius:10, overflow:'hidden',
        background:'linear-gradient(160deg,#e0e0e0 0%,#b8b8b8 20%,#888 45%,#aaa 60%,#d0d0d0 80%,#f0f0f0 100%)',
        border:'2px solid #909090', boxShadow:'0 30px 70px rgba(0,0,0,0.8),inset 0 1px 0 rgba(255,255,255,0.5),inset 0 -1px 0 rgba(0,0,0,0.4)' }}>
        {[12,28,44,60,76].map((p,i)=>(<div key={i} style={{position:'absolute',left:0,right:0,top:`${p}%`,height:'5%',background:'rgba(255,255,255,0.09)',transform:'skewY(-2deg)',pointerEvents:'none'}}/>))}
        <motion.div drag="x" dragConstraints={{left:0,right:W}} dragElastic={0.02}
          style={{ position:'absolute',top:54,left:0,right:0,height:34,x:dragX,background:stripBg,borderTop:'1.5px dashed rgba(255,255,255,0.55)',borderBottom:'1.5px dashed rgba(255,255,255,0.55)',cursor:'grab',display:'flex',alignItems:'center',paddingLeft:14,zIndex:20,touchAction:'none' }}
          whileTap={{cursor:'grabbing'}} onDragEnd={(_,info)=>{if(Math.abs(info.offset.x)>=TH)onTear();else dragX.set(0);}}>
          <motion.div style={{position:'absolute',left:0,top:0,bottom:0,background:'rgba(212,175,55,0.22)',width:fillW,pointerEvents:'none'}}/>
          <span style={{fontFamily:'monospace',fontSize:9,color:'rgba(255,255,255,0.75)',letterSpacing:'0.2em',pointerEvents:'none',position:'relative',zIndex:1}}>✂ DRAG → TO TEAR OPEN</span>
        </motion.div>
        <div style={{position:'absolute',top:36,right:14,fontFamily:'monospace',fontSize:9,color:'rgba(255,255,255,0.5)',letterSpacing:'0.12em',pointerEvents:'none'}}>TEAR HERE</div>
        <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14,paddingTop:30,pointerEvents:'none'}}>
          <div style={{width:48,height:48,borderRadius:'50%',background:'rgba(0,0,0,0.28)',border:'2px solid rgba(0,0,0,0.35)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22}}>🎬</div>
          <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:700,fontSize:15,color:'#2a2a2a',letterSpacing:'0.06em'}}>CinePulse</span>
          <div style={{padding:'0 20px',textAlign:'center',marginTop:16}}>
            <p style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:800,fontSize:15,color:'#1a1a1a',letterSpacing:'0.04em',textTransform:'uppercase',lineHeight:1.35}}>
              South Indian<br/>Cinema Pack<br/><span style={{color:'#555',fontSize:13,fontWeight:600}}>— Series {packNumber} —</span>
            </p>
          </div>
        </div>
        {[{top:10,left:10},{top:10,right:10},{bottom:10,left:10},{bottom:10,right:10}].map((pos,i)=>(
          <div key={i} style={{position:'absolute',width:9,height:9,borderRadius:'50%',background:'radial-gradient(circle at 35% 35%,#ccc 0%,#666 60%,#444 100%)',border:'1px solid #333',...pos,pointerEvents:'none'}}/>
        ))}
      </div>
    </motion.div>
  );
}

/* ═══ Movie Detail Modal ═══ */
function MovieDetail({ movie, onClose }) {
  if (!movie) return null;
  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
      style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(0,0,0,0.85)',display:'flex',alignItems:'center',justifyContent:'center',padding:24}}
      onClick={onClose}>
      <motion.div initial={{scale:0.9,y:30}} animate={{scale:1,y:0}} exit={{scale:0.9,y:30}} transition={{type:'spring',stiffness:300,damping:26}}
        onClick={e=>e.stopPropagation()}
        style={{background:'#161616',borderRadius:14,border:'1.5px solid #2a2a2a',maxWidth:440,width:'100%',overflow:'hidden',boxShadow:'0 40px 80px rgba(0,0,0,0.8)'}}>
        {/* Poster header */}
        <div style={{position:'relative',height:200,overflow:'hidden'}}>
          <img src={movie.poster||movie.poster_url} alt={movie.title} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}
            onError={e=>{e.target.style.display='none';e.target.parentElement.style.background='linear-gradient(135deg,#1c1c1c,#2e2e2e)';}}/>
          <div style={{position:'absolute',inset:0,background:'linear-gradient(to top, #161616 0%, transparent 60%)'}}/>
          <button onClick={onClose} style={{position:'absolute',top:12,right:12,width:32,height:32,borderRadius:'50%',background:'rgba(0,0,0,0.6)',border:'1px solid #444',color:'#aaa',fontSize:16,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
        </div>
        {/* Content */}
        <div style={{padding:'0 24px 24px'}}>
          <p style={{fontFamily:'monospace',fontSize:9,color:'#666',letterSpacing:'0.12em',marginBottom:6}}>
            {movie.language?.toUpperCase()} · {movie.year} · {movie.feel?.toUpperCase()}
          </p>
          <h2 style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:800,fontSize:22,color:'#fff',marginBottom:4}}>{movie.title}</h2>
          <p style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:12,color:'#D4AF37',letterSpacing:'0.06em',marginBottom:16}}>{movie.director}</p>

          {/* Actors */}
          {movie.actors && (
            <div style={{marginBottom:16}}>
              <p style={{fontFamily:'monospace',fontSize:8,color:'#555',letterSpacing:'0.15em',marginBottom:6,textTransform:'uppercase'}}>Cast</p>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {movie.actors.map(a=>(<span key={a} style={{padding:'4px 10px',background:'rgba(255,255,255,0.06)',border:'1px solid #333',borderRadius:4,fontFamily:"'Space Grotesk',sans-serif",fontSize:11,color:'#ccc'}}>{a}</span>))}
              </div>
            </div>
          )}

          {/* Genres */}
          {movie.genres && (
            <div style={{marginBottom:16}}>
              <p style={{fontFamily:'monospace',fontSize:8,color:'#555',letterSpacing:'0.15em',marginBottom:6,textTransform:'uppercase'}}>Genres</p>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {movie.genres.map(g=>(<span key={g} style={{padding:'4px 10px',background:GENRE_COLORS[g]?`${GENRE_COLORS[g]}22`:'rgba(255,255,255,0.06)',border:`1px solid ${GENRE_COLORS[g]||'#333'}44`,borderRadius:4,fontFamily:"'Space Grotesk',sans-serif",fontSize:11,color:GENRE_COLORS[g]||'#ccc'}}>{g}</span>))}
              </div>
            </div>
          )}

          {/* Match Score */}
          {movie.matchScore && (
            <div style={{marginBottom:16}}>
              <p style={{fontFamily:'monospace',fontSize:8,color:'#555',letterSpacing:'0.15em',marginBottom:6,textTransform:'uppercase'}}>Match Score</p>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div style={{flex:1,height:6,background:'#222',borderRadius:3,overflow:'hidden'}}>
                  <motion.div initial={{width:0}} animate={{width:`${movie.matchScore}%`}} transition={{duration:0.8,ease:'easeOut'}} style={{height:'100%',background:`linear-gradient(90deg,#D4AF37,${FEEL_COLORS[movie.feel]||'#D4AF37'})`,borderRadius:3}}/>
                </div>
                <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:800,fontSize:18,color:'#D4AF37'}}>{movie.matchScore}%</span>
              </div>
            </div>
          )}

          {/* Why this movie */}
          {movie.matchReasons && (
            <div>
              <p style={{fontFamily:'monospace',fontSize:8,color:'#555',letterSpacing:'0.15em',marginBottom:8,textTransform:'uppercase'}}>Why This Movie</p>
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {movie.matchReasons.map((r,i)=>(
                  <div key={i} style={{display:'flex',gap:10,alignItems:'flex-start'}}>
                    <div style={{width:6,height:6,borderRadius:'50%',marginTop:5,flexShrink:0,background:r.type==='actor'?'#E8A634':r.type==='director'?'#2ECFA8':'#E85454'}}/>
                    <div>
                      <span style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:11,fontWeight:700,color:'#ddd'}}>{r.label}</span>
                      <p style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:10,color:'#777',marginTop:2,lineHeight:1.4}}>{r.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══ Card Display (no drag — uses buttons) ═══ */
function CardDisplay({ movie, isTop, style, onClick }) {
  return (
    <motion.div
      style={{ ...style, position:'absolute', width:240, height:360, cursor:isTop?'pointer':'default', userSelect:'none' }}
      animate={{ scale: style.scale||1, y: style.yOff||0 }}
      transition={{ type:'spring', stiffness:350, damping:28 }}
      onClick={isTop ? onClick : undefined}
    >
      <div style={{ width:'100%',height:'100%',borderRadius:12,overflow:'hidden',position:'relative',
        border:'1.5px solid rgba(255,255,255,0.18)',
        boxShadow: isTop ? '0 28px 60px rgba(0,0,0,0.75),0 0 0 1px rgba(255,255,255,0.06)' : '0 8px 24px rgba(0,0,0,0.5)',
        background:'#111' }}>
        <img src={movie.poster||movie.poster_url} alt={movie.title}
          style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}
          onError={e=>{e.target.style.display='none';e.target.parentElement.style.background='linear-gradient(135deg,#1c1c1c,#2e2e2e)';}}/>
        <div style={{position:'absolute',inset:0,background:'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.2) 50%, transparent 100%)'}}/>
        <div style={{position:'absolute',bottom:0,left:0,right:0,padding:'24px 14px 14px'}}>
          <p style={{fontFamily:'monospace',fontSize:9,color:'#888',letterSpacing:'0.12em',marginBottom:4}}>{movie.language?.toUpperCase()} · {movie.year}</p>
          <p style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:800,fontSize:16,color:'#fff',letterSpacing:'-0.01em',marginBottom:2,lineHeight:1.2}}>{movie.title}</p>
          <p style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:10,color:'#D4AF37',letterSpacing:'0.06em'}}>{movie.director}</p>
        </div>
        <div style={{position:'absolute',top:10,left:12,fontFamily:'monospace',fontSize:8,color:'rgba(255,255,255,0.3)',letterSpacing:'0.1em'}}>CP·{String(movie.id).padStart(3,'0')}</div>
        {/* Tap hint on top card */}
        {isTop && <div style={{position:'absolute',top:10,right:12,fontFamily:'monospace',fontSize:7,color:'rgba(255,255,255,0.35)',letterSpacing:'0.1em',textTransform:'uppercase'}}>tap for details</div>}
      </div>
    </motion.div>
  );
}

/* ═══ Action Button ═══ */
function ActionBtn({ label, icon, color, onClick }) {
  const [pressed, setPressed] = useState(false);
  return (
    <button onClick={()=>{setPressed(true);setTimeout(()=>{setPressed(false);onClick?.();},150);}}
      style={{width:56,height:56,borderRadius:'50%',border:`2.5px solid ${color}44`,background:pressed?`${color}22`:'rgba(255,255,255,0.03)',
        display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:2,cursor:'pointer',
        transform:pressed?'scale(0.9)':'scale(1)',boxShadow:pressed?'none':`0 4px 20px ${color}22`,transition:'transform 0.12s, box-shadow 0.12s'}}>
      <span style={{fontSize:20}}>{icon}</span>
      <span style={{fontFamily:'monospace',fontSize:6,color:color,letterSpacing:'0.1em',textTransform:'uppercase'}}>{label}</span>
    </button>
  );
}

/* ═══ Mechanical Button ═══ */
function MechButton({ label, onClick, disabled, accent }) {
  const [pressed, setPressed] = useState(false);
  return (
    <button disabled={disabled} onClick={()=>{if(disabled)return;setPressed(true);setTimeout(()=>{setPressed(false);onClick?.();},160);}}
      style={{padding:'13px 28px',border:`2px solid ${accent?'#886000':'#3a3a3a'}`,borderRadius:4,
        background:accent?(pressed?'#9a6800':'linear-gradient(180deg,#c8a800,#9a6800)'):(pressed?'#111':'linear-gradient(180deg,#2e2e2e,#1a1a1a)'),
        color:accent?'#0d0d0d':'#fff',fontFamily:"'Space Grotesk',sans-serif",fontWeight:700,fontSize:11,letterSpacing:'0.2em',textTransform:'uppercase',
        cursor:disabled?'not-allowed':'pointer',opacity:disabled?0.3:1,transform:pressed?'translateY(2px)':'translateY(0)',
        boxShadow:pressed?'inset 0 3px 8px rgba(0,0,0,0.6)':'0 4px 14px rgba(0,0,0,0.5),inset 0 1px 0 rgba(255,255,255,0.08)',
        transition:'transform 0.1s, box-shadow 0.1s',display:'flex',alignItems:'center',gap:8}}>
      <span style={{fontSize:13,opacity:0.7}}>⚙</span>{label}
    </button>
  );
}

/* ═══ Main MoviePack Component ═══ */
export default function MoviePack() {
  const currentDeck = useStore(s=>s.currentDeck);
  const recommendationPool = useStore(s=>s.recommendationPool);
  const foundations = useStore(s=>s.foundations);
  const initDeck = useStore(s=>s.initDeck);
  const likeMovieStore = useStore(s=>s.likeMovie);
  const skipMovieStore = useStore(s=>s.skipMovie);
  const likedMovies = useStore(s=>s.likedMovies);
  const skippedMovies = useStore(s=>s.skippedMovies);

  const buildDeck = useCallback(()=>{
    // Get all already-seen IDs to exclude
    const seenIds = new Set([...likedMovies.map(m=>m.id), ...skippedMovies.map(m=>m.id)]);
    const pool = currentDeck.length >= 5 ? [...currentDeck,...recommendationPool] : MOVIES;
    const fresh = pool.filter(m => !seenIds.has(m.id));
    const shuffled = [...fresh].sort(()=>Math.random()-0.5);
    return shuffled.slice(0,10);
  },[currentDeck,recommendationPool,likedMovies,skippedMovies]);

  const [packNumber, setPackNumber] = useState(1);
  const [isTorn, setIsTorn] = useState(false);
  const [cards, setCards] = useState(()=>buildDeck());
  const [dismissed, setDismissed] = useState([]);
  const [particles, setParticles] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [skipped, setSkipped] = useState([]);
  const [detailMovie, setDetailMovie] = useState(null);

  const packRef = useRef(null);
  const activeCards = cards.filter(c=>!dismissed.includes(c.id));

  const handleTear = () => {
    if (packRef.current) {
      const rect = packRef.current.getBoundingClientRect();
      setParticles(Array.from({length:26},(_,i)=>({id:Date.now()+i,x:rect.left+rect.width/2,y:rect.top+66})));
    }
    setIsTorn(true);
  };

  const handleLike = () => {
    if (activeCards.length === 0) return;
    const movie = activeCards[activeCards.length - 1];
    setWatchlist(w=>[...w,movie]);
    setDismissed(d=>[...d,movie.id]);
    likeMovieStore(movie);
  };

  const handleSkip = () => {
    if (activeCards.length === 0) return;
    const movie = activeCards[activeCards.length - 1];
    setSkipped(s=>[...s,movie]);
    setDismissed(d=>[...d,movie.id]);
    skipMovieStore(movie);
  };

  const handleMintNew = async () => {
    setIsTorn(false);
    setDismissed([]);
    setWatchlist([]);
    setSkipped([]);
    setPackNumber(n=>n+1);
    if (foundations.length > 0) await initDeck();
    setTimeout(()=>setCards(buildDeck()),400);
  };

  const removeParticle = id => setParticles(p=>p.filter(x=>x.id!==id));

  return (
    <div style={{width:'100%',height:'100%',minHeight:'calc(100vh - 64px)',background:'#0d0d0d',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',overflow:'hidden',position:'relative',fontFamily:"'Space Grotesk',sans-serif"}}>
      {/* Spotlights */}
      <div style={{position:'absolute',top:0,left:'20%',width:280,height:380,background:'radial-gradient(ellipse at top,rgba(255,255,255,0.05) 0%,transparent 70%)',pointerEvents:'none'}}/>
      <div style={{position:'absolute',top:0,right:'20%',width:280,height:380,background:'radial-gradient(ellipse at top,rgba(255,255,255,0.05) 0%,transparent 70%)',pointerEvents:'none'}}/>

      {/* Title */}
      <div style={{textAlign:'center',marginBottom:24,zIndex:10}}>
        <h1 style={{fontWeight:900,fontSize:'clamp(20px,3.5vw,44px)',color:'#fff',letterSpacing:'-0.01em',textTransform:'uppercase',lineHeight:1}}>MOVIE PACK OPENING STUDIO</h1>
        <p style={{fontFamily:'monospace',fontSize:10,color:'#444',letterSpacing:'0.18em',marginTop:8}}>VARIANT {packNumber} OF ∞</p>
      </div>

      {/* Lifetime stats bar */}
      <div style={{display:'flex',gap:20,marginBottom:20,zIndex:10,fontFamily:'monospace',fontSize:9,letterSpacing:'0.12em'}}>
        <span style={{color:'#2ecc71'}}>♥ {likedMovies.length} TOTAL LIKED</span>
        <span style={{color:'#444'}}>|</span>
        <span style={{color:'#e74c3c'}}>✗ {skippedMovies.length} TOTAL SKIPPED</span>
      </div>

      {/* Main stage */}
      <div ref={packRef} style={{position:'relative',zIndex:10,display:'flex',alignItems:'center',justifyContent:'center',width:280,height:400}}>
        <AnimatePresence mode="wait">
          {!isTorn ? (
            <SealedPack key={`pack-${packNumber}`} onTear={handleTear} packNumber={packNumber}/>
          ) : (
            <motion.div key="stack" initial={{opacity:0}} animate={{opacity:1}} style={{position:'relative',width:240,height:360,display:'flex',alignItems:'center',justifyContent:'center'}}>
              {activeCards.length === 0 ? (
                <motion.div key="empty" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} style={{textAlign:'center',color:'#444',position:'absolute'}}>
                  <p style={{fontFamily:'monospace',fontSize:12,letterSpacing:'0.15em',marginBottom:12}}>// STACK EMPTY</p>
                  <p style={{fontSize:11,color:'#333',letterSpacing:'0.1em'}}>{watchlist.length} liked · {skipped.length} skipped</p>
                </motion.div>
              ) : (
                activeCards.map((movie,i)=>{
                  const isTop = i===activeCards.length-1;
                  const fromTop = activeCards.length-1-i;
                  return (
                    <CardDisplay key={movie.id} movie={movie} isTop={isTop}
                      style={{zIndex:i+1, scale:1-fromTop*0.04, yOff:fromTop*8}}
                      onClick={()=>setDetailMovie(movie)}/>
                  );
                })
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Like / Skip buttons */}
      {isTorn && activeCards.length > 0 && (
        <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.2}}
          style={{display:'flex',alignItems:'center',gap:32,marginTop:24,zIndex:10}}>
          <ActionBtn label="Skip" icon="✗" color="#e74c3c" onClick={handleSkip}/>
          <div style={{fontFamily:'monospace',fontSize:10,color:'#555',letterSpacing:'0.12em',textAlign:'center',minWidth:50}}>
            {activeCards.length}<br/><span style={{fontSize:7,color:'#333'}}>LEFT</span>
          </div>
          <ActionBtn label="Like" icon="♥" color="#2ecc71" onClick={handleLike}/>
        </motion.div>
      )}

      {/* Pack score */}
      {isTorn && (watchlist.length > 0 || skipped.length > 0) && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
          style={{marginTop:16,display:'flex',gap:24,zIndex:10,fontFamily:'monospace',fontSize:10,letterSpacing:'0.12em'}}>
          <span style={{color:'#2ecc71'}}>✓ {watchlist.length} LIKED</span>
          <span style={{color:'#555'}}>|</span>
          <span style={{color:'#e74c3c'}}>✗ {skipped.length} SKIPPED</span>
        </motion.div>
      )}

      {/* Controls */}
      <div style={{display:'flex',gap:16,marginTop:24,zIndex:10}}>
        <MechButton label="Mint New Pack" accent onClick={handleMintNew}/>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {detailMovie && <MovieDetail movie={detailMovie} onClose={()=>setDetailMovie(null)}/>}
      </AnimatePresence>

      {/* Particles */}
      {particles.map(p=>(<Particle key={p.id} x={p.x} y={p.y} onDone={()=>removeParticle(p.id)}/>))}
    </div>
  );
}
