"use client";

import React from "react";

const Header = ({ onNewSession }) => {
  return (
    <header className="w-full fixed top-0 left-0 z-50 py-3  flex justify-between items-center transition-all duration-300 px-6 md:px-12">
      <div className="flex items-center gap-2 justify-center">
        <div className="flex items-center gap-0.5">
          <div className="w-3 h-3 bg-neutral-300 rounded-[1.5px]"></div>
          <div className="w-3 h-3 bg-neutral-400 rounded-[1.5px]"></div>
        </div>
        <div>
          <h1 className="text-3xl bg-clip-text text-neutral-100 tracking-wider font-doto">
            max
          </h1>
          
        </div>
      </div>

      <div className="flex items-center gap-4">
        {onNewSession && (
            <button 
                onClick={onNewSession}
                className="px-4 py-1 bg-white text-black font-extrabold rounded hover:bg-gray-200 transition-colors shadow-lg shadow-white/10 cursor-pointer"
            >
                + New Session
            </button>
        )}
      </div>
    </header>
  );
};

export default Header;
