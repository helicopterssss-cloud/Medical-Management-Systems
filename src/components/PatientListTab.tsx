import React, { useState } from 'react';
import { Search, Filter, Bed, User, HeartPulse, Plus, CheckCircle, AlertOctagon, HelpCircle, LayoutGrid, List } from 'lucide-react';
import { Patient, PatientStatus } from '../types';
import { translations, LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface PatientListTabProps {
  patients: Patient[];
  onSelectPatient: (patient: Patient, targetTab: 'Clinical Notes' | 'Lab Results' | 'Treatment Plan' | 'Anatomy Dashboard' | 'New Profile') => void;
  onNavigateToNewProfile: () => void;
  language?: LanguageType;
}

export default function PatientListTab({ patients, onSelectPatient, onNavigateToNewProfile, language = 'en' }: PatientListTabProps) {
  const t = translations[language];

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PatientStatus>('All');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  
  // Choose Card/List mode with persistent standard localStorage
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('mms_patient_viewmode') as 'grid' | 'list') || 'grid';
  });

  const getLocalizedAge = (age: number) => {
    if (language === 'zh') return `${age} 歲`;
    if (language === 'ja') return `${age} 歳`;
    return `${age} yrs`;
  };

  const getLocalizedBed = (bed: string) => {
    if (!bed) return '';
    if (language === 'zh') {
      return bed.replace(/Bed\s?/gi, '病床 ');
    }
    if (language === 'ja') {
      return bed.replace(/Bed\s?/gi, '病床 ');
    }
    return bed;
  };

  const safePatients = Array.isArray(patients) ? patients : [];
  const filteredPatients = safePatients.filter((p) => {
    const matchesSearch =
      p.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getLocalizedBed(p.bedNumber).toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.bedNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.mrn.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusStyle = (status: PatientStatus) => {
    switch (status) {
      case 'Stable':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/50';
      case 'Critical':
        return 'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800/50';
      case 'Pending':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  const getStatusIcon = (status: PatientStatus) => {
    switch (status) {
      case 'Stable':
        return <CheckCircle className="w-3.5 h-3.5 text-green-700 dark:text-green-400" />;
      case 'Critical':
        return <AlertOctagon className="w-3.5 h-3.5 text-pink-700 dark:text-pink-400" />;
      case 'Pending':
        return <HelpCircle className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />;
    }
  };

  // Safe localized placeholder labels
  const getSearchPlaceholder = () => {
    if (language === 'zh') return '依姓名、身分證字號或病床號搜尋患者...';
    if (language === 'ja') return '患者名、MRN、または病床番号で検索...';
    return 'Search patients by name, ID, or bed number...';
  };

  const getFilterText = () => {
    if (language === 'zh') return '篩選病況';
    if (language === 'ja') return 'ステータス';
    return 'Filter Status';
  };

  const getAllPatientsText = () => {
    if (language === 'zh') return '所有患者';
    if (language === 'ja') return 'すべての患者';
    return 'All Patients';
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Search, Filters and View Toggle Bar */}
      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 animate-pulse" />
          <input
            type="text"
            className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl focus:border-clinical-blue focus:ring-2 focus:ring-clinical-blue/20 dark:focus:ring-indigo-500/20 text-gray-950 dark:text-white shadow-sm font-semibold text-xs leading-normal transition-all focus:outline-none h-[48px]"
            placeholder={getSearchPlaceholder()}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full lg:w-auto items-center justify-end">
          {/* Status Select Filter Menu */}
          <div className="relative w-full sm:w-auto">
            <button
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className="w-full sm:w-auto px-5 py-3 h-[48px] bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl font-semibold text-xs text-on-surface-variant dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800/80 hover:border-gray-300 dark:hover:border-slate-700 transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Filter className="w-4 h-4 text-gray-500" />
              <span>{getFilterText()}: <strong className="text-clinical-blue dark:text-indigo-400 font-bold">{statusFilter === 'All' ? getAllPatientsText() : translateClinical(statusFilter, language)}</strong></span>
            </button>

            {showFilterMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-lg z-20 overflow-hidden divide-y divide-gray-50 dark:divide-slate-850">
                <button
                  onClick={() => { setStatusFilter('All'); setShowFilterMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  {getAllPatientsText()}
                </button>
                <button
                  onClick={() => { setStatusFilter('Stable'); setShowFilterMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-bold text-green-750 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/20"
                >
                  {translateClinical('Stable', language)}
                </button>
                <button
                  onClick={() => { setStatusFilter('Critical'); setShowFilterMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-bold text-pink-705 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-950/20"
                >
                  {language === 'zh' ? '病況危急 (Critical)' : language === 'ja' ? '重篤注意 (Critical)' : 'Critical Attention'}
                </button>
                <button
                  onClick={() => { setStatusFilter('Pending'); setShowFilterMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-bold text-blue-755 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                >
                  {language === 'zh' ? '待安排檢驗 (Pending)' : language === 'ja' ? '検査待ち (Pending)' : 'Pending Diagnostics'}
                </button>
              </div>
            )}
          </div>

          {/* Card or List View Segment Switch */}
          <div className="flex bg-gray-100 dark:bg-slate-800/70 p-1 rounded-xl items-center border border-gray-200 dark:border-slate-800 h-[48px] w-auto">
            <button
              onClick={() => { setViewMode('grid'); localStorage.setItem('mms_patient_viewmode', 'grid'); }}
              className={`px-3 py-2.5 h-full rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all outline-none border-none select-none cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-clinical-blue dark:text-indigo-400 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
              }`}
              title={t.layoutCard}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline-block font-bold">{t.layoutCard}</span>
            </button>
            <button
              onClick={() => { setViewMode('list'); localStorage.setItem('mms_patient_viewmode', 'list'); }}
              className={`px-3 py-2.5 h-full rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all outline-none border-none select-none cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-clinical-blue dark:text-indigo-400 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
              }`}
              title={t.layoutList}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline-block font-bold">{t.layoutList}</span>
            </button>
          </div>
        </div>
      </div>

      {filteredPatients.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-850 p-12 text-center shadow-sm">
          <User className="w-12 h-12 mx-auto text-gray-300 mb-2" />
          <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-400">
            {language === 'zh' ? '查無患者病歷資料' : language === 'ja' ? '患者カルテが見つかりません' : 'No Patient Records Found'}
          </h3>
          <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
            {language === 'zh' ? '請嘗試清除篩選條件，或在右下角建立新患者檔案。' : language === 'ja' ? 'フィルターをリセットするか、新規患者を登録してください。' : 'Try resetting state filters or register a new demographics profile.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* Card Layout View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6 pb-20">
          {filteredPatients.map((patient) => (
            <div
              key={patient.id}
              onClick={() => onSelectPatient(patient, 'New Profile')}
              className={`bg-white dark:bg-slate-900 rounded-2xl border ${
                patient.status === 'Critical' ? 'border-l-4 border-l-clinical-red' : 'border-gray-100 dark:border-slate-850'
              } p-5 hover:border-clinical-blue dark:hover:border-indigo-500 hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 cursor-pointer group relative flex flex-col justify-between`}
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="text-md font-bold text-gray-900 dark:text-white group-hover:text-clinical-blue dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                    {patient.fullName}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${getStatusStyle(
                      patient.status
                    )}`}
                  >
                    {getStatusIcon(patient.status)}
                    {translateClinical(patient.status, language)}
                  </span>
                </div>

                <div className="space-y-2 text-xs font-medium text-gray-500">
                  <div className="flex items-center gap-2">
                    <Bed className="w-4 h-4 text-gray-400" />
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold">{getLocalizedBed(patient.bedNumber)}</span>
                      {patient.hospitalName && (
                        <span className="text-[10px] bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 px-1.5 py-0.5 rounded leading-none">
                          {translateClinical(patient.hospitalName, language)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>{translateClinical(patient.biologicalSex, language)}, {getLocalizedAge(patient.age)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700 dark:text-slate-300 font-semibold">{translateClinical(patient.currentCondition, language)}</span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono mt-1 pt-1 border-t border-gray-50 dark:border-slate-800/80">
                    ID: {patient.mrn}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-gray-50 dark:border-slate-850 grid grid-cols-4 gap-1 text-center">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPatient(patient, 'Anatomy Dashboard');
                  }}
                  className="bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all py-1.5 rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 cursor-pointer"
                  title="Visual Localization"
                >
                  {language === 'zh' ? '視覺化定位' : language === 'ja' ? 'ビジュアル定位' : 'Visual Localization'}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPatient(patient, 'Clinical Notes');
                  }}
                  className="bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all py-1.5 rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 cursor-pointer"
                >
                  {language === 'zh' ? '診斷病程' : language === 'ja' ? 'カルテ' : 'Notes'}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPatient(patient, 'Lab Results');
                  }}
                  className="bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all py-1.5 rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 cursor-pointer"
                >
                  {language === 'zh' ? '實驗檢驗' : language === 'ja' ? '検査結果' : 'Labs'}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPatient(patient, 'Treatment Plan');
                  }}
                  className="bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all py-1.5 rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 cursor-pointer"
                >
                  {language === 'zh' ? '治療計畫' : language === 'ja' ? '治療計画' : 'Tx Plan'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List Layout View (Compact responsive table) */
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 rounded-2xl shadow-sm overflow-hidden pb-12">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 text-gray-400 dark:text-slate-500 select-none uppercase tracking-widest text-[10px] font-bold">
                  <th className="py-4 px-6">{language === 'zh' ? '患者姓名 / 病歷號' : language === 'ja' ? '患者氏名 / カルテ番号' : 'Patient Name / MRN'}</th>
                  <th className="py-4 px-4 text-center">{language === 'zh' ? '住院床位' : language === 'ja' ? '病床番号' : 'Inpatient Bed'}</th>
                  <th className="py-4 px-4 text-center">{language === 'zh' ? '病況狀態' : language === 'ja' ? 'ステータス警告' : 'Status Alerts'}</th>
                  <th className="py-4 px-4">{language === 'zh' ? '性別與年齡' : language === 'ja' ? '性別・年齢' : 'Gender & Age'}</th>
                  <th className="py-4 px-4">{language === 'zh' ? '主訴診斷' : language === 'ja' ? '主訴・疾病' : 'Condition Focus'}</th>
                  <th className="py-4 px-6 text-right">{language === 'zh' ? '互動診斷操作' : language === 'ja' ? 'カルテ・臨床操作' : 'Interactive Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-850">
                {filteredPatients.map((patient) => (
                  <tr 
                    key={patient.id}
                    onClick={() => onSelectPatient(patient, 'New Profile')}
                    className="hover:bg-gray-50/70 dark:hover:bg-slate-800/20 transition-colors cursor-pointer text-xs font-semibold text-gray-700 dark:text-slate-300"
                  >
                    {/* Name block */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-clinical-blue/10 dark:bg-indigo-500/10 text-clinical-blue dark:text-indigo-400 flex items-center justify-center font-bold text-xs select-none">
                          {patient.fullName[0]}
                        </div>
                        <div>
                          <div className="font-bold text-gray-950 dark:text-white text-sm hover:text-clinical-blue dark:hover:text-indigo-400 transition-colors">
                            {patient.fullName}
                          </div>
                          <div className="text-[10px] text-gray-400 dark:text-slate-500 font-mono">
                            MRN: {patient.mrn}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Bed */}
                    <td className="py-4 px-4 text-center text-gray-900 dark:text-white font-mono text-sm leading-none">
                      <div className="font-bold">{getLocalizedBed(patient.bedNumber)}</div>
                      {patient.hospitalName && (
                        <div className="text-[10px] text-gray-400 dark:text-slate-500 font-sans mt-1">
                          {translateClinical(patient.hospitalName, language)}
                        </div>
                      )}
                    </td>

                    {/* Status Alert */}
                    <td className="py-4 px-4">
                      <div className="flex justify-center select-none">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${getStatusStyle(patient.status)}`}>
                          {getStatusIcon(patient.status)}
                          {translateClinical(patient.status, language)}
                        </span>
                      </div>
                    </td>

                    {/* Gender and Age */}
                    <td className="py-4 px-4 font-semibold text-gray-500 dark:text-slate-400 font-sans">
                      {translateClinical(patient.biologicalSex, language)}, {getLocalizedAge(patient.age)}
                    </td>

                    {/* Condition */}
                    <td className="py-4 px-4 text-gray-800 dark:text-slate-200 font-semibold max-w-[200px] truncate font-sans" title={translateClinical(patient.currentCondition, language)}>
                      {translateClinical(patient.currentCondition, language)}
                    </td>

                    {/* Local Actions */}
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => onSelectPatient(patient, 'Anatomy Dashboard')}
                          className="px-2 py-1.5 bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 hover:shadow-sm cursor-pointer"
                          title="Visual Localization"
                        >
                          {language === 'zh' ? '視覺化定位' : language === 'ja' ? 'ビジュアル定位' : 'Visual Localization'}
                        </button>
                        <button
                          onClick={() => onSelectPatient(patient, 'Clinical Notes')}
                          className="px-2 py-1.5 bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 hover:shadow-sm cursor-pointer"
                        >
                          {language === 'zh' ? '診斷病程' : language === 'ja' ? '臨床病程' : 'Notes'}
                        </button>
                        <button
                          onClick={() => onSelectPatient(patient, 'Lab Results')}
                          className="px-2 py-1.5 bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 hover:shadow-sm cursor-pointer"
                        >
                          {language === 'zh' ? '實驗檢驗' : language === 'ja' ? '検査結果' : 'Labs'}
                        </button>
                        <button
                          onClick={() => onSelectPatient(patient, 'Treatment Plan')}
                          className="px-2 py-1.5 bg-gray-50 hover:bg-clinical-blue hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-650 transition-all rounded-lg text-[10px] font-bold text-gray-700 dark:text-slate-300 hover:shadow-sm cursor-pointer"
                        >
                          {language === 'zh' ? '治療計畫' : language === 'ja' ? '治療計画' : 'Tx Plan'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FAB - Create New Demographics Setup */}
      <button
        onClick={onNavigateToNewProfile}
        id="fab-add-patient"
        className="fixed bottom-6 right-6 md:bottom-8 md:right-8 w-14 h-14 rounded-2xl bg-clinical-blue hover:bg-clinical-blue-container dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-350 cursor-pointer flex items-center justify-center z-10"
        title="Add New Patient Demographics Profile"
      >
        <Plus className="w-8 h-8 font-bold" />
      </button>
    </div>
  );
}
