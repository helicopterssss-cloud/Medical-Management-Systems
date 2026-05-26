export type LanguageType = 'en' | 'zh' | 'ja';

export interface TranslationSet {
  // Navigation & Tabs
  patientList: string;
  newProfile: string;
  anatomyDashboard: string;
  clinicalNotes: string;
  labResults: string;
  treatmentPlan: string;
  settings: string;
  secureLogout: string;
  stationId: string;
  sidebarSlidersTitle: string;
  sidebarWidthLabel: string;
  fontSizeSliderLabel: string;
  layoutModeLabel: string;
  layoutCard: string;
  layoutList: string;
  settingsListTitle: string;
  closeBtn: string;

  // Header & Info panel
  centralSuite: string;
  contextFocus: string;
  vitalLink: string;
  vitalSync: string;
  healthError: string;
  notificationTitle: string;
  notificationText: string;

  // Settings Panel Root Titles
  accountManagement: string;
  appSettings: string;
  shareApp: string;
  authorization: string;
  qa: string;
  descProfile: string;
  descPreferences: string;
  descShare: string;
  descLicensing: string;
  descSupport: string;

  // Account Management details
  fullNameLabel: string;
  emailLabel: string;
  roleLabel: string;
  hospitalLabel: string;
  updateProfileBtn: string;
  profileSuccess: string;
  changePasswordTitle: string;
  oldPasswordLabel: string;
  newPasswordLabel: string;
  confirmPasswordLabel: string;
  updatePasswordBtn: string;
  passwordSuccess: string;
  passwordErrorMismatch: string;
  passwordErrorEmpty: string;

  // App settings details
  languageSelectLabel: string;
  fontSizeSelectLabel: string;
  fontSmall: string;
  fontMedium: string;
  fontLarge: string;
  themeSelectLabel: string;
  themeLight: string;
  themeDark: string;
  settingsSavedNotice: string;

  // Share Application
  shareTitle: string;
  shareSubtitle: string;
  copyBtn: string;
  copiedNotice: string;
  qrCodeLabel: string;
  socialShareLabel: string;

  // Authorization/Licenses
  authTitle: string;
  complianceSubtitle: string;
  complianceInfo: string;
  licensingTitle: string;
  certificationLabel: string;
  hipaaLabel: string;
  gdprLabel: string;
  aesLabel: string;

  // Q&A
  qaTitle: string;
  qaSub: string;
  q1: string;
  a1: string;
  q2: string;
  a2: string;
  q3: string;
  a3: string;
  q4: string;
  a4: string;

  // Gemini Assistant Panel
  aiTitle: string;
  aiActive: string;
  aiDesc: string;
  aiContextFocused: string;
  aiNoContext: string;
  aiBtnCarePlan: string;
  aiBtnLab: string;
  aiBtnDose: string;
  aiPromptCarePlan: string;
  aiPromptLab: string;
  aiPromptDose: string;
  aiLoading: string;
  aiSynthesis: string;
  aiDisclaimer: string;
  aiPlaceholder: string;
  aiOffline: string;
}

