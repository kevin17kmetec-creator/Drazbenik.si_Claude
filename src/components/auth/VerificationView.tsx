import { toast } from '../../lib/toast';
import { isMinorByBirthYear } from '../../lib/minorConsent';
import { ParentalConsentModal } from '../modals/ParentalConsentModal';
import React, { useState, useEffect } from 'react';
import { ArrowLeft, User, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { LoadingButton } from '../ui/Common';
import { BUSINESS_USERS_ENABLED } from '../../lib/featureFlags';
import { PreferredLanguageSelect } from '../ui/PreferredLanguageSelect';

export const VerificationView: React.FC<{ onBack: () => void; t: any; onVerify: (type: 'individual' | 'business', data: any) => void; onParentalConsent?: () => Promise<boolean>; isVerified: boolean; userType: any; initialData?: any; language?: string; onLanguageChange?: (l: string) => void }> = ({ onBack, t, onVerify, isVerified, userType, initialData, language = 'SLO', onLanguageChange, onParentalConsent }) => {
    const [type, setType] = useState<'individual' | 'business'>(userType || 'individual');
    const [step, setStep] = useState(isVerified ? 2 : 1);
    const [isVerifying, setIsVerifying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const [individualData, setIndividualData] = useState({
        firstName: initialData?.first_name || initialData?.firstName || '',
        lastName: initialData?.last_name || initialData?.lastName || '',
        email: initialData?.email || '',
        street: initialData?.street || '',
        city: initialData?.city || '',
        postalCode: initialData?.postal_code || initialData?.postalCode || '',
        taxNumber: initialData?.tax_number || initialData?.tax_id || initialData?.taxNumber || initialData?.taxId || '',
        birthYear: String(initialData?.birth_year || initialData?.birthYear || '')
    });

    const [businessData, setBusinessData] = useState({
        companyName: initialData?.company_name || initialData?.companyName || '',
        email: initialData?.email || '',
        taxNumber: initialData?.tax_number || initialData?.tax_id || initialData?.taxNumber || initialData?.taxId || '',
        regNumber: initialData?.registration_number || initialData?.regNumber || '',
        companyStreet: initialData?.company_street || initialData?.companyStreet || initialData?.street || '',
        companyCity: initialData?.company_city || initialData?.companyCity || initialData?.city || '',
        companyPostalCode: initialData?.company_postal_code || initialData?.companyPostalCode || initialData?.postal_code || initialData?.postalCode || '',
        representative: initialData?.representative || '',
        // Deutscher Kommentar: Pflichtangaben der verantwortlichen Person und Umsatzsteuerstatus (sonst bleibt das Profil unvollstaendig)
        firstName: initialData?.first_name || initialData?.firstName || '',
        lastName: initialData?.last_name || initialData?.lastName || '',
        birthYear: String(initialData?.birth_year || initialData?.birthYear || ''),
        vatStatus: (initialData?.vat_status || initialData?.vatStatus || 'exempt_small') as string,
        vatId: initialData?.vat_id || initialData?.vatId || ''
    });

    useEffect(() => {
        if (userType) {
            setType(userType);
        }
        if (isVerified) {
            setStep(2);
        }
    }, [userType, isVerified]);

    useEffect(() => {
        if (initialData) {
            setIndividualData(prev => ({
                firstName: prev.firstName || initialData.first_name || initialData.firstName || '',
                lastName: prev.lastName || initialData.last_name || initialData.lastName || '',
                email: prev.email || initialData.email || '',
                street: prev.street || initialData.street || '',
                city: prev.city || initialData.city || '',
                postalCode: prev.postalCode || initialData.postal_code || initialData.postalCode || '',
                taxNumber: prev.taxNumber || initialData.tax_number || initialData.tax_id || initialData.taxNumber || initialData.taxId || '',
                birthYear: prev.birthYear || String(initialData.birth_year || initialData.birthYear || '')
            }));
            setBusinessData(prev => ({
                companyName: prev.companyName || initialData.company_name || initialData.companyName || '',
                email: prev.email || initialData.email || '',
                taxNumber: prev.taxNumber || initialData.tax_number || initialData.tax_id || initialData.taxNumber || initialData.taxId || '',
                regNumber: prev.regNumber || initialData.registration_number || initialData.regNumber || '',
                companyStreet: prev.companyStreet || initialData.company_street || initialData.companyStreet || '',
                companyCity: prev.companyCity || initialData.company_city || initialData.companyCity || '',
                companyPostalCode: prev.companyPostalCode || initialData.company_postal_code || initialData.companyPostalCode || '',
                representative: prev.representative || initialData.representative || '',
                firstName: prev.firstName || initialData.first_name || initialData.firstName || '',
                lastName: prev.lastName || initialData.last_name || initialData.lastName || '',
                birthYear: prev.birthYear || String(initialData.birth_year || initialData.birthYear || ''),
                vatStatus: prev.vatStatus || initialData.vat_status || initialData.vatStatus || 'exempt_small',
                vatId: prev.vatId || initialData.vat_id || initialData.vatId || ''
            }));
        }
    }, [initialData]);

    const validateEmail = (email: string) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    const validateTaxNumber = (tax: string) => {
        // Slovenian tax numbers are 8 or 9 digits
        return /^\d{8,9}$/.test(tax);
    };

    // Deutscher Kommentar: Fehler als Meldung im Seitenkopf (Toast) und zusaetzlich im Formular anzeigen
    const fail = (msg: string) => {
        setError(msg);
        toast.error(msg);
    };
    const [parentalOpen, setParentalOpen] = useState(false);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        const data = type === 'individual' ? individualData : businessData;
        
        // Client-side validation
        if (!validateEmail(data.email)) {
            fail("Prosimo, vnesite veljaven e-poštni naslov.");
            return;
        }

        if (!validateTaxNumber(data.taxNumber)) {
            fail("Davčna številka mora vsebovati 8 ali 9 številk.");
            return;
        }

        {
            const by = parseInt((data as any).birthYear, 10);
            const cy = new Date().getFullYear();
            if (!Number.isInteger(by) || by < cy - 110 || by > cy) {
                fail("Vnesite veljavno letnico rojstva (štiri števke).");
                return;
            }
            // Deutscher Kommentar: Unternehmen/Selbststaendige muessen volljaehrig sein, Privatpersonen mindestens 16
            if (type === 'business' && cy - by < 18) {
                fail("Podjetje ali samostojni podjetnik mora biti polnoleten (vsaj 18 let).");
                return;
            }
            if (cy - by < 16) {
                fail("Za sodelovanje na dražbah morate biti stari vsaj 16 let.");
                return;
            }
        }
        if (type === 'business') {
            const b = data as any;
            if (b.vatStatus === 'payer' && !/^[A-Za-z]{2}\d+$/.test(String(b.vatId || '').trim())) {
                fail("ID za DDV mora vsebovati oznako države in številke (npr. SI12345678).");
                return;
            }
        }

        setIsVerifying(true);
        setError(null);

        try {
            await onVerify(type, data);
            // Deutscher Kommentar: Zwischen 16 und 18 Jahren zuerst die Zustimmung der Eltern abfragen
            const byNow = parseInt(String((data as any).birthYear || initialData?.birth_year || ''), 10);
            if (type === 'individual' && onParentalConsent && isMinorByBirthYear(byNow) && initialData?.parental_consent !== true) {
                setParentalOpen(true);
                return;
            }
            onBack();
        } catch (error: any) {
            console.error("Verification failed:", error);
            setError(error.message || "Prišlo je do napake pri shranjevanju podatkov."); // Deutscher Kommentar: Toast kommt bereits aus onVerify
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-16 px-6 animate-in">
            <ParentalConsentModal
                isOpen={parentalOpen}
                language={language}
                onConfirm={async () => {
                    if (onParentalConsent && await onParentalConsent()) {
                        setParentalOpen(false);
                        onBack();
                    }
                }}
                onClose={() => { setParentalOpen(false); onBack(); }}
            />
            <button onClick={onBack} className="flex items-center gap-2 text-slate-400 mb-10 font-black uppercase text-[10px] tracking-widest hover:text-[#0A1128] transition-colors"><ArrowLeft size={16}/> {t('back')}</button>
            <div className="bg-white rounded-3xl md:rounded-[4rem] p-5 md:p-12 shadow-xl md:shadow-2xl border border-slate-100">
                <h2 className="text-2xl md:text-4xl font-black mb-4 uppercase tracking-tighter italic">{t('identityVerification')}</h2>
                <p className="text-slate-400 font-bold mb-12">V skladu z 18. členom SP je za sodelovanje na dražbi obvezna verifikacija podatkov.</p>

                {error && (
                    <div className="mb-8 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl font-bold text-sm animate-in fade-in slide-in-from-top-4">
                        {error}
                    </div>
                )}

                {step === 1 ? (
                    <form onSubmit={handleVerify} className="space-y-12">
                        <PreferredLanguageSelect
                            value={initialData?.preferred_language}
                            currentLanguage={language}
                            onLanguageChange={onLanguageChange}
                        />
                        <div className="flex gap-2 md:gap-4 p-2 bg-slate-50 rounded-3xl md:rounded-[2.5rem]">
                            <button 
                                type="button"
                                disabled={isVerified}
                                onClick={() => setType('individual')} 
                                className={`flex-1 flex items-center justify-center gap-2 md:gap-3 py-4 md:py-6 rounded-2xl md:rounded-[2rem] font-black uppercase text-xs tracking-widest transition-all ${type === 'individual' ? 'bg-[#0A1128] text-white shadow-xl' : 'text-slate-400 hover:text-[#0A1128]'}`}>
                                <User size={18} /> {t('individual')}
                            </button>
                            {BUSINESS_USERS_ENABLED && <button 
                                type="button"
                                disabled={isVerified}
                                onClick={() => setType('business')} 
                                className={`flex-1 flex items-center justify-center gap-2 md:gap-3 py-4 md:py-6 rounded-2xl md:rounded-[2rem] font-black uppercase text-xs tracking-widest transition-all ${type === 'business' ? 'bg-[#0A1128] text-white shadow-xl' : 'text-slate-400 hover:text-[#0A1128]'}`}>
                                <Building2 size={18} /> {t('business')}
                            </button>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {type === 'individual' ? (
                                <>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('firstName')}</label><input type="text" required value={individualData.firstName} onChange={e => setIndividualData({...individualData, firstName: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('lastName')}</label><input type="text" required value={individualData.lastName} onChange={e => setIndividualData({...individualData, lastName: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">E-poštni naslov</label><input type="email" required value={individualData.email} onChange={e => setIndividualData({...individualData, email: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('streetAddress')}</label><input type="text" required value={individualData.street} onChange={e => setIndividualData({...individualData, street: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('city')}</label><input type="text" required value={individualData.city} onChange={e => setIndividualData({...individualData, city: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('postalCode')}</label><input type="text" required value={individualData.postalCode} onChange={e => setIndividualData({...individualData, postalCode: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Letnica rojstva (min. 16 let, po vnosu je ni mogoče spremeniti)</label><input type="text" inputMode="numeric" maxLength={4} required disabled={Boolean(initialData?.birth_year)} placeholder="npr. 1990" value={individualData.birthYear} onChange={e => setIndividualData({...individualData, birthYear: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold disabled:opacity-60" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('taxNumber')}</label><input type="text" required value={individualData.taxNumber} onChange={e => setIndividualData({...individualData, taxNumber: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                </>
                            ) : (
                                <>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('companyName')}</label><input type="text" required value={businessData.companyName} onChange={e => setBusinessData({...businessData, companyName: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('firstName')} (odgovorna oseba)</label><input type="text" required value={businessData.firstName} onChange={e => setBusinessData({...businessData, firstName: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('lastName')} (odgovorna oseba)</label><input type="text" required value={businessData.lastName} onChange={e => setBusinessData({...businessData, lastName: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Letnica rojstva odgovorne osebe (min. 18 let, po vnosu je ni mogoče spremeniti)</label><input type="text" inputMode="numeric" maxLength={4} required disabled={Boolean(initialData?.birth_year)} placeholder="npr. 1985" value={businessData.birthYear} onChange={e => setBusinessData({...businessData, birthYear: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold disabled:opacity-60" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">E-poštni naslov podjetja</label><input type="email" required value={businessData.email} onChange={e => setBusinessData({...businessData, email: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('taxNumber')}</label><input type="text" required value={businessData.taxNumber} onChange={e => setBusinessData({...businessData, taxNumber: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Matična številka</label><input type="text" required value={businessData.regNumber} onChange={e => setBusinessData({...businessData, regNumber: e.target.value.replace(/\D/g, '')})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Ulica in hišna številka (Sedež podjetja)</label><input type="text" required value={businessData.companyStreet} onChange={e => setBusinessData({...businessData, companyStreet: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('companyCity')}</label><input type="text" required value={businessData.companyCity} onChange={e => setBusinessData({...businessData, companyCity: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">{t('companyPostalCode')}</label><input type="text" required value={businessData.companyPostalCode} onChange={e => setBusinessData({...businessData, companyPostalCode: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Ali ste zavezanec za DDV?</label>
                                        <select value={businessData.vatStatus} onChange={e => setBusinessData({...businessData, vatStatus: e.target.value, vatId: e.target.value === 'payer' ? businessData.vatId : ''})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold cursor-pointer">
                                            <option value="exempt_small">Ne (nisem zavezanec po 94. členu ZDDV-1)</option>
                                            <option value="payer">Da</option>
                                        </select>
                                    </div>
                                    {businessData.vatStatus === 'payer' && (
                                        <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">ID za DDV (z oznako države, npr. SI12345678)</label><input type="text" required placeholder="SI12345678" value={businessData.vatId} onChange={e => setBusinessData({...businessData, vatId: e.target.value.toUpperCase().replace(/\s/g, '')})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 font-bold" /></div>
                                    )}
                                    <div className="space-y-3 md:col-span-2"><label className="block text-[10px] font-black uppercase text-slate-400 ml-2">Zastopnik (Ime in priimek)</label><input type="text" required value={businessData.representative} onChange={e => setBusinessData({...businessData, representative: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 font-bold" /></div>
                                </>
                            )}
                        </div>

                        <LoadingButton 
                            type="submit" 
                            loading={isVerifying}
                            loadingText="Pošiljam..."
                            className="w-full bg-[#0A1128] text-white py-4 md:py-6 rounded-2xl md:rounded-[2rem] font-black uppercase tracking-widest hover:bg-[#FEBA4F] hover:text-[#0A1128] transition-all shadow-xl"
                        >
                            Potrdi verifikacijo
                        </LoadingButton>
                    </form>
                ) : (
                    <div className="text-center py-12 space-y-8">
                        <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto shadow-sm border border-green-100"><CheckCircle2 size={48} /></div>
                        <div>
                            <h3 className="text-2xl font-black text-[#0A1128] uppercase italic mb-2">{t('verifiedStatus')}</h3>
                            <p className="text-slate-400 font-bold">Vaš profil je verificiran kot <span className="text-[#0A1128]">{type === 'individual' ? t('individual') : t('business')}</span>. Sprememba tipa računa po verifikaciji ni več mogoča.</p>
                        </div>
                        <div className="pt-8 border-t border-slate-100 grid grid-cols-2 gap-4">
                            <div className="bg-slate-50 p-6 rounded-3xl text-left"><p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t('verificationDate')}</p><p className="font-bold">{new Date().toLocaleDateString(window.localStorage.getItem('language') === 'SLO' ? 'sl-SI' : window.localStorage.getItem('language') === 'EN' ? 'en-US' : 'de-DE')}</p></div>
                            <div className="bg-slate-50 p-6 rounded-3xl text-left"><p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t('statusText')}</p><p className="font-bold text-green-600">{t('statusActive')}</p></div>
                        </div>
                        <button onClick={onBack} className="w-full bg-[#0A1128] text-white py-4 md:py-6 rounded-2xl md:rounded-[2rem] font-black uppercase tracking-widest hover:bg-[#FEBA4F] transition-all">{t('backToAuctions')}</button>
                    </div>
                )}
            </div>
        </div>
    );
};
