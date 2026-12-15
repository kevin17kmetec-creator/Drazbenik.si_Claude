import React from 'react';
import { AuctionCardModern } from './AuctionCardModern';
import { AuctionCardClassic } from './AuctionCardClassic';
import { useIsModern } from '../../lib/lookMode';

// Deutscher Kommentar: Waehlt je nach Umschalter die neue oder die klassische Kartenoptik (gleiche Props, gleiche Funktion)
export const AuctionCard: React.FC<React.ComponentProps<typeof AuctionCardModern>> = (props) => {
  const modern = useIsModern();
  return modern ? <AuctionCardModern {...props} /> : <AuctionCardClassic {...props} />;
};
