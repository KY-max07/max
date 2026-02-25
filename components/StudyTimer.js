"use client";

import React, { useState, useEffect, useRef } from "react";
import Webcam from "react-webcam";
import * as tf from "@tensorflow/tfjs";
import * as blazeface from "@tensorflow-models/blazeface";
import { usePiP } from "../hooks/usePiP";

const StudyTimer = ({
  onSessionComplete,
  session,
}) => {
  const webcamRef = useRef(null);
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // PiP Hook
  const { isPiPActive, togglePiP, PiPContainer, isSupported } = usePiP({
      width: 500,
      height: 500,
  });

  // Timer State
  const [isActive, setIsActive] = useState(false);
  const targetSeconds = (session?.targetHours || 1) * 3600;
  const [timeSpent, setTimeSpent] = useState(0);
  const [isDistracted, setIsDistracted] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  const [interactionState, setInteractionState] = useState("neutral");

  // Eye Tracking State
  const [eyePosition, setEyePosition] = useState({ x: 0, y: 0 });
  const [eyeState, setEyeState] = useState("neutral"); // neutral, blink, sleep, angry, happy, pain

  // Load BlazeFace Model
  useEffect(() => {
    const loadModel = async () => {
      await tf.ready();
      const loadedModel = await blazeface.load();
      setModel(loadedModel);
      setLoading(false);
    };
    loadModel();
  }, []);

  // Sound Effects
  const playSiren = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Pleasant "ding" sound
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
    
    // Soft attack and decay
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1.0);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 1.0);
  };

  const playOuch = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.2); // Bonk!

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  };

  const playSleep = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 1.0); // Dropping pitch

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1.0);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 1.0);
  };

  const playWake = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.5); // Rising pitch

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  const playSuccess = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // Play a nice major tierce/chord
    [523.25, 659.25, 783.99].forEach((freq, i) => { // C Major
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.frequency.value = freq;
        osc.type = 'sine';
        
        gain.gain.setValueAtTime(0.1, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 1.5);
        
        osc.start(audioContext.currentTime + i * 0.1); // Stagger slightly
        osc.stop(audioContext.currentTime + 1.5);
    });
  };

  // Blinking Logic
  useEffect(() => {
    if (eyeState === "sleep" || eyeState === "angry" || eyeState === "happy" || eyeState === "pain") return;

    const blinkInterval = setInterval(() => {
      setEyeState("blink");
      setTimeout(() => setEyeState("neutral"), 200);
    }, Math.random() * 4000 + 2000);

    return () => clearInterval(blinkInterval);
  }, [eyeState]);

  // Update Eye State based on Activity
  useEffect(() => {
    if (interactionState === "pain") {
        setEyeState("pain");
        const timeout = setTimeout(() => {
            setInteractionState("neutral");
        }, 1000); // 1 second of pain
        return () => clearTimeout(timeout);
    }
    
    if (isCompleted) {
       setEyeState("happy");
    } else if (isSleeping) {
        setEyeState("sleep");
    } else if (!isActive) {
      setEyeState("neutral");
    } else if (isDistracted && session?.maxInspection) {
      setEyeState("angry");
    } else {
      setEyeState("neutral");
    }
  }, [isActive, isDistracted, session, isCompleted, isSleeping, interactionState]);

  // Trigger Sound on Distraction
  useEffect(() => {
    if (isDistracted && isActive && session?.maxInspection && !isCompleted && !isSleeping) {
      playSiren();
      const interval = setInterval(playSiren, 1000); // Faster siren
      return () => clearInterval(interval);
    }
  }, [isDistracted, isActive, session, isCompleted, isSleeping]);

  // Face Detection Loop & Eye Tracking
  useEffect(() => {
    let intervalId;

    const detectFace = async () => {
      if (
        typeof webcamRef.current !== "undefined" &&
        webcamRef.current !== null &&
        webcamRef.current.video.readyState === 4 &&
        model &&
        !isSleeping // Don't track if sleeping
      ) {
        const video = webcamRef.current.video;
        const predictions = await model.estimateFaces(video, false);

        if (predictions.length > 0) {
          setIsDistracted(false);
          // Calculate face center for eye tracking
          const start = predictions[0].topLeft;
          const end = predictions[0].bottomRight;
          const size = [end[0] - start[0], end[1] - start[1]];
          const center = [start[0] + size[0] / 2, start[1] + size[1] / 2];

          // Normalize position (-1 to 1) based on video dimensions (usually 640x480)
          // Invert X for mirror effect (move left = eyes look left)
          const x = ((center[0] - 320) / 320) * -1; 
          const y = (center[1] - 240) / 240;
          
          // Smooth the movement slightly, increased sensitivity
          setEyePosition({ x: x * 30, y: y * 30 }); // Reduced movement range for smaller eyes
        } else {
          setIsDistracted(true);
          setEyePosition({ x: 0, y: 0 }); // Center eyes when lost
        }
      }
    };

    if (isActive && !loading && !isCompleted && !isSleeping) {
      intervalId = setInterval(detectFace, 100); // Faster checks for tracking
    } else {
        setIsDistracted(false); // Reset distraction if paused or sleeping
        setEyePosition({ x: 0, y: 0 });
    }

    return () => clearInterval(intervalId);
  }, [isActive, loading, model, isCompleted, isSleeping]);


  // Timer Logic
  useEffect(() => {
    let intervalId;
    
    const shouldRun = isActive && (!isDistracted || isSleeping) && !isCompleted;

    if (shouldRun) {
      // When starting or resuming, set the "effective start time"
      // This calculates back in time to where 0 would have been based on current progress
      const effectiveStartTime = Date.now() - (timeSpent * 1000);
      
      intervalId = setInterval(() => {
        const now = Date.now();
        const totalSeconds = Math.floor((now - effectiveStartTime) / 1000);
        
        if (totalSeconds >= targetSeconds) {
            setTimeSpent(targetSeconds);
            setIsCompleted(true);
            setIsActive(false);
            playSuccess();
            setTimeout(() => {
                onSessionComplete(targetSeconds);
            }, 4000);
        } else {
            setTimeSpent(totalSeconds);
        }
      }, 1000); // Update every second (UI only, logic is drift-proof)
    }

    return () => clearInterval(intervalId);
  }, [isActive, isDistracted, isSleeping, isCompleted, targetSeconds, onSessionComplete]);


  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    // Always show hours
    return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleEyeClick = () => {
      setInteractionState("pain");
      playOuch();
      // Add a small shake effect logic if needed in CSS or here
  };

  return (
    <>
    {/* Hidden Webcam for Logic - Kept in Main Window to avoid TF.js context issues */}
    {!isSleeping && (
        <Webcam
            ref={webcamRef}
            className="absolute opacity-0 pointer-events-none"
            width={640}
            height={480}
            videoConstraints={{ facingMode: "user" }}
        />
    )}

    <PiPContainer>
    <div className="fixed inset-0 bg-black z-50 flex flex-col overflow-hidden text-neutral-200">
       
       {/* Top Bar: Title & Controls */}
       <div className="w-full justify-between items-start p-[4vmin] z-20 shrink-0 [@media(max-height:500px)]:hidden flex">
           {/* Left: Title */}
           <div className="flex flex-col">
                <h1 className="text-neutral-500 text-[3vmin] md:text-xl capitalize font-semibold tracking-tight leading-none">{session?.title || "STUDY SESSION"}</h1>
                {session?.deadline && (
                    <p className="text-neutral-600 text-[2.5vmin] md:text-xs mt-1 font-semibold">
                        DUE: {new Date(session.deadline).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
                    </p>
                )}
           </div>

           {/* Right: Controls */}
           <div className="flex items-center gap-[2vmin]">
                {isSupported && (
                    <button
                        onClick={togglePiP}
                        className="p-[1vmin] text-neutral-500 hover:text-white transition-colors"
                        title={isPiPActive ? "Exit PiP" : "Enter PiP"}
                    >
                        {isPiPActive ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-[4vmin] h-[4vmin] max-w-[20px] max-h-[20px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="" strokeLinejoin=""><path d="M18 6L6 18M6 6l12 12"/></svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-[4vmin] h-[4vmin] max-w-[20px] max-h-[20px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="" strokeLinejoin="round">
                                <rect x="2" y="2" width="20" height="20" rx="2.5" ry="2.5" />
                                <rect x="13" y="13" width="18" height="18" rx="1" stroke="black" fill="currentColor" />
                            </svg>
                        )}
                    </button>
                )}
                <span className="text-neutral-600 text-[2.5vmin] md:text-xs uppercase tracking-widest font-semibold [@media(max-height:500px)]:hidden inline-block">
                    {isSleeping ? "Zzz..." : "Awake"}
                </span>
                <label className="relative inline-flex items-center cursor-pointer group origin-right" style={{ transform: 'scale(0.8)' }}>
                    <input 
                        type="checkbox" 
                        checked={isSleeping}
                        onChange={() => {
                            const nextState = !isSleeping;
                            setIsSleeping(nextState);
                            if (nextState) playSleep();
                            else playWake();
                        }}
                        className="sr-only peer" 
                    />
                    <div className="w-[10vmin] max-w-[56px] h-[5vmin] max-h-[28px] bg-gray-800 peer-focus:outline-none ring-1 ring-white/5 rounded peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[10%] after:left-[10%] after:bg-gray-500 after:rounded after:h-[80%] after:aspect-square after:transition-all peer-checked:bg-indigo-900/50 peer-checked:after:bg-indigo-400 peer-checked:after:shadow-[0_0_10px_rgba(129,140,248,0.5)]"></div>
                </label>
           </div>
       </div>

      {/* Center: Digital Eyes */}
      <div className="flex-1 items-center justify-center relative w-full min-h-0 [@media(max-height:500px)]:hidden flex">
          
        {/* Eyes Container */}
        <div 
            onClick={handleEyeClick}
            className={`flex justify-center items-center gap-[4vmin] transition-transform duration-100 ease-out will-change-transform cursor-pointer
                ${interactionState === 'pain' ? 'animate-bounce scale-95' : ''}
            `}
            style={{ transform: `translate(${eyePosition.x}px, ${eyePosition.y}px)` }}
        >
            {/* Left Eye */}
            <div className={`relative w-[25vmin] h-[25vmin] max-w-[150px] max-h-[150px] bg-white/80 rounded overflow-hidden transition-all duration-300`}>
                {/* Eyelid (Top) */}
                <div 
                    className={`absolute top-0 left-0 w-full bg-black transition-all duration-300 ease-cubic-bezier(0.4, 0, 0.2, 1) z-20
                        ${eyeState === 'blink' ? 'h-full' : ''}
                        ${eyeState === 'sleep' ? 'h-[80%]' : ''}
                        ${eyeState === 'angry' ? 'h-[45%] origin-bottom-right rotate-12 scale-110' : ''}
                        ${eyeState === 'happy' ? 'h-[55%] rounded-b-[60px]' : 'h-0'}
                        ${eyeState === 'pain' ? 'h-[40%] origin-bottom-left -rotate-45' : ''}
                    `}
                />
                {/* Eyelid (Bottom) */}
                <div 
                    className={`absolute bottom-0 left-0 w-full bg-black transition-all duration-300 ease-in-out z-20
                        ${eyeState === 'sleep' ? 'h-[10%]' : ''}
                        ${eyeState === 'happy' ? 'h-[40%] rounded-t-[60px]' : 'h-0'}
                        ${eyeState === 'pain' ? 'h-[40%] origin-top-right rotate-45' : ''}
                    `}
                />
            </div>

            {/* Right Eye */}
            <div className={`relative w-[25vmin] h-[25vmin] max-w-[150px] max-h-[150px] bg-white/80 rounded overflow-hidden shadow-[0_0_50px_rgba(255,255,255,0.05)] transition-all duration-300 ${interactionState === 'pain' ? 'shadow-[0_0_50px_rgba(255,0,0,0.4)]' : ''}`}>
                {/* Eyelid (Top) */}
                    <div 
                    className={`absolute top-0 left-0 w-full bg-black transition-all duration-300 ease-cubic-bezier(0.4, 0, 0.2, 1) z-20
                        ${eyeState === 'blink' ? 'h-full' : ''}
                        ${eyeState === 'sleep' ? 'h-[80%]' : ''}
                        ${eyeState === 'angry' ? 'h-[45%] origin-bottom-left -rotate-12 scale-110' : ''}
                        ${eyeState === 'happy' ? 'h-[55%] rounded-b-[60px]' : 'h-0'}
                        ${eyeState === 'pain' ? 'h-[40%] origin-bottom-right rotate-45' : ''}
                    `}
                />
                {/* Eyelid (Bottom) */}
                <div 
                    className={`absolute bottom-0 left-0 w-full bg-black transition-all duration-300 ease-in-out z-20
                        ${eyeState === 'sleep' ? 'h-[10%]' : ''}
                        ${eyeState === 'happy' ? 'h-[40%] rounded-t-[60px]' : 'h-0'}
                        ${eyeState === 'pain' ? 'h-[40%] origin-top-left -rotate-45' : ''}
                    `}
                />
            </div>
        </div>

        {/* Distraction Overlay (Flex Center) */}
        {isDistracted && isActive && !isSleeping && !isCompleted && (
            <div className="absolute inset-0 flex items-center justify-center z-40 bg-black/60 backdrop-blur-sm pointer-events-none">
                <h2 className="text-red-500 font-bold text-[8vmin] tracking-widest animate-pulse font-doto drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]">
                    DISTRACTED!
                </h2>
            </div>
        )}
      </div>

       {/* Bottom: Timer & Actions */}
      <div className="flex flex-col items-center justify-center min-[350px]:justify-end pb-[4vmin] z-30 w-full flex-1 min-[350px]:flex-none min-[350px]:shrink-0">
        <div className="flex items-center justify-center gap-2">
            <div className={`font-doto tracking-widest transition-colors duration-500 leading-none ${
                isDistracted && isActive && session?.maxInspection && !isSleeping ? "text-red-500/50" : "text-neutral-400"
            }`} style={{ fontSize: 'min(15vw, 75px, 80vh)' }}> {/* Larger on small screens */}
              {formatTime(timeSpent)}
            </div>
            
            {isPiPActive && !isCompleted && (
                <div className="hidden items-center  pointer-events-auto [@media(max-height:500px)]:flex">
                    {isActive ? (
                        <button
                        onClick={() => setIsActive(false)}
                        className="group bg-red-500/20 p-1 text-red-500 rounded-full hover:bg-red-500/20 transition-all flex items-center justify-center"
                        title="Pause"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 max-w-[24px] max-h-[24px]" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
                        </button>
                    ) : (
                        <button
                        onClick={() => setIsActive(true)}
                        className="group bg-neutral-800 p-1 text-white rounded-full hover:bg-white/10 transition-all flex items-center justify-center"
                        title="Start"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 max-w-[24px] max-h-[24px] relative left-0.5" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M5 3l14 9-14 9V3z" /></svg>
                        </button>
                    )}
                </div>
            )}
        </div>
        
        {/* Target - Hidden on small screens */}
        <div className="text-neutral-500 text-[2.5vmin] md:text-sm mt-[1vmin] [@media(max-height:500px)]:hidden block">
            TARGET: {formatTime(targetSeconds)}
        </div>
        
        {!isCompleted && (
            /* Buttons - Hidden on small screens, pure timer view */
            <div className="mt-[3vmin] gap-[2vmin] pointer-events-auto origin-bottom [@media(max-height:500px)]:hidden flex">
            {isActive ? (
                <button
                onClick={() => setIsActive(false)}
                className="group p-[2vmin] bg-red-500/10 text-red-500 rounded hover:bg-red-500/20 transition-all flex items-center justify-center"
                title="Pause"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-[4vmin] h-[4vmin] max-w-[24px] max-h-[24px]" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
                </button>
            ) : (
                <button
                onClick={() => setIsActive(true)}
                className="group p-[2vmin] bg-neutral-900 text-white rounded hover:bg-white/10 transition-all flex items-center justify-center"
                title="Start"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-[4vmin] h-[4vmin] max-w-[24px] max-h-[24px]" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M5 3l14 9-14 9V3z" /></svg>
                </button>
            )}
            <button
                onClick={() => onSessionComplete(timeSpent)}
                className="group p-[2vmin] bg-neutral-900 text-neutral-400 rounded hover:bg-neutral-800 transition-all flex items-center justify-center"
                title="End"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-[4vmin] h-[4vmin] max-w-[24px] max-h-[24px]" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="5" y="5" width="14" height="14" rx="1" /></svg>
            </button>
            </div>
        )}
      </div>

      {/* Success Overlay */}
      {isCompleted && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-50 animate-in fade-in zoom-in duration-500">
             <div className="text-center">
                 <h2 className="text-[18vmin] text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-400 font-doto animate-bounce">
                     WELL DONE!
                 </h2>
                 <p className="text-neutral-400 text-[3vmin] md:text-xl mt-4 [@media(max-height:500px)]:hidden block">Session Complete</p>
             </div>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 bg-black flex items-center justify-center z-50">
          <div className="text-neutral-500 font-doto text-4xl">wake up, max...</div>
        </div>
      )}
    </div>
    </PiPContainer>
    </>
  );
};

export default StudyTimer;
