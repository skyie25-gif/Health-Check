import { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Activity, HeartPulse, Utensils, AlertCircle, CheckCircle2, Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type BPCategory = {
  label: string;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
};

type HRCategory = {
  label: string;
  color: string;
};

type BSCategory = {
  label: string;
  color: string;
};

const getHRCategory = (hr: number): HRCategory => {
  if (hr > 100) {
    return { label: '心跳過速', color: 'text-red-600' };
  } else if (hr < 60) {
    return { label: '心跳過緩', color: 'text-blue-600' };
  } else {
    return { label: '心跳正常', color: 'text-emerald-600' };
  }
};

const getBSCategory = (bs: number): BSCategory => {
  if (bs >= 126) {
    return { label: '糖尿病 (請就醫)', color: 'text-red-600' };
  } else if (bs >= 100) {
    return { label: '糖尿病前期', color: 'text-amber-600' };
  } else if (bs < 70) {
    return { label: '血糖偏低', color: 'text-blue-600' };
  } else {
    return { label: '血糖正常', color: 'text-emerald-600' };
  }
};

type MetricEval = {
  ideal: number;
  gap: number;
  label: string;
  color: string;
  barPercent: number;
  barColor: string;
};

const evaluateMetric = (type: 'SYS' | 'DIA' | 'HR' | 'BS', value: number): MetricEval => {
  let ideal = 0, range = 0;
  let label = '', color = '', barColor = '';

  if (type === 'SYS') {
    ideal = 110; range = 50;
    if (value < 90) { label = '過低'; color = 'text-blue-600'; barColor = 'bg-blue-400'; }
    else if (value < 105) { label = '正常低偏'; color = 'text-emerald-600'; barColor = 'bg-emerald-400'; }
    else if (value <= 120) { label = '理想'; color = 'text-emerald-600'; barColor = 'bg-emerald-500'; }
    else if (value < 130) { label = '正常高偏'; color = 'text-amber-600'; barColor = 'bg-amber-400'; }
    else { label = '過高'; color = 'text-red-600'; barColor = 'bg-red-400'; }
  } else if (type === 'DIA') {
    ideal = 75; range = 40;
    if (value < 60) { label = '過低'; color = 'text-blue-600'; barColor = 'bg-blue-400'; }
    else if (value < 70) { label = '正常低偏'; color = 'text-emerald-600'; barColor = 'bg-emerald-400'; }
    else if (value <= 80) { label = '理想'; color = 'text-emerald-600'; barColor = 'bg-emerald-500'; }
    else if (value < 90) { label = '正常高偏'; color = 'text-amber-600'; barColor = 'bg-amber-400'; }
    else { label = '過高'; color = 'text-red-600'; barColor = 'bg-red-400'; }
  } else if (type === 'HR') {
    ideal = 75; range = 40;
    if (value < 60) { label = '過緩'; color = 'text-blue-600'; barColor = 'bg-blue-400'; }
    else if (value < 65) { label = '正常低偏'; color = 'text-emerald-600'; barColor = 'bg-emerald-400'; }
    else if (value <= 85) { label = '理想'; color = 'text-emerald-600'; barColor = 'bg-emerald-500'; }
    else if (value <= 100) { label = '正常高偏'; color = 'text-amber-600'; barColor = 'bg-amber-400'; }
    else { label = '過速'; color = 'text-red-600'; barColor = 'bg-red-400'; }
  } else if (type === 'BS') {
    ideal = 85; range = 50;
    if (value < 70) { label = '過低'; color = 'text-blue-600'; barColor = 'bg-blue-400'; }
    else if (value < 80) { label = '正常低偏'; color = 'text-emerald-600'; barColor = 'bg-emerald-400'; }
    else if (value <= 99) { label = '理想'; color = 'text-emerald-600'; barColor = 'bg-emerald-500'; }
    else if (value < 126) { label = '正常高偏'; color = 'text-amber-600'; barColor = 'bg-amber-400'; }
    else { label = '過高'; color = 'text-red-600'; barColor = 'bg-red-400'; }
  }

  const gap = value - ideal;
  let barPercent = 50 + ((gap) / range) * 50;
  barPercent = Math.max(0, Math.min(100, barPercent));

  return { ideal, gap, label, color, barPercent, barColor };
};

function MetricDetail({ title, value, unit, evalData }: { title: string, value: number, unit: string, evalData: MetricEval }) {
  const { ideal, gap, label, color, barPercent, barColor } = evalData;
  const gapSignColor = gap > 0 ? 'text-red-500' : gap < 0 ? 'text-blue-500' : 'text-emerald-500';
  const Icon = gap > 0 ? TrendingUp : gap < 0 ? TrendingDown : Minus;

  return (
    <div className="flex flex-col bg-white/60 p-3 sm:p-4 rounded-2xl border border-white shadow-sm">
      <div className="flex justify-between items-center mb-2">
        <span className="text-stone-500 text-xs font-medium uppercase tracking-wider">{title}</span>
        <span className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full bg-white ${color} shadow-sm border border-stone-100`}>
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1 mb-3">
        <span className="font-bold text-stone-900 text-2xl sm:text-3xl">{value}</span>
        <span className="text-stone-500 text-xs">{unit}</span>
      </div>
      
      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-stone-200/80 rounded-full overflow-hidden mb-2 relative">
         <div className="absolute top-0 bottom-0 w-0.5 bg-stone-400 z-10" style={{ left: '50%' }}></div>
         <div className={`absolute top-0 bottom-0 ${barColor} rounded-full transition-all duration-1000`} 
              style={{ 
                left: gap < 0 ? `${barPercent}%` : '50%',
                right: gap > 0 ? `${100 - barPercent}%` : '50%',
                width: gap === 0 ? '4px' : 'auto',
                marginLeft: gap === 0 ? '-2px' : '0'
              }}>
         </div>
      </div>
      
      <div className="flex justify-between items-center text-[10px] sm:text-[11px]">
        <span className="text-stone-500">標準: {ideal}</span>
        <div className="flex items-center gap-0.5 font-medium">
          <span className="text-stone-400">落差:</span>
          <span className={`flex items-center ${gapSignColor}`}>
            <Icon className="w-3 h-3 mr-0.5" />
            {Math.abs(gap)}
          </span>
        </div>
      </div>
    </div>
  );
}

const getBPCategory = (sys: number, dia: number, age: number): BPCategory => {
  if (sys > 180 || dia > 120) {
    return { label: '高血壓危象 (請立即就醫)', color: 'text-red-700', bgColor: 'bg-red-100', icon: <AlertCircle className="w-6 h-6 text-red-700" /> };
  }
  
  // 65歲以上長者標準通常較寬鬆
  if (age >= 65) {
    if (sys >= 150 || dia >= 90) {
      return { label: '高血壓第二期', color: 'text-orange-700', bgColor: 'bg-orange-100', icon: <AlertCircle className="w-6 h-6 text-orange-700" /> };
    } else if (sys >= 140 || dia >= 80) {
      return { label: '高血壓第一期', color: 'text-amber-700', bgColor: 'bg-amber-100', icon: <AlertCircle className="w-6 h-6 text-amber-700" /> };
    } else if (sys < 140 && dia < 80) {
      return { label: '正常血壓 (長者達標)', color: 'text-emerald-700', bgColor: 'bg-emerald-100', icon: <CheckCircle2 className="w-6 h-6 text-emerald-700" /> };
    } else {
      return { label: '血壓偏高', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: <Activity className="w-6 h-6 text-blue-700" /> };
    }
  } else {
    // 一般成人標準
    if (sys >= 140 || dia >= 90) {
      return { label: '高血壓第二期', color: 'text-orange-700', bgColor: 'bg-orange-100', icon: <AlertCircle className="w-6 h-6 text-orange-700" /> };
    } else if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) {
      return { label: '高血壓第一期', color: 'text-amber-700', bgColor: 'bg-amber-100', icon: <AlertCircle className="w-6 h-6 text-amber-700" /> };
    } else if (sys >= 120 && sys <= 129 && dia < 80) {
      return { label: '血壓偏高', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: <Activity className="w-6 h-6 text-blue-700" /> };
    } else if (sys < 120 && dia < 80) {
      return { label: '正常血壓', color: 'text-emerald-700', bgColor: 'bg-emerald-100', icon: <CheckCircle2 className="w-6 h-6 text-emerald-700" /> };
    }
  }
  
  return { label: '數值異常，請重新量測', color: 'text-stone-700', bgColor: 'bg-stone-100', icon: <AlertCircle className="w-6 h-6 text-stone-700" /> };
};

export default function App() {
  const [age, setAge] = useState<string>('');
  const [systolic, setSystolic] = useState<string>('');
  const [diastolic, setDiastolic] = useState<string>('');
  const [heartRate, setHeartRate] = useState<string>('');
  const [bloodSugar, setBloodSugar] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ age: number; sys: number; dia: number; hr: number; bs: number; category: BPCategory; hrCategory: HRCategory; bsCategory: BSCategory; recommendation: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const parsedAge = parseInt(age, 10);
    const sys = parseInt(systolic, 10);
    const dia = parseInt(diastolic, 10);
    const hr = parseInt(heartRate, 10);
    const bs = parseInt(bloodSugar, 10);

    if (isNaN(parsedAge) || parsedAge <= 0 || parsedAge > 120) {
      setError('請輸入有效的年紀。');
      return;
    }

    if (isNaN(sys) || isNaN(dia) || sys <= 0 || dia <= 0) {
      setError('請輸入有效的血壓數值。');
      return;
    }

    if (sys <= dia) {
      setError('收縮壓必須大於舒張壓。');
      return;
    }

    if (isNaN(hr) || hr <= 0 || hr > 300) {
      setError('請輸入有效的心跳速率。');
      return;
    }

    if (isNaN(bs) || bs <= 0 || bs > 1000) {
      setError('請輸入有效的空腹血糖數值。');
      return;
    }

    setLoading(true);
    const category = getBPCategory(sys, dia, parsedAge);
    const hrCategory = getHRCategory(hr);
    const bsCategory = getBSCategory(bs);

    try {
      const prompt = `我今年 ${parsedAge} 歲，我的血壓是收縮壓 ${sys} mmHg，舒張壓 ${dia} mmHg，屬於「${category.label}」。我的心跳速率是 ${hr} bpm，屬於「${hrCategory.label}」。我的空腹血糖是 ${bs} mg/dL，屬於「${bsCategory.label}」。請以專業營養師的角度，針對我的年齡、血壓、心跳與血糖狀況提供具體、實用的飲食建議。請使用繁體中文，字數控制在 150 字以內，並使用列點方式呈現。`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      setResult({
        age: parsedAge,
        sys,
        dia,
        hr,
        bs,
        category,
        hrCategory,
        bsCategory,
        recommendation: response.text || '無法獲取建議，請稍後再試。',
      });
    } catch (err) {
      console.error(err);
      setError('獲取飲食建議時發生錯誤，請檢查網路連線或稍後再試。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-emerald-200">
      <div className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center p-4 bg-emerald-100 rounded-full mb-6 shadow-sm"
          >
            <HeartPulse className="w-10 h-10 text-emerald-600" />
          </motion.div>
          <motion.h1 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl"
          >
            血壓健康助手
          </motion.h1>
          <motion.p 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-stone-600 max-w-2xl mx-auto"
          >
            輸入您的血壓數值，了解目前的健康狀態，並獲取由 AI 營養師為您量身打造的專屬飲食建議。
          </motion.p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Input Form */}
          <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-5 bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden sticky top-8"
          >
            <div className="p-6 sm:p-8">
              <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2 text-stone-800">
                <Activity className="w-6 h-6 text-emerald-500" />
                輸入數值
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-stone-700 mb-2">
                    年紀 (Age)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="age"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="例如: 65"
                      className="block w-full rounded-xl border-stone-300 bg-stone-50 px-4 py-3 text-stone-900 focus:border-emerald-500 focus:ring-emerald-500 sm:text-lg transition-colors border outline-none"
                      required
                      min="1"
                      max="120"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-stone-400 font-medium">歲</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="systolic" className="block text-sm font-medium text-stone-700 mb-2">
                    收縮壓 (Systolic)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="systolic"
                      value={systolic}
                      onChange={(e) => setSystolic(e.target.value)}
                      placeholder="例如: 120"
                      className="block w-full rounded-xl border-stone-300 bg-stone-50 px-4 py-3 text-stone-900 focus:border-emerald-500 focus:ring-emerald-500 sm:text-lg transition-colors border outline-none"
                      required
                      min="50"
                      max="300"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-stone-400 font-medium">mmHg</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="diastolic" className="block text-sm font-medium text-stone-700 mb-2">
                    舒張壓 (Diastolic)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="diastolic"
                      value={diastolic}
                      onChange={(e) => setDiastolic(e.target.value)}
                      placeholder="例如: 80"
                      className="block w-full rounded-xl border-stone-300 bg-stone-50 px-4 py-3 text-stone-900 focus:border-emerald-500 focus:ring-emerald-500 sm:text-lg transition-colors border outline-none"
                      required
                      min="30"
                      max="200"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-stone-400 font-medium">mmHg</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="heartRate" className="block text-sm font-medium text-stone-700 mb-2">
                    心跳速率 (Heart Rate)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="heartRate"
                      value={heartRate}
                      onChange={(e) => setHeartRate(e.target.value)}
                      placeholder="例如: 75"
                      className="block w-full rounded-xl border-stone-300 bg-stone-50 px-4 py-3 text-stone-900 focus:border-emerald-500 focus:ring-emerald-500 sm:text-lg transition-colors border outline-none"
                      required
                      min="30"
                      max="250"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-stone-400 font-medium">bpm</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="bloodSugar" className="block text-sm font-medium text-stone-700 mb-2">
                    空腹血糖 (Fasting Blood Sugar)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="bloodSugar"
                      value={bloodSugar}
                      onChange={(e) => setBloodSugar(e.target.value)}
                      placeholder="例如: 90"
                      className="block w-full rounded-xl border-stone-300 bg-stone-50 px-4 py-3 text-stone-900 focus:border-emerald-500 focus:ring-emerald-500 sm:text-lg transition-colors border outline-none"
                      required
                      min="20"
                      max="1000"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-stone-400 font-medium">mg/dL</span>
                    </div>
                  </div>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-red-50 text-red-700 rounded-xl text-sm flex items-start gap-2 border border-red-100"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </motion.div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-lg font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                      分析中...
                    </>
                  ) : (
                    '分析血壓與獲取建議'
                  )}
                </button>
              </form>
            </div>
          </motion.div>

          {/* Results Area */}
          <div className="lg:col-span-7 space-y-6">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key="result"
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 20, opacity: 0 }}
                  className="space-y-6"
                >
                  {/* Status Card */}
                  <div className={`rounded-3xl p-6 sm:p-8 border ${result.category.bgColor} border-white/50 shadow-sm relative overflow-hidden`}>
                    <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-white/20 rounded-full blur-2xl"></div>
                    <div className="flex items-start gap-5 relative z-10">
                      <div className="shrink-0 mt-1 bg-white/50 p-3 rounded-2xl shadow-sm hidden sm:block">
                        {result.category.icon}
                      </div>
                      <div className="w-full">
                        <h3 className="text-lg font-medium text-stone-900 mb-1 flex items-center gap-2">
                          綜合狀態評估
                          <span className="text-xs font-normal bg-stone-200/80 text-stone-600 px-2 py-0.5 rounded-full">
                            {result.age} 歲
                          </span>
                        </h3>
                        <div className="flex items-center gap-3 mb-6">
                          <div className="sm:hidden bg-white/50 p-2 rounded-xl shadow-sm">
                            {result.category.icon}
                          </div>
                          <p className={`text-2xl sm:text-3xl font-bold ${result.category.color} tracking-tight`}>
                            {result.category.label}
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full">
                          <MetricDetail title="收縮壓" value={result.sys} unit="mmHg" evalData={evaluateMetric('SYS', result.sys)} />
                          <MetricDetail title="舒張壓" value={result.dia} unit="mmHg" evalData={evaluateMetric('DIA', result.dia)} />
                          <MetricDetail title="心跳速率" value={result.hr} unit="bpm" evalData={evaluateMetric('HR', result.hr)} />
                          <MetricDetail title="空腹血糖" value={result.bs} unit="mg/dL" evalData={evaluateMetric('BS', result.bs)} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recommendation Card */}
                  <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
                    <div className="p-6 sm:p-8">
                      <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-stone-800">
                        <Utensils className="w-6 h-6 text-orange-500" />
                        AI 專屬飲食建議
                      </h3>
                      <div className="prose prose-stone prose-emerald max-w-none">
                        <div className="markdown-body text-stone-700 leading-relaxed">
                          <ReactMarkdown>{result.recommendation}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-stone-200 rounded-3xl bg-white/50"
                >
                  <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <Utensils className="w-10 h-10 text-stone-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-stone-800 mb-3">等待輸入數據</h3>
                  <p className="text-stone-500 max-w-md leading-relaxed">
                    請在左側輸入您的年紀、血壓、心跳速率與空腹血糖數值，我們將為您分析目前的健康狀態，並提供專屬的飲食建議。
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
