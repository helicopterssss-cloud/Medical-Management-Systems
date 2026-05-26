import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Microscope, AlertTriangle, ArrowUp, ArrowDown, ZoomIn, ChevronRight, Activity, Plus, Filter, Eye, X, Trash2, Clock, History } from 'lucide-react';
import { Patient, LabResult } from '../types';
import { LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface LabResultsTabProps {
  activePatient: Patient | null;
  language?: LanguageType;
}

export default function LabResultsTab({ activePatient, language = 'en' }: LabResultsTabProps) {
  const [labs, setLabs] = useState<LabResult[]>([]);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'All' | 'Normal' | 'Abnormal' | 'Pending'>('All');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['Hematology', 'Chemistry', 'Imaging', 'Other']);
  const [loading, setLoading] = useState(false);
  
  // Interactive Modal states
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  
  // State for batch ordering multi-items (檢驗項目需要可以一次輸入多項)
  const [batchItems, setBatchItems] = useState<{
    testName: string;
    category: 'Chemistry' | 'Hematology' | 'Imaging' | 'Other';
    resultValue: string;
    units: string;
    refRange: string;
    status: 'Normal' | 'Abnormal' | 'Pending';
    performedBy: string;
    comments: string;
    details: string;
  }[]>([
    {
      testName: '',
      category: 'Chemistry',
      resultValue: '',
      units: '',
      refRange: '',
      status: 'Normal',
      performedBy: '',
      comments: '',
      details: ''
    }
  ]);

  // Clinical history inspect states (歷史檢驗數據)
  const [historyTestName, setHistoryTestName] = useState<string | null>(null);
  const [historyTestCategory, setHistoryTestCategory] = useState<string>('');

  // Edit states
  const [editingLab, setEditingLab] = useState<LabResult | null>(null);
  const [editTestName, setEditTestName] = useState('');
  const [editTestCategory, setEditTestCategory] = useState<'Chemistry' | 'Hematology' | 'Imaging' | 'Other'>('Chemistry');
  const [editTestValue, setEditTestValue] = useState('');
  const [editTestRef, setEditTestRef] = useState('');
  const [editTestUnits, setEditTestUnits] = useState('');
  const [editTestStatus, setEditTestStatus] = useState<'Normal' | 'Abnormal' | 'Pending'>('Normal');
  const [editTestDetails, setEditTestDetails] = useState('');
  const [editTestPerformedBy, setEditTestPerformedBy] = useState('');
  const [editTestComments, setEditTestComments] = useState('');

  // Quick direct inline addition states
  const [activeQuickAddCat, setActiveQuickAddCat] = useState<string | null>(null);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddValue, setQuickAddValue] = useState('');
  const [quickAddUnits, setQuickAddUnits] = useState('');
  const [quickAddRef, setQuickAddRef] = useState('');
  const [quickAddStatus, setQuickAddStatus] = useState<'Normal' | 'Abnormal' | 'Pending'>('Normal');
  const [quickAddComments, setQuickAddComments] = useState('');

  const handleQuickAddSubmit = async (cat: string) => {
    if (!activePatient) return;
    if (!quickAddName.trim() || !quickAddValue.trim()) {
      alert(language === 'zh' ? '請填寫項目名稱與檢驗結果數值！' : 'Please provide item name and result value.');
      return;
    }

    try {
      const payload = [{
        patientId: activePatient.id,
        testName: quickAddName,
        resultValue: quickAddValue,
        units: quickAddUnits || 'N/A',
        refRange: quickAddRef || 'Normal',
        status: quickAddStatus,
        category: cat,
        collectedAt: 'Today',
        performedBy: 'Point-of-Care Inline Addition',
        comments: quickAddComments,
        details: cat === 'Imaging' ? quickAddComments : ''
      }];

      await axios.post('/api/labs', payload);

      // Reset states
      setQuickAddName('');
      setQuickAddValue('');
      setQuickAddUnits('');
      setQuickAddRef('');
      setQuickAddStatus('Normal');
      setQuickAddComments('');
      setActiveQuickAddCat(null);

      // Reload
      loadLabs();
      alert(language === 'zh' ? '已成功快速新增檢驗項目！' : 'Quick lab parameter registered successfully.');
    } catch (err) {
      console.error('Error adding quick lab record:', err);
      alert(language === 'zh' ? '快速新增失敗，請重試。' : 'Failed to add quick lab parameter.');
    }
  };

  // Load labs array via Axios
  const loadLabs = () => {
    if (!activePatient) return;
    setLoading(true);
    axios.get(`/api/labs/${activePatient.id}`)
      .then((res) => {
        setLabs(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error('Error loading labs:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadLabs();
  }, [activePatient]);

  const handleToggleCategory = (category: string) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  // Add and remove items from the batch order form (一次輸入多項)
  const handleAddBatchRow = () => {
    setBatchItems([
      ...batchItems,
      {
        testName: '',
        category: 'Chemistry',
        resultValue: '',
        units: '',
        refRange: '',
        status: 'Normal',
        performedBy: '',
        comments: '',
        details: ''
      }
    ]);
  };

  const handleUpdateBatchRow = (index: number, field: string, value: any) => {
    const updated = [...batchItems];
    updated[index] = {
      ...updated[index],
      [field]: value
    };
    setBatchItems(updated);
  };

  const handleRemoveBatchRow = (index: number) => {
    if (batchItems.length <= 1) {
      alert(language === 'zh' ? '至少需要一項檢驗項目' : 'At least one lab parameter row is required in the batch list.');
      return;
    }
    setBatchItems(batchItems.filter((_, i) => i !== index));
  };

  // Submit multiple laboratory test orders via Axios (批次多項輸入)
  const handleOrderTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient) return;

    // Validate that all batch items have testName and resultValue
    const invalidItem = batchItems.find(item => !item.testName.trim() || !item.resultValue.trim());
    if (invalidItem) {
      alert(language === 'zh' ? '請填寫所有項目的名稱與結果數值' : 'Please fill in both name and result value for all custom items.');
      return;
    }

    try {
      const payload = batchItems.map(item => ({
        patientId: activePatient.id,
        testName: item.testName,
        resultValue: item.resultValue,
        units: item.units || 'N/A',
        refRange: item.refRange || 'Normal',
        status: item.status,
        category: item.category,
        collectedAt: 'Today',
        performedBy: item.performedBy,
        comments: item.comments,
        details: item.category === 'Imaging' ? item.details || item.comments : ''
      }));

      await axios.post('/api/labs', payload);

      // Clear batch form & refresh
      setBatchItems([{
        testName: '',
        category: 'Chemistry',
        resultValue: '',
        units: '',
        refRange: '',
        status: 'Normal',
        performedBy: '',
        comments: '',
        details: ''
      }]);
      setShowOrderModal(false);
      loadLabs();
      alert(language === 'zh' ? '批次醫學檢驗程序已成功開立！' : 'Laboratory batch orders added to clinical records successfully.');
    } catch (err) {
      console.error('Error submitting multi-lab batch:', err);
      alert(language === 'zh' ? '開立批次檢驗醫囑失敗，請重試。' : 'Failed to register batch lab orders. Please try again.');
    }
  };

  // Trigger Edit Form
  const handleStartEdit = (lab: LabResult) => {
    setEditingLab(lab);
    setEditTestName(lab.testName || '');
    setEditTestCategory((lab.category as any) || 'Chemistry');
    setEditTestValue(lab.resultValue || '');
    setEditTestUnits(lab.units || '');
    setEditTestRef(lab.refRange || '');
    setEditTestStatus((lab.status as any) || 'Normal');
    setEditTestDetails(lab.details || '');
    setEditTestPerformedBy(lab.performedBy || '');
    setEditTestComments(lab.comments || '');
  };

  // Save Edit via Axios PUT
  const handleSaveEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLab) return;

    try {
      await axios.put(`/api/labs/${editingLab.id}`, {
        testName: editTestName,
        category: editTestCategory,
        resultValue: editTestValue,
        units: editTestUnits,
        refRange: editTestRef,
        status: editTestStatus,
        details: editTestDetails,
        performedBy: editTestPerformedBy,
        comments: editTestComments
      });

      setEditingLab(null);
      loadLabs();
      alert(language === 'zh' ? '檢驗報告更新成功！' : 'Laboratory parameters updated successfully.');
    } catch (err) {
      console.error('Error updating lab parameters:', err);
      alert(language === 'zh' ? '儲存檢驗更新失敗。' : 'Failed to save laboratory updates.');
    }
  };

  // Delete via Axios DELETE
  const handleDeleteLab = async () => {
    if (!editingLab) return;
    if (!window.confirm(language === 'zh' ? '確認刪除此項檢驗結果？' : 'Are you sure you want to delete this laboratory record?')) return;

    try {
      await axios.delete(`/api/labs/${editingLab.id}`);
      setEditingLab(null);
      loadLabs();
      alert(language === 'zh' ? '檢驗報告刪除成功！' : 'Laboratory record removed successfully.');
    } catch (err) {
      console.error('Error deleting lab parameters:', err);
      alert(language === 'zh' ? '刪除檢驗資料失敗。' : 'Failed to delete laboratory index.');
    }
  };

  if (!activePatient) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
        <Microscope className="w-12 h-12 mx-auto text-gray-300 mb-2 font-mono" />
        <h3 className="text-sm font-semibold text-gray-700">{translateClinical("No Patient Selected", language)}</h3>
        <p className="text-xs text-gray-400 mt-1">{translateClinical("Select an active context patient from Patient List tab to query diagnostics.", language)}</p>
      </div>
    );
  }

  // Filter laboratories relative to the selected patient context
  const activeLabs = labs.filter((l) => l.patientId === activePatient.id);

  // Group by category and testName (case-insensitive trim) to select the LATEST data row for display
  // "顯示時皆顯示最新檢驗數據，然後旁邊可以點歷史檢驗數據"
  const latestLabsMap: Record<string, LabResult> = {};
  activeLabs.forEach((l) => {
    const key = `${l.category.toLowerCase()}##${l.testName.trim().toLowerCase()}`;
    if (!latestLabsMap[key] || l.id.localeCompare(latestLabsMap[key].id) > 0) {
      latestLabsMap[key] = l;
    }
  });
  const latestLabsList = Object.values(latestLabsMap);

  // Dynamic filter lists based on categorization checkboxes & status selections
  const filteredLatestLabs = latestLabsList.filter((l) => {
    const matchesCategory = selectedCategories.includes(l.category);
    const matchesStatus = selectedStatusFilter === 'All' || l.status === selectedStatusFilter;
    return matchesCategory && matchesStatus;
  });

  // Calculate dynamic tallies from the active patient's current records
  const abnormalTally = activeLabs.filter((l) => l.status === 'Abnormal').length;
  const normalTally = activeLabs.filter((l) => l.status === 'Normal').length;
  const pendingTally = activeLabs.filter((l) => l.status === 'Pending').length;

  return (
    <div className="space-y-6 font-sans">
      
      {/* Header with diagnostic information */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end pb-5 border-b border-gray-200 gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5">
            <span>{translateClinical("Patients", language)}</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-mono">{activePatient.mrn}</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-clinical-blue font-bold">{translateClinical("Lab Results", language)}</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{translateClinical("Laboratory & Exams", language)}</h2>
          <p className="text-sm text-gray-500 mt-1">
            {translateClinical("Reviewing clinical metrics for", language)} <span className="font-bold text-gray-800">{activePatient.fullName}</span> (DOB: 12/04/1982)
          </p>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setSelectedCategories(['Hematology', 'Chemistry', 'Imaging', 'Other'])}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 border border-gray-200 hover:bg-gray-50 text-xs font-bold rounded-lg bg-white h-9 cursor-pointer font-sans"
          >
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            {translateClinical("Show All", language)}
          </button>
          <button
            onClick={() => setShowOrderModal(true)}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-md transition-all h-9 cursor-pointer font-sans"
          >
            <Plus className="w-4 h-4" />
            {translateClinical("Order New Test", language)}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm font-semibold text-gray-500 bg-white rounded-2xl border border-gray-100 shadow-sm animate-pulse">
          {translateClinical("Refreshing lab database metrics...", language)}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
          
          {/* Left Column filter panels - Span 3 */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Counts Tallies Card */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">{translateClinical("Result Status Tally", language)}</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Abnormal' ? 'All' : 'Abnormal')}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    selectedStatusFilter === 'Abnormal'
                      ? 'bg-pink-100 border-pink-300 text-pink-900 shadow-sm font-bold'
                      : 'bg-gray-50 border-transparent text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-clinical-red" />
                    <span>{translateClinical("Abnormal", language)}</span>
                  </div>
                  <span className="bg-clinical-red/10 text-clinical-red px-2 py-0.5 rounded-full text-[10px] font-extrabold">{abnormalTally}</span>
                </button>

                <button
                  onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Normal' ? 'All' : 'Normal')}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    selectedStatusFilter === 'Normal'
                      ? 'bg-green-100 border-green-300 text-green-900 shadow-sm font-bold'
                      : 'bg-gray-50 border-transparent text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-clinical-green" />
                    <span>{translateClinical("Normal", language)}</span>
                  </div>
                  <span className="bg-clinical-green/10 text-clinical-green px-2 py-0.5 rounded-full text-[10px] font-extrabold">{normalTally}</span>
                </button>

                <button
                  onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Pending' ? 'All' : 'Pending')}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    selectedStatusFilter === 'Pending'
                      ? 'bg-blue-100 border-blue-300 text-blue-900 shadow-sm font-bold'
                      : 'bg-gray-50 border-transparent text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <span>{translateClinical("Pending", language)}</span>
                  </div>
                  <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-extrabold">{pendingTally}</span>
                </button>
              </div>
            </div>

            {/* Category selection */}
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">{translateClinical("Diagnostic Categories", language)}</h3>
              <div className="space-y-3 font-sans">
                {['Hematology', 'Chemistry', 'Imaging', 'Other'].map((cat) => (
                  <label key={cat} className="flex items-center gap-3 p-1 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-clinical-blue focus:ring-clinical-blue w-4 h-4 cursor-pointer"
                      checked={selectedCategories.includes(cat)}
                      onChange={() => handleToggleCategory(cat)}
                    />
                    <span className="text-xs font-semibold text-gray-700">{translateClinical(cat, language)}</span>
                  </label>
                ))}
              </div>
            </div>

          </div>

          {/* Right Main Data Column - Span 9 */}
          {/* 檢檢診斷分類皆可連動，自動根據選擇的 checkbox 顯示對應板塊，解決原本只有 hematologist 連動篩選之錯誤 */}
          <div className="lg:col-span-9 space-y-6">

            {selectedCategories.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm">
                <Filter className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-400 font-bold">
                  {language === 'zh' ? '請由左側勾選檢驗分類以載入對應數據' : 'Please check one or more diagnostic categories to query statistics.'}
                </p>
              </div>
            ) : (
              selectedCategories.map((cat) => {
                const catLabs = filteredLatestLabs.filter((l) => l.category === cat);

                // SPECIAL HIGH-FIDELITY LAYOUT FOR RADIOLOGY IMAGING RESULTS
                if (cat === 'Imaging') {
                  return (
                    <div key={cat} className="space-y-3 font-sans">
                      <h3 className="text-xs font-extrabold uppercase text-clinical-blue tracking-wider flex items-center gap-1.5 border-b border-gray-100 pb-2">
                        <Activity className="w-4 h-4 text-clinical-blue animate-pulse" />
                        {translateClinical("Imaging (Radiology)", language)} (Imaging)
                      </h3>
                      
                      {catLabs.length === 0 ? (
                        <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center text-xs text-gray-400 font-semibold shadow-sm">
                          {language === 'zh' ? '目前尚無影像醫學診斷報告項目，您可以使用下方按鈕快速新增！' : 'No radiology imaging parameters found under this category. You can add one below!'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {catLabs.map((lab) => {
                            const historyRecords = activeLabs.filter(
                              (allL) => allL.testName.trim().toLowerCase() === lab.testName.trim().toLowerCase()
                            );
                            return (
                              <div 
                                key={lab.id}
                                className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:border-clinical-blue transition-all relative flex flex-col justify-between"
                              >
                                <div>
                                  <div className="flex justify-between items-start text-[10px] text-gray-400 mb-2">
                                    <span className={`font-bold px-2 py-0.5 rounded uppercase ${
                                      lab.status === 'Abnormal' ? 'bg-pink-150 text-clinical-red' : 'bg-green-100 text-clinical-green'
                                    }`}>
                                      {translateClinical(lab.status, language)}
                                    </span>
                                    <span className="font-mono">{lab.collectedAt || 'Today'}</span>
                                  </div>

                                  <h4 className="text-sm font-bold text-gray-900 group-hover:text-clinical-blue transition-colors flex justify-between items-center">
                                    <span>{translateClinical(lab.testName, language)}</span>
                                    <span className="text-xs font-bold text-gray-950 font-mono">{translateClinical(lab.resultValue, language)}</span>
                                  </h4>

                                  <div className="mt-3 bg-gray-50 border-l-2 border-clinical-blue p-3 rounded-r-lg space-y-1.5">
                                    <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                                      <strong className="text-gray-900 block font-bold">{translateClinical("Impression Summary:", language)}</strong>
                                      {lab.details ? translateClinical(lab.details, language) : translateClinical("No critical narrative registered.", language)}
                                    </p>
                                    {lab.performedBy && (
                                      <p className="text-[10px] text-gray-400 font-medium">
                                        <strong>{translateClinical("Lab Performer", language)}:</strong> {lab.performedBy}
                                      </p>
                                    )}
                                    {lab.comments && (
                                      <p className="text-[10px] text-gray-400 font-medium">
                                        <strong>{translateClinical("Comments", language)}:</strong> {lab.comments}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                                  <button
                                    onClick={() => handleStartEdit(lab)}
                                    className="text-[10px] bg-gray-50 border border-gray-200 text-gray-700 font-bold px-2.5 py-1 rounded transition-all cursor-pointer hover:bg-gray-100"
                                  >
                                    {translateClinical("Edit Narrative", language)}
                                  </button>
                                  <button
                                    onClick={() => {
                                      setHistoryTestName(lab.testName);
                                      setHistoryTestCategory(lab.category);
                                    }}
                                    className="text-[10px] bg-indigo-50 text-indigo-600 hover:bg-clinical-blue hover:text-white font-semibold px-2.5 py-1 rounded transition-all flex items-center gap-1 cursor-pointer"
                                    title="Clicks to view all historical image diagnoses for this patient"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    {translateClinical("History", language)} ({historyRecords.length})
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Imaging Quick Add Container */}
                      <div className="p-4 bg-gray-50/50 border border-gray-100 rounded-2xl font-sans">
                        {activeQuickAddCat === cat ? (
                          <div className="space-y-3 bg-white border border-gray-200 rounded-xl p-3.5 shadow-sm animate-scaleUp">
                            <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1 pb-1 border-b border-gray-50">
                              <Plus className="w-3.5 h-3.5 text-clinical-blue" />
                              {language === 'zh' ? `快速建立新檢驗項目 (分類: ${translateClinical(cat, language)})` : `Quick Add to ${cat}`}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                              <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '項目名稱' : 'Test Name'}</label>
                                <input
                                  type="text"
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900 font-semibold"
                                  placeholder="e.g. Chest X-Ray"
                                  value={quickAddName}
                                  onChange={(e) => setQuickAddName(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '檢驗結果/診斷' : 'Result Value'}</label>
                                <input
                                  type="text"
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900 font-bold"
                                  placeholder="e.g. Cardiomegaly / Clear"
                                  value={quickAddValue}
                                  onChange={(e) => setQuickAddValue(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '單位' : 'Units'}</label>
                                <input
                                  type="text"
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                  placeholder="N/A"
                                  value={quickAddUnits}
                                  onChange={(e) => setQuickAddUnits(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '參考區間' : 'Ref Range'}</label>
                                <input
                                  type="text"
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                  placeholder="Normal"
                                  value={quickAddRef}
                                  onChange={(e) => setQuickAddRef(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '臨床狀態' : 'Status'}</label>
                                <select
                                  className="w-full px-1 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-950 font-bold"
                                  value={quickAddStatus}
                                  onChange={(e) => setQuickAddStatus(e.target.value as any)}
                                >
                                  <option value="Normal">{language === 'zh' ? '正常 / Normal' : 'Normal'}</option>
                                  <option value="Abnormal">{language === 'zh' ? '異常 / Abnormal' : 'Abnormal'}</option>
                                  <option value="Pending">{language === 'zh' ? '待處理 / Pending' : 'Pending'}</option>
                                </select>
                              </div>
                            </div>
                            <div className="flex gap-2.5 items-center">
                              <div className="flex-1">
                                <input
                                  type="text"
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                  placeholder={language === 'zh' ? '影像臨床診斷摘要 (選填)...' : 'Imaging impression summary (optional)...'}
                                  value={quickAddComments}
                                  onChange={(e) => setQuickAddComments(e.target.value)}
                                />
                              </div>
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveQuickAddCat(null);
                                    setQuickAddName('');
                                    setQuickAddValue('');
                                  }}
                                  className="px-3 py-1.5 rounded bg-white text-gray-500 hover:bg-gray-100 border border-gray-200 text-xs font-semibold cursor-pointer font-sans"
                                >
                                  {language === 'zh' ? '取消' : 'Cancel'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAddSubmit(cat)}
                                  className="px-3.5 py-1.5 rounded bg-clinical-blue text-white hover:bg-clinical-blue-container text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer font-sans"
                                >
                                  {language === 'zh' ? '確認新增' : 'Save'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveQuickAddCat(cat);
                              setQuickAddName('');
                              setQuickAddValue('');
                              setQuickAddUnits('');
                              setQuickAddRef('');
                              setQuickAddStatus('Normal');
                              setQuickAddComments('');
                            }}
                            className="w-full py-2 border border-dashed border-gray-200 hover:border-clinical-blue hover:text-clinical-blue hover:bg-blue-50/20 text-gray-500 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer font-sans shadow-sm hover:shadow"
                          >
                            <Plus className="w-4 h-4 text-clinical-blue" />
                            <span>{language === 'zh' ? `快速點選新增影像報告指標 / Add Imaging Parameter Row` : `Add Imaging Parameter Row`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // HIGH-DENSITY HIGH-QUALITY STRUCTURED CLINICAL MATRIX FOR OTHER CATEGORIES (Chemistry, Hematology, Other)
                return (
                  <div key={cat} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm space-y-1">
                    <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                      <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                        <Microscope className="w-4.5 h-4.5 text-clinical-blue" />
                        {translateClinical(cat, language)} (Category: {cat})
                      </h3>
                      <span className="text-xs bg-gray-150 text-gray-600 px-2.5 py-0.5 rounded font-mono font-bold">
                        {catLabs.length} {language === 'zh' ? '項最新指標數據' : 'Latest Parameters'}
                      </span>
                    </div>

                    {catLabs.length === 0 ? (
                      <div className="p-8 text-center text-xs text-gray-400 font-semibold bg-white">
                        {language === 'zh' ? '尚未登錄此分類之醫學檢驗指標數據，您可以使用下方按鈕自訂新增！' : 'No clinical parameters registered under this category yet.'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left whitespace-nowrap">
                          <thead className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
                            <tr>
                              <th className="py-2.5 px-4">{translateClinical("Test Name", language)}</th>
                              <th className="py-2.5 px-4">{translateClinical("Result", language)}</th>
                              <th className="py-2.5 px-4 hidden sm:table-cell">{translateClinical("Ref Range", language)}</th>
                              <th className="py-2.5 px-4 hidden md:table-cell">{translateClinical("Lab Performer", language)}</th>
                              <th className="py-2.5 px-4 hidden lg:table-cell">{translateClinical("Comments", language)}</th>
                              <th className="py-2.5 px-4 text-center">{translateClinical("Action", language)}</th>
                            </tr>
                          </thead>
                          <tbody className="text-xs divide-y divide-gray-50 font-semibold font-mono">
                            {catLabs.map((lab) => {
                              const historyRecords = activeLabs.filter(
                                (allL) => allL.testName.trim().toLowerCase() === lab.testName.trim().toLowerCase()
                              );
                              return (
                                <tr 
                                  key={lab.id} 
                                  className="hover:bg-gray-50/70 transition-colors animate-fadeIn"
                                >
                                {/* Edit on click */}
                                <td 
                                  onClick={() => handleStartEdit(lab)}
                                  className="py-3 px-4 text-gray-800 font-sans font-semibold hover:text-clinical-blue cursor-pointer"
                                >
                                  {translateClinical(lab.testName, language)}
                                </td>

                                <td 
                                  onClick={() => handleStartEdit(lab)}
                                  className="py-3 px-4 text-gray-900 font-bold cursor-pointer"
                                >
                                  <span className={`px-2 py-0.5 rounded ${
                                    lab.status === 'Abnormal' 
                                      ? 'bg-pink-100 text-clinical-red font-bold animate-pulse'
                                      : lab.status === 'Pending'
                                      ? 'bg-blue-50 text-blue-600'
                                      : 'text-gray-950 bg-gray-50'
                                  }`}>
                                    {lab.resultValue} <span className="text-[10px] text-gray-400 font-medium font-sans">{lab.units !== 'N/A' ? lab.units : ''}</span>
                                  </span>
                                </td>

                                <td className="py-3 px-4 text-gray-400 hidden sm:table-cell font-medium">{lab.refRange}</td>
                                
                                <td className="py-3 px-4 text-gray-600 hidden md:table-cell font-sans font-medium text-[11px] truncate max-w-[140px]" title={lab.performedBy || '—'}>
                                  {lab.performedBy || '—'}
                                </td>

                                <td className="py-3 px-4 text-gray-500 hidden lg:table-cell font-sans font-medium text-[11px] max-w-xs truncate" title={lab.comments || '—'}>
                                  {lab.comments || '—'}
                                </td>

                                {/* Action buttons: click History to inspect timeline / click Edit to modify latest */}
                                <td className="py-2 px-4 text-center">
                                  <div className="flex justify-center gap-1.5">
                                    <button
                                      onClick={() => {
                                        setHistoryTestName(lab.testName);
                                        setHistoryTestCategory(lab.category);
                                      }}
                                      className="px-2.5 py-1 text-[10px] font-bold bg-indigo-50 text-indigo-600 hover:bg-clinical-blue hover:text-white border border-indigo-100 rounded flex items-center gap-1 shadow-sm hover:shadow transition-all cursor-pointer font-sans"
                                      title={language === 'zh' ? '點擊檢視完整歷史趨勢數據' : 'View full historical diagnostic curves'}
                                    >
                                      <Clock className="w-3.5 h-3.5 text-indigo-500" />
                                      <span>{language === 'zh' ? '歷史' : 'History'}</span>
                                      {historyRecords.length > 1 && (
                                        <span className="bg-indigo-600 text-white px-1 rounded-full text-[8.5px] font-extrabold leading-none">
                                          {historyRecords.length}
                                        </span>
                                      )}
                                    </button>
                                    <button
                                      onClick={() => handleStartEdit(lab)}
                                      className="px-2 py-1 text-[10px] font-bold bg-gray-50 border border-gray-200 hover:bg-gray-100 rounded cursor-pointer font-sans"
                                    >
                                      {language === 'zh' ? '編輯' : 'Edit'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    )}
                    
                    {/* Category Fast Point-of-Care Inline Addition Form */}
                    <div className="p-4 bg-gray-50/50 border-t border-gray-100 font-sans">
                      {activeQuickAddCat === cat ? (
                        <div className="space-y-3 bg-white border border-gray-200 rounded-xl p-3.5 shadow-sm animate-scaleUp">
                          <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1 pb-1 border-b border-gray-50">
                            <Plus className="w-3.5 h-3.5 text-clinical-blue" />
                            {language === 'zh' ? `快速建立新檢驗項目 (分類: ${translateClinical(cat, language)})` : `Quick Add to ${cat}`}
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '項目名稱' : 'Test Name'}</label>
                              <input
                                type="text"
                                className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900 font-semibold"
                                placeholder="e.g. LDL-C / RBC"
                                value={quickAddName}
                                onChange={(e) => setQuickAddName(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '檢驗結果數值' : 'Result Value'}</label>
                              <input
                                type="text"
                                className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900 font-bold"
                                placeholder="e.g. 130 / 4.8"
                                value={quickAddValue}
                                onChange={(e) => setQuickAddValue(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '單位' : 'Units'}</label>
                              <input
                                type="text"
                                className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                placeholder="mg/dL, g/dL"
                                value={quickAddUnits}
                                onChange={(e) => setQuickAddUnits(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '參考區間' : 'Ref Range'}</label>
                              <input
                                type="text"
                                className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                placeholder="< 100"
                                value={quickAddRef}
                                onChange={(e) => setQuickAddRef(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-0.5">{language === 'zh' ? '臨床狀態' : 'Status'}</label>
                              <select
                                className="w-full px-1 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-950 font-bold"
                                value={quickAddStatus}
                                onChange={(e) => setQuickAddStatus(e.target.value as any)}
                              >
                                <option value="Normal">{language === 'zh' ? '正常 / Normal' : 'Normal'}</option>
                                <option value="Abnormal">{language === 'zh' ? '異常 / Abnormal' : 'Abnormal'}</option>
                                <option value="Pending">{language === 'zh' ? '待處理 / Pending' : 'Pending'}</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex gap-2.5 items-center">
                            <div className="flex-1">
                              <input
                                type="text"
                                className="w-full px-2.5 py-1.5 border border-gray-200 rounded text-xs bg-white text-gray-900"
                                placeholder={language === 'zh' ? '備註說明或儀器代碼 (選填)...' : 'Comments / Description (optional)...'}
                                value={quickAddComments}
                                onChange={(e) => setQuickAddComments(e.target.value)}
                              />
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveQuickAddCat(null);
                                  setQuickAddName('');
                                  setQuickAddValue('');
                                }}
                                className="px-3 py-1.5 rounded bg-white text-gray-500 hover:bg-gray-100 border border-gray-200 text-xs font-semibold cursor-pointer font-sans"
                              >
                                {language === 'zh' ? '取消' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickAddSubmit(cat)}
                                className="px-3.5 py-1.5 rounded bg-clinical-blue text-white hover:bg-clinical-blue-container text-xs font-bold shadow hover:shadow-md transition-all cursor-pointer font-sans"
                              >
                                {language === 'zh' ? '確認新增' : 'Save'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveQuickAddCat(cat);
                            setQuickAddName('');
                            setQuickAddValue('');
                            setQuickAddUnits('');
                            setQuickAddRef('');
                            setQuickAddStatus('Normal');
                            setQuickAddComments('');
                          }}
                          className="w-full py-2 border border-dashed border-gray-200 hover:border-clinical-blue hover:text-clinical-blue hover:bg-blue-50/20 text-gray-500 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer font-sans shadow-sm hover:shadow"
                        >
                          <Plus className="w-4 h-4 text-clinical-blue" />
                          <span>{language === 'zh' ? `快速點選新增此分類檢驗指標 / Add ${translateClinical(cat, language)} Indicator Row` : `Add ${translateClinical(cat, language)} Indicator Row`}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}

          </div>

        </div>
      )}

      {/* Historical Laboratory Records Popover Modal */}
      {historyTestName && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-3xl w-full p-6 shadow-xl relative animate-scaleUp max-h-[85vh] flex flex-col">
            <button
              onClick={() => {
                setHistoryTestName(null);
                setHistoryTestCategory('');
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 pb-2 border-b border-gray-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-clinical-blue bg-blue-50 px-2 py-0.5 rounded">
                {translateClinical(historyTestCategory, language)}
              </span>
              <h3 className="text-base font-bold text-gray-950 mt-1 flex items-center gap-1.5">
                <History className="w-5 h-5 text-indigo-500 animate-spin-slow" /> 
                {translateClinical("Clinical History Trends:", language)} <span className="text-clinical-blue font-extrabold">{translateClinical(historyTestName, language)}</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {language === 'zh' ? '病程變化歷史數據追蹤：' : 'Viewing historical diagnostic trends for'} <span className="font-bold text-gray-800">{activePatient.fullName}</span> (MRN: {activePatient.mrn})
              </p>
            </div>

            <div className="overflow-y-auto custom-scrollbar flex-1 pr-1">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wider sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3">{translateClinical("Collected Date", language)}</th>
                    <th className="py-2.5 px-3">{translateClinical("Result Value", language)}</th>
                    <th className="py-2.5 px-3">{translateClinical("Reference Range", language)}</th>
                    <th className="py-2.5 px-3">{translateClinical("Lab Performer", language)}</th>
                    <th className="py-2.5 px-3">{translateClinical("Comments", language)}</th>
                    <th className="py-2.5 px-3 text-right">{translateClinical("Status", language)}</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-gray-100 font-mono font-semibold">
                  {activeLabs
                    .filter((l) => l.testName?.trim().toLowerCase() === historyTestName?.trim().toLowerCase())
                    .sort((a, b) => b.id.localeCompare(a.id)) // sort newest first
                    .map((hLab) => (
                      <tr key={hLab.id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="py-3 px-3 font-sans text-gray-500 font-medium">
                          {hLab.collectedAt || 'Today'}
                        </td>
                        <td className="py-3 px-3 text-gray-900 font-bold text-sm">
                          {hLab.resultValue} <span className="text-xs text-gray-400 font-normal font-sans">{hLab.units !== 'N/A' ? hLab.units : ''}</span>
                        </td>
                        <td className="py-3 px-3 text-gray-400 font-medium">
                          {hLab.refRange}
                        </td>
                        <td className="py-3 px-3 text-gray-600 font-sans font-medium text-[11px] truncate max-w-[130px]" title={hLab.performedBy || '—'}>
                          {hLab.performedBy || '—'}
                        </td>
                        <td className="py-3 px-3 text-gray-500 font-sans font-medium text-[11px] whitespace-normal break-words max-w-[200px]" title={hLab.comments || hLab.details}>
                          {hLab.comments || hLab.details || '—'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            hLab.status === 'Abnormal'
                              ? 'bg-pink-100 text-clinical-red animate-pulse'
                              : hLab.status === 'Pending'
                              ? 'bg-blue-150 text-blue-700'
                              : 'bg-green-100 text-clinical-green'
                          }`}>
                            {translateClinical(hLab.status, language)}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="pt-4 mt-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => {
                  setHistoryTestName(null);
                  setHistoryTestCategory('');
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-lg cursor-pointer font-sans"
              >
                {translateClinical("Close Window", language)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order New Test Dialog/Modal (一次可以輸入多個檢驗項目) */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-4xl w-full p-6 shadow-xl relative animate-scaleUp max-h-[85vh] flex flex-col">
            <button
              onClick={() => {
                setBatchItems([{
                  testName: '',
                  category: 'Chemistry',
                  resultValue: '',
                  units: '',
                  refRange: '',
                  status: 'Normal',
                  performedBy: '',
                  comments: '',
                  details: ''
                }]);
                setShowOrderModal(false);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-150 cursor-pointer text-center"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-1 pb-2 border-b border-gray-100 flex items-center gap-1.5 font-sans">
              <Microscope className="w-5 h-5 text-clinical-blue animate-pulse" /> 
              {language === 'zh' ? '批次開立臨床檢驗醫囑' : 'Batch Order Laboratory Procedures'}
            </h3>

            <p className="text-xs text-gray-400 mb-4 font-semibold font-sans">
              {language === 'zh' ? '您可以一次輸入多個不同的檢驗項目，並自訂各項目細部欄位，最後再一鍵批次新增。' : 'You can input multiple lab items at once in the form below, specify custom fields, and submit directly.'}
            </p>

            <form onSubmit={handleOrderTestSubmit} className="space-y-4 text-xs font-semibold flex-1 flex flex-col overflow-hidden font-sans">
              <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 space-y-4 pb-4">
                {batchItems.map((item, index) => (
                  <div key={index} className="p-4 bg-gray-50 rounded-xl border border-gray-150 relative space-y-3">
                    {/* Header of Item Row */}
                    <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                      <span className="text-xs font-bold text-clinical-blue uppercase font-sans">
                        #{index + 1} {translateClinical("Lab Item Parameters", language)}
                      </span>
                      {batchItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBatchRow(index)}
                          className="text-clinical-red hover:text-red-700 p-1 hover:bg-red-50 rounded cursor-pointer"
                          title={language === 'zh' ? '移除此項目' : 'Remove this row'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Inputs in grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Test / Procedure Name", language)}</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Glucose, Fasting / Sodium"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                          value={item.testName}
                          onChange={(e) => handleUpdateBatchRow(index, 'testName', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Category", language)}</label>
                        <select
                          className="w-full px-2 py-2 border border-gray-200 rounded-lg text-xs bg-white font-semibold"
                          value={item.category}
                          onChange={(e) => handleUpdateBatchRow(index, 'category', e.target.value as any)}
                        >
                          <option value="Chemistry">{translateClinical("Chemistry", language)}</option>
                          <option value="Hematology">{translateClinical("Hematology", language)}</option>
                          <option value="Imaging">{translateClinical("Imaging", language)}</option>
                          <option value="Other">{translateClinical("Other", language)}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Result Value", language)}</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 102"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                          value={item.resultValue}
                          onChange={(e) => handleUpdateBatchRow(index, 'resultValue', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Units", language)}</label>
                        <input
                          type="text"
                          placeholder="e.g. mg/dL"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                          value={item.units}
                          onChange={(e) => handleUpdateBatchRow(index, 'units', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Ref Range", language)}</label>
                        <input
                          type="text"
                          placeholder="e.g. 70-99"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                          value={item.refRange}
                          onChange={(e) => handleUpdateBatchRow(index, 'refRange', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Clinical Alert", language)}</label>
                        <select
                          className="w-full px-2 py-2 border border-gray-200 rounded-lg text-xs bg-white font-semibold"
                          value={item.status}
                          onChange={(e) => handleUpdateBatchRow(index, 'status', e.target.value as any)}
                        >
                          <option value="Normal">{translateClinical("Normal", language)}</option>
                          <option value="Abnormal">{translateClinical("Abnormal", language)}</option>
                          <option value="Pending">{translateClinical("Pending", language)}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Lab Performer", language)}</label>
                        <input
                          type="text"
                          placeholder="e.g. Lab Station A"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                          value={item.performedBy}
                          onChange={(e) => handleUpdateBatchRow(index, 'performedBy', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Comments & Narrative field additions */}
                    <div className="grid grid-cols-1 gap-2">
                      {item.category === 'Imaging' ? (
                        <div>
                          <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Radiology Narrative Impression", language)}</label>
                          <textarea
                            rows={2}
                            placeholder="e.g. Normal cardiomediastinal silhouette and circulating volume..."
                            className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                            value={item.details}
                            onChange={(e) => handleUpdateBatchRow(index, 'details', e.target.value)}
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Comments", language)}</label>
                          <input
                            type="text"
                            placeholder={language === 'zh' ? '在此輸入備註說明（例如：空腹檢修、或重複測量）' : 'e.g. Specimen drawn at 0800 hours fasting.'}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                            value={item.comments}
                            onChange={(e) => handleUpdateBatchRow(index, 'comments', e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddBatchRow}
                  className="w-full py-3 border-2 border-dashed border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-indigo-600 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {language === 'zh' ? '新增下一項檢驗參數指標' : 'Add Next Lab Parameter Row'}
                </button>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100 bg-white">
                <span className="text-xs text-gray-500">
                  {translateClinical("Total configured:", language)} <strong className="text-gray-800">{batchItems.length}</strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchItems([{
                        testName: '',
                        category: 'Chemistry',
                        resultValue: '',
                        units: '',
                        refRange: '',
                        status: 'Normal',
                        performedBy: '',
                        comments: '',
                        details: ''
                      }]);
                      setShowOrderModal(false);
                    }}
                    className="px-4 py-2 border border-gray-200 rounded-lg text-xs text-gray-700 hover:bg-gray-50 font-semibold cursor-pointer"
                  >
                    {translateClinical("Cancel", language)}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
                  >
                    {translateClinical("Submit Batch Lab Orders", language)}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT/MODIFY Lab Dialog/Modal with our newly added fields (PerformedBy & Comments) */}
      {editingLab && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 shadow-xl relative animate-scaleUp">
            <button
              onClick={() => setEditingLab(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-4 pb-2 border-b border-gray-100 flex items-center gap-1.5 font-bold font-sans">
              <Microscope className="w-5 h-5 text-clinical-blue" /> {translateClinical("Modify Lab Parameter", language)}
            </h3>

            <form onSubmit={handleSaveEditSubmit} className="space-y-4 text-xs font-semibold font-sans">
              <div>
                <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Test Name / Procedure", language)}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sodium"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editTestName}
                  onChange={(e) => setEditTestName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Category", language)}</label>
                  <select
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white font-semibold"
                    value={editTestCategory}
                    onChange={(e) => setEditTestCategory(e.target.value as any)}
                  >
                    <option value="Chemistry">{translateClinical("Chemistry", language)}</option>
                    <option value="Hematology">{translateClinical("Hematology", language)}</option>
                    <option value="Imaging">{translateClinical("Imaging", language)}</option>
                    <option value="Other">{translateClinical("Other", language)}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Result Value", language)}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 102"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white font-mono font-bold"
                    value={editTestValue}
                    onChange={(e) => setEditTestValue(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Units", language)}</label>
                  <input
                    type="text"
                    placeholder="mg/dL"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                    value={editTestUnits}
                    onChange={(e) => setEditTestUnits(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Ref Range", language)}</label>
                  <input
                    type="text"
                    placeholder="70 - 99"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                    value={editTestRef}
                    onChange={(e) => setEditTestRef(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Alert", language)}</label>
                  <select
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white font-semibold"
                    value={editTestStatus}
                    onChange={(e) => setEditTestStatus(e.target.value as any)}
                  >
                    <option value="Normal">{translateClinical("Normal", language)}</option>
                    <option value="Abnormal">{translateClinical("Abnormal", language)}</option>
                    <option value="Pending">{translateClinical("Pending", language)}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Lab Performer", language)}</label>
                  <input
                    type="text"
                    placeholder="e.g. Lab Centre A"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                    value={editTestPerformedBy}
                    onChange={(e) => setEditTestPerformedBy(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Comments", language)}</label>
                  <input
                    type="text"
                    placeholder="e.g. Fasting sample"
                    className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                    value={editTestComments}
                    onChange={(e) => setEditTestComments(e.target.value)}
                  />
                </div>
              </div>

              {editTestCategory === 'Imaging' && (
                <div>
                  <label className="block text-gray-500 mb-1 uppercase tracking-wider">{translateClinical("Radiology Narrative Impression", language)}</label>
                  <textarea
                    rows={3}
                    placeholder="No acute cardiopulmonary findings..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg font-medium text-xs bg-white"
                    value={editTestDetails}
                    onChange={(e) => setEditTestDetails(e.target.value)}
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleDeleteLab}
                  className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-clinical-red rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {translateClinical("Delete Record", language)}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingLab(null)}
                    className="px-4 py-2 border border-gray-200 rounded-lg text-xs text-gray-700 hover:bg-gray-50 font-semibold cursor-pointer"
                  >
                    {translateClinical("Cancel", language)}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
                  >
                    {translateClinical("Save Updates", language)}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
