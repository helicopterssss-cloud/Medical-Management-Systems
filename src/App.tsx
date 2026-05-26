import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Users,
  UserPlus,
  Stethoscope,
  Activity,
  Microscope,
  Pill,
  LogOut,
  Bell,
  Menu,
  X,
  Lock,
  Hospital,
  HeartPulse,
  Settings,
  Sliders,
  BrainCircuit
} from 'lucide-react';

import { Patient, UserSession } from './types';
import LoginScreen from './components/LoginScreen';
import PatientListTab from './components/PatientListTab';
import NewProfileTab from './components/NewProfileTab';
import DiagnosisTab from './components/DiagnosisTab';
import LabResultsTab from './components/LabResultsTab';
import TreatmentPlanTab from './components/TreatmentPlanTab';
import AnatomyTab from './components/AnatomyTab';
import GeminiAssistantPanel from './components/GeminiAssistantPanel';
import SettingsTab from './components/SettingsTab';
import { translations, LanguageType } from './translations';

type TabType = 'Patient List' | 'New Profile' | 'Anatomy Dashboard' | 'Clinical Notes' | 'Lab Results' | 'Settings' | 'Treatment Plan';

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activePatient, setActivePatient] = useState<Patient | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('Patient List');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [notificationCount, setNotificationCount] = useState(2);
  const [appError, setAppError] = useState('');

  // Preference Settings States
  const [language, setLanguage] = useState<LanguageType>(() => {
    return (localStorage.getItem('mms_language') as LanguageType) || 'en';
  });
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>(() => {
    return (localStorage.getItem('mms_fontsize') as 'sm' | 'md' | 'lg') || 'md';
  });
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('mms_thememode') as 'light' | 'dark') || 'light';
  });

  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    return Number(localStorage.getItem('mms_sidebar_width')) || 256;
  });

  const [isMobile, setIsMobile] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);

  // Persistent settings hook
  useEffect(() => {
    localStorage.setItem('mms_language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('mms_sidebar_width', String(sidebarWidth));
  }, [sidebarWidth]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    localStorage.setItem('mms_fontsize', fontSize);
    document.documentElement.style.fontSize = fontSize === 'sm' ? '14px' : fontSize === 'lg' ? '18px' : '16px';
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('mms_thememode', themeMode);
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [themeMode]);

  const t = translations[language];

  // Fetch patient array via Axios once authenticated
  const loadPatients = () => {
    if (!user) return;
    setAppError('');
    axios.get('/api/patients')
      .then((res) => {
        const patientsData = Array.isArray(res.data) ? res.data : [];
        setPatients(patientsData);
        if (patientsData.length > 0 && !activePatient) {
          // Default context focused on Maria Gonzales (critical) or first patient for clinical assessment
          const defaultPatient = patientsData.find((p: Patient) => p.fullName === 'Maria Gonzales') || patientsData[0];
          setActivePatient(defaultPatient);
        }
      })
      .catch((err) => {
        console.error('Failed to load patient ledger:', err);
        setAppError('Secure socket timeout while loading health records indexing. Please reload.');
      });
  };

  useEffect(() => {
    if (user) {
      loadPatients();
    }
  }, [user]);

  const handleLogout = () => {
    setUser(null);
    setActivePatient(null);
    setPatients([]);
    setActiveTab('Patient List');
    setShowMobileMenu(false);
  };

  if (!user) {
    return <LoginScreen onAuthSuccess={setUser} language={language} onLanguageChange={setLanguage} />;
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'Patient List':
        return (
          <PatientListTab
            patients={patients}
            onSelectPatient={(p, target) => {
              setActivePatient(p);
              setActiveTab(target);
            }}
            onNavigateToNewProfile={() => setActiveTab('New Profile')}
            language={language}
          />
        );
      case 'New Profile':
        return (
          <NewProfileTab
            language={language}
            editingPatient={activePatient}
            onAddSuccess={(newPatient) => {
              setPatients([newPatient, ...patients]);
              setActivePatient(null);
              setActiveTab('Patient List');
            }}
            onUpdateSuccess={(updatedPatient) => {
              setPatients(patients.map((p) => p.id === updatedPatient.id ? updatedPatient : p));
              setActivePatient(updatedPatient);
              setActiveTab('Patient List');
            }}
            onBatchSuccess={() => {
              loadPatients();
              setActiveTab('Patient List');
            }}
            onCancel={() => {
              setActivePatient(null);
              setActiveTab('Patient List');
            }}
          />
        );
      case 'Clinical Notes':
        return <DiagnosisTab activePatient={activePatient} language={language} />;
      case 'Lab Results':
        return <LabResultsTab activePatient={activePatient} language={language} />;
      case 'Settings':
        return (
          <SettingsTab
            user={user}
            onUserUpdate={setUser}
            language={language}
            onLanguageChange={setLanguage}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            themeMode={themeMode}
            onThemeModeChange={setThemeMode}
          />
        );
      case 'Treatment Plan':
        return <TreatmentPlanTab activePatient={activePatient} language={language} />;
      case 'Anatomy Dashboard':
        return <AnatomyTab activePatient={activePatient} language={language} />;
      default:
        return <div className="text-gray-500 font-semibold p-4 text-xs">Section Workspace offline.</div>;
    }
  };

  return (
    <div className={`min-h-screen font-sans flex text-sm transition-colors duration-300 ${themeMode === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-bg-light text-gray-900'}`}>
      
      {/* SIDEBAR NAVIGATION - DESKTOP */}
      <aside 
        className={`border-r hidden md:flex flex-col py-6 z-40 fixed top-0 bottom-0 left-0 transition-colors duration-300 overflow-y-auto scrollbar-thin ${themeMode === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200'}`}
        style={{ width: `${sidebarWidth}px` }}
      >
        
        {/* Profile / Application header */}
        <div className="px-6 mb-8 flex flex-col items-start gap-1">
          <div className="flex items-center gap-2 mb-4 cursor-pointer" onClick={() => setActiveTab('Patient List')}>
            <div className="h-10 w-10 bg-clinical-blue text-white rounded-xl shadow-md flex items-center justify-center pointer-events-none">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-md font-bold tracking-tight text-clinical-blue dark:text-indigo-400 font-sans select-none leading-none">MMS</h1>
              <span className="text-[10px] text-gray-400 dark:text-slate-400 font-bold tracking-wider relative -top-1">CLINICAL SUITE</span>
            </div>
          </div>
          
          <div className="w-full flex items-center gap-3 bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-800 p-2.5 rounded-xl">
            <div className="h-10 w-10 bg-clinical-blue-fixed text-clinical-blue rounded-full flex items-center justify-center font-bold text-xs select-none relative flex-shrink-0">
              {user.fullName.split(' ').map((n: string) => n[0]).join('')}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-clinical-green border-2 border-white" />
            </div>
            <div className="overflow-hidden">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white truncate tracking-tight">{user.fullName}</h3>
              <p className="text-[10px] text-gray-400 dark:text-slate-400 font-semibold truncate uppercase tracking-wider">{user.role}</p>
            </div>
          </div>
        </div>

        {/* Dynamic Sidebar navigation links */}
        <nav className="flex-1 space-y-1 pr-4">
          <button
            onClick={() => setActiveTab('Patient List')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Patient List'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Patient List' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Users className="w-5 h-5 flex-shrink-0" />
            <span>{t.patientList}</span>
          </button>

          <button
            onClick={() => { setActivePatient(null); setActiveTab('New Profile'); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'New Profile'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'New Profile' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <UserPlus className="w-5 h-5 flex-shrink-0" />
            <span>{t.newProfile}</span>
          </button>

          <button
            onClick={() => setActiveTab('Anatomy Dashboard')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Anatomy Dashboard'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Anatomy Dashboard' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Activity className="w-5 h-5 flex-shrink-0" />
            <span>{t.anatomyDashboard}</span>
          </button>

          <button
            onClick={() => setActiveTab('Clinical Notes')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Clinical Notes'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Clinical Notes' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Stethoscope className="w-5 h-5 flex-shrink-0" />
            <span>{t.clinicalNotes}</span>
          </button>

          <button
            onClick={() => setActiveTab('Lab Results')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Lab Results'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Lab Results' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Microscope className="w-5 h-5 flex-shrink-0" />
            <span>{t.labResults}</span>
          </button>

          <button
            onClick={() => setActiveTab('Treatment Plan')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Treatment Plan'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Treatment Plan' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Pill className="w-5 h-5 flex-shrink-0" />
            <span>{t.treatmentPlan}</span>
          </button>

          <button
            onClick={() => setActiveTab('Settings')}
            className={`w-full flex items-center gap-3.5 px-6 py-3 rounded-r-full text-xs font-bold transition-all relative ${
              activeTab === 'Settings'
                ? 'text-clinical-blue dark:text-indigo-400 bg-clinical-blue-fixed/50 dark:bg-clinical-blue/20'
                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'Settings' && <span className="absolute left-0 top-0 bottom-0 w-1 bg-clinical-blue rounded-r-full" />}
            <Settings className="w-5 h-5 flex-shrink-0" />
            <span>{t.settings}</span>
          </button>
        </nav>

        {/* Secure session log out */}
        <div className="px-4 mt-auto pt-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-6 py-2.5 text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-clinical-red hover:bg-clinical-red-container/10 rounded-full transition-all"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            <span>{t.secureLogout}</span>
          </button>
          <div className="mt-3 text-[10px] text-center text-gray-400 dark:text-slate-500 font-semibold uppercase tracking-wider">
            {t.stationId}
          </div>
        </div>
      </aside>

      {/* MOBILE MAIN HEADER AND VIEW WRAPPER */}
      <div 
        className="flex-1 flex flex-col min-h-screen"
        style={{ marginLeft: isMobile ? '0px' : `${sidebarWidth}px` }}
      >
        
        {/* Top Clinical Header Bar */}
        <header className={`border-b sticky top-0 z-30 px-4 md:px-8 py-4 flex items-center justify-between shadow-sm h-16 transition-colors duration-300 ${themeMode === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="md:hidden p-1 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700/50 rounded-lg text-gray-500 dark:text-slate-300 transition-colors cursor-pointer pointer-events-auto"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 overflow-hidden">
              <Hospital className="w-5 h-5 text-clinical-blue dark:text-indigo-400 hidden sm:block flex-shrink-0" />
              <h2 className="text-sm sm:text-md font-bold text-gray-900 dark:text-white truncate">
                {t.centralSuite}
              </h2>
              {activePatient && (
                <span className="hidden lg:inline-block text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-2.5 py-0.5 rounded-full uppercase ml-2 select-none pointer-events-none truncate">
                  {t.contextFocus}: <strong className="text-clinical-blue dark:text-indigo-400 font-bold">{activePatient.fullName}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Active alerts notifications hub icon */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationCount(0);
                  alert(t.notificationText);
                }}
                className="p-1 px-1.5 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700/50 rounded-lg text-gray-400 dark:text-slate-300 hover:text-clinical-blue transition-colors cursor-pointer pointer-events-auto"
              >
                <Bell className="w-5 h-5" />
              </button>
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-clinical-red text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border border-white">
                  {notificationCount}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* MOBILE SLIDEDrawer MENU Navigation */}
        {showMobileMenu && (
          <div className="fixed inset-0 z-50 flex md:hidden pointer-events-auto">
            {/* Backdrop overlay dismiss button */}
            <div className="fixed inset-0 bg-black/50" onClick={() => setShowMobileMenu(false)} />
            
            <div className={`relative flex-1 flex flex-col max-w-xs w-full py-6 shadow-xl animate-slideRight transition-colors duration-300 overflow-y-auto ${themeMode === 'dark' ? 'bg-slate-900 border-r border-slate-800 text-slate-100' : 'bg-white text-gray-900'}`}>
              <button
                onClick={() => setShowMobileMenu(false)}
                className="absolute top-4 right-4 p-1 rounded bg-gray-50 dark:bg-slate-850 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="px-6 mb-7 flex flex-col gap-3">
                <div className="flex items-center gap-1.5">
                  <Stethoscope className="w-7 h-7 text-clinical-blue dark:text-indigo-400" />
                  <span className="text-sm font-extrabold text-clinical-blue dark:text-indigo-400 tracking-tight">MedScribe Suite</span>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-800 rounded-xl flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-clinical-blue text-white font-bold text-xs flex items-center justify-center">
                    {user.fullName.split(' ').map((n: string) => n[0]).join('')}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{user.fullName}</p>
                    <p className="text-[9px] text-gray-400 dark:text-slate-400 font-bold truncate uppercase">{user.role}</p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 space-y-1.5 px-3">
                {[
                  { name: 'Patient List', label: t.patientList, icon: <Users className="w-5 h-5" /> },
                  { name: 'New Profile', label: t.newProfile, icon: <UserPlus className="w-5 h-5" /> },
                  { name: 'Anatomy Dashboard', label: t.anatomyDashboard, icon: <Activity className="w-5 h-5" /> },
                  { name: 'Clinical Notes', label: t.clinicalNotes, icon: <Stethoscope className="w-5 h-5" /> },
                  { name: 'Lab Results', label: t.labResults, icon: <Microscope className="w-5 h-5" /> },
                  { name: 'Treatment Plan', label: t.treatmentPlan, icon: <Pill className="w-5 h-5" /> },
                  { name: 'Settings', label: t.settings, icon: <Settings className="w-5 h-5" /> }
                ].map((th) => (
                  <button
                    key={th.name}
                    onClick={() => {
                      if (th.name === 'New Profile') {
                        setActivePatient(null);
                      }
                      setActiveTab(th.name as TabType);
                      setShowMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-lg text-xs font-bold text-left ${
                      activeTab === th.name
                        ? 'bg-clinical-blue dark:text-indigo-400 text-white dark:bg-clinical-blue/30'
                        : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {th.icon}
                    <span>{th.label}</span>
                  </button>
                ))}
              </nav>

              <div className="px-4 mt-auto pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-6 py-2 bg-clinical-red-container text-clinical-red text-xs font-bold rounded-lg hover:shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.secureLogout}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MAIN PRIMARY APP LAYOUT STAGE CANVAS */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full transition-all">
          
          {appError && (
            <div className="bg-clinical-red-container text-clinical-red p-3 rounded-xl text-xs font-semibold mb-6 border border-clinical-red/20">
              {appError}
            </div>
          )}

          <div className="space-y-6">
            {renderActiveTab()}
          </div>

        </main>

        {/* MOBILE BOTTOM TAB BAR (matches material system screenshots) */}
        <nav className={`md:hidden fixed bottom-0 left-0 w-full border-t z-30 flex justify-around items-center h-14 pb-safe shadow-lg transition-colors duration-300 ${themeMode === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200'}`}>
          <button
            onClick={() => setActiveTab('Patient List')}
            className={`flex flex-col items-center justify-center w-full h-full border-t-2 text-gray-400 ${
              activeTab === 'Patient List' ? 'border-t-clinical-blue text-clinical-blue dark:text-indigo-400' : 'border-t-transparent'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold mt-1">{t.patientList.split(' ')[0]}</span>
          </button>
          
          <button
            onClick={() => setActiveTab('Anatomy Dashboard')}
            className={`flex flex-col items-center justify-center w-full h-full border-t-2 text-gray-400 ${
              activeTab === 'Anatomy Dashboard' ? 'border-t-clinical-blue text-clinical-blue dark:text-indigo-400' : 'border-t-transparent'
            }`}
          >
            <Activity className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold mt-1">{t.anatomyDashboard.split(' ')[0]}</span>
          </button>

          <button
            onClick={() => setActiveTab('Lab Results')}
            className={`flex flex-col items-center justify-center w-full h-full border-t-2 text-gray-400 ${
              activeTab === 'Lab Results' ? 'border-t-clinical-blue text-clinical-blue dark:text-indigo-400' : 'border-t-transparent'
            }`}
          >
            <Microscope className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold mt-1">{t.labResults.split(' ')[0]}</span>
          </button>

          <button
            onClick={() => setActiveTab('Treatment Plan')}
            className={`flex flex-col items-center justify-center w-full h-full border-t-2 text-gray-400 ${
              activeTab === 'Treatment Plan' ? 'border-t-clinical-blue text-clinical-blue dark:text-indigo-400' : 'border-t-transparent'
            }`}
          >
            <Pill className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold mt-1">{t.treatmentPlan.split(' ')[0]}</span>
          </button>

          <button
            onClick={() => setActiveTab('Settings')}
            className={`flex flex-col items-center justify-center w-full h-full border-t-2 text-gray-400 ${
              activeTab === 'Settings' ? 'border-t-clinical-blue text-clinical-blue dark:text-indigo-400' : 'border-t-transparent'
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold mt-1">{t.settings.split(' ')[0]}</span>
          </button>
        </nav>

        {/* Floating Action Buttons Stack (Available when logged in) */}
        {user && (
          <>
            {/* 1. Add New Patient Profile FAB */}
            <div className="fixed bottom-24 md:bottom-26 right-6 z-45">
              <button
                onClick={() => {
                  setActivePatient(null);
                  setActiveTab('New Profile');
                  setShowAIAssistant(false);
                }}
                type="button"
                className="w-14 h-14 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-teal-600 hover:to-emerald-500 text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all relative group duration-250 border-2 border-white dark:border-slate-800"
                title={language === 'zh' ? '新增住院病歷' : language === 'ja' ? 'カルテ新規作成' : 'Register New Patient'}
              >
                <UserPlus className="w-6 h-6" />
                <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow">
                  +
                </span>
                {/* Tooltip on hover */}
                <span className="absolute right-16 bg-slate-900/95 text-white text-xs font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md pointer-events-none">
                  {language === 'zh' ? '新增住院病歷' : language === 'ja' ? 'カルテ新規作成' : 'Register New Patient'}
                </span>
              </button>
            </div>

            {/* 2. Floating AI Co-Pilot Assistant FAB */}
            {activePatient && (
              <>
                <div className="fixed bottom-6 md:bottom-8 right-6 z-40">
                  <button
                    onClick={() => setShowAIAssistant(!showAIAssistant)}
                    type="button"
                    className="w-14 h-14 bg-gradient-to-r from-clinical-blue to-blue-600 hover:from-blue-600 hover:to-clinical-blue text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all relative group duration-200 border-2 border-white dark:border-slate-800"
                    title={t.aiTitle}
                  >
                    <BrainCircuit className={`w-6 h-6 ${showAIAssistant ? 'rotate-12 scale-110' : 'animate-pulse'}`} />
                    <span className="absolute -top-1 -right-1 bg-clinical-red text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow">
                      AI
                    </span>
                    {/* Tooltip on hover */}
                    <span className="absolute right-16 bg-slate-900/95 text-white text-xs font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md pointer-events-none">
                      {t.aiTitle}
                    </span>
                  </button>
                </div>

                {/* Floating AI Panel Panel Container */}
                {showAIAssistant && (
                  <div className="fixed bottom-40 md:bottom-44 right-6 z-50 w-[92%] sm:w-[420px] max-w-full drop-shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
                    <GeminiAssistantPanel
                      activePatient={activePatient}
                      language={language}
                      onClose={() => setShowAIAssistant(false)}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}

      </div>
    </div>
  );
}
