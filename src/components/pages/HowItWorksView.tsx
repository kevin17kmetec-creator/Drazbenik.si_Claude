import React from 'react';
import { HowItWorksViewModern } from './HowItWorksViewModern';
import { HowItWorksViewClassic } from './HowItWorksViewClassic';
import { useIsModern } from '../../lib/lookMode';

// Deutscher Kommentar: Waehlt je nach Umschalter die neue oder die klassische Optik der Seite
export const HowItWorksView: React.FC<React.ComponentProps<typeof HowItWorksViewModern>> = (props) => {
  const modern = useIsModern();
  return modern ? <HowItWorksViewModern {...props} /> : <HowItWorksViewClassic {...props} />;
};
