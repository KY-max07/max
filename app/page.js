
"use client";

import React, { useState, useEffect } from "react";
import StudyTimer from "../components/StudyTimer";
import Dashboard from "../components/Dashboard";

export default function Home() {
  const [sessions, setSessions] = useState([]);
  const [currentView, setCurrentView] = useState("dashboard"); // 'dashboard' | 'timer'
  const [activeSession, setActiveSession] = useState(null);

  // Load sessions from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("studySessions");
    if (saved) {
      setSessions(JSON.parse(saved));
    }
  }, []);

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("studySessions", JSON.stringify(sessions));
  }, [sessions]);

  const handleStartNewSession = (sessionData) => {
    const newSession = {
      ...sessionData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      status: "pending",
      timeSpent: 0,
    };
    setActiveSession(newSession);
    setCurrentView("timer");
  };

  const handleCompleteSession = (elapsedTime) => {
    if (!activeSession) return;

    setSessions((prev) => {
      // Prevent duplicates if callback fires multiple times
      if (prev.some(s => s.id === activeSession.id)) return prev;

      const completedSession = {
        ...activeSession,
        timeSpent: elapsedTime,
        status: "completed",
      };
      
      return [completedSession, ...prev];
    });
    
    setActiveSession(null);
    setCurrentView("dashboard");
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-start bg-black text-white p-6 md:p-12">
      <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm lg:flex mb-8">
      </div>

      <div className="relative w-full max-w-5xl z-0">
       

        {currentView === "dashboard" ? (
          <Dashboard
            sessions={sessions}
            onStartNewSession={handleStartNewSession}
          />
        ) : (
          <div className="flex flex-col items-center w-full">
            <button 
                onClick={() => setCurrentView("dashboard")}
                className="self-start mb-4 text-gray-400 hover:text-white flex items-center gap-2 transition-colors"
            >
                ← Back to Dashboard
            </button>
            <div className="w-full max-w-2xl">
                <StudyTimer 
                    session={activeSession} 
                    onSessionComplete={handleCompleteSession} 
                />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
