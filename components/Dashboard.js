"use client";

import React, { useState } from "react";
import CreateSessionForm from "./CreateSessionForm";
import Header from "./Header";

const Dashboard = ({ sessions, onStartNewSession }) => {
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateSession = (sessionData) => {
    onStartNewSession(sessionData);
    setIsCreating(false);
  };



  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hrs}h ${mins}m`;
  };

  if (isCreating) {
    return (
      <div className="w-full max-w-4xl md:mx-auto pt-24 px-4 md:px-6">
        <Header />
        <CreateSessionForm
          onCreateSession={handleCreateSession}
          onCancel={() => setIsCreating(false)}
        />
        
      </div>
    );
  }

  /* Helper to format decimal hours into HHh MMm */
  const formatTargetMinutes = (decimalHours) => {
    const hours = Math.floor(decimalHours);
    const minutes = Math.round((decimalHours - hours) * 60);
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h`;
    return `${minutes}m`;
  };

  return (
    <div className="w-full"> 
          <Header onNewSession={() => setIsCreating(true)} />  
    <div className="w-full max-w-4xl mx-auto space-y-8 pt-24 px-4 md:px-6 ">
    
      
      {/* Header */}
      

      

      {/* Session History */}
      <div className="space-y-8">
        <h2 className="text-xl  text-white border-b border-gray-800 pb-2">
          your history
        </h2>
        
        {sessions.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-gray-900/30 rounded-2xl border border-gray-800 border-dashed">
            <p>No sessions yet. Start your first one!</p>
          </div>
        ) : (
          Object.entries(
            sessions.reduce((groups, session) => {
              const date = new Date(session.createdAt);
              const today = new Date();
              const yesterday = new Date(today);
              yesterday.setDate(yesterday.getDate() - 1);

              let dateKey = date.toLocaleDateString("en-US", {
                weekday: 'long', 
                month: 'short', 
                day: 'numeric' 
              });

              if (!groups[dateKey]) {
                groups[dateKey] = [];
              }
              groups[dateKey].push(session);
              return groups;
            }, {})
          ).map(([dateLabel, groupSessions]) => (
            <div key={dateLabel} className="space-y-4">
              <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider pl-1">
                {dateLabel}
              </h3>
              <div className="grid gap-3">
                {groupSessions.map((session) => (
                  <div
                    key={session.id}
                    className="group relative overflow-hidden  bg-neutral-900/80 rounded-t px-6 py-2 hover:bg-neutral-800/60 transition-all"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg text-neutral-300 capitalize">
                            {session.title}
                          </h3>
                          <span
                            className={`text-xs px-2 py-0.5 rounded border border-neutral-800`}
                          >
                            {session.label}
                          </span>
                          
                        </div>
                        <p className="text-xs text-gray-500">
                          Goal: {formatTargetMinutes(session.targetHours || 0)} 
                        </p>
                        
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-white">
                          {formatDuration(session.timeSpent)}
                        </p>
                       
                      </div>
                    </div>
                    {/* Progress Bar Background */}
                    <div 
                      className="absolute bottom-0 left-0 h-1 bg-neutral-700/70 opacity-50" 
                      style={{ width: `${Math.min((session.timeSpent / (session.targetHours * 3600)) * 100, 100)}%`}}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      
      
    </div>
    
  
    </div>
  );
};

export default Dashboard;
