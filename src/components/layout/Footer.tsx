import React from 'react';
import { Phone, Sparkles, Instagram, Send } from 'lucide-react';
import { INSTAGRAM_BUSINESS_CONFIG, TELEGRAM_BUSINESS_CONFIG } from '../../services/webhookIntegration';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-slate-50 py-2 px-2 border-t border-slate-200/80">
      {/* Clean Floating Glowing Full-Width Single-Row Footer Banner */}
      <div className="w-full bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-3 sm:px-6 rounded-2xl border-2 border-sky-400/80 shadow-[0_4px_25px_rgba(56,189,248,0.35)] flex flex-row items-center justify-between gap-2 sm:gap-4 backdrop-blur-md overflow-x-auto whitespace-nowrap">
        
        {/* Left Side: Sparkle + Emblem Logo + DONG-EUN CONSULTING + Slogan (Single Row) */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 whitespace-nowrap">
          <Sparkles className="w-4 h-4 text-sky-400 animate-pulse flex-shrink-0" />

          {/* Emblem Logo Icon */}
          <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-slate-950 p-0.5 border border-sky-400/80 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
            <img
              src="/dong_eun_logo_transparent.png"
              alt="DONG-EUN Emblem"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
              }}
              className="h-full w-full object-contain"
            />
          </div>

          <span className="font-black text-white tracking-wider text-xs sm:text-sm uppercase drop-shadow-md flex-shrink-0">
            DONG-EUN CONSULTING
          </span>

          <span className="text-slate-400 font-bold text-xs flex-shrink-0">|</span>

          <span className="text-[10px] sm:text-xs font-black text-sky-300 tracking-wider uppercase drop-shadow-[0_2px_8px_rgba(56,189,248,0.6)] whitespace-nowrap flex-shrink-0">
            "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
          </span>
        </div>

        {/* Right Side: Telegram + Instagram Buttons + Phone Lines */}
        <div className="flex items-center gap-2 text-xs font-extrabold text-white flex-shrink-0 whitespace-nowrap">
          <a
            href={TELEGRAM_BUSINESS_CONFIG.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1.5 rounded-xl border border-sky-300/50 shadow-md text-[10px] sm:text-xs font-bold transition-all hover:scale-105"
            title="DONG-EUN Telegram Rasmiy Kanaliga O‘tish"
          >
            <Send className="w-3.5 h-3.5" />
            <span>@DongEunConsulting_Fergana</span>
          </a>

          <a
            href={INSTAGRAM_BUSINESS_CONFIG.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white px-2.5 py-1.5 rounded-xl border border-pink-400/50 shadow-md text-[10px] sm:text-xs font-bold transition-all hover:scale-105"
            title="DONG-EUN Instagram Rasmiy Sahifasiga O‘tish"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>@dongeunconsulting</span>
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-sky-400/50 shadow-inner text-[10px] sm:text-xs font-mono text-sky-200 whitespace-nowrap flex-shrink-0">
            <Phone className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
            <span className="whitespace-nowrap">Aloqa: +998 87 105-17-70 | +998 95 377-17-70</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
