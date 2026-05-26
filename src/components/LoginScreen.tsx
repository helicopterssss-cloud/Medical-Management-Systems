import React, { useState } from 'react';
import axios from 'axios';
import { ShieldCheck, Stethoscope, Mail, Lock, User, PlusCircle, LogIn, KeyRound } from 'lucide-react';
import { UserSession } from '../types';
import { LanguageType } from '../translations';

interface LoginScreenProps {
  onAuthSuccess: (session: UserSession) => void;
  language?: LanguageType;
  onLanguageChange?: (lang: LanguageType) => void;
}

const localTranslations = {
  en: {
    systemTitle: 'Medical Management Systems',
    systemSubtitle: 'Professional Clinical Portal & Diagnostics Workspace',
    hospitalEmail: 'Email Address',
    staffPin: 'Password',
    secureStorage: 'Secure Server-Side Cryptographic AES Encrypted Storage Active',
    signInBtn: 'Secure Staff Sign In',
    toggleModeOr: 'Or Toggle Mode',
    noCredentials: "Don't have credentials? Create Clinician Profile",
    hasCredentials: 'Already have credentials? Sign In',
    bypassBtn: 'Rapid Review: Bypass Credentials (Demo Mode)',
    fullName: 'Full Legal Name',
    classNameName: 'Full Legal Name',
    affiliatedInst: 'Affiliated Clinical Institution',
    authenticating: 'Authenticating...',
    registerBtn: 'Register & Establish Record',
    namePlaceholder: 'e.g. Dr. Arthur Dent',
    hospitalPlaceholder: 'e.g. Central General Hospital',
    authErrorDefault: 'Authentication error. Please try again.'
  },
  zh: {
    systemTitle: '醫療管理系統 (Medical Management Systems)',
    systemSubtitle: '專業臨床決策門戶與診斷工作站',
    hospitalEmail: '電子郵件信箱',
    staffPin: '密碼',
    secureStorage: '安全伺服器端密碼學 AES 加密存取已啟用',
    signInBtn: '安全登入工作站',
    toggleModeOr: '或切換模式',
    noCredentials: '尚未註冊？建立醫事人員檔案',
    hasCredentials: '已有帳號？登入工作站',
    bypassBtn: '快速審閱：免密登入 (展示模式)',
    fullName: '法定姓名',
    classNameName: '法定姓名',
    affiliatedInst: '所屬醫療院所機構',
    authenticating: '正在認證與登入...',
    registerBtn: '註冊並建立醫師病歷帳號',
    namePlaceholder: '例如：陳醫師',
    hospitalPlaceholder: '例如：台北總醫院',
    authErrorDefault: '認證錯誤。請檢查您的信箱或密碼然後再試一次。'
  },
  ja: {
    systemTitle: '医療管理系统 (Medical Management Systems)',
    systemSubtitle: 'プロフェッショナル臨床ポータル＆診断ワークスペース',
    hospitalEmail: 'メールアドレス',
    staffPin: 'パスワード',
    secureStorage: '安全なサーバー側暗号化 AES 暗号化ストレージが有効',
    signInBtn: 'スタッフ安全ログイン',
    toggleModeOr: 'またはモード切替',
    noCredentials: 'アカウントをお持ちでないですか？医師プロファイル作成',
    hasCredentials: 'アカウントを既にお持ちですか？ログイン',
    bypassBtn: 'クイックレビュー: 暗号解除 (デモモード)',
    fullName: '法的氏名',
    classNameName: '法的氏名',
    affiliatedInst: '所属インプラント医療機関',
    authenticating: '認証中...',
    registerBtn: '登録して管理者アカウントを作成',
    namePlaceholder: '例：佐藤医師',
    hospitalPlaceholder: '例：中央一般総合病院',
    authErrorDefault: '認証エラー。もう一度やり直してください。'
  }
};

