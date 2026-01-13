


import React from 'react';

interface SideNavProps {
  onPanelChange: (panel: string | null) => void;
  t: (key: any) => string;
  activePanel: string | null;
}

const NavButton = ({ icon, label, onClick, isActive }: { icon: React.ReactElement; label: string; onClick: () => void; isActive: boolean }) => (
  <button
    onClick={onClick}
    className={`group relative flex justify-center items-center h-12 w-12 rounded-lg transition-all duration-200 ${isActive ? 'bg-red-600 text-white' : 'bg-black/30 hover:bg-red-600/50 text-gray-300 hover:text-white'}`}
  >
    {icon}
    <span className="absolute left-full ml-4 w-auto min-w-max px-3 py-1.5 text-sm font-medium text-white bg-black/80 rounded-md shadow-lg scale-0 group-hover:scale-100 transition-transform origin-left whitespace-nowrap z-50">
      {label}
    </span>
  </button>
);

const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const BuildingIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m-1 4h1m5-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" />
    </svg>
);

const TextIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 3h5m-2.5 0v18" />
    </svg>
);

const ImageIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

const FilmIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-1.5 2h3L12 4zM12 20l-1.5-2h3L12 20z" />
    </svg>
);

const LayersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2H5a2 2 0 00-2 2v2m14 0h-2M5 11H3" />
    </svg>
);

const ClockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const MagicWandIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-1.026.977-2.27.977-3.632 0-3.518-1.009-6.8-2.753-9.571m-3.44 2.04l-.054.09A13.916 13.916 0 0116 11a4 4 0 10-8 0c0-1.017.07-2.019.203-3m2.118-6.844A21.88 21.88 0 008.829 7m-3.839-1.132c-.645 1.026-.977 2.27-.977 3.632zM5 3l3 3m0 0l3 3m-3-3l-3 3m3-3l3-3" />
    </svg>
);

const SkyIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
    </svg>
);

const FloorPlanIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2 1m2-1l-2-1M3 12v7.5A1.5 1.5 0 004.5 21H9a1.5 1.5 0 001.5-1.5V12M3 12l6.75-3.937M21 12v7.5a1.5 1.5 0 01-1.5 1.5H15a1.5 1.5 0 01-1.5-1.5V12m6-3.937L15 12M12 6.063l-1.5-1.5M12 3v3.063m0 0l1.5 1.5M12 6.063l6.75-3.937M12 6.063L5.25 2.126" />
    </svg>
);

const PaintBrushIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547a2 2 0 00-.547 1.806l.477 2.387a6 6 0 00.517 3.86l.158.318a6 6 0 00.517 3.86l2.387.477a2 2 0 001.806-.547a2 2 0 00.547-1.806l-.477-2.387a6 6 0 00-.517-3.86l-.158-.318a6 6 0 01-.517-3.86l.477-2.387a2 2 0 00.547-1.806zM15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 8.25L17.25 6.75" />
    </svg>
);

const SketchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 5l-4.293 4.293a1 1 0 01-1.414 0l-4.293-4.293a1 1 0 010-1.414l4.293-4.293a1 1 0 011.414 0l4.293 4.293a1 1 0 010 1.414z" />
    </svg>
);

const CraneIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
    </svg>
);

const ShoppingBagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
  </svg>
);

const SideNav: React.FC<SideNavProps> = ({ onPanelChange, t, activePanel }) => {
  return (
    <nav className="h-full w-20 bg-black/20 flex flex-col items-center justify-start py-6 space-y-4 z-40 border-r border-white/10">
      <NavButton
        icon={<SettingsIcon />}
        label={t('sideNavSettings')}
        onClick={() => onPanelChange('settings')}
        isActive={activePanel === 'settings'}
      />
      <NavButton
        icon={<BuildingIcon />}
        label={t('sideNavArchitecturalFilm')}
        onClick={() => onPanelChange('architecturalFilm')}
        isActive={activePanel === 'architecturalFilm'}
      />
      <NavButton
        icon={<TextIcon />}
        label={t('sideNavTextToVideo')}
        onClick={() => onPanelChange('textToVideo')}
        isActive={activePanel === 'textToVideo'}
      />
      <NavButton
        icon={<ImageIcon />}
        label={t('sideNavImageToVideo')}
        onClick={() => onPanelChange('imageToVideo')}
        isActive={activePanel === 'imageToVideo'}
      />
      <NavButton
        icon={<FilmIcon />}
        label={t('sideNavFrameTransition')}
        onClick={() => onPanelChange('frameTransition')}
        isActive={activePanel === 'frameTransition'}
      />
       <NavButton
        icon={<LayersIcon />}
        label={t('sideNavElementComposer')}
        onClick={() => onPanelChange('elementComposer')}
        isActive={activePanel === 'elementComposer'}
      />
       <NavButton
        icon={<ClockIcon />}
        label={t('sideNavTimelapse')}
        onClick={() => onPanelChange('timelapse')}
        isActive={activePanel === 'timelapse'}
      />
       <NavButton
        icon={<MagicWandIcon />}
        label={t('sideNavFurniturePopIn')}
        onClick={() => onPanelChange('furniturePopIn')}
        isActive={activePanel === 'furniturePopIn'}
      />
       <NavButton
        icon={<SkyIcon />}
        label={t('sideNavSkyReplacer')}
        onClick={() => onPanelChange('skyReplacer')}
        isActive={activePanel === 'skyReplacer'}
      />
       <NavButton
        icon={<FloorPlanIcon />}
        label={t('sideNavFloorPlanTo3D')}
        onClick={() => onPanelChange('floorPlanTo3D')}
        isActive={activePanel === 'floorPlanTo3D'}
      />
       <NavButton
        icon={<PaintBrushIcon />}
        label={t('sideNavMaterialSwap')}
        onClick={() => onPanelChange('materialSwap')}
        isActive={activePanel === 'materialSwap'}
      />
       <NavButton
        icon={<SketchIcon />}
        label={t('sideNavSketchToReality')}
        onClick={() => onPanelChange('sketchToReality')}
        isActive={activePanel === 'sketchToReality'}
      />
       <NavButton
        icon={<CraneIcon />}
        label={t('sideNavConstructionTimelapse')}
        onClick={() => onPanelChange('constructionTimelapse')}
        isActive={activePanel === 'constructionTimelapse'}
      />
       <NavButton
        icon={<ShoppingBagIcon />}
        label={t('sideNavSalesVideo')}
        onClick={() => onPanelChange('salesVideo')}
        isActive={activePanel === 'salesVideo'}
      />
      <div className="flex-grow"></div>
    </nav>
  );
};

export default SideNav;
