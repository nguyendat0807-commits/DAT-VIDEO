export interface ThemeStyles {
  bg: string;
  text: string;
  panelBg: string;
  button: string;
  headerBorder: string;
}

export interface Theme {
  name: string;
  backgroundImage: string;
  styles: ThemeStyles;
}

export const themes: { [key: string]: Theme } = {
  dark: {
    name: 'Tối',
    backgroundImage: 'https://images.pexels.com/photos/1261728/pexels-photo-1261728.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    styles: {
      bg: 'bg-transparent',
      text: 'text-gray-100',
      panelBg: 'bg-white/10 backdrop-blur-md border border-white/20 shadow-lg',
      button: 'bg-red-600 hover:bg-red-700',
      headerBorder: 'border-white/20',
    },
  },
  light: {
    name: 'Sáng',
    backgroundImage: 'https://images.pexels.com/photos/1669754/pexels-photo-1669754.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    styles: {
      bg: 'bg-transparent',
      text: 'text-slate-800',
      panelBg: 'bg-white/70 backdrop-blur-lg border border-slate-300/50 shadow-xl',
      button: 'bg-cyan-600 hover:bg-cyan-700',
      headerBorder: 'border-slate-300/70',
    },
  },
  tet: {
    name: 'Tết',
    backgroundImage: 'https://images.pexels.com/photos/9310623/pexels-photo-9310623.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    styles: {
      bg: 'bg-transparent',
      text: 'text-yellow-50',
      panelBg: 'bg-red-900/30 backdrop-blur-md border border-yellow-400/30 shadow-lg',
      button: 'bg-yellow-500 hover:bg-yellow-600 text-red-900',
      headerBorder: 'border-yellow-400/30',
    },
  },
  bien: {
    name: 'Biển',
    backgroundImage: 'https://images.pexels.com/photos/1078983/pexels-photo-1078983.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
    styles: {
      bg: 'bg-transparent',
      text: 'text-white',
      panelBg: 'bg-blue-900/20 backdrop-blur-md border border-cyan-300/30 shadow-lg',
      button: 'bg-cyan-500 hover:bg-cyan-600 text-white',
      headerBorder: 'border-cyan-300/30',
    },
  },
};