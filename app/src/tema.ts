import { useColorScheme } from 'react-native';

const lys = {
  bakgrunn: '#F4F5F2',
  flate: '#FFFFFF',
  tekst: '#17211B',
  dempet: '#5B665F',
  strek: '#DFE3DD',
  aksent: '#0B6B43',
  aksentFlate: '#DDF1E5',
  påAksent: '#FFFFFF',
  advarsel: '#8A4B00',
  advarselFlate: '#FFF1DC',
};
const mørk: typeof lys = {
  bakgrunn: '#0F1411',
  flate: '#1A211D',
  tekst: '#EEF2EF',
  dempet: '#A3AFA8',
  strek: '#2C3630',
  aksent: '#6FD6A1',
  aksentFlate: '#173B29',
  påAksent: '#0F1411',
  advarsel: '#FFC983',
  advarselFlate: '#3A2A12',
};

export type Farger = typeof lys;
export const useMørk = () => useColorScheme() === 'dark';
export const useFarger = (): Farger => (useMørk() ? mørk : lys);
