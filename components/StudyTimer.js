"use client";

import React, { useState, useEffect, useRef } from "react";
import Webcam from "react-webcam";
import * as tf from "@tensorflow/tfjs";
import * as blazeface from "@tensorflow-models/blazeface";

const StudyTimer = ({
  onSessionComplete,
  session,
}) => {
  const webcamRef = useRef(null);
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  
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
    let timer;
    if (isActive && (!isDistracted || isSleeping) && !isCompleted) {
      timer = setInterval(() => {
        setTimeSpent((prev) => {
            const newValue = prev + 1;
            if (newValue >= targetSeconds) {
                // Goal Reached!
                setIsCompleted(true);
                setIsActive(false);
                playSuccess();
                setTimeout(() => {
                    onSessionComplete(newValue);
                }, 4000); // Show success for 4 seconds then exit
            }
            return newValue;
        });
      }, 1000);
    } 
    return () => clearInterval(timer);
  }, [isActive, isDistracted, targetSeconds, onSessionComplete, isCompleted, isSleeping]);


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
    <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center overflow-hidden">
      {/* Hidden Webcam for Logic */}
      {/* Hidden Webcam for Logic */}
      {!isSleeping && (
        <Webcam
            ref={webcamRef}
            className="absolute opacity-0 pointer-events-none"
            width={640}
            height={480}
            videoConstraints={{ facingMode: "user" }}
        />
      )}

       {/* Top Left: Title & Status */}
       <div className="absolute top-8 left-8 z-20">
            <h1 className="text-neutral-600 text-xl capitalize font-semibold">{session?.title || "STUDY SESSION"}</h1>
            {session?.deadline && (
                <p className="text-neutral-600 text-xs mt-1 opacity-100 font-semibold">
                    DEADLINE : {new Date(session.deadline).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </p>
            )}
       </div>

       <div className="absolute top-8 right-8 z-20 flex items-center gap-3">
            <span className="text-neutral-500 text-sm uppercase tracking-widest opacity-80">
                {isSleeping ? "Zzz..." : "Awake"}
            </span>
            <label className="relative inline-flex items-center cursor-pointer group">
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
                <div className="w-14 h-7 bg-gray-700/50 peer-focus:outline-none ring-1 ring-white/10 rounded peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[9px] after:bg-gray-400 after:rounded after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-900/80 peer-checked:after:bg-indigo-400 peer-checked:after:shadow-[0_0_10px_rgba(129,140,248,0.8)] shadow-inner"></div>
            </label>
       </div>

      {/* Digital Eyes Container - Centered */}
      <div 
        onClick={handleEyeClick}
        className={`relative bottom-20 w-full max-w-2xl h-50 flex justify-center items-center gap-10 transition-transform duration-100 ease-out will-change-transform cursor-pointer
            ${interactionState === 'pain' ? 'animate-bounce scale-95' : ''}
        `}
        style={{ transform: `translate(${eyePosition.x}px, ${eyePosition.y}px)` }}
      >
        
        {/* Left Eye */}
        <div className={`relative w-32 h-32 bg-white rounded overflow-hidden transition-all duration-300`}>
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
        <div className={`relative w-32 h-32 bg-white rounded overflow-hidden shadow-[0_0_50px_rgba(255,255,255,0.1)] transition-all duration-300 ${interactionState === 'pain' ? 'shadow-[0_0_50px_rgba(255,0,0,0.4)]' : ''}`}>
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

       {/* Distraction Warning Overlay Text */}
       {isDistracted && isActive && !isSleeping && !isCompleted && (
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-48 z-40 pointer-events-none bg-black p-10">
               <h2 className="text-red-600 font-bold text-5xl tracking-widest animate-pulse font-doto">DISTRACTED!</h2>
           </div>
       )}

      {/* Timer Display - Bottom Center */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center z-10 w-full max-w-md">
        <div className={`text-7xl font-doto tracking-widest transition-colors duration-500 ${
            isDistracted && isActive && session?.maxInspection && !isSleeping ? "text-red-500/50" : "text-white"
        }`}>
          {formatTime(timeSpent)}
        </div>
        <div className="text-gray-500 text-sm mt-4">
            TARGET: {formatTime(targetSeconds)}
        </div>
        
        {!isCompleted && (
            <div className="mt-8 flex gap-4 pointer-events-auto">
            {isActive ? (
                <button
                onClick={() => setIsActive(false)}
                className="px-8 py-3 bg-red-500/20 text-red-500 rounded hover:bg-red-500/20 transition-all backdrop-blur-md"
                >
                Pause
                </button>
            ) : (
                <button
                onClick={() => setIsActive(true)}
                className="px-8 py-3 bg-white/10 text-white rounded hover:bg-white/20 transition-all backdrop-blur-md"
                >
                Start
                </button>
            )}
            <button
                onClick={() => onSessionComplete(timeSpent)}
                className="px-8 py-3 bg-neutral-900 text-gray-400 rounded hover:bg-gray-800/80 transition-all backdrop-blur-md"
            >
                End
            </button>
            </div>
        )}
      </div>

      {/* Success Overlay */}
      {isCompleted && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-50 animate-in fade-in active:animate-out fade-out duration-1000">
             <div className="text-center">
                 <h2 className="text-6xl text-transparent bg-clip-text bg-white font-doto">
                     WELL DONE!
                 </h2>
                 <p className="text-white text-xl mt-4">Session Complete</p>
             </div>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 bg-black flex items-center justify-center z-50">
          <div className="text-white font-doto text-5xl">wake up, max!</div>
        </div>
      )}
    </div>
  );
};

export default StudyTimer;
