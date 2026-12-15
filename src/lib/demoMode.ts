// Deutscher Kommentar: Reiner Client-Demomodus fuer die Design-Vorschau. Es wird KEIN Firebase-Konto angelegt und
// es gibt keinerlei Backend-Zugriff mit diesem Konto (Server und Firestore-Regeln lehnen das Demo-Token ab).
const KEY = 'drazbenik_demo';

export const isDemoMode = (): boolean => {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export const enableDemoMode = () => {
  try { localStorage.setItem(KEY, '1'); } catch { /* ignorieren */ }
};

export const disableDemoMode = () => {
  try { localStorage.removeItem(KEY); } catch { /* ignorieren */ }
};

export const DEMO_UID = 'demo-user';

// Deutscher Kommentar: Minimales User-Objekt im Stil von Firebase, ohne gueltiges Token
export const DEMO_AUTH_USER: any = {
  uid: DEMO_UID,
  email: 'demo@drazbenik.si',
  emailVerified: true,
  providerData: [],
  getIdToken: async () => 'demo-token',
};

export const DEMO_PROFILE: any = {
  id: DEMO_UID,
  firstName: 'Demo', first_name: 'Demo',
  lastName: 'Uporabnik', last_name: 'Uporabnik',
  username: 'demo_uporabnik', userName: 'demo_uporabnik',
  email: 'demo@drazbenik.si',
  profilePicture: '', profile_picture_url: '',
  phone: '+386 40 123 456',
  street: 'Glavni trg 1', city: 'Maribor', postal_code: '2000', postalCode: '2000',
  country_code: 'SI', countryCode: 'SI',
  is_verified: true, isVerified: true,
  profile_completed: true, identity_verified: true, email_verified: true,
  stripe_onboarding_complete: true,
  user_type: 'individual', userType: 'individual',
  profile_loaded: true,
  wallet_balance: 0, available_cents: 0, held_cents: 0, reserved_cents: 0,
  listing_credits: [],
};
