"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

export const usePiP = ({ 
  width = 500, 
  height = 500,
  minWidth = 0,
  minHeight = 0 
} = {}) => {
  const [pipWindow, setPipWindow] = useState(null);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "documentPictureInPicture" in window) {
      setIsSupported(true);
    }
  }, []);

  const closePiP = useCallback(() => {
    if (pipWindow) {
      pipWindow.close();
      setPipWindow(null);
    }
  }, [pipWindow]);

  const togglePiP = useCallback(async () => {
    // If PiP is already active, close it
    if (pipWindow) {
      closePiP();
      return;
    }

    // Check support again just in case
    if (!window.documentPictureInPicture) {
      console.warn("Document Picture-in-Picture API is not supported.");
      return;
    }

    try {
      // Open a new Picture-in-Picture window
      const pip = await window.documentPictureInPicture.requestWindow({
        width: width,
        height: height,
      });

      // Note: Modern browsers restrict window.resizeTo() without user activation, 
      // so we cannot forcefully prevent the user from shrinking the window further 
      // via an event listener. We rely on CSS min-dimensions for the content.

      // Copy all head elements (styles, links, meta) to ensure correct rendering
       Array.from(document.head.children).forEach((el) => {
         pip.document.head.appendChild(el.cloneNode(true));
       });
       
      // Copy body classes (important for Next.js fonts/Tailwind variables)
      pip.document.body.className = document.body.className;
      // Copy body styles (for any inline styles)
      pip.document.body.style.cssText = document.body.style.cssText;
      
      // Apply min dimensions via CSS
      if (minWidth > 0) pip.document.body.style.minWidth = `${minWidth}px`;
      if (minHeight > 0) pip.document.body.style.minHeight = `${minHeight}px`;

      // Handle PiP window closing (e.g., user clicks 'x')
      pip.addEventListener("pagehide", () => {
        setPipWindow(null);
      });

      setPipWindow(pip);
    } catch (error) {
      console.error("Failed to open Picture-in-Picture window:", error);
    }
  }, [pipWindow, closePiP, width, height, minWidth, minHeight]);

  // Component to render content into the PiP window if it exists
  const PiPContainer = useCallback(({ children }) => {
    if (pipWindow) {
      return createPortal(children, pipWindow.document.body);
    }
    return children;
  }, [pipWindow]);

  return {
    isPiPActive: !!pipWindow,
    isSupported,
    togglePiP,
    closePiP,
    PiPContainer,
  };
};
