"use client";

import { useState, useEffect } from "react";

interface LogoAnimadoProps {
  width?: number;
  height?: number;
}

export default function LogoAnimado({ width = 80, height = 80 }: LogoAnimadoProps) {
  const [isRoaring, setIsRoaring] = useState(false);

  useEffect(() => {
    // Animação automática em loop
    const interval = setInterval(() => {
      setIsRoaring(true);
      
      // Volta ao normal após 800ms
      setTimeout(() => {
        setIsRoaring(false);
      }, 800);
    }, 4000); // A cada 4 segundos

    // Primeira animação após 2 segundos
    const initialTimeout = setTimeout(() => {
      setIsRoaring(true);
      setTimeout(() => setIsRoaring(false), 800);
    }, 2000);

    return () => {
      clearInterval(interval);
      clearTimeout(initialTimeout);
    };
  }, []);

  return (
    <div 
      className={`logo-container ${isRoaring ? "roaring" : ""}`}
      style={{ width, height }}
    >
      {/* Logo Normal (sempre visível) */}
      <img
        src="/lince-normal.svg"
        alt="Lince"
        className="logo-normal"
        width={width}
        height={height}
      />
      
      {/* Logo Rugindo (aparece por cima quando isRoaring = true) */}
      <img
        src="/lince-roar.svg"
        alt="Lince Rugindo"
        className="logo-roar"
        width={width}
        height={height}
      />

      <style jsx>{`
        .logo-container {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .logo-normal,
        .logo-roar {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          transition: opacity 0.3s ease-in-out;
        }

        .logo-normal {
          opacity: 1;
          z-index: 1;
        }

        .logo-roar {
          opacity: 0;
          z-index: 2;
        }

        /* Quando está rugindo */
        .logo-container.roaring .logo-normal {
          opacity: 0;
        }

        .logo-container.roaring .logo-roar {
          opacity: 1;
          animation: shake 0.5s ease-in-out;
          filter: drop-shadow(0 0 12px rgba(124, 58, 237, 0.6));
        }

        /* Animação de tremor */
        @keyframes shake {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          10% { transform: translate(-2px, -2px) rotate(-1deg); }
          20% { transform: translate(2px, 2px) rotate(1deg); }
          30% { transform: translate(-3px, 1px) rotate(-1deg); }
          40% { transform: translate(3px, -1px) rotate(1deg); }
          50% { transform: translate(-1px, 2px) rotate(-0.5deg); }
          60% { transform: translate(1px, -2px) rotate(0.5deg); }
          70% { transform: translate(-2px, 1px) rotate(-1deg); }
          80% { transform: translate(2px, -1px) rotate(1deg); }
          90% { transform: translate(-1px, -1px) rotate(-0.5deg); }
        }

        /* Glow adicional quando rugindo */
        @keyframes glow {
          0%, 100% { 
            filter: drop-shadow(0 0 12px rgba(124, 58, 237, 0.6));
          }
          50% { 
            filter: drop-shadow(0 0 20px rgba(124, 58, 237, 0.9));
          }
        }

        .logo-container.roaring .logo-roar {
          animation: shake 0.5s ease-in-out, glow 0.8s ease-in-out;
        }
      `}</style>
    </div>
  );
}
