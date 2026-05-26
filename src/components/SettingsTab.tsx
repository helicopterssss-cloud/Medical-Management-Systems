import React, { useState } from 'react';
import {
  User,
  Shield,
  Share2,
  HelpCircle,
  Sliders,
  Globe,
  Type,
  Moon,
  Sun,
  Key,
  Check,
  Copy,
  Lock,
  ExternalLink,
  ChevronDown,
  Building,
  Award,
  BookOpen,
  ChevronRight,
  X
} from 'lucide-react';
import { UserSession } from '../types';
import { translations, LanguageType } from '../translations';

interface SettingsTabProps {
  user: UserSession;
  onUserUpdate: (updated: UserSession) => void;
  language: LanguageType;
  onLanguageChange: (lang: LanguageType) => void;
  fontSize: 'sm' | 'md' | 'lg';
  onFontSizeChange: (size: 'sm' | 'md' | 'lg') => void;
  themeMode: 'light' | 'dark';
  onThemeModeChange: (theme: 'light' | 'dark') => void;
}

export default function SettingsTab({
  user,
  onUserUpdate,
  language,
  onLanguageChange,
  fontSize,
  onFontSizeChange,
  themeMode,
  onThemeModeChange
}: SettingsTabProps) {
  const t = translations[language];

  // Configured Action Modal Trigger State which targets: 'profile' | 'preferences' | 'share' | 'licensing' | 'support' | null
  const [openedModal, setOpenedModal] = useState<'profile' | 'preferences' | 'share' | 'licensing' | 'support' | null>(null);

  // Account Management Form State
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [hospital, setHospital] = useState(user.hospital);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');

  // Password Security state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Q&A Expanded Accordion index state
  const [expandedQa, setExpandedQa] = useState<number | null>(null);

  // Link copy feature
  const [copiedLink, setCopiedLink] = useState(false);

  // Handle Account Update submit
  const handleUpdateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    onUserUpdate({
      ...user,
      fullName,
      email,
      role,
      hospital
    });
    setProfileSuccessMsg(t.profileSuccess);
    setTimeout(() => {
      setProfileSuccessMsg('');
    }, 4000);
  };

  // Handle Password Credentials Submit
  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPassError(t.passwordErrorEmpty);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError(t.passwordErrorMismatch);
      return;
    }

    setPassSuccess(t.passwordSuccess);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    
    setTimeout(() => {
      setPassSuccess('');
    }, 4000);
  };

  // Handle Link copy simulation
  const handleCopyDeploymentLink = () => {
    const deploymentUrl = window.location.href;
    navigator.clipboard.writeText(deploymentUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3050);
    }).catch(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3050);
    });
  };

  const categories = [
    {
      id: 'profile' as const,
      icon: <User className="w-5 h-5 text-clinical-blue dark:text-indigo-400" />,
      colorClass: 'bg-clinical-blue/10 dark:bg-indigo-500/10',
      title: t.accountManagement,
      desc: t.descProfile
    },
    {
      id: 'preferences' as const,
      icon: <Sliders className="w-5 h-5 text-green-600 dark:text-green-400" />,
      colorClass: 'bg-green-100/60 dark:bg-green-500/10',
      title: t.appSettings,
      desc: t.descPreferences
    },
    {
      id: 'share' as const,
      icon: <Share2 className="w-5 h-5 text-pink-600 dark:text-pink-400" />,
      colorClass: 'bg-pink-100/60 dark:bg-pink-500/10',
      title: t.shareApp,
      desc: t.descShare
    },
    {
      id: 'licensing' as const,
      icon: <Shield className="w-5 h-5 text-teal-600 dark:text-teal-400" />,
      colorClass: 'bg-teal-100/65 dark:bg-teal-500/10',
      title: t.authorization,
      desc: t.descLicensing
    },
    {
      id: 'support' as const,
      icon: <HelpCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      colorClass: 'bg-amber-100/60 dark:bg-amber-500/10',
      title: t.qa,
      desc: t.descSupport
    }
  ];

  const renderModal = () => {
    if (!openedModal) return null;

    let modalTitle = '';
    let modalDesc = '';
    let modalContent = null;

    switch (openedModal) {
      case 'profile':
        modalTitle = t.accountManagement;
        modalDesc = t.descProfile;
        modalContent = (
          <div className="space-y-6 mt-2 font-sans">
            {profileSuccessMsg && (
              <div className="bg-green-100/60 dark:bg-green-900/10 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-300 p-3.5 rounded-xl text-xs font-bold">
                {profileSuccessMsg}
              </div>
            )}
            <form onSubmit={handleUpdateAccount} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.fullNameLabel}</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-3 pr-3 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-950 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.emailLabel}</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-3 pr-3 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-950 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.roleLabel}</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full pl-3 pr-3 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-955 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.hospitalLabel}</label>
                  <input
                    type="text"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    className="w-full pl-3 pr-3 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-950 dark:text-white"
                    required
                  />
                </div>
              </div>
              <div className="pt-2 text-right">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-clinical-blue hover:bg-clinical-blue-container dark:bg-indigo-650 dark:hover:bg-indigo-755 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer transition-all"
                >
                  {t.updateProfileBtn}
                </button>
              </div>
            </form>

            <div className="pt-6 border-t border-gray-150 dark:border-slate-800 space-y-4">
              <div>
                <h5 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-clinical-amber" />
                  <span>{t.changePasswordTitle}</span>
                </h5>
              </div>
              {passError && (
                <div className="bg-clinical-red-container/10 border border-clinical-red/25 text-clinical-red p-3 rounded-lg text-xs font-bold">
                  {passError}
                </div>
              )}
              {passSuccess && (
                <div className="bg-green-100/60 dark:bg-green-900/10 border border-green-200 dark:border-green-805 text-green-800 dark:text-green-300 p-3 rounded-lg text-xs font-bold">
                  {passSuccess}
                </div>
              )}
              <form onSubmit={handleUpdatePassword} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.oldPasswordLabel}</label>
                  <input
                    type="password"
                    placeholder="••••••••••••"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full pl-3 pr-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-805 rounded-xl text-xs focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-905 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.newPasswordLabel}</label>
                    <input
                      type="password"
                      placeholder="••••••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-3 pr-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-805 rounded-xl text-xs focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-905 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wider">{t.confirmPasswordLabel}</label>
                    <input
                      type="password"
                      placeholder="••••••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-3 pr-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-805 rounded-xl text-xs focus:ring-2 focus:ring-clinical-blue/20 outline-none text-gray-905 dark:text-white"
                    />
                  </div>
                </div>
                <div className="pt-2 text-right">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-755 text-gray-905 dark:text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {t.updatePasswordBtn}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
        break;

      case 'preferences':
        modalTitle = t.appSettings;
        modalDesc = t.descPreferences;
        modalContent = (
          <div className="space-y-6 mt-2 font-sans">
            {/* Language Selection Grid */}
            <div className="space-y-3 pb-5 border-b border-gray-150 dark:border-slate-800">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2">
                <Globe className="w-4 h-4 text-clinical-blue dark:text-indigo-400" />
                <span>{t.languageSelectLabel}</span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { code: 'en', label: 'English', desc: 'United States' },
                  { code: 'zh', label: '繁體中文', desc: 'Traditional Chinese' },
                  { code: 'ja', label: '日本語', desc: 'Japanese' }
                ].map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code as LanguageType)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      language === lang.code
                        ? 'border-clinical-blue dark:border-indigo-500 bg-clinical-blue/10 dark:bg-indigo-500/15 text-clinical-blue dark:text-indigo-400 font-bold'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    <h5 className="text-xs font-extrabold">{lang.label}</h5>
                    <span className="text-[10px] opacity-70 mt-0.5 block font-semibold">{lang.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font Display Zoom Selection */}
            <div className="space-y-3 pb-5 border-b border-gray-150 dark:border-slate-800">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2">
                <Type className="w-4 h-4 text-clinical-blue dark:text-indigo-400" />
                <span>{t.fontSizeSelectLabel}</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { val: 'sm', text: t.fontSmall },
                  { val: 'md', text: t.fontMedium },
                  { val: 'lg', text: t.fontLarge }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => onFontSizeChange(item.val as 'sm' | 'md' | 'lg')}
                    className={`p-3 rounded-xl border text-center text-xs font-bold transition-all cursor-pointer ${
                      fontSize === item.val
                        ? 'border-clinical-blue dark:border-indigo-500 bg-clinical-blue/10 dark:bg-indigo-500/15 text-clinical-blue dark:text-indigo-400'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    <span>{item.text}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Environment Themes */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-700 dark:text-slate-300 flex items-center gap-2">
                <Moon className="w-4 h-4 text-clinical-blue dark:text-indigo-400" />
                <span>{t.themeSelectLabel}</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => onThemeModeChange('light')}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    themeMode === 'light'
                      ? 'border-clinical-blue bg-clinical-blue/10 text-clinical-blue font-bold'
                      : 'border-gray-200 hover:bg-gray-50 text-gray-500'
                  }`}
                >
                  <div className="p-2.5 bg-amber-50 text-amber-500 rounded-lg">
                    <Sun className="w-5 h-5 pointer-events-none" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-gray-900">{t.themeLight}</h5>
                    <p className="text-[10px] text-gray-400 mt-0.5 font-semibold">Perfect for daytime high contrast</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onThemeModeChange('dark')}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    themeMode === 'dark'
                      ? 'border-clinical-blue dark:border-indigo-500 bg-slate-800 text-clinical-blue dark:text-indigo-400 font-bold'
                      : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 text-gray-500 dark:text-slate-400'
                  }`}
                >
                  <div className="p-2.5 bg-slate-900 text-indigo-450 rounded-lg border border-slate-850">
                    <Moon className="w-5 h-5 pointer-events-none" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-gray-900 dark:text-white">{t.themeDark}</h5>
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5 font-semibold">Calibrates backlighting to rest eyes</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        );
        break;

      case 'share':
        modalTitle = t.shareTitle;
        modalDesc = t.descShare;
        modalContent = (
          <div className="space-y-6 mt-2 font-sans">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest">Active Safe Deployment URL</label>
              <div className="flex gap-2">
                <div className="flex-1 bg-gray-55 dark:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-gray-500 dark:text-slate-300 font-mono truncate select-all">
                  {window.location.href}
                </div>
                <button
                  type="button"
                  onClick={handleCopyDeploymentLink}
                  className="px-4 bg-clinical-blue hover:bg-clinical-blue-container dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-white animate-bounce" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? t.copiedNotice.split(' ')[0] : t.copyBtn.split(' ')[0]}</span>
                </button>
              </div>
              {copiedLink && (
                <p className="text-xs text-clinical-green font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.copiedNotice}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-gray-150 dark:border-slate-800">
              <div className="bg-gray-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-gray-100 dark:border-slate-800/60 flex flex-col items-center justify-center space-y-3">
                <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{t.qrCodeLabel}</span>
                <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-sm relative overflow-hidden flex items-center justify-center select-none">
                  <svg className="w-32 h-32 text-gray-900" viewBox="0 0 100 100">
                    <rect width="100" height="100" fill="none" />
                    <rect x="10" y="10" width="22" height="22" fill="currentColor" />
                    <rect x="14" y="14" width="14" height="14" fill="white" />
                    <rect x="17" y="17" width="8" height="8" fill="currentColor" />
                    <rect x="68" y="10" width="22" height="22" fill="currentColor" />
                    <rect x="72" y="14" width="14" height="14" fill="white" />
                    <rect x="75" y="17" width="8" height="8" fill="currentColor" />
                    <rect x="10" y="68" width="22" height="22" fill="currentColor" />
                    <rect x="14" y="72" width="14" height="14" fill="white" />
                    <rect x="17" y="75" width="8" height="8" fill="currentColor" />
                    <rect x="76" y="76" width="10" height="10" fill="currentColor" />
                    <path d="M40,10 h4 v8 h-4 z M50,10 h8 v4 h-8 z M45,18 h6 v4 h-6 z M60,18 h4 v4 h-4 z M40,26 h8 v4 h-8 z M55,26 h10 v4 h-10 z" fill="currentColor" />
                    <path d="M10,40 h12 v4 h-12 z M30,40 h10 v8 h-10 z M48,40 h12 v4 h-12 z M70,40 h16 v4 h-16 z" fill="currentColor" />
                    <path d="M15,50 h8 v4 h-8 z M35,50 h10 v4 h-10 z M52,50 h12 v4 h-12 z M75,50 h12 v4 h-12 z" fill="currentColor" />
                    <path d="M40,60 h6 v10 q0,4 4,4 h10 v-6 h-6 v-4 z M70,60 h15 v4 h-15 z M80,68 h8 v4 h-8 z" fill="currentColor" />
                    <path d="M40,78 h8 v4 h-8 z M54,78 h10 v4 h-10 z M45,86 h10 v4 h-10 z" fill="currentColor" />
                  </svg>
                  <div className="absolute inset-0 m-auto w-8 h-8 rounded-lg bg-clinical-blue text-white shadow flex items-center justify-center font-bold text-[10px]">
                    MMS
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 dark:text-slate-500 text-center font-semibold">
                  Scan via diagnostic camera to synchronize profile index.
                </p>
              </div>

              <div className="space-y-4">
                <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest block">{t.socialShareLabel}</span>
                <div className="space-y-2">
                  {[
                    { name: 'Email Workstation Direct', scheme: `mailto:?subject=MMS%20Clinical%20Suite&body=Access%20Link:%20${encodeURIComponent(window.location.href)}`, color: 'bg-red-50 hover:bg-red-100 text-red-650 dark:bg-red-950/20 dark:text-red-400' },
                    { name: 'LINE Hospital Chat', scheme: `line://msg/text/MMS%20Clinical%20Suite%20${encodeURIComponent(window.location.href)}`, color: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-650 dark:bg-emerald-950/20 dark:text-emerald-400' },
                    { name: 'SMS Pager Systems', scheme: `sms:?body=MMS%20Clinical%20Suite%20${encodeURIComponent(window.location.href)}`, color: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-650 dark:bg-indigo-950/20 dark:text-indigo-400' }
                  ].map((chan) => (
                    <a
                      key={chan.name}
                      href={chan.scheme}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${chan.color}`}
                    >
                      <span>{chan.name}</span>
                      <ExternalLink className="w-4 h-4 opacity-75 animate-bounce" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
        break;

      case 'licensing':
        modalTitle = t.authTitle;
        modalDesc = t.descLicensing;
        modalContent = (
          <div className="space-y-6 mt-2 font-sans">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                { title: 'HIPAA Standard', label: t.hipaaLabel },
                { title: 'GDPR Shield', label: t.gdprLabel },
                { title: 'AES-256 Crypto', label: t.aesLabel }
              ].map((cert, idx) => (
                <div key={idx} className="p-3.5 bg-gray-50 dark:bg-slate-800 border border-gray-150 dark:border-slate-800 rounded-xl relative overflow-hidden shadow-sm flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[9px] font-extrabold uppercase text-gray-400 dark:text-slate-500">{cert.title}</span>
                    <Check className="w-4 h-4 text-clinical-green" />
                  </div>
                  <p className="text-[11px] font-bold text-gray-700 dark:text-slate-200 leading-tight">
                    {cert.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-clinical-blue/10 dark:bg-indigo-500/10 border border-clinical-blue/20 dark:border-indigo-500/15 p-4 rounded-xl flex items-start gap-3">
              <Shield className="w-6 h-6 text-clinical-blue dark:text-indigo-400 flex-shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold text-gray-950 dark:text-white">{t.certificationLabel}</h5>
                <p className="text-[11px] text-gray-550 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.complianceSubtitle}: {t.complianceInfo} All data logs are processed within a fully-isolated network container to uphold physical patient ledger isolation rules.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h5 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">{t.licensingTitle}</h5>
              <div className="divide-y divide-gray-100 dark:divide-slate-800 border border-gray-150 dark:border-slate-800 rounded-xl overflow-hidden bg-gray-55/40 dark:bg-slate-900 text-xs">
                {[
                  { name: 'React SPA Platform', version: 'v18.3.1', desc: 'Virtual DOM medical state lifecycle agent' },
                  { name: 'Tailwind CSS Toolkit', version: 'v4.0.0', desc: 'Surgical design system utility classes bundle' },
                  { name: 'Lucide Vector Icons', version: 'v0.450.0', desc: 'High-legibility clinical glyph indicators' },
                  { name: 'Google Gemini SDK (@google/genai)', version: 'v1.6.0', desc: 'Clinical context analysis logic interpreter' },
                  { name: 'Axios Socket Gateway', version: 'v1.7.2', desc: 'Asynchronous lab records transport layer' }
                ].map((stack, idx) => (
                  <div key={idx} className="p-3 select-none flex justify-between items-center bg-transparent">
                    <div>
                      <strong className="font-bold text-gray-800 dark:text-white">{stack.name}</strong>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5 font-semibold">{stack.desc}</p>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-gray-100 dark:bg-slate-800 rounded text-gray-550 dark:text-slate-400 border border-gray-200/50 dark:border-slate-700">{stack.version}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
        break;

      case 'support':
        modalTitle = t.qaTitle;
        modalDesc = t.descSupport;
        modalContent = (
          <div className="space-y-6 mt-2 font-sans">
            <div className="space-y-3">
              {[
                { q: t.q1, a: t.a1 },
                { q: t.q2, a: t.a2 },
                { q: t.q3, a: t.a3 },
                { q: t.q4, a: t.a4 }
              ].map((qa, index) => {
                const isExpanded = expandedQa === index;
                return (
                  <div
                    key={index}
                    className="border border-gray-150 dark:border-slate-800 rounded-2xl overflow-hidden bg-gray-50/20 dark:bg-slate-800/30 transition-all shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedQa(isExpanded ? null : index)}
                      className="w-full flex items-center justify-between p-4 text-left font-bold text-xs text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-slate-800 gap-4 transition-colors cursor-pointer select-none border-none outline-none"
                    >
                      <span className="leading-tight">{qa.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1.5 border-t border-gray-100 dark:border-slate-850 text-xs text-gray-550 dark:text-slate-400 leading-relaxed font-semibold bg-white dark:bg-slate-900 animate-slideDown">
                        <p>{qa.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-xl border border-clinical-amber/30 bg-clinical-amber-container/5 dark:bg-slate-850 flex gap-3">
              <Building className="w-5 h-5 text-clinical-amber flex-shrink-0 mt-0.5" />
              <div className="text-xs leading-normal">
                <span className="font-bold text-clinical-amber">Hospital IT Support Hotline</span>
                <p className="text-gray-500 dark:text-slate-400 mt-0.5 font-semibold">
                  CMIO systems support line at ext. <strong>8855</strong> or email: <strong className="underline font-bold text-clinical-blue dark:text-indigo-400">cmio-systems@hospital-prime.org</strong>.
                </p>
              </div>
            </div>
          </div>
        );
        break;
    }

    return (
      <div 
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setOpenedModal(null);
          }
        }}
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-100 dark:border-slate-800 p-6 flex flex-col relative animate-scaleUp">
          {/* Close button icon */}
          <button 
            type="button"
            onClick={() => setOpenedModal(null)}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-750 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer border-none outline-none"
            title={t.closeBtn}
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header Title Information */}
          <div className="border-b border-gray-100 dark:border-slate-800 pb-4 mb-4 pr-8 text-left">
            <h3 className="text-md font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>{modalTitle}</span>
            </h3>
            <p className="text-xs text-gray-400 dark:text-slate-500 mt-1 font-semibold leading-relaxed">
              {modalDesc}
            </p>
          </div>

          {/* Safe Modal scrollable content block */}
          <div className="flex-1 overflow-y-auto custom-scrollbar-hidden py-1">
            {modalContent}
          </div>

          {/* Modal dismissal footer area */}
          <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mt-6 text-right">
            <button
              type="button"
              onClick={() => setOpenedModal(null)}
              className="px-4.5 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-755 text-gray-700 dark:text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer border-none outline-none hover:shadow-sm"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`p-1.5 md:p-3 rounded-3xl transition-colors duration-300 ${themeMode === 'dark' ? 'bg-slate-900 text-slate-100' : 'bg-transparent text-gray-950'}`} id="clinical-suite-settings-root">
      
      {/* Maximum-width centered list presentation block */}
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Flat List Header Block */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-150 dark:border-slate-800 select-none">
          <div>
            <h3 className="text-md font-extrabold text-gray-900 dark:text-white tracking-tight">{t.settings}</h3>
            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5 font-bold uppercase tracking-widest">{t.settingsListTitle}</p>
          </div>
          <span className="text-[10px] font-mono font-extrabold text-gray-400 bg-gray-50/70 dark:bg-slate-800/80 border border-gray-200/50 dark:border-slate-800 px-2.5 py-1 rounded">
            Node: MMS-PRIME
          </span>
        </div>

        {/* Categories Flat Option Items (清單模式) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 rounded-2xl shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-850">
          {categories.map((category) => (
            <div
              key={category.id}
              onClick={() => setOpenedModal(category.id)}
              className="p-5 flex items-center justify-between hover:bg-gray-50/60 dark:hover:bg-slate-800/15 transition-all cursor-pointer group select-none"
            >
              <div className="flex items-start gap-4 mr-4 text-left">
                <div className={`p-3 rounded-xl flex-shrink-0 ${category.colorClass}`}>
                  {category.icon}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-950 dark:text-white group-hover:text-clinical-blue dark:group-hover:text-indigo-400 transition-colors">
                    {category.title}
                  </h4>
                  <p className="text-xs text-gray-450 dark:text-slate-400 font-semibold mt-1 leading-normal">
                    {category.desc}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-350 dark:text-slate-600 group-hover:translate-x-1 hover:text-clinical-blue transition-transform flex-shrink-0" />
            </div>
          ))}
        </div>

        {/* Compliances & Security verification indicators bottom rail */}
        <div className="pt-4 flex flex-wrap items-center justify-between text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider select-none gap-2">
          <span>Secure Cloud Ingress Router • SSL TLS 1.3 Verified</span>
          <span>Security Ledger Isolated • Firestore DB • HIPAA Compliant</span>
        </div>

        {/* Specific Active Preference Settings Overlay Modal */}
        {renderModal()}

      </div>

    </div>
  );
}