export default function LoginScreen({ onAuthSuccess, language = 'en', onLanguageChange }: LoginScreenProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [hospital, setHospital] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const t = localTranslations[language] || localTranslations.en;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegistering) {
        // Register Clinician
        await axios.post('/api/auth/register', {
          email,
          fullName,
          password,
          hospital: hospital || 'Central Hospital'
        });
        
        // Auto Login after successful sign up
        const loginRes = await axios.post('/api/auth/login', { email, password });
        onAuthSuccess(loginRes.data);
      } else {
        // Login Clinician
        const loginRes = await axios.post('/api/auth/login', { email, password });
        onAuthSuccess(loginRes.data);
      }
    } catch (err: any) {
      console.error('Authentication request error:', err);
      setError(err?.response?.data?.error || t.authErrorDefault);
    } finally {
      setLoading(false);
    }
  };

  const handleBypass = () => {
    onAuthSuccess({
      email: 'clinician@hospital.org',
      fullName: 'Dr. Julianne Reed',
      role: 'Senior Clinician',
      hospital: 'Central Hospital',
      token: 'session_token_bypass'
    });
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const { auth, googleProvider, signInWithPopup } = await import('../firebase');
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const response = await axios.post('/api/auth/firebase', {
        uid: user.uid,
        email: user.email,
        fullName: user.displayName || 'Google Clinician'
      });
      
      onAuthSuccess(response.data);
    } catch (err: any) {
      console.error('Google Sign In Error:', err);
      let errMsg = err.message || '';
      const isClosedByUser = err.code === 'auth/popup-closed-by-user' || errMsg.includes('popup-closed-by-user');
      const isBlocked = err.code === 'auth/popup-blocked' || errMsg.includes('popup-blocked');

      if (isClosedByUser) {
        if (language === 'zh') {
          errMsg = '登入彈出視窗已關閉。請確保瀏覽器允許彈出視窗與啟用第三方 Cookie，或於右上角點選「在新分頁打開」以繞過 iframe 沙箱限制。';
        } else if (language === 'ja') {
          errMsg = 'ログインポップアップが閉じられました。ポップアップを許可するか、右上より「新しいタブで開く」を実行してログインをお試しください。';
        } else {
          errMsg = 'The sign-in popup was closed before completion. Please allow popups & third-party cookies, or click the button in the top-right tool-rail to open the app in a new tab to bypass iframe sandbox limits.';
        }
      } else if (isBlocked) {
        if (language === 'zh') {
          errMsg = '登入彈出視窗已遭瀏覽器阻擋。請在網址列設定中開啟彈出視窗與第三方 Cookie 權限。';
        } else if (language === 'ja') {
          errMsg = 'ポップアップがブロックされました。ブラウザのアドレスバー設定でポップアップとサードパーティCookieを許可してください。';
        } else {
          errMsg = 'The sign-in popup was blocked by your browser. Please allow popups & third-party cookies in your browser settings.';
        }
      } else {
        if (language === 'zh') {
          errMsg = 'Google 登入失敗：' + (err.message || '請確認網路連線與設定再試一次。');
        } else if (language === 'ja') {
          errMsg = 'Googleログインに失敗しました：' + (err.message || 'ネットワーク接続を確認し、再試行してください。');
        } else {
          errMsg = 'Google sign-in failed: ' + (err.message || 'Please check your connection and retry.');
        }
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans relative">
      
      {/* Dynamic Language Switcher Top Right Corner */}
      <div className="absolute top-4 right-4 z-40">
        <select
          id="login-language-select"
          value={language}
          onChange={(e) => onLanguageChange?.(e.target.value as LanguageType)}
          className="bg-white border border-gray-200 text-xs font-bold text-gray-700 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-clinical-blue cursor-pointer shadow-sm hover:bg-gray-50 transition-colors"
        >
          <option value="en">English (US)</option>
          <option value="zh">繁體中文 (ZH)</option>
          <option value="ja">日本語 (JA)</option>
        </select>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center">
          <div className="h-16 w-16 bg-clinical-blue text-white rounded-2xl flex items-center justify-center shadow-lg pointer-events-none">
            <Stethoscope className="h-10 w-10" />
          </div>
        </div>
        <h2 id="login-welcome-title" className="mt-6 text-center text-3xl font-extrabold text-gray-900 tracking-tight">
          {t.systemTitle}
        </h2>
        <p id="login-welcome-subtitle" className="mt-2 text-center text-sm text-gray-600">
          {t.systemSubtitle}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl rounded-2xl sm:px-10 border border-gray-100">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div id="auth-error-msg" className="bg-clinical-red-container text-clinical-red p-3 rounded-lg text-xs font-semibold border border-clinical-red/20">
                {error}
              </div>
            )}

            {isRegistering && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  {t.fullName} <span className="text-clinical-red">*</span>
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <User className="h-5 w-5" />
                  </div>
                  <input
                    id="register-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                    placeholder={t.namePlaceholder}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                {t.hospitalEmail} <span className="text-clinical-red">*</span>
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder="doctor@example.com"
                />
              </div>
            </div>

            {isRegistering && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                  {t.affiliatedInst}
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <input
                    id="register-hospital"
                    type="text"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                    placeholder={t.hospitalPlaceholder}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 mb-1">
                {t.staffPin} <span className="text-clinical-red">*</span>
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span>{t.secureStorage}</span>
            </div>

            <div>
              <button
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-semibold text-white bg-clinical-blue hover:bg-clinical-blue-container focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-clinical-blue transition-all cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">{t.authenticating}</span>
                ) : isRegistering ? (
                  <span className="flex items-center gap-1"><PlusCircle className="w-4 h-4" /> {t.registerBtn}</span>
                ) : (
                  <span className="flex items-center gap-1"><LogIn className="w-4 h-4" /> {t.signInBtn}</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="px-2 bg-white text-gray-500">{t.toggleModeOr}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 font-sans">
              <button
                type="button"
                id="login-google-btn"
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 border border-slate-900 text-white text-xs font-bold hover:bg-slate-800 rounded-lg shadow transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M12.24 10.285V13.4h6.86c-.277 1.56-1.602 4.585-6.86 4.585-4.54 0-8.24-3.76-8.24-8.4s3.7-8.4 8.24-8.4c2.58 0 4.307 1.095 5.298 2.045l2.465-2.37C18.285 1.025 15.545 0 12.24 0c-6.63 0-12 5.37-12 12s5.37 12 12 12c6.93 0 11.53-4.88 11.53-11.725 0-.785-.085-1.385-.19-2h-11.34z"/>
                </svg>
                <span>{language === 'zh' ? '經由 Google 帳號安全登入' : 'Secure Social Sign In with Google'}</span>
              </button>

              <button
                type="button"
                id="login-toggle-mode-btn"
                onClick={() => setIsRegistering(!isRegistering)}
                className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-clinical-blue cursor-pointer"
              >
                {isRegistering ? t.hasCredentials : t.noCredentials}
              </button>

              <button
                type="button"
                id="login-bypass-btn"
                onClick={handleBypass}
                className="flex items-center justify-center gap-1 px-4 py-2 border border-dashed border-clinical-blue text-xs font-semibold text-clinical-blue hover:bg-clinical-blue-fixed/20 rounded-lg transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" /> {t.bypassBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
