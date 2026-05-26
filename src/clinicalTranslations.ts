import { LanguageType } from './translations';

export function translateClinical(text: string | null | undefined, language: LanguageType): string {
  if (!text) return '';
  const trimmed = text.trim();

  // If language is English, return original trimmed string
  if (language === 'en') return trimmed;

  // Dictionary Lookup
  const translation = clinicalDictionary[trimmed];
  if (translation) {
    return translation[language] || trimmed;
  }

  // Fallback search inside dictionary keys for sub-portions or lowercase matches
  const foundKey = Object.keys(clinicalDictionary).find(
    (key) => key.toLowerCase() === trimmed.toLowerCase()
  );
  if (foundKey && clinicalDictionary[foundKey]) {
    return clinicalDictionary[foundKey][language] || trimmed;
  }

  // Handle dynamic strings or template phrases by checking partial matching
  for (const key of Object.keys(clinicalDictionary)) {
    if (trimmed.includes(key)) {
      const repl = clinicalDictionary[key][language];
      if (repl) {
        return trimmed.replace(new RegExp(escapeRegExp(key), 'g'), repl);
      }
    }
  }

  return trimmed;
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const clinicalDictionary: Record<string, Record<'zh' | 'ja', string>> = {
  // Genders & Biological Sex
  'Female': {
    zh: '女性',
    ja: '女性'
  },
  'Male': {
    zh: '男性',
    ja: '男性'
  },
  'Biological Sex': {
    zh: '生理性別',
    ja: '生理的性別'
  },

  // Statuses
  'Stable': {
    zh: '穩定',
    ja: '安定'
  },
  'Stable Range': {
    zh: '生理指標穩定',
    ja: 'バイタル安定'
  },
  'Critical': {
    zh: '危急',
    ja: '重篤'
  },
  'Pending': {
    zh: '待處理',
    ja: '保留中'
  },
  'Abnormal': {
    zh: '異常',
    ja: '異常'
  },
  'Normal': {
    zh: '正常',
    ja: '正常'
  },
  'Active': {
    zh: '活躍中',
    ja: '治療中'
  },
  'Managed': {
    zh: '已控制',
    ja: '良好'
  },

  // Current conditions
  'Post-op Recovery': {
    zh: '術後恢復',
    ja: '術後回復'
  },
  'Cardiac Monitoring': {
    zh: '心臟監測中',
    ja: '心動態モニタリング中'
  },
  'Awaiting Labs': {
    zh: '等待實驗室報告',
    ja: '検査結果待ち'
  },
  'Observation': {
    zh: '觀察中',
    ja: '経過観察中'
  },

  // Patients & demographics
  'Hospital Name': {
    zh: '醫院名稱',
    ja: '病院名'
  },
  'Central General Hospital': {
    zh: '中央綜合醫院',
    ja: '中央総合病院'
  },
  'Bed Number': {
    zh: '床位編號',
    ja: '病床番号'
  },

  // Anatomy Tab GUI Texts
  'Anatomy Dashboard (Full Body)': {
    zh: '視覺化定位 (全體)',
    ja: 'ビジュアル定位 (全体)'
  },
  'Click empty space on body to add markers': {
    zh: '點擊部位空白處以新增標記',
    ja: '体の空いている部分をクリックしてマーカーを追加します'
  },
  'Click Body to Add Pin': {
    zh: '點擊人體新增標記',
    ja: '体をクリックしてピンを追加'
  },
  'Click any region to add a custom clinical annotation pinpoint': {
    zh: '點擊任何區域以新增自訂臨床定位標記',
    ja: '任意の領域をクリックしてカスタム臨床アノテーションピンを追加します'
  },
  'Edit Narrative': {
    zh: '編輯病歷描述',
    ja: '記述を編集'
  },
  'History': {
    zh: '歷史紀錄',
    ja: '履歴記録'
  },
  'Add Procedure': {
    zh: '排定新檢查/處置',
    ja: '新規施術を追加'
  },
  'Edit': {
    zh: '編輯',
    ja: '編集'
  },
  'Cardiology Follow-up': {
    zh: '心臟科門診追蹤',
    ja: '循環器科フォローアップ'
  },
  'Organ Diagnostic Overlay Overlay Active': {
    zh: '器官診斷覆蓋圖已啟用',
    ja: '臓器診断オーバーレイ表示中'
  },
  'Organ Diagnostic Overlay': {
    zh: '器官診斷覆蓋圖已啟用',
    ja: '臓器診断オーバーレイ'
  },
  'Male Profile': {
    zh: '男性外觀',
    ja: '男性モデル'
  },
  'Female Profile': {
    zh: '女性外觀',
    ja: '女性モデル'
  },
  'Temporary Case Context': {
    zh: '臨時病歷資料',
    ja: '一時的な患者コンテキスト'
  },
  'Age yrs': {
    zh: '年齡（歲）',
    ja: '年齢（歳）'
  },
  'Weight': {
    zh: '體重',
    ja: '体重'
  },
  'Blood Type': {
    zh: '血型',
    ja: '血液型'
  },
  'O-Positive': {
    zh: 'O型陽性',
    ja: 'O型（Rh+）'
  },
  'Organ Diagnostic Index Summary': {
    zh: '器官診斷指標摘要',
    ja: '器官・臓器診断インデックス要約'
  },
  'Export Report': {
    zh: '匯出診斷報告',
    ja: 'レポート出力'
  },
  'High priority ECG review required': {
    zh: '必須優先進行心電圖檢查',
    ja: '優先心電図レビュー推奨'
  },
  'Central Nervous / Renal Filtration': {
    zh: '中樞神經 / 腎臟過濾',
    ja: '中枢神経系・腎濾過機能'
  },
  'Cardiovascular Priority Warning': {
    zh: '心血管優先警示',
    ja: '循環器警告（優先度高）'
  },
  'Respiratory / Musculoskeletal': {
    zh: '呼吸系統 / 骨骼肌肉',
    ja: '呼吸器系・筋骨格系'
  },

  // Organ Cards List Names & Statuses
  'Brain': {
    zh: '腦部',
    ja: '脳部'
  },
  'Brain Status': {
    zh: '腦部狀態',
    ja: '脳の健康状態'
  },
  'Normal cognitive function. No acute abnormalities or microvascular ischemic changes detected in recent scans.': {
    zh: '認知功能正常。近期掃描未發現急性病變或微血管缺血現象。',
    ja: '認知機能は正常。最近のスキャンで急性の異常や微小血管虚血の変化は検出されていません。'
  },
  'Normal cerebral hemispheres. Ventricles are clear, no intracranial masses.': {
    zh: '腦內外側大腦半球結構對稱無礙。腦室清晰，無顱內異常腫塊。',
    ja: '大脳半球正常。脳室はクリアで、頭蓋内腫瘤は認められません。'
  },

  'Heart': {
    zh: '心臟',
    ja: '心臓'
  },
  'Heart Status': {
    zh: '心臟狀態',
    ja: '心臓の健康状態'
  },
  'Arrhythmia Detected': {
    zh: '偵測到心律不整',
    ja: '不整脈の検出'
  },
  'Mild sinus arrhythmia noted during treadmill stress protocol. Ventricular ejection fraction remains stable at 62%.': {
    zh: '在跑步機壓力檢驗中注意到輕度竇性心律不整。左心室舒張期搏出分數(EF)穩定保持在62%。',
    ja: 'トレッドミル負荷試験中に軽度の洞性不整脈が検出されました。左室駆出率は62%で安定。'
  },
  'Ejection fraction 62%. AV node monitoring recommended.': {
    zh: '心臟舒張驅出率為 62%。建議持續追蹤房室結傳導情況。',
    ja: '左室駆出率62%。AVノードモニタリング推奨。'
  },

  'Lungs': {
    zh: '肺部',
    ja: '肺部'
  },
  'Lungs Status': {
    zh: '肺部狀態',
    ja: '肺の健康状態'
  },
  'Normal Capacity': {
    zh: '肺活量正常',
    ja: '肺活量正常'
  },
  'Spirometry calculations indicate stable lung capacity. FEV1/FVC ratio is within perfect expected standard parameters.': {
    zh: '肺活量測定結果顯示肺活量穩定。一秒率FEV1/FVC比值符合臨床標準指標。',
    ja: '肺機能検査により呼吸肺活量は安定。FEV1/FVC率は完全に正常な期待基準値の範囲内。'
  },
  'Lungs are clear with equal ventilation. No signs of consolidation.': {
    zh: '雙側肺部氣體交換正常、呼吸音清明。無肺部實變跡象。',
    ja: '肺野は明瞭で一相性換気。肺硬化の兆候なし。'
  },

  'Liver': {
    zh: '肝臟',
    ja: '肝臓'
  },
  'Liver Status': {
    zh: '肝臟狀態',
    ja: '肝臓の健康状態'
  },
  'Normal Panel': {
    zh: '肝功能正常',
    ja: '肝機能正常'
  },
  'Hepatic blood panel is entirely clear. ALT, AST levels, and billirubins are stable with no hepatomegaly observed.': {
    zh: '肝臟相關生化檢驗報告完全正常。ALT、AST數值以及膽紅素穩定，且無觀察到肝臟腫大。',
    ja: '肝機能血液パネル項目はすべて陰性。ALT、AST値およびビリルビンは良好。肝腫大は認められません。'
  },
  'Biliary tree clear. Hepatic margins are standard with no signs of fatty infiltration.': {
    zh: '膽管系統通暢。肝葉邊緣正常，未發現脂肪浸潤。',
    ja: '胆道系は異常なし。肝縁は明瞭で、脂肪浸潤は認められません。'
  },

  'Kidneys': {
    zh: '腎臟',
    ja: '腎臓'
  },
  'Kidneys Status': {
    zh: '腎臟狀態',
    ja: '腎臓の健康状態'
  },
  'Normal glomerular filtration rates (eGFR). No nephrolithiasis or abnormal protein retention indices.': {
    zh: '腎小球過濾率(eGFR)處於正常區間。未偵測到腎結石或異常的尿蛋白滯留指標。',
    ja: '糸球体濾過量(eGFR)は正常。腎結石や異常な蛋白蓄積指数は認められません。'
  },
  'Filtration parameters optimal. No evidence of caliceal dilation.': {
    zh: '腎臟過濾參數最優。目前無腎盞擴張徵兆。',
    ja: '濾過性能は適切。腎杯拡張の根拠なし。'
  },

  'Musculoskeletal': {
    zh: '骨骼肌肉',
    ja: '筋骨格系'
  },
  'Musculoskeletal Status': {
    zh: '骨骼肌肉狀態',
    ja: '筋骨格の健康状態'
  },
  'Normal Tone': {
    zh: '肌肉張力正常',
    ja: '筋緊張正常'
  },
  'Intact skeletal structure in bilateral lower extremities. Symmetrical muscle bulk distribution and intact deep tendon reflexes.': {
    zh: '雙側下肢骨骼結構完整。肌肉質量分佈對稱，深層腱反射反射反應正常。',
    ja: '両下肢の骨格構造は完全。対称的な筋肉量分布と腱反射反応に異常なし。'
  },
  'Spinal alignment satisfactory. Tone and motor skeletal power are symmetric 5/5.': {
    zh: '脊椎力學排列正常。肌肉張力與骨骼運動力量均呈對稱之 5/5 狀態。',
    ja: '脊椎アライメントは良好。筋緊張および骨格運動能力は対称的5/5。'
  },

  // DiagnosisTab GUI Texts
  'Diagnosis & History': {
    zh: '臨床診斷與病史',
    ja: '診断と病歴記録'
  },
  'Patient:': {
    zh: '患者：',
    ja: '患者:'
  },
  'Patient': {
    zh: '患者',
    ja: '患者'
  },
  'Age': {
    zh: '年齡',
    ja: '年齢'
  },
  'Age:': {
    zh: '年齡：',
    ja: '年齢:'
  },
  'yrs': {
    zh: '歲',
    ja: '歳'
  },
  'ID:': {
    zh: '病歷號：',
    ja: '病歴ID:'
  },
  'Edit Diagnosis': {
    zh: '編輯臨床診斷',
    ja: '診断を編集'
  },
  'Cancel Edit': {
    zh: '取消修改',
    ja: '編集をキャンセル'
  },
  'Print Note': {
    zh: '列印診斷病程',
    ja: 'カルテを印刷'
  },
  'Loading clinical history indices...': {
    zh: '正在載入臨床病歷索引...',
    ja: 'カルテ病歴を読み込み中...'
  },
  'Modify Patient Initial Diagnostics': {
    zh: '修改患者初始診斷資料',
    ja: '患者の初期診断情報の修正'
  },
  'Primary Diagnosis Title': {
    zh: '主診斷名稱',
    ja: '主診断名'
  },
  'Diagnosis Code (e.g. ICD-10)': {
    zh: '診斷代碼 (例如 ICD-10)',
    ja: '診断コード (ICD-10など)'
  },
  'Cancel': {
    zh: '取消',
    ja: 'キャンセル'
  },
  'Apply Updates': {
    zh: '套用修改結果',
    ja: '変更を保存'
  },
  'Current Diagnosis': {
    zh: '當前臨床診斷',
    ja: '現在の診断結果'
  },
  'Primary Record': {
    zh: '主病歷紀錄',
    ja: '主診断記録'
  },
  'Secondary Record': {
    zh: '次要病歷紀錄',
    ja: '副診断記録'
  },
  'Chief Complaints': {
    zh: '主訴症狀',
    ja: '主訴 (Chief Complaints)'
  },
  'Collapse Details': {
    zh: '摺疊病歷明細',
    ja: '詳細を閉じる'
  },
  'Expand Case': {
    zh: '展開完整病歷',
    ja: 'カルテを展開'
  },
  'Medical History Timeline': {
    zh: '醫療病史時間軸',
    ja: '個人病歴タイムライン'
  },
  'Family History Matrix': {
    zh: '家族病史矩陣',
    ja: '家族歴マトリクス'
  },
  'Generic Profile Workspace': {
    zh: '常規病歷工作區',
    ja: '汎用プロファイルワークスペース'
  },
  'No Patient Selected': {
    zh: '未選擇任何患者',
    ja: '患者が選択されていません'
  },
  'Please select an active patient from the Patient List to inspect their diagnostic details.': {
    zh: '請從患者名冊選擇主治患者，以檢視其詳細臨床診斷。',
    ja: '患者リストから患者を選択して詳細な診断情報を確認してください。'
  },
  'No pre-existing clinical notes exist for': {
    zh: '目前尚未存在任何建立的臨床診斷筆記於：',
    ja: '次の患者に関する既存の臨床経過ノートはありません：'
  },
  'yet. Click': {
    zh: '。您可以點擊',
    ja: '。「'
  },
  'above to enter diagnostic observations.': {
    zh: '以新增並記錄當下的診斷觀察。',
    ja: '」ボタンを押して新規診断所見を入力してください。'
  },

  // LabResultsTab GUI Texts
  'Patients': {
    zh: '患者群',
    ja: '患者医療'
  },
  'Lab Results': {
    zh: '檢驗報告',
    ja: '臨床検査'
  },
  'Laboratory & Exams': {
    zh: '實驗室檢驗報告',
    ja: '検査結果・臨床エグザム'
  },
  'Reviewing clinical metrics for': {
    zh: '正在調閱生理指標數據：',
    ja: '臨床検査データ確認中:'
  },
  'Show All': {
    zh: '顯示全部',
    ja: 'すべて表示'
  },
  'Order New Test': {
    zh: '開立全新檢驗單',
    ja: '新規の検査を注文'
  },
  'Refreshing lab database metrics...': {
    zh: '正在同步並更新檢驗資料...',
    ja: '検査データベースを同期中...'
  },
  'Result Status Tally': {
    zh: '檢驗指標統計',
    ja: '検査ステータス統計'
  },
  'Diagnostic Categories': {
    zh: '檢驗診斷分類',
    ja: '検査カテゴリー'
  },
  'Critical Attention Required': {
    zh: '必須立即處置與照護 (警告)',
    ja: '直ちに対応が必要な異常（警告）'
  },
  'Collected:': {
    zh: '採樣時間：',
    ja: '採取日時:'
  },
  'Comprehensive Metabolic Panel': {
    zh: '綜合生化代謝評估 (CMP)',
    ja: '包含的代謝生化学検査(CMP)'
  },
  'Ordered by Dr. Reed': {
    zh: '開立醫師：Dr. Reed',
    ja: '作成者: Dr. Reed'
  },
  'Quest Diagnostics Station Ref': {
    zh: '實驗室參考代號：',
    ja: '検査参照ID:'
  },
  'Test Name': {
    zh: '項目名稱',
    ja: '項目名'
  },
  'Result': {
    zh: '檢驗結果',
    ja: '検査結果'
  },
  'Ref Range': {
    zh: '正常參考區間',
    ja: '基準値範囲'
  },
  'Status': {
    zh: '狀態',
    ja: '判定'
  },
  'HIGH RISK': {
    zh: '極高風險',
    ja: '高リスク'
  },
  'NORMAL': {
    zh: '正常',
    ja: '正常'
  },
  'LIGHTBOX ZOOM': {
    zh: '放射影像燈箱放大',
    ja: 'ライトボックスズーム'
  },
  'AP / LAT Chest': {
    zh: '胸部正面/側面',
    ja: '胸部 AP/LAT'
  },
  'Imaging (Radiology)': {
    zh: '放射醫學影像',
    ja: '放射線科画像診断'
  },
  'Impression Summary:': {
    zh: '影像科診斷意見：',
    ja: '所見/診断要約:'
  },
  'Radiologist: Dr. R. Chen': {
    zh: '放射分析醫師：Dr. R. Chen',
    ja: '放射線診断医: Dr. R. Chen'
  },
  'Inspect DICOM Frame': {
    zh: '深入分析 DICOM 影像',
    ja: 'DICOM画像を検査する'
  },
  'Chemistry': {
    zh: '生化檢驗',
    ja: '生化学検査'
  },
  'Hematology': {
    zh: '血液檢驗',
    ja: '血液検査'
  },
  'Imaging': {
    zh: '影像醫學',
    ja: '放射線・画像診断'
  },
  'Other': {
    zh: '其他項目',
    ja: 'その他'
  },
  'Lab Performer': {
    zh: '檢驗人員',
    ja: '検査技師'
  },
  'Comments': {
    zh: '備註說明',
    ja: 'コメント'
  },
  'Hematology (Complete Blood Count)': {
    zh: '血液常規檢驗 (CBC)',
    ja: '一般血液検査 (CBC)'
  },
  'Trend Index': {
    zh: '數值趨勢百分比',
    ja: 'トレンドインデックス'
  },
  'View All Historic Parameters': {
    zh: '檢視完整歷史檢驗變化',
    ja: '全履歴データの傾向を表示'
  },
  'Order Diagnostic Procedure': {
    zh: '開立臨床檢驗診斷程序',
    ja: '検査診断オーダー登録'
  },
  'Test / Procedure Name': {
    zh: '檢驗項目 / 程序名稱',
    ja: '検査/施術指示名'
  },
  'Category': {
    zh: '檢驗類別',
    ja: 'カテゴリー'
  },
  'Result Value': {
    zh: '檢驗數值',
    ja: '測定結果値'
  },
  'Units': {
    zh: '單位',
    ja: '単位'
  },
  'Clinical Alert': {
    zh: '臨床危急程度預設定',
    ja: '警告レベル設定'
  },
  'Order Test': {
    zh: '確認開立檢驗',
    ja: 'オーダーを送信'
  },
  'Select an active context patient from Patient List tab to query diagnostics.': {
    zh: '請從患者名冊選擇主治患者，以查詢生化檢驗報告。',
    ja: '診断結果を照会するには、患者リストタブから患者を選択してください。'
  },

  // TreatmentPlan GUI Texts
  'Treatment Plan:': {
    zh: '治療照護計畫：',
    ja: '治療・薬剤計画:'
  },
  'MRN-ID:': {
    zh: '病歷號：',
    ja: '病歴番号:'
  },
  'Bed Allocation:': {
    zh: '配置床位：',
    ja: '病床番号:'
  },
  'Active Care Standard': {
    zh: '常規臨床照護標準',
    ja: '標準治療プロトコル適合'
  },
  'Querying active prescriptions ledger...': {
    zh: '正在查詢有效處方清單與醫療紀錄...',
    ja: '有効処方箋を照会中...'
  },
  'Current Medications': {
    zh: '當前投藥處方',
    ja: '現在の服用薬剤'
  },
  'Prescribe Rx': {
    zh: '開立開藥處方',
    ja: '処方箋を作成'
  },
  'Ongoing': {
    zh: '長期服用',
    ja: '継続中'
  },
  'Days Left': {
    zh: '剩餘天數',
    ja: '残り日数'
  },
  'Intake Frequency': {
    zh: '投藥頻率',
    ja: '服用頻度'
  },
  'Compliance Warnings / Notes': {
    zh: '服藥遵醫囑警告 / 備註',
    ja: '服薬指導・臨床メモ'
  },
  'Scheduled Procedures': {
    zh: '排定之檢查/醫療程序',
    ja: '今後の施術予定'
  },
  'No active medications recorded for': {
    zh: '無任何有效投藥處方紀錄：',
    ja: '次の患者に関する服用中の特定薬剤はありません：'
  },
  'No upcoming clinical procedures mapped.': {
    zh: '未安排任何臨床檢查與程序。',
    ja: '予定されている特定施術はありません'
  },
  'Prescribe Treatment Plan Medicine': {
    zh: '開立照護處方用藥',
    ja: '治療計画に基づき開薬'
  },
  'Medicine Title': {
    zh: '處方藥品名稱',
    ja: '薬品名'
  },
  'Dosage Format': {
    zh: '用量劑量',
    ja: '用法用量'
  },
  'Administration Form': {
    zh: '劑型藥貌',
    ja: '剤形'
  },
  'Is Short Term Cycle?': {
    zh: '是否為短期療程？',
    ja: '短期サイクルですか？'
  },
  'Days Duration Count': {
    zh: '持續投藥天數：',
    ja: '継続日数（カウント）：'
  },
  'Submit Script Rx': {
    zh: '送出開藥處方',
    ja: '処方箋を登録する'
  },
  'Please select a patient from Patient List tab to view treatment timelines.': {
    zh: '請從患者名冊頁籤選取患者，以檢查其處方投藥期程。',
    ja: '治療タイムラインを表示するには、患者リストタブから患者を選択してください。'
  },

  // Patients Custom Database Content (Especially Maria Gonzales)
  'Type 2 Diabetes Mellitus without complications': {
    zh: '二型糖尿病 (未伴隨併發症)',
    ja: '2型糖尿病 (合併症なし)'
  },
  'Essential (primary) hypertension': {
    zh: '原發性高血壓',
    ja: '本態性高血圧'
  },
  '"I\'ve been feeling unusually tired lately and sometimes my vision gets a bit blurry in the evenings."': {
    zh: '"最近我一直覺得異常疲憊，有時候到了傍晚看東西會有點模糊。"',
    ja: '"最近異常な疲れを感じ、夕方になると視界が少しぼやけることがあります。"'
  },
  'Fatigue': {
    zh: '疲勞表現',
    ja: '疲労感'
  },
  'Reported increased lethargy over the past 3 weeks, not relieved by sleep.': {
    zh: '自訴過去3週內倦怠感增加，睡眠無法有效緩解。',
    ja: '過去3週間にわたり倦怠感が増加しており、睡眠をとっても改善しないと報告。'
  },
  'Intermittent Blurred Vision': {
    zh: '間歇性視力模糊',
    ja: '断続的かすみ目'
  },
  'Occurring primarily in low light or after prolonged screen time. Patient denies pain or light flash.': {
    zh: '主要發生在光線不足時或長時間使用螢幕後。患者否認眼睛疼痛或有閃光感。',
    ja: '主に薄暗い場所や長時間のデジタル機器の使用後に発生する。痛みや閃光などの自覚症状は否定。'
  },
  'Increased Thirst (Polydipsia)': {
    zh: '口渴增加 (多渴症)',
    ja: '喉の渇きの増加 (多飲症)'
  },
  'Drinking approximately 3-4 liters of water daily for the past month.': {
    zh: '在過去一個月內，每日飲水量約為3至4公升。',
    ja: '過去1ヶ月間、毎日約3〜4リットルの水を飲んでいる。'
  },
  'Appendectomy': {
    zh: '闌尾切除手術',
    ja: '虫垂切除術'
  },
  'Uncomplicated laparoscopic procedure. Full recovery.': {
    zh: '無任何併發症的腹腔鏡手術。已完全恢復。',
    ja: '合併症のない腹腔鏡手術。完全回復。'
  },
  'Right Radius Fracture': {
    zh: '右手橈骨骨折',
    ja: '右橈骨骨折'
  },
  'Closed reduction and casting. No residual deficits.': {
    zh: '徒手復位與石膏包紮。未遺留任何機能缺損。',
    ja: '非観血的整復術およびギプス固定。後遺症なし。'
  },
  'Asthma (Childhood)': {
    zh: '小兒氣喘病史',
    ja: '喘息 (幼少期)'
  },
  'Resolved by age 14. No current inhaler use.': {
    zh: '大約在14歲前自然緩解。當前不需要吸入劑。',
    ja: '14歳までに治癒。現在、気管支拡張薬の吸入使用はなし。'
  },
  'Mother': {
    zh: '母親',
    ja: '母親'
  },
  'Father': {
    zh: '父親',
    ja: '父親'
  },
  'Maternal Grandfather': {
    zh: '外祖父',
    ja: '母方の祖父'
  },
  'Deceased (72)': {
    zh: '已故 (72歲)',
    ja: '亡（享年72）'
  },
  'Alive (76)': {
    zh: '健在 (76歲)',
    ja: '健在（76歳）'
  },
  'Unknown': {
    zh: '不詳',
    ja: '不明'
  },
  'Breast Cancer, Hypertension': {
    zh: '乳腺癌、高血壓',
    ja: '乳がん、高血圧'
  },
  'Type 2 Diabetes, Coronary Artery Disease': {
    zh: '二型糖尿病、冠狀動脈疾病',
    ja: '2型糖尿病、冠動脈疾患'
  },
  "Alzheimer's Disease": {
    zh: '阿茲海默症',
    ja: 'アルツハイマー病'
  },

  // Labs details for clinical data (Maria & Others)
  'Glucose, Fasting': {
    zh: '空腹血糖',
    ja: '空腹時血糖'
  },
  'Sodium': {
    zh: '血鈉',
    ja: 'ナトリウム'
  },
  'Potassium': {
    zh: '血鉀',
    ja: 'カリウム'
  },
  'Chest X-Ray (PA & LAT)': {
    zh: '胸部正面與側面X光影像 (PA & LAT)',
    ja: '胸部レントゲン（PAおよび外側）'
  },
  'Clear': {
    zh: '清晰無異常',
    ja: '明瞭（異常なし）'
  },
  'No acute cardiopulmonary process. Heart size is normal. Lungs are clear. No pleural effusion or pneumothorax. Osseous structures are intact. Read by Dr. R. Chen': {
    zh: '無急性心肺病理。心臟大小正常。雙肺清晰。無胸膜積液或氣胸。骨骼結構完整。由 Dr. R. Chen 判讀。',
    ja: '急性心肺疾患の兆候なし。心陰影の拡大なし。肺野クリア。胸水や気胸は認められない。骨構造健全。Dr.R. Chenによる読影。'
  },
  'White Blood Cell Count': {
    zh: '白血球計數 (WBC)',
    ja: '白血球数'
  },
  'Red Blood Cell Count': {
    zh: '紅血球計數 (RBC)',
    ja: '赤血球数'
  },
  'Hemoglobin': {
    zh: '血紅蛋白',
    ja: 'ヘモグロビン'
  },
  'Platelet Count': {
    zh: '血小板計數',
    ja: '血小板数'
  },

  // Medications details for Maria & Others
  'Lisinopril': {
    zh: '賴諾普利 (Lisinopril)',
    ja: 'リシノプリル'
  },
  'Metformin HCL': {
    zh: '甲福明二甲雙胍 (Metformin HCL)',
    ja: 'メトホルミン塩酸塩'
  },
  'Amoxicillin': {
    zh: '安莫西林 (Amoxicillin)',
    ja: 'アモキシシリン'
  },
  'Oral Tablet': {
    zh: '口服錠劑',
    ja: '経口錠剤'
  },
  'Capsule': {
    zh: '膠囊劑型',
    ja: 'カプセル'
  },
  '1x Daily (Morning)': {
    zh: '每日一次 (清晨隨服)',
    ja: '1日1回 (朝)'
  },
  '2x Daily (AM/PM)': {
    zh: '每日二次 (早/晚)',
    ja: '1日2回 (朝/夕)'
  },
  '3x Daily': {
    zh: '每日三次',
    ja: '1日3回'
  },
  'With Food': {
    zh: '隨餐服用',
    ja: '食中または食後'
  },
  'After Meals': {
    zh: '飯後服用',
    ja: '食後に服用'
  },
  'Complete full course': {
    zh: '必須遵守常規完成整個抗生素療程',
    ja: '指示された全量を服用しきること'
  },

  // Procedures details for Maria & Others
  'Lab Building C, Room 204. Fasting required for 12 hours prior.': {
    zh: '實驗室大樓 C 棟 204 室。檢驗前必須維持空腹至少 12 小時。',
    ja: 'ラボC棟204室。事前12時間の絶食が必須。'
  },
  'Review of holter monitor results with Dr. Chen.': {
    zh: '與 Dr. Chen 醫師會商動態心電圖錄數結果。',
    ja: 'Dr. Chen によるホルター心電図検査結果の確認。'
  },
  'Annual Physical': {
    zh: '常規年度健康檢查',
    ja: '年次総合健康診断'
  },
  'Standard preventative care checkup.': {
    zh: '常規預防照護門診評析。',
    ja: '一般的な予防医療チェックアップ。'
  }
};