export const translations: Record<LanguageType, TranslationSet> = {
  en: {
    patientList: 'Patient List',
    newProfile: 'New Profile',
    anatomyDashboard: 'Visual Localization',
    clinicalNotes: 'Clinical Notes',
    labResults: 'Lab Results',
    treatmentPlan: 'Treatment Plan',
    settings: 'App Settings',
    secureLogout: 'Secure Logout',
    stationId: 'Station ID: MMS-NODE-PRIME',
    sidebarSlidersTitle: 'Sidebar Customizer',
    sidebarWidthLabel: 'Sidebar Width',
    fontSizeSliderLabel: 'Display Text Zoom',
    layoutModeLabel: 'Display Mode',
    layoutCard: 'Card Grid',
    layoutList: 'Compact List',
    settingsListTitle: 'Configuration Terminal',
    closeBtn: 'Dismiss Panel',

    centralSuite: 'Central Clinical Suite',
    contextFocus: 'Context focus',
    vitalLink: 'Hospital Station Vital Link',
    vitalSync: 'Patient telemetry synchronized.',
    healthError: 'Secure socket timeout while loading health records indexing. Please reload.',
    notificationTitle: 'Clinical Notifications',
    notificationText: 'Clinical notification buffer healthy. No critical diagnostic alert queue backlogged.',

    accountManagement: 'Account Management',
    appSettings: 'Preferences & App Settings',
    shareApp: 'Share App',
    authorization: 'Licenses & Security',
    qa: 'Q&A Support',
    descProfile: 'Update professional identity, credentials, role descriptions, and security master passwords.',
    descPreferences: 'Set localized text environments, display text zooms, and eye comfort mode toggles.',
    descShare: 'Acquire secure scan codes and direct workstation address mappings for staff clearance.',
    descLicensing: 'Inspect medical standards safety qualification documents (HIPAA/GDPR) and system audits.',
    descSupport: 'Browse user operations handbook, clinical data caching algorithms, and pager hotlines.',

    fullNameLabel: 'Full Professional Name',
    emailLabel: 'Email Address',
    roleLabel: 'Clinical Role / Position',
    hospitalLabel: 'Institutive Hospital Name',
    updateProfileBtn: 'Save Account Alterations',
    profileSuccess: 'Professional account profile updated successfully!',
    changePasswordTitle: 'Update Clinical Credentials Code',
    oldPasswordLabel: 'Current Master Password',
    newPasswordLabel: 'New Master Password',
    confirmPasswordLabel: 'Confirm New Master Password',
    updatePasswordBtn: 'Commit Credentials Override',
    passwordSuccess: 'Credentials updated and synchronized successfully!',
    passwordErrorMismatch: 'New credential confirmation does not match.',
    passwordErrorEmpty: 'Fields cannot be blank or unchanged.',

    languageSelectLabel: 'System Context Language',
    fontSizeSelectLabel: 'Clinical Display Scale (Text)',
    fontSmall: 'Small Compact (13px)',
    fontMedium: 'Standard Balanced (15px)',
    fontLarge: 'Enlarged High-Legibility (17px)',
    themeSelectLabel: 'Visual Environment Theme',
    themeLight: 'Pristine White Theme',
    themeDark: 'Clinical Eye Comfort (Dark)',
    settingsSavedNotice: 'Layout settings adjusted and deployed.',

    shareTitle: 'Distribute Clinical Access Suite',
    shareSubtitle: 'Secure reference link distribution for affiliated clinicians',
    copyBtn: 'Copy Link to Clipboard',
    copiedNotice: 'Deployment link copied to clipboard!',
    qrCodeLabel: 'Affiliated Quick Scanner Code',
    socialShareLabel: 'External Secure Message Channels',

    authTitle: 'Systems Licensing & Regulatory Declarations',
    complianceSubtitle: 'Regulatory Security Certifications',
    complianceInfo: 'Patient records processed in full conformance under health data standards.',
    licensingTitle: 'Third-Party Modules Audited Stack',
    certificationLabel: 'Compliance Assured',
    hipaaLabel: 'HIPAA Medical Privacy Standards Compliant',
    gdprLabel: 'GDPR Confidential Records Security Compliant',
    aesLabel: 'AES-256 Bit Master Laboratory Cryptography Deployed',

    qaTitle: 'MMS Systems Q&A Terminal',
    qaSub: 'Frequently referenced system guidelines & core operations',
    q1: 'How is patient medical privacy protected in this portal?',
    a1: 'All records, medical histories, and MRN coordinates are secured via strict role-based access rules. Data transmitted uses verified SSL protocols and is locked with localized AES-256 state encryption.',
    q2: 'How does the Gemini AI consultative panel aid doctors?',
    a2: 'The AI uses clinical history guidelines, laboratory biomarkers, and treatment notes to generate diagnostics suggestions, identify safety alert patterns, and structure anatomical correlations.',
    q3: 'What should be done if a Secure Connection Timeout occurs?',
    a3: 'Verify active network interface links. Session tokens persist configurations locally; perform a hot-refresh on the suite client to establish socket synchronization.',
    q4: 'How are laboratory trend point deviations calculated?',
    a4: 'Standard deviation values and bounds are derived based on reference ranges. Trend alignment measures patient outcomes relative to demographic baseline parameters.',

    // Gemini Assistant Panel
    aiTitle: 'Clinician AI Co-Pilot Assistant',
    aiActive: 'Gemini 3.5 Flash Active',
    aiDesc: 'Consult Gemini regarding active inpatient symptoms, laboratory anomalies, or diagnostic drug-drug interaction cautions. Context is securely populated.',
    aiContextFocused: 'Context Focused:',
    aiNoContext: 'No specific case focus—co-pilot in general clinical consultancy mode.',
    aiBtnCarePlan: 'Care Plan Formulations',
    aiBtnLab: 'Chemistry Lab Assessment',
    aiBtnDose: 'Drug-Dose Constraints',
    aiPromptCarePlan: 'Formulate a standard care plan summary addressing diabetic blurred-vision and lethargy.',
    aiPromptLab: 'What is the clinical significance of a fasting glucose of 126 mg/dL coupled with potassium 3.3 mEq/L?',
    aiPromptDose: 'Detail the typical dose adjustment constraints for Metformin HCL in Geriatric patients.',
    aiLoading: 'Analyzing case parameters and medical database indices...',
    aiSynthesis: 'Clinician Consultation Synthesis',
    aiDisclaimer: 'Note: AI assistant output must be vetted by licensed clinical staff prior to treatment modifications.',
    aiPlaceholder: 'Ask AI Assistant about diagnostics, plans...',
    aiOffline: 'Consultation co-pilot is currently offline. Please ensure GEMINI_API_KEY secret is properly configured.'
  },
  zh: {
    patientList: '患者名冊',
    newProfile: '新增病歷',
    anatomyDashboard: '視覺化定位',
    clinicalNotes: '臨床診斷病程',
    labResults: '實驗室檢驗報告',
    treatmentPlan: '治療照護計畫',
    settings: '系統設定管理',
    secureLogout: '安全登出系統',
    stationId: '工作站識別碼：MMS-NODE-PRIME',
    sidebarSlidersTitle: '側邊欄細微調校滑桿',
    sidebarWidthLabel: '側邊寬度調整',
    fontSizeSliderLabel: '全域文字大小縮放',
    layoutModeLabel: '顯示模式',
    layoutCard: '卡片模式',
    layoutList: '清單模式',
    settingsListTitle: '微調與設定設定面板',
    closeBtn: '關閉視窗',

    centralSuite: '中央臨床決策中心',
    contextFocus: '當前聚焦患者',
    vitalLink: '醫療站生命體徵連結',
    vitalSync: '患者體徵遙測已即時同步。',
    healthError: '載入健康紀錄索引時安全通訊協定逾時。請重新整理。',
    notificationTitle: '臨床通知紀錄',
    notificationText: '臨床通知緩衝區運作良好。目前無待處理的關鍵診斷警示佇列。',

    accountManagement: '帳號安全與個人檔案',
    appSettings: '偏好設定與介面管理',
    shareApp: '分享此健康照護系統',
    authorization: '系統授權與合規性宣告',
    qa: '常見問題知識庫',
    descProfile: '更新您的主治醫師/護理人員專業檔案、臨床作業職稱與主登入密碼維護。',
    descPreferences: '調整系統語系、臨床字體大小，以及夜間護眼深色配色模式。',
    descShare: '分發本客端整合連結，支援二維碼與多種醫院常用安全通訊頻道。',
    descLicensing: '查閱國際醫療法規認證（HIPAA、GDPR）與本系統之第三方模組稽核紀錄。',
    descSupport: '檢閱臨床作業現場之快速故障排除、本機快取與資訊部門聯絡資訊。',

    fullNameLabel: '臨床專業醫師姓名',
    emailLabel: '電子郵件信箱',
    roleLabel: '臨床職稱與級別',
    hospitalLabel: '所屬醫療院所主體機構',
    updateProfileBtn: '儲存個人檔案修改',
    profileSuccess: '專業帳號檔案已成功更新與儲存！',
    changePasswordTitle: '更新臨床防護登入密碼',
    oldPasswordLabel: '當前主登入密碼',
    newPasswordLabel: '設定新主登入密碼',
    confirmPasswordLabel: '確認新主密碼設定',
    updatePasswordBtn: '確認更新安全密碼',
    passwordSuccess: '密碼認證碼已成功更新並同步！',
    passwordErrorMismatch: '兩次輸入的新密碼欄位不相符。',
    passwordErrorEmpty: '所有密碼輸入欄位均不可留空或未變更。',

    languageSelectLabel: '系統語系環境設定',
    fontSizeSelectLabel: '臨床顯示字體大小',
    fontSmall: '緊湊小字 (13px)',
    fontMedium: '標準適中 (15px)',
    fontLarge: '清晰大字 (17px)',
    themeSelectLabel: '主視覺配色模式',
    themeLight: '經典明亮白皙模式',
    themeDark: '夜間護眼深色模式',
    settingsSavedNotice: '介面佈局已成功調整並重新配置。',

    shareTitle: '分發臨床協作系統連結',
    shareSubtitle: '安全分發予同院主治或實習醫師對等查閱',
    copyBtn: '複製系統安全分享連結',
    copiedNotice: '分享連結已成功複製至剪貼簿！',
    qrCodeLabel: '同僚專用快速掃描二維條碼',
    socialShareLabel: '外部高安全協作通訊頻道',

    authTitle: '系統軟體授權與醫療隱私規章安全宣告',
    complianceSubtitle: '國際醫療法規認證規範保護',
    complianceInfo: '患者資料處理與儲存流程完全符合高階個人衛生資料保護與隱私標準。',
    licensingTitle: '第三方組件與系統開源套件稽核列表',
    certificationLabel: '已通過法規合規性認證',
    hipaaLabel: '符合 HIPAA 美國醫療保險隱私與資料傳輸法規規範',
    gdprLabel: '符合 GDPR 歐盟通用個人資料加密安全保護條例',
    aesLabel: '已部署 AES-256 位元高級實驗室檢驗數據傳輸加密',

    qaTitle: 'MMS 醫療套件常見問答知識庫',
    qaSub: '臨床現場常見之系統功能、資料同步與作業流程指引',
    q1: '此臨床平台如何保護患者的個人醫療隱私？',
    a1: '所有醫療紀錄、病程報告與病人的病歷號(MRN)均受到嚴格的角色存取控制(RBAC)。傳輸過程使用高階 SSL 安全連結，並經過多重沙盒式演算法安全地對資訊做存取與隔離加密。',
    q2: 'Gemini AI 臨床筆記助手如何輔助主治醫師判斷？',
    a2: 'AI 同步連結患者的臨床表現症狀、生化檢驗異常值，自動對患者在不同科室的切片或照護處方提出回饋，找出潛在的交互作用警示。',
    q3: '如果發生「安全套接字/連線逾時」我該如何處置？',
    a3: '請確認醫療站的對外網卡與無線通訊。本系統支援本機離線快取機制，您可安全地按下強制重新整理以重新喚醒與中央資料庫之體徵資料遙測。',
    q4: '實驗室報告的「趨勢偏離百分比 (Trend)」是如何計算的？',
    a4: '此百分比經由特定基線算規分析，對照該檢驗項目的生理學醫事參考區間。正常值會保持於中部軌道，當數值逼近或超越閥值時，便會往極端方向縮放並亮起警示。',

    // Gemini Assistant Panel
    aiTitle: '臨床 AI 協作諮詢助手',
    aiActive: 'Gemini 3.5 Flash 服務已啟動',
    aiDesc: '您可以向 Gemini 諮詢關於當前住院患者的臨床症狀表現、生化報告異常或潛在可能發生的藥物交互作用。系統已安全的帶入病歷上下文。',
    aiContextFocused: '當前病歷焦點：',
    aiNoContext: '尚未選取特定病歷焦點 — AI 助理正處於一般臨床諮詢模式。',
    aiBtnCarePlan: '制定照護計畫摘要',
    aiBtnLab: '生化實驗數據評估',
    aiBtnDose: '高齡患者用藥劑量限制',
    aiPromptCarePlan: '制定一份針對糖尿病合併視線模糊與疲倦、四肢無力症狀的核心常規照護計畫要點。',
    aiPromptLab: '空腹血糖值 126 mg/dL 合併血鉀 3.3 mEq/L 在臨床生理學上有何關鍵異常意義？',
    aiPromptDose: '詳細列出二甲雙胍（Metformin HCL）在高齡患者中應注意的常見劑量調整與限制。',
    aiLoading: '正在解析個案指標、調閱歷史決策與醫學資料庫...',
    aiSynthesis: '臨床助理醫療決策綜合分析',
    aiDisclaimer: '備註：AI 助理之分析意見僅供學術參考，任何診斷與治療方案修改均須經由執業醫師親自核對判定。',
    aiPlaceholder: '請向臨床 AI 助手提問您的诊断、照護计划...',
    aiOffline: '諮詢助理目前離線。請確認 GEMINI_API_KEY 金鑰安全祕密是否配置正確。'
  },
  ja: {
    patientList: '患者リスト',
    newProfile: '新規カルテ作成',
    anatomyDashboard: 'ビジュアル定位',
    clinicalNotes: '臨床・診断カルテ',
    labResults: '検査・臨床結果',
    treatmentPlan: '治療・薬剤計画',
    settings: 'システム設定',
    secureLogout: '安全なログアウト',
    stationId: '端末識別コード: MMS-NODE-PRIME',
    sidebarSlidersTitle: 'サイドバー調整スライダー',
    sidebarWidthLabel: 'サイドバーの幅調整',
    fontSizeSliderLabel: '表示文字サイズ調整',
    layoutModeLabel: '表示モード',
    layoutCard: 'カード形式',
    layoutList: 'リスト形式',
    settingsListTitle: '微調整と設定パネル',
    closeBtn: '閉じる',

    centralSuite: '中央医療情報システム',
    contextFocus: '選択中の患者',
    vitalLink: 'ナースステーション・バイタル連携',
    vitalSync: 'バイタルリアルタイム動転送同期完了。',
    healthError: '安全通信ポートの応答がタイムアウトしました。再読込してください。',
    notificationTitle: '臨床警告イベント',
    notificationText: '臨床警告バッファ状態は健全です。現在、重要な診断アラート待機列はありません。',

    accountManagement: '医師プロファイルとアカウント設定',
    appSettings: 'アプリ環境設定 & UIカスタマイズ',
    shareApp: 'アプリの共有・連携リンク作成',
    authorization: 'システムライセンス & セキュリティ宣言',
    qa: 'よくある質問 Q&A サポート板',
    descProfile: '医師・医療スタッフの個人プロファイル、担当病棟の役職、およびマスター暗証番号の更新を管理。',
    descPreferences: '画面表示言語、カルテ閲覧用フォントサイズ、および目疲れ軽減ダークモード等の切替。',
    descShare: 'スタッフ専用のアクセス用QRコード取得、認証済みの病院共有チャンネルへの分發。',
    descLicensing: 'HIPAA/GDPRなどの国際医療個人情報監査データおよびサードパーティ搭載技術スタックの検証。',
    descSupport: 'ローカルキャッシュ同期方式、端末タイムアウト処理規準、および緊急ITヘルプライン等一覧。',

    fullNameLabel: '臨床担当医師氏名',
    emailLabel: 'メールアドレス',
    roleLabel: '担当診療科・役職',
    hospitalLabel: '所属インプラント医療機関プラント名',
    updateProfileBtn: 'アカウント設定を更新する',
    profileSuccess: 'アカウント情報が正常に更新および保存されました！',
    changePasswordTitle: 'マスター認証コードの更新',
    oldPasswordLabel: '現在のマスター暗証番号',
    newPasswordLabel: '新しいマスター暗証番号',
    confirmPasswordLabel: '新しいマスター暗証番号(確認)',
    updatePasswordBtn: '資格情報を更新する',
    passwordSuccess: 'パスワード認証キーが正常に更新および同期されました！',
    passwordErrorMismatch: '確認用パスワードと一致しません。',
    passwordErrorEmpty: '必須入力フィールドは空白のままでは更新できません。',

    languageSelectLabel: 'システム利用言語',
    fontSizeSelectLabel: 'カルテ読取フォントサイズ',
    fontSmall: 'コンパクト極小 (13px)',
    fontMedium: '標準バランス (15px)',
    fontLarge: '高視認性拡大文字 (17px)',
    themeSelectLabel: '配色テーマ・輝度モード',
    themeLight: 'クラシックブライトライトモード',
    themeDark: '目疲れ防止ダークモード',
    settingsSavedNotice: '画面レイアウトが更新され、設定が最適化されました。',

    shareTitle: '医療システムリンクの配布',
    shareSubtitle: '同じ病棟の担当医師やサポート研修医への安全なアクセス切替用',
    copyBtn: '共有アドレスをクリップボードにコピー',
    copiedNotice: '共有リンクが正常にクリップボードにコピーされました！',
    qrCodeLabel: '同僚アクセス用のクイック2Dバーコード',
    socialShareLabel: '暗号化通信メッセンジャーチャネル',

    authTitle: 'システムソフトウェア利用許諾 & 個人情報安全指針',
    complianceSubtitle: '国際医療通信の適合規格認証',
    complianceInfo: '本患者カルテの個人および健康情報の取扱いは高度医療データ保護方針に基づいて構築されています。',
    licensingTitle: '監査対象オープンソースモジュール一覧',
    certificationLabel: '規制遵守が証明済み',
    hipaaLabel: 'HIPAA 米国医療個人情報保護法規準に適合',
    gdprLabel: 'GDPR 欧州一般データ保護規則に準拠し、データを高度管理',
    aesLabel: 'AES-256ビット高度ラボラトリー検査データ・SSL暗号化通信完備',

    qaTitle: 'MMS医療支援スイートQ&Aナレッジ',
    qaSub: '臨床現場における接続不良、機能の使い方、計算概念のガイダンス',
    q1: 'このプラットフォームで患者のプライバシーはどのように保護されていますか？',
    a1: '全カルテ、疾患経過記録、患者番号（MRN）は強力なアクセス権（RBAC）により制御されています。暗号化された安全なチャネル（SSL）を通じてのみ通信が仲介されます。',
    q2: 'Gemini AI 臨床ノートアシスタントはどう診断をサポートしますか？',
    a2: 'AIは登録された診断履歴やラボの化学検査値の異常から、別科目の処方薬との相互作用警告や全身異常の可能性を特定・警告します。',
    q3: '「セキュアセッション・タイムアウト」が表示された時は？',
    a3: '病院ワークステーションのネットワーク配線をご確認ください。データはローカルに一次保存されるため、安心して再読込ボタンを押してメインサーバーと再接続を行ってください。',
    q4: '検査項目表の「トレンド偏差（Trend）」の割合の算出基準は？',
    a4: '各計測値は、基準値の分布スケールに基づき計算されます。正常範囲内は中央に、標準偏差値を大きく超え始めるとインジケーターが外側にシフトして点滅します。',

    // Gemini Assistant Panel
    aiTitle: '臨床 AI 協作シミュレータ',
    aiActive: 'Gemini 3.5 Flash 稼働中',
    aiDesc: '入院患者の臨床症状、生科学検査の警告、または処方による薬物相互作用アラートについて、安全に引き継がれたカルテ背景から相談が可能です。',
    aiContextFocused: '患者コンテキスト：',
    aiNoContext: 'アクティブな患者情報が選択されていません。一般相談モードで起動中です。',
    aiBtnCarePlan: '看護ケア要点要約',
    aiBtnLab: '化学検査データ精密評価',
    aiBtnDose: '高齢者薬剤用量制限',
    aiPromptCarePlan: '糖尿病に伴う目のかすみ、疲労症：標準的なケアプラン概要を作成してください。',
    aiPromptLab: '空腹時血糖値 126 mg/dL とカリウム値 3.3 mEq/L の臨床的意義について教えてください。',
    aiPromptDose: '高齢者におけるメトホルミン塩酸塩（Metformin HCL）の代表的な投与量制限について解説してください。',
    aiLoading: '患者パラメータ及び医学データベース・インデックスを詳しく分析中...',
    aiSynthesis: '臨床助手判定の総合相談アウトプット',
    aiDisclaimer: '注：AIによる診断参考情報は、治療等変更前に必ず資格を保有する医師의チェックを受けてください。',
    aiPlaceholder: '診断、プラン、相互作用などについてAIへ質問...',
    aiOffline: '共同パイロット相談システムがオフラインです。GEMINI_API_KEYキー設定を確認してください。'
  }
};
