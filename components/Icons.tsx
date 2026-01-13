
import React from 'react';

// LuminaAvatar: Núcleo Estático, Anéis estilo Saturno (Plano fixo, textura giratória)
export const LuminaAvatar = ({ className = "w-8 h-8", animate = false }) => (
  <svg viewBox="0 0 100 100" className={className}>
    <defs>
      <radialGradient id="luminaCore" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="60%" stopColor="#fffbeb" />
        <stop offset="100%" stopColor="#fbbf24" />
      </radialGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    {/* Core - Esfera Branca Estática (Nunca se move) */}
    <circle cx="50" cy="50" r="18" fill="url(#luminaCore)" filter="url(#glow)" />
    
    {/* Grupo dos Anéis - Inclinado em 20 graus (Fixo) */}
    <g transform="rotate(-20 50 50)">
        {/* Anel Externo - O stroke-dashoffset anima a "matéria" do anel, não a forma */}
        <ellipse cx="50" cy="50" rx="46" ry="14" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="12 8" opacity="0.9">
            {animate && <animate attributeName="stroke-dashoffset" from="0" to="200" dur="6s" repeatCount="indefinite" />}
        </ellipse>
        
        {/* Anel Médio - Gira levemente mais devagar/diferente */}
        <ellipse cx="50" cy="50" rx="36" ry="10" fill="none" stroke="#d97706" strokeWidth="1.2" strokeDasharray="8 6" opacity="0.7">
            {animate && <animate attributeName="stroke-dashoffset" from="100" to="0" dur="7s" repeatCount="indefinite" />}
        </ellipse>

        {/* Anel Interno */}
        <ellipse cx="50" cy="50" rx="28" ry="7" fill="none" stroke="#f59e0b" strokeWidth="0.8" strokeDasharray="4 4" opacity="0.5">
            {animate && <animate attributeName="stroke-dashoffset" from="0" to="50" dur="5s" repeatCount="indefinite" />}
        </ellipse>
    </g>

    {/* Brilho Estático no Núcleo */}
    <circle cx="44" cy="44" r="4" fill="white" opacity="0.9" />
  </svg>
);

export const ImageIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <circle cx="8.5" cy="8.5" r="1.5"></circle>
    <polyline points="21 15 16 10 5 21"></polyline>
  </svg>
);

export const CloseIcon = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

export const SendIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="22" y1="2" x2="11" y2="13"></line>
    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);

export const PlusIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

export const MenuIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="3" y1="12" x2="21" y2="12"></line>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <line x1="3" y1="18" x2="21" y2="18"></line>
  </svg>
);

export const UserIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
);

export const TrashIcon = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

export const CopyIcon = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>
);

export const CheckIcon = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

export const DownloadIcon = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="7 10 12 15 17 10"></polyline>
    <line x1="12" y1="15" x2="12" y2="3"></line>
  </svg>
);

// Removidos EyeIcon e TerminalIcon pois não são mais usados no CodeBlock simples
